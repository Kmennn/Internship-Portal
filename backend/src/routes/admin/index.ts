import { Router, Response } from 'express';
import prisma from '../../lib/prisma';
import { hashPassword, generatePassword } from '../../lib/password';
import { createAuditLog } from '../../lib/audit';
import { authenticate, authorize, AuthRequest } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import multer from 'multer';
import { parse } from 'csv-parse/sync';
import fs from 'fs';
import path from 'path';
import {
  createMentorSchema, updateMentorSchema,
  createBatchSchema, updateBatchSchema,
  createGroupSchema, updateGroupSchema,
  reassignMentorSchema, createAnnouncementSchema,
  adminReviewOverrideSchema,
} from './schemas';
import { z } from 'zod';

const router = Router();
router.use(authenticate, authorize('ADMIN'));

const upload = multer({
  dest: 'uploads/temp/',
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext !== '.csv') {
      return cb(new Error('Only CSV files are allowed'));
    }
    cb(null, true);
  }
});

// ═══════════════════════════════════════════════════════
//  DASHBOARD
// ═══════════════════════════════════════════════════════

router.get('/dashboard', async (req: AuthRequest, res: Response) => {
  try {
    const [totalBatches, activeBatches, totalMentors, activeMentors, totalGroups, activeGroups, pendingReviews] = await Promise.all([
      prisma.batch.count(),
      prisma.batch.count({ where: { status: 'ACTIVE' } }),
      prisma.mentor.count(),
      prisma.mentor.count({ where: { status: 'ACTIVE' } }),
      prisma.group.count(),
      prisma.group.count({ where: { status: 'ACTIVE' } }),
      prisma.report.count({ where: { status: 'SUBMITTED' } }),
    ]);

    const recentActivity = await prisma.auditLog.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      select: { id: true, actorType: true, actorId: true, action: true, entityType: true, createdAt: true, metadata: true },
    });

    res.json({
      success: true,
      data: { totalBatches, activeBatches, totalMentors, activeMentors, totalGroups, activeGroups, pendingReviews, recentActivity },
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ success: false, error: 'Failed to load dashboard' });
  }
});

// ═══════════════════════════════════════════════════════
//  MENTORS
// ═══════════════════════════════════════════════════════

router.get('/mentors', async (req: AuthRequest, res: Response) => {
  try {
    const { search, status, page = '1', limit = '20' } = req.query as Record<string, string>;
    const where: Record<string, unknown> = {};
    if (search) where.OR = [{ name: { contains: search, mode: 'insensitive' } }, { email: { contains: search, mode: 'insensitive' } }];
    if (status) where.status = status;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [items, total] = await Promise.all([
      prisma.mentor.findMany({
        where, skip, take: parseInt(limit), orderBy: { createdAt: 'desc' },
        select: { id: true, name: true, email: true, phone: true, expertiseTags: true, maxGroups: true, status: true, mustChangePassword: true, createdAt: true, lastLoginAt: true, _count: { select: { groups: true, reviews: true } } },
      }),
      prisma.mentor.count({ where }),
    ]);

    res.json({ success: true, data: { items, total, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(total / parseInt(limit)) } });
  } catch (error) {
    console.error('List mentors error:', error);
    res.status(500).json({ success: false, error: 'Failed to list mentors' });
  }
});

router.get('/mentors/:id', async (req: AuthRequest, res: Response) => {
  try {
    const mentor = await prisma.mentor.findUnique({
      where: { id: req.params.id },
      include: { groups: { select: { id: true, groupCode: true, projectTitle: true, status: true, batch: { select: { id: true, name: true } } } }, reviews: { take: 5, orderBy: { reviewedAt: 'desc' }, select: { id: true, overallRating: true, decision: true, reviewedAt: true, report: { select: { weekNumber: true, group: { select: { groupCode: true } } } } } } },
    });
    if (!mentor) { res.status(404).json({ success: false, error: 'Mentor not found' }); return; }
    const { passwordHash, ...data } = mentor;
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get mentor' });
  }
});

router.post('/mentors', validateBody(createMentorSchema), async (req: AuthRequest, res: Response) => {
  try {
    const { mentorCode, name, email, phone, domain, expertiseTags, maxGroups } = req.body;
    const existing = await prisma.mentor.findUnique({ where: { email } });
    if (existing) { res.status(409).json({ success: false, error: 'Email already registered' }); return; }
    
    if (mentorCode) {
      const existingCode = await prisma.mentor.findUnique({ where: { mentorCode } });
      if (existingCode) { res.status(409).json({ success: false, error: 'Mentor ID already in use' }); return; }
    }

    const tempPassword = Math.random().toString(36).slice(-8);
    const passwordHash = await hashPassword(tempPassword);

    const mentor = await prisma.mentor.create({
      data: { mentorCode, name, email, phone, domain, expertiseTags, maxGroups, passwordHash, mustChangePassword: true }
    });

    await createAuditLog({ actorType: 'ADMIN', actorId: req.user!.sub, action: 'MENTOR_CREATED', entityType: 'MENTOR', entityId: mentor.id, ip: req.ip || undefined, userAgent: req.headers['user-agent'] || undefined });

    res.status(201).json({ success: true, data: { id: mentor.id, name: mentor.name, email: mentor.email, tempPassword }, message: 'Mentor created successfully' });
  } catch (error) {
    console.error('Create mentor error:', error);
    res.status(500).json({ success: false, error: 'Failed to create mentor' });
  }
});

router.put('/mentors/:id', validateBody(updateMentorSchema), async (req: AuthRequest, res: Response) => {
  try {
    const { mentorCode, name, phone, domain, expertiseTags, maxGroups, status } = req.body;
    
    if (mentorCode) {
      const existingCode = await prisma.mentor.findFirst({ where: { mentorCode, id: { not: req.params.id } } });
      if (existingCode) { res.status(409).json({ success: false, error: 'Mentor ID already in use' }); return; }
    }

    const mentor = await prisma.mentor.update({
      where: { id: req.params.id },
      data: { mentorCode, name, phone, domain, expertiseTags, maxGroups, status }
    });
    await createAuditLog({ actorType: 'ADMIN', actorId: req.user!.sub, action: 'MENTOR_UPDATED', entityType: 'MENTOR', entityId: mentor.id, metadata: req.body });
    const { passwordHash, ...data } = mentor;
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to update mentor' });
  }
});

router.post('/mentors/:id/reset-password', async (req: AuthRequest, res: Response) => {
  try {
    const tempPassword = generatePassword();
    const passwordHash = await hashPassword(tempPassword);
    await prisma.mentor.update({ where: { id: req.params.id }, data: { passwordHash, mustChangePassword: true } });
    await createAuditLog({ actorType: 'ADMIN', actorId: req.user!.sub, action: 'MENTOR_PASSWORD_RESET', entityType: 'MENTOR', entityId: req.params.id });
    res.json({ success: true, data: { tempPassword }, message: 'Password reset successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to reset password' });
  }
});

router.post('/mentors/import', upload.single('file'), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) { res.status(400).json({ success: false, error: 'No file uploaded' }); return; }
    
    const fileContent = fs.readFileSync(req.file.path, 'utf8');
    const records = parse(fileContent, { columns: true, skip_empty_lines: true }) as Record<string, string>[];
    
    let createdCount = 0;
    const errors = [];

    for (const record of records) {
      try {
        const { mentorCode, name, email, domain, phone, expertiseTags, maxGroups } = record;
        if (!mentorCode || !name || !email || !domain) {
          errors.push(`Missing required fields for ${email || 'unknown row'}`);
          continue;
        }

        const existing = await prisma.mentor.findFirst({
          where: { OR: [{ email }, { mentorCode }] }
        });

        if (existing) {
          errors.push(`Mentor ID or Email already exists for ${email}`);
          continue;
        }

        const tempPassword = Math.random().toString(36).slice(-8);
        const passwordHash = await hashPassword(tempPassword);
        
        const tags = expertiseTags ? expertiseTags.split(',').map((t: string) => t.trim()).filter(Boolean) : [];

        await prisma.mentor.create({
          data: {
            mentorCode,
            name,
            email,
            domain,
            phone: phone || null,
            passwordHash,
            expertiseTags: tags,
            maxGroups: maxGroups ? parseInt(maxGroups) : 5,
            mustChangePassword: true
          }
        });
        createdCount++;
      } catch (e: any) {
        errors.push(`Failed to import ${record.email}: ${e.message}`);
      }
    }
    
    fs.unlinkSync(req.file.path);
    await createAuditLog({ actorType: 'ADMIN', actorId: req.user!.sub, action: 'MENTORS_IMPORTED', entityType: 'MENTOR', metadata: { createdCount, errors } });
    
    res.json({ success: true, message: `Imported ${createdCount} mentors. ${errors.length > 0 ? 'Some errors occurred.' : ''}`, data: { createdCount, errors } });
  } catch (error) {
    console.error('Import mentors error:', error);
    res.status(500).json({ success: false, error: 'Failed to import mentors' });
  }
});

// ═══════════════════════════════════════════════════════
//  BATCHES
// ═══════════════════════════════════════════════════════

router.get('/batches', async (_req: AuthRequest, res: Response) => {
  try {
    const batches = await prisma.batch.findMany({ orderBy: { createdAt: 'desc' }, include: { _count: { select: { groups: true } } } });
    res.json({ success: true, data: batches });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to list batches' });
  }
});

router.get('/batches/:id', async (req: AuthRequest, res: Response) => {
  try {
    const batch = await prisma.batch.findUnique({ where: { id: req.params.id }, include: { groups: { include: { mentor: { select: { id: true, name: true } }, _count: { select: { members: true, reports: true } } } } } });
    if (!batch) { res.status(404).json({ success: false, error: 'Batch not found' }); return; }
    res.json({ success: true, data: batch });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get batch' });
  }
});

router.post('/batches', validateBody(createBatchSchema), async (req: AuthRequest, res: Response) => {
  try {
    const batch = await prisma.batch.create({ data: { ...req.body, startDate: new Date(req.body.startDate), endDate: new Date(req.body.endDate) } });
    await createAuditLog({ actorType: 'ADMIN', actorId: req.user!.sub, action: 'BATCH_CREATED', entityType: 'BATCH', entityId: batch.id });
    res.status(201).json({ success: true, data: batch });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to create batch' });
  }
});

router.put('/batches/:id', validateBody(updateBatchSchema), async (req: AuthRequest, res: Response) => {
  try {
    const data: Record<string, unknown> = { ...req.body };
    if (data.startDate) data.startDate = new Date(data.startDate as string);
    if (data.endDate) data.endDate = new Date(data.endDate as string);
    const batch = await prisma.batch.update({ where: { id: req.params.id }, data });
    await createAuditLog({ actorType: 'ADMIN', actorId: req.user!.sub, action: 'BATCH_UPDATED', entityType: 'BATCH', entityId: batch.id });
    res.json({ success: true, data: batch });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to update batch' });
  }
});

// ═══════════════════════════════════════════════════════
//  GROUPS
// ═══════════════════════════════════════════════════════

router.get('/groups', async (req: AuthRequest, res: Response) => {
  try {
    const { search, batchId, mentorId, status, page = '1', limit = '20' } = req.query as Record<string, string>;
    const where: Record<string, unknown> = {};
    if (search) where.OR = [{ groupCode: { contains: search, mode: 'insensitive' } }, { projectTitle: { contains: search, mode: 'insensitive' } }];
    if (batchId) where.batchId = batchId;
    if (mentorId) where.mentorId = mentorId;
    if (status) where.status = status;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [items, total] = await Promise.all([
      prisma.group.findMany({
        where, skip, take: parseInt(limit), orderBy: { createdAt: 'desc' },
        include: { batch: { select: { id: true, name: true } }, mentor: { select: { id: true, name: true } }, _count: { select: { members: true, reports: true } } },
      }),
      prisma.group.count({ where }),
    ]);
    res.json({ success: true, data: { items, total, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(total / parseInt(limit)) } });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to list groups' });
  }
});

router.get('/groups/:id', async (req: AuthRequest, res: Response) => {
  try {
    const group = await prisma.group.findUnique({
      where: { id: req.params.id },
      include: { batch: true, mentor: { select: { id: true, name: true, email: true } }, members: { orderBy: { orderIndex: 'asc' } }, reports: { orderBy: { weekNumber: 'desc' }, include: { review: { select: { id: true, overallRating: true, decision: true, reviewedAt: true } } } } },
    });
    if (!group) { res.status(404).json({ success: false, error: 'Group not found' }); return; }
    const { passwordHash, ...data } = group;
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get group' });
  }
});

router.post('/groups', validateBody(createGroupSchema), async (req: AuthRequest, res: Response) => {
  try {
    const { batchId, groupCode, projectTitle, projectDescription, domain, problemStatement, mentorId, members } = req.body;
    const existing = await prisma.group.findFirst({ where: { OR: [{ groupCode }, { username: groupCode.toLowerCase().replace(/[^a-z0-9]/g, '') }] } });
    if (existing) { res.status(409).json({ success: false, error: 'Group code already exists' }); return; }

    const username = groupCode.toLowerCase().replace(/[^a-z0-9]/g, '');
    const tempPassword = generatePassword();
    const passwordHash = await hashPassword(tempPassword);

    const group = await prisma.group.create({
      data: {
        batchId, groupCode, username, passwordHash, projectTitle, projectDescription, domain, problemStatement, mentorId, mustChangePassword: true,
        members: { create: members.map((m: { name: string; email: string; phone?: string }, i: number) => ({ ...m, orderIndex: i })) },
      },
      include: { members: true },
    });

    await createAuditLog({ actorType: 'ADMIN', actorId: req.user!.sub, action: 'GROUP_CREATED', entityType: 'GROUP', entityId: group.id });
    res.status(201).json({ success: true, data: { ...group, username, tempPassword }, message: 'Group created' });
  } catch (error) {
    console.error('Create group error:', error);
    res.status(500).json({ success: false, error: 'Failed to create group' });
  }
});

router.put('/groups/:id', validateBody(updateGroupSchema), async (req: AuthRequest, res: Response) => {
  try {
    const group = await prisma.group.update({ where: { id: req.params.id }, data: req.body });
    await createAuditLog({ actorType: 'ADMIN', actorId: req.user!.sub, action: 'GROUP_UPDATED', entityType: 'GROUP', entityId: group.id, metadata: req.body });
    const { passwordHash, ...data } = group;
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to update group' });
  }
});

router.post('/groups/:id/reset-password', async (req: AuthRequest, res: Response) => {
  try {
    const tempPassword = generatePassword();
    const passwordHash = await hashPassword(tempPassword);
    await prisma.group.update({ where: { id: req.params.id }, data: { passwordHash, mustChangePassword: true } });
    await createAuditLog({ actorType: 'ADMIN', actorId: req.user!.sub, action: 'GROUP_PASSWORD_RESET', entityType: 'GROUP', entityId: req.params.id });
    res.json({ success: true, data: { tempPassword } });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to reset password' });
  }
});

router.post('/groups/import', upload.single('file'), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) { res.status(400).json({ success: false, error: 'No file uploaded' }); return; }
    
    const batchId = req.body.batchId;
    if (!batchId) {
      fs.unlinkSync(req.file.path);
      res.status(400).json({ success: false, error: 'Target Batch ID is required' });
      return;
    }

    const fileContent = fs.readFileSync(req.file.path, 'utf8');
    const records = parse(fileContent, { columns: true, skip_empty_lines: true }) as Record<string, string>[];
    
    let createdCount = 0;
    const errors = [];

    for (const record of records) {
      try {
        const { groupCode, teamName, projectDescription, domain, problemStatement, mentorEmail } = record;
        const projectTitle = teamName || record.projectTitle; // Support old template if needed
        if (!groupCode || !projectTitle || !domain) {
          errors.push(`Missing required fields for ${groupCode || 'unknown row'}`);
          continue;
        }

        const username = groupCode.toLowerCase().replace(/[^a-z0-9]/g, '');
        const existing = await prisma.group.findFirst({ where: { OR: [{ groupCode }, { username }] } });
        if (existing) { errors.push(`Group code ${groupCode} already exists`); continue; }
        
        let mentorId = null;
        if (mentorEmail) {
          const mentor = await prisma.mentor.findUnique({ where: { email: mentorEmail } });
          if (mentor) mentorId = mentor.id;
        }

        const tempPassword = generatePassword();
        const passwordHash = await hashPassword(tempPassword);

        const members = [];
        for (let i = 1; i <= 5; i++) {
          const mName = record[`member${i}Name`];
          const mEmail = record[`member${i}Email`];
          if (mName && mEmail) {
            members.push({ name: mName, email: mEmail, orderIndex: i - 1 });
          }
        }

        if (members.length === 0) {
          errors.push(`At least one valid member (Name, Email) is required for ${groupCode}`);
          continue;
        }

        await prisma.group.create({
          data: { 
            batchId, groupCode, username, passwordHash, projectTitle, 
            projectDescription: projectDescription || null, 
            domain: domain || null, 
            problemStatement: problemStatement || null, 
            mentorId, 
            mustChangePassword: true,
            members: { create: members }
          }
        });
        createdCount++;
      } catch (e: any) {
        errors.push(`Failed to import ${record.groupCode}: ${e.message}`);
      }
    }
    
    fs.unlinkSync(req.file.path);
    await createAuditLog({ actorType: 'ADMIN', actorId: req.user!.sub, action: 'GROUPS_IMPORTED', entityType: 'GROUP', metadata: { createdCount, errors } });
    
    res.json({ success: true, message: `Imported ${createdCount} groups. ${errors.length > 0 ? 'Some errors occurred.' : ''}`, data: { createdCount, errors } });
  } catch (error) {
    console.error('Import groups error:', error);
    res.status(500).json({ success: false, error: 'Failed to import groups' });
  }
});

router.post('/groups/:id/reassign-mentor', validateBody(reassignMentorSchema), async (req: AuthRequest, res: Response) => {
  try {
    const { mentorId, reason } = req.body;
    const group = await prisma.group.update({ where: { id: req.params.id }, data: { mentorId } });
    await createAuditLog({ actorType: 'ADMIN', actorId: req.user!.sub, action: 'MENTOR_REASSIGNED', entityType: 'GROUP', entityId: group.id, metadata: { mentorId, reason } });
    res.json({ success: true, message: 'Mentor reassigned' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to reassign mentor' });
  }
});

// ═══════════════════════════════════════════════════════
//  REPORTS (Admin overview)
// ═══════════════════════════════════════════════════════

router.get('/reports', async (req: AuthRequest, res: Response) => {
  try {
    const { batchId, groupId, mentorId, status, weekNumber, page = '1', limit = '20' } = req.query as Record<string, string>;
    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (weekNumber) where.weekNumber = parseInt(weekNumber);
    if (groupId) where.groupId = groupId;
    if (batchId) where.group = { batchId };
    if (mentorId) where.group = { ...(where.group as object || {}), mentorId };

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [items, total] = await Promise.all([
      prisma.report.findMany({
        where, skip, take: parseInt(limit), orderBy: { submittedAt: 'desc' },
        include: { group: { select: { id: true, groupCode: true, projectTitle: true, batch: { select: { id: true, name: true } }, mentor: { select: { id: true, name: true } } } }, review: { select: { id: true, overallRating: true, decision: true } } },
      }),
      prisma.report.count({ where }),
    ]);
    res.json({ success: true, data: { items, total, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(total / parseInt(limit)) } });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to list reports' });
  }
});

router.get('/reports/:id', async (req: AuthRequest, res: Response) => {
  try {
    const report = await prisma.report.findUnique({
      where: { id: req.params.id },
      include: { group: { include: { batch: true, mentor: { select: { id: true, name: true } }, members: { orderBy: { orderIndex: 'asc' } } } }, memberContributions: { include: { member: true } }, review: { include: { mentor: { select: { id: true, name: true } } } } },
    });
    if (!report) { res.status(404).json({ success: false, error: 'Report not found' }); return; }
    res.json({ success: true, data: report });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get report' });
  }
});

// Admin override: approve/reject a report directly
router.post('/reports/:id/override', validateBody(adminReviewOverrideSchema), async (req: AuthRequest, res: Response) => {
  try {
    const { decision, feedback, overallRating } = req.body;
    const report = await prisma.report.findUnique({ where: { id: req.params.id }, include: { review: true, group: true } });
    if (!report) { res.status(404).json({ success: false, error: 'Report not found' }); return; }

    // Update report status
    await prisma.report.update({ where: { id: req.params.id }, data: { status: decision } });

    if (report.review) {
      // Update existing review
      await prisma.review.update({
        where: { id: report.review.id },
        data: { decision, feedback: `[ADMIN OVERRIDE] ${feedback}`, overallRating, reviewedAt: new Date() },
      });
    } else {
      // Create a new review from admin
      await prisma.review.create({
        data: { reportId: report.id, mentorId: report.group.mentorId || null, overallRating, feedback: `[ADMIN OVERRIDE] ${feedback}`, decision },
      });
    }

    await createAuditLog({
      actorType: 'ADMIN', actorId: req.user!.sub, action: 'REPORT_OVERRIDE',
      entityType: 'REPORT', entityId: report.id,
      metadata: { decision, overallRating, previousStatus: report.status },
    });

    await prisma.notification.create({
      data: {
        recipientType: 'GROUP', recipientId: report.groupId,
        title: `Report Week ${report.weekNumber} ${decision === 'APPROVED' ? 'Approved' : 'Revision Requested'} by Admin`,
        body: feedback,
        type: decision === 'APPROVED' ? 'REVIEW_COMPLETED' : 'REVISION_REQUESTED',
        link: `/group/reports`
      },
    });

    res.json({ success: true, message: `Report ${decision.toLowerCase()} by admin` });
  } catch (error) {
    console.error('Report override error:', error);
    res.status(500).json({ success: false, error: 'Failed to override report' });
  }
});

// Get all reviews by a specific mentor
router.get('/mentors/:id/reviews', async (req: AuthRequest, res: Response) => {
  try {
    const { page = '1', limit = '20' } = req.query as Record<string, string>;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [items, total] = await Promise.all([
      prisma.review.findMany({
        where: { mentorId: req.params.id },
        skip, take: parseInt(limit), orderBy: { reviewedAt: 'desc' },
        include: { report: { select: { id: true, weekNumber: true, status: true, submittedAt: true, group: { select: { id: true, groupCode: true, projectTitle: true, batch: { select: { name: true } } } } } } },
      }),
      prisma.review.count({ where: { mentorId: req.params.id } }),
    ]);
    res.json({ success: true, data: { items, total, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(total / parseInt(limit)) } });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get mentor reviews' });
  }
});

// Update group members (add/remove/edit)
router.put('/groups/:id/members', async (req: AuthRequest, res: Response) => {
  try {
    const { members } = req.body;
    if (!Array.isArray(members)) { res.status(400).json({ success: false, error: 'members array required' }); return; }

    // Delete existing members and recreate
    await prisma.groupMember.deleteMany({ where: { groupId: req.params.id } });
    await prisma.groupMember.createMany({
      data: members.map((m: { name: string; email: string; phone?: string }, i: number) => ({
        groupId: req.params.id, name: m.name, email: m.email, phone: m.phone || null, orderIndex: i,
      })),
    });

    await createAuditLog({ actorType: 'ADMIN', actorId: req.user!.sub, action: 'GROUP_MEMBERS_UPDATED', entityType: 'GROUP', entityId: req.params.id });

    const updated = await prisma.groupMember.findMany({ where: { groupId: req.params.id }, orderBy: { orderIndex: 'asc' } });
    res.json({ success: true, data: updated });
  } catch (error) {
    console.error('Update members error:', error);
    res.status(500).json({ success: false, error: 'Failed to update members' });
  }
});

// ═══════════════════════════════════════════════════════
//  ANNOUNCEMENTS
// ═══════════════════════════════════════════════════════

router.get('/announcements', async (_req: AuthRequest, res: Response) => {
  try {
    const announcements = await prisma.announcement.findMany({ orderBy: { createdAt: 'desc' }, include: { batch: { select: { id: true, name: true } } } });
    res.json({ success: true, data: announcements });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to list announcements' });
  }
});

router.post('/announcements', validateBody(createAnnouncementSchema), async (req: AuthRequest, res: Response) => {
  try {
    const announcement = await prisma.announcement.create({ data: { ...req.body, authorId: req.user!.sub } });
    await createAuditLog({ actorType: 'ADMIN', actorId: req.user!.sub, action: 'ANNOUNCEMENT_CREATED', entityType: 'ANNOUNCEMENT', entityId: announcement.id });
    res.status(201).json({ success: true, data: announcement });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to create announcement' });
  }
});

router.put('/announcements/:id', validateBody(createAnnouncementSchema), async (req: AuthRequest, res: Response) => {
  try {
    const announcement = await prisma.announcement.update({ where: { id: req.params.id }, data: { ...req.body, authorId: req.user!.sub } });
    await createAuditLog({ actorType: 'ADMIN', actorId: req.user!.sub, action: 'ANNOUNCEMENT_UPDATED', entityType: 'ANNOUNCEMENT', entityId: announcement.id });
    res.json({ success: true, data: announcement });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to update announcement' });
  }
});

router.delete('/announcements/:id', async (req: AuthRequest, res: Response) => {
  try {
    await prisma.announcement.delete({ where: { id: req.params.id } });
    await createAuditLog({ actorType: 'ADMIN', actorId: req.user!.sub, action: 'ANNOUNCEMENT_DELETED', entityType: 'ANNOUNCEMENT', entityId: req.params.id });
    res.json({ success: true, message: 'Announcement deleted' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to delete announcement' });
  }
});

// ═══════════════════════════════════════════════════════
//  AUDIT LOG
// ═══════════════════════════════════════════════════════

router.get('/audit-logs', async (req: AuthRequest, res: Response) => {
  try {
    const { search, actorType, action, startDate, endDate, page = '1', limit = '30' } = req.query as Record<string, string>;
    const where: Record<string, unknown> = {};
    if (actorType) where.actorType = actorType;
    if (action) where.action = { contains: action, mode: 'insensitive' };
    if (search) where.OR = [{ action: { contains: search, mode: 'insensitive' } }, { entityType: { contains: search, mode: 'insensitive' } }];
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) (where.createdAt as Record<string, unknown>).gte = new Date(startDate);
      if (endDate) (where.createdAt as Record<string, unknown>).lte = new Date(endDate);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({ where, skip, take: parseInt(limit), orderBy: { createdAt: 'desc' } }),
      prisma.auditLog.count({ where }),
    ]);
    res.json({ success: true, data: { items, total, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(total / parseInt(limit)) } });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to list audit logs' });
  }
});

// ═══════════════════════════════════════════════════════
//  SESSIONS
// ═══════════════════════════════════════════════════════

router.get('/sessions', async (req: AuthRequest, res: Response) => {
  try {
    const sessions = await prisma.session.findMany({ take: 50, orderBy: { startedAt: 'desc' } });
    res.json({ success: true, data: sessions });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to list sessions' });
  }
});

// ═══════════════════════════════════════════════════════
//  MESSAGES / HELP REQUESTS
// ═══════════════════════════════════════════════════════

router.get('/messages', async (req: AuthRequest, res: Response) => {
  try {
    const supportMessages = await prisma.supportMessage.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    
    const mentorIds = [...new Set(supportMessages.filter(m => m.senderType === 'MENTOR').map(m => m.senderId))];
    const groupIds = [...new Set(supportMessages.filter(m => m.senderType === 'GROUP').map(m => m.senderId))];
    
    const mentors = await prisma.mentor.findMany({ where: { id: { in: mentorIds } }, select: { id: true, name: true, email: true, mentorCode: true } });
    const groups = await prisma.group.findMany({ where: { id: { in: groupIds } }, select: { id: true, groupCode: true, projectTitle: true } });
    
    const mentorMap: Record<string, any> = mentors.reduce((acc, m) => ({ ...acc, [m.id]: m }), {});
    const groupMap: Record<string, any> = groups.reduce((acc, g) => ({ ...acc, [g.id]: g }), {});
    
    const messages = supportMessages.map(m => ({
      id: m.id,
      message: m.message,
      createdAt: m.createdAt,
      senderType: m.senderType,
      senderId: m.senderId,
      senderData: m.senderType === 'MENTOR' ? mentorMap[m.senderId] || null : groupMap[m.senderId] || null,
      read: m.read,
      reply: m.reply,
      repliedAt: m.repliedAt
    }));
    
    res.json({ success: true, data: messages });
  } catch (error) {
    console.error('Fetch messages error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch messages' });
  }
});

router.post('/messages/reply', validateBody(z.object({ recipientType: z.enum(['MENTOR', 'GROUP']), recipientId: z.string(), message: z.string() })), async (req: AuthRequest, res: Response) => {
  try {
    const { recipientType, recipientId, message } = req.body;
    
    // Find the latest unreplied message from this recipient to record the reply
    const latestMessage = await prisma.supportMessage.findFirst({
      where: {
        senderId: recipientId,
        senderType: recipientType,
        reply: null
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    if (latestMessage) {
      await prisma.supportMessage.update({
        where: { id: latestMessage.id },
        data: {
          reply: message,
          repliedAt: new Date(),
          read: true
        }
      });
    }

    await prisma.notification.create({
      data: {
        recipientType, recipientId,
        type: 'ADMIN_MESSAGE',
        title: 'Message from Admin',
        body: message,
      }
    });
    res.json({ success: true, message: 'Reply sent' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to send reply' });
  }
});

export default router;
