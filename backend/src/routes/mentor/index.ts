import { Router, Response } from 'express';
import prisma from '../../lib/prisma';
import { createAuditLog } from '../../lib/audit';
import { authenticate, authorize, AuthRequest } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { z } from 'zod';

const router = Router();
router.use(authenticate, authorize('MENTOR'));

const submitReviewSchema = z.object({
  overallRating: z.number().int().min(1).max(10),
  feedback: z.string().min(5),
  decision: z.enum(['APPROVED', 'REVISION_REQUESTED']),
  inlineComments: z.array(z.object({ section: z.string(), comment: z.string() })).optional().default([]),
  memberRatings: z.array(z.object({ contributionId: z.string(), rating: z.number().int().min(1).max(10), feedback: z.string().optional() })).optional().default([]),
});

// Dashboard
router.get('/dashboard', async (req: AuthRequest, res: Response) => {
  try {
    const mentorId = req.user!.sub;
    const [assignedGroups, pendingReviews, totalReviews] = await Promise.all([
      prisma.group.count({ where: { mentorId, status: 'ACTIVE' } }),
      prisma.report.count({ where: { status: 'SUBMITTED', group: { mentorId } } }),
      prisma.review.count({ where: { mentorId } }),
    ]);
    const weekStart = new Date(); weekStart.setDate(weekStart.getDate() - 7);
    const reviewedThisWeek = await prisma.review.count({ where: { mentorId, reviewedAt: { gte: weekStart } } });
    res.json({ success: true, data: { assignedGroups, pendingReviews, totalReviews, reviewedThisWeek } });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to load dashboard' });
  }
});

// Assigned groups
router.get('/groups', async (req: AuthRequest, res: Response) => {
  try {
    const groups = await prisma.group.findMany({
      where: { mentorId: req.user!.sub, status: 'ACTIVE' },
      include: { batch: { select: { id: true, name: true, totalWeeks: true } }, _count: { select: { members: true, reports: true } }, members: { orderBy: { orderIndex: 'asc' } } },
      orderBy: { groupCode: 'asc' },
    });
    res.json({ success: true, data: groups });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to list groups' });
  }
});

// Group detail
router.get('/groups/:id', async (req: AuthRequest, res: Response) => {
  try {
    const group = await prisma.group.findFirst({
      where: { id: req.params.id, mentorId: req.user!.sub },
      include: { batch: true, members: { orderBy: { orderIndex: 'asc' } }, reports: { orderBy: { weekNumber: 'desc' }, include: { review: { select: { id: true, overallRating: true, decision: true, reviewedAt: true } } } } },
    });
    if (!group) { res.status(404).json({ success: false, error: 'Group not found' }); return; }
    const { passwordHash, ...data } = group;
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get group' });
  }
});

// Pending reviews
router.get('/reviews/pending', async (req: AuthRequest, res: Response) => {
  try {
    const reports = await prisma.report.findMany({
      where: { status: 'SUBMITTED', group: { mentorId: req.user!.sub } },
      include: { group: { select: { id: true, groupCode: true, projectTitle: true, batch: { select: { name: true } } } } },
      orderBy: { submittedAt: 'asc' },
    });
    res.json({ success: true, data: reports });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get pending reviews' });
  }
});

// Report detail for review
router.get('/reports/:id', async (req: AuthRequest, res: Response) => {
  try {
    const report = await prisma.report.findFirst({
      where: { id: req.params.id, group: { mentorId: req.user!.sub } },
      include: { group: { include: { members: { orderBy: { orderIndex: 'asc' } }, batch: { select: { name: true, totalWeeks: true } } } }, memberContributions: { include: { member: true } }, review: true },
    });
    if (!report) { res.status(404).json({ success: false, error: 'Report not found' }); return; }
    res.json({ success: true, data: report });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get report' });
  }
});

// Submit review
router.post('/reports/:id/review', validateBody(submitReviewSchema), async (req: AuthRequest, res: Response) => {
  try {
    const reportId = req.params.id;
    const mentorId = req.user!.sub;
    const { overallRating, feedback, decision, inlineComments, memberRatings } = req.body;

    const report = await prisma.report.findFirst({ where: { id: reportId, group: { mentorId } } });
    if (!report) { res.status(404).json({ success: false, error: 'Report not found' }); return; }
    if (report.status !== 'SUBMITTED' && report.status !== 'REVISION_REQUESTED') { res.status(400).json({ success: false, error: 'Report is not pending review' }); return; }

    // Upsert review
    const existingReview = await prisma.review.findUnique({ where: { reportId } });
    const review = existingReview
      ? await prisma.review.update({ where: { reportId }, data: { overallRating, feedback, decision, inlineComments: inlineComments || [], reviewedAt: new Date() } })
      : await prisma.review.create({ data: { reportId, mentorId, overallRating, feedback, decision, inlineComments: inlineComments || [] } });

    // Update report status
    await prisma.report.update({ where: { id: reportId }, data: { status: decision === 'APPROVED' ? 'APPROVED' : 'REVISION_REQUESTED' } });

    // Update member ratings
    if (memberRatings && memberRatings.length > 0) {
      for (const mr of memberRatings) {
        await prisma.memberContribution.update({ where: { id: mr.contributionId }, data: { individualRating: mr.rating, individualFeedback: mr.feedback || null } });
      }
    }

    // Create notification for group
    await prisma.notification.create({ data: { recipientType: 'GROUP', recipientId: report.groupId, type: decision === 'APPROVED' ? 'REVIEW_COMPLETED' : 'REVISION_REQUESTED', title: decision === 'APPROVED' ? 'Report Approved' : 'Revision Requested', body: `Week ${report.weekNumber} report has been ${decision === 'APPROVED' ? 'approved' : 'sent back for revision'}.`, link: `/group/reports/${reportId}` } });

    await createAuditLog({ actorType: 'MENTOR', actorId: mentorId, action: 'REVIEW_SUBMITTED', entityType: 'REPORT', entityId: reportId, metadata: { decision, overallRating } });

    res.json({ success: true, data: review });
  } catch (error) {
    console.error('Submit review error:', error);
    res.status(500).json({ success: false, error: 'Failed to submit review' });
  }
});

// Announcements
router.get('/announcements', async (_req: AuthRequest, res: Response) => {
  try {
    const announcements = await prisma.announcement.findMany({
      where: { OR: [{ audience: 'ALL' }, { audience: 'MENTORS' }] },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    res.json({ success: true, data: announcements });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get announcements' });
  }
});

// Notifications
router.get('/notifications', async (req: AuthRequest, res: Response) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { recipientType: 'MENTOR', recipientId: req.user!.sub },
      orderBy: { createdAt: 'desc' }, take: 50,
    });
    res.json({ success: true, data: notifications });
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

// Contact Admin
router.post('/help', validateBody(z.object({ message: z.string().min(5) })), async (req: AuthRequest, res: Response) => {
  try {
    const { message } = req.body;
    await createAuditLog({
      actorType: 'MENTOR', actorId: req.user!.sub, action: 'ADMIN_HELP_REQUESTED',
      entityType: 'MENTOR', entityId: req.user!.sub, metadata: { message }
    });
    res.json({ success: true, message: 'Message sent to admin' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to send message' });
  }
});

export default router;
