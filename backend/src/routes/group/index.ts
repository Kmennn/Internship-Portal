import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import prisma from '../../lib/prisma';
import { createAuditLog } from '../../lib/audit';
import { authenticate, authorize, AuthRequest } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { config } from '../../config';
import { z } from 'zod';
import fs from 'fs';

const router = Router();
router.use(authenticate, authorize('GROUP'));

const submitReportSchema = z.object({
  weekNumber: z.number().int().min(1),
  content: z.object({
    workCompleted: z.string().min(10, 'Describe work completed'),
    challenges: z.string().min(5, 'Describe challenges'),
    plannedNextWeek: z.string().min(5, 'Describe plans'),
    totalHours: z.number().min(0),
  }),
  memberContributions: z.array(z.object({
    memberId: z.string(),
    description: z.string().min(5),
    hoursSpent: z.number().min(0),
  })).min(1),
  driveLink: z.string().url('Must be a valid URL').or(z.literal('')).optional(),
});

const saveDraftSchema = z.object({
  weekNumber: z.number().int().min(1),
  content: z.object({
    workCompleted: z.string().optional().default(''),
    challenges: z.string().optional().default(''),
    plannedNextWeek: z.string().optional().default(''),
    totalHours: z.number().optional().default(0),
  }),
  memberContributions: z.array(z.object({
    memberId: z.string(),
    description: z.string().optional().default(''),
    hoursSpent: z.number().optional().default(0),
  })).optional().default([]),
  driveLink: z.string().url('Must be a valid URL').or(z.literal('')).optional(),
});

// Dashboard
router.get('/dashboard', async (req: AuthRequest, res: Response) => {
  try {
    const groupId = req.user!.sub;
    const group = await prisma.group.findUnique({
      where: { id: groupId },
      include: { batch: true, mentor: { select: { id: true, name: true, email: true } }, _count: { select: { reports: true } } },
    });
    if (!group) { res.status(404).json({ success: false, error: 'Group not found' }); return; }

    const approvedReports = await prisma.report.count({ where: { groupId, status: 'APPROVED' } });
    const latestReview = await prisma.review.findFirst({ where: { report: { groupId } }, orderBy: { reviewedAt: 'desc' } });
    const avgRating = await prisma.review.aggregate({ where: { report: { groupId } }, _avg: { overallRating: true } });

    // Calculate current week
    const now = new Date();
    const batchStart = new Date(group.batch.startDate);
    const diffMs = now.getTime() - batchStart.getTime();
    const currentWeek = Math.max(1, Math.min(group.batch.totalWeeks, Math.ceil(diffMs / (7 * 24 * 60 * 60 * 1000))));

    const thisWeekReport = await prisma.report.findUnique({ where: { groupId_weekNumber: { groupId, weekNumber: currentWeek } } });

    res.json({
      success: true,
      data: {
        currentWeek, totalWeeks: group.batch.totalWeeks,
        submittedThisWeek: thisWeekReport?.status === 'SUBMITTED' || thisWeekReport?.status === 'APPROVED',
        totalReports: group._count.reports, approvedReports,
        lastReviewFeedback: latestReview?.feedback || null,
        lastReviewRating: latestReview?.overallRating || null,
        cumulativeRating: avgRating._avg.overallRating || null,
        mentor: group.mentor, batch: { name: group.batch.name, startDate: group.batch.startDate, endDate: group.batch.endDate },
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to load dashboard' });
  }
});

// Get members (for report form)
router.get('/members', async (req: AuthRequest, res: Response) => {
  try {
    const members = await prisma.groupMember.findMany({ where: { groupId: req.user!.sub }, orderBy: { orderIndex: 'asc' } });
    res.json({ success: true, data: members });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get members' });
  }
});

// List reports
router.get('/reports', async (req: AuthRequest, res: Response) => {
  try {
    const reports = await prisma.report.findMany({
      where: { groupId: req.user!.sub },
      orderBy: { weekNumber: 'desc' },
      include: { review: { select: { id: true, overallRating: true, decision: true, feedback: true, reviewedAt: true } } },
    });
    res.json({ success: true, data: reports });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to list reports' });
  }
});

// Get single report
router.get('/reports/:id', async (req: AuthRequest, res: Response) => {
  try {
    const report = await prisma.report.findFirst({
      where: { id: req.params.id, groupId: req.user!.sub },
      include: { memberContributions: { include: { member: true } }, review: { include: { mentor: { select: { name: true } } } } },
    });
    if (!report) { res.status(404).json({ success: false, error: 'Report not found' }); return; }
    res.json({ success: true, data: report });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get report' });
  }
});

// Get draft for a week
router.get('/reports/week/:weekNumber', async (req: AuthRequest, res: Response) => {
  try {
    const report = await prisma.report.findUnique({
      where: { groupId_weekNumber: { groupId: req.user!.sub, weekNumber: parseInt(req.params.weekNumber) } },
      include: { memberContributions: { include: { member: true } }, review: true },
    });
    res.json({ success: true, data: report });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get report' });
  }
});

// Save draft
router.post('/reports/draft', validateBody(saveDraftSchema), async (req: AuthRequest, res: Response) => {
  try {
    const groupId = req.user!.sub;
    const { weekNumber, content, memberContributions, driveLink } = req.body;

    const existing = await prisma.report.findUnique({ where: { groupId_weekNumber: { groupId, weekNumber } } });

    if (existing && existing.status !== 'DRAFT' && existing.status !== 'REVISION_REQUESTED') {
      res.status(400).json({ success: false, error: 'Report already submitted' });
      return;
    }

    const report = existing
      ? await prisma.report.update({ where: { id: existing.id }, data: { content, driveLink } })
      : await prisma.report.create({ data: { groupId, weekNumber, content, driveLink, status: 'DRAFT' } });

    // Upsert member contributions
    if (memberContributions.length > 0) {
      await prisma.memberContribution.deleteMany({ where: { reportId: report.id } });
      await prisma.memberContribution.createMany({ data: memberContributions.map((mc: { memberId: string; description: string; hoursSpent: number }) => ({ reportId: report.id, ...mc })) });
    }

    res.json({ success: true, data: report });
  } catch (error) {
    console.error('Save draft error:', error);
    res.status(500).json({ success: false, error: 'Failed to save draft' });
  }
});

// Submit report
router.post('/reports/submit', validateBody(submitReportSchema), async (req: AuthRequest, res: Response) => {
  try {
    console.log('Submitting report for group: ', req.user!.sub);
    const groupId = req.user!.sub;
    const { weekNumber, content, memberContributions, driveLink } = req.body;
    const ip = req.ip || req.socket.remoteAddress || null;

    const existing = await prisma.report.findUnique({ where: { groupId_weekNumber: { groupId, weekNumber } } });
    if (existing && existing.status === 'SUBMITTED') { res.status(400).json({ success: false, error: 'Report already submitted for this week' }); return; }
    if (existing && existing.status === 'APPROVED') { res.status(400).json({ success: false, error: 'Report already approved' }); return; }

    const report = existing
      ? await prisma.report.update({ where: { id: existing.id }, data: { content, driveLink, status: 'SUBMITTED', submittedAt: new Date(), submittedFromIp: ip } })
      : await prisma.report.create({ data: { groupId, weekNumber, content, driveLink, status: 'SUBMITTED', submittedAt: new Date(), submittedFromIp: ip } });

    // Upsert contributions
    await prisma.memberContribution.deleteMany({ where: { reportId: report.id } });
    await prisma.memberContribution.createMany({ data: memberContributions.map((mc: { memberId: string; description: string; hoursSpent: number }) => ({ reportId: report.id, ...mc })) });

    // Notify mentor
    const group = await prisma.group.findUnique({ where: { id: groupId }, select: { mentorId: true, groupCode: true } });
    if (group?.mentorId) {
      await prisma.notification.create({ data: { recipientType: 'MENTOR', recipientId: group.mentorId, type: 'REPORT_SUBMITTED', title: 'New Report Submitted', body: `${group.groupCode} submitted Week ${weekNumber} report.`, link: `/mentor/reports/${report.id}` } });
    }

    await createAuditLog({ actorType: 'GROUP', actorId: groupId, action: 'REPORT_SUBMITTED', entityType: 'REPORT', entityId: report.id, metadata: { weekNumber }, ip: ip || undefined });

    res.json({ success: true, data: report, message: 'Report submitted successfully' });
  } catch (error) {
    console.error('Submit report error:', error);
    res.status(500).json({ success: false, error: 'Failed to submit report' });
  }
});

// Notifications
router.get('/notifications', async (req: AuthRequest, res: Response) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { recipientType: 'GROUP', recipientId: req.user!.sub },
      orderBy: { createdAt: 'desc' }, take: 50,
    });
    const unreadCount = await prisma.notification.count({ where: { recipientType: 'GROUP', recipientId: req.user!.sub, read: false } });
    res.json({ success: true, data: { notifications, unreadCount } });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get notifications' });
  }
});

router.post('/notifications/:id/read', async (req: AuthRequest, res: Response) => {
  try {
    await prisma.notification.update({ where: { id: req.params.id }, data: { read: true } });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to mark as read' });
  }
});

router.post('/notifications/read-all', async (req: AuthRequest, res: Response) => {
  try {
    await prisma.notification.updateMany({ where: { recipientType: 'GROUP', recipientId: req.user!.sub, read: false }, data: { read: true } });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to mark all as read' });
  }
});

// Announcements
router.get('/announcements', async (req: AuthRequest, res: Response) => {
  try {
    const groupId = req.user!.sub;
    const group = await prisma.group.findUnique({ where: { id: groupId } });
    if (!group) { res.status(404).json({ success: false, error: 'Group not found' }); return; }

    const announcements = await prisma.announcement.findMany({
      where: {
        OR: [
          { audience: 'ALL' },
          { audience: 'GROUPS' },
          { audience: 'BATCH', batchId: group.batchId }
        ]
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    res.json({ success: true, data: announcements });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to list announcements' });
  }
});

// Contact Admin
router.post('/help', validateBody(z.object({ message: z.string().min(5) })), async (req: AuthRequest, res: Response) => {
  try {
    const { message } = req.body;
    await createAuditLog({
      actorType: 'GROUP', actorId: req.user!.sub, action: 'ADMIN_HELP_REQUESTED',
      entityType: 'GROUP', entityId: req.user!.sub, metadata: { message }
    });
    res.json({ success: true, message: 'Message sent to admin' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to send message' });
  }
});

export default router;
