import { z } from 'zod';

export const createMentorSchema = z.object({
  mentorCode: z.string().min(1, 'Mentor ID required'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Valid email required'),
  phone: z.string().optional(),
  domain: z.string().min(1, 'Domain required'),
  expertiseTags: z.array(z.string()).optional().default([]),
  maxGroups: z.number().int().min(1).max(20).default(5),
});

export const updateMentorSchema = z.object({
  mentorCode: z.string().min(1).optional(),
  name: z.string().min(2).optional(),
  phone: z.string().optional(),
  domain: z.string().min(1).optional(),
  expertiseTags: z.array(z.string()).optional(),
  maxGroups: z.number().int().min(1).max(20).optional(),
  status: z.enum(['ACTIVE', 'DISABLED']).optional(),
});

export const createBatchSchema = z.object({
  name: z.string().min(2, 'Batch name required'),
  startDate: z.string().min(1, 'Start date required'),
  endDate: z.string().min(1, 'End date required'),
  totalWeeks: z.number().int().min(1).max(52),
  config: z.record(z.unknown()).optional().default({}),
});

export const updateBatchSchema = z.object({
  name: z.string().min(2).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  totalWeeks: z.number().int().min(1).max(52).optional(),
  status: z.enum(['UPCOMING', 'ACTIVE', 'COMPLETED']).optional(),
  config: z.record(z.unknown()).optional(),
});

export const createGroupSchema = z.object({
  batchId: z.string().uuid(),
  groupCode: z.string().min(2, 'Group code required'),
  projectTitle: z.string().min(2, 'Team name required'),
  projectDescription: z.string().optional(),
  domain: z.string().min(1, 'Domain required'),
  problemStatement: z.string().optional(),
  mentorId: z.string().uuid().optional(),
  members: z.array(z.object({
    name: z.string().min(1, 'Member name required'),
    email: z.string().email('Valid email required'),
    phone: z.string().optional(),
  })).min(1, 'At least one member required').max(5, 'Maximum of 5 members allowed'),
});

export const updateGroupSchema = z.object({
  projectTitle: z.string().min(2).optional(),
  projectDescription: z.string().optional(),
  domain: z.string().optional(),
  problemStatement: z.string().optional(),
  mentorId: z.string().uuid().nullable().optional(),
  status: z.enum(['ACTIVE', 'DISABLED']).optional(),
});

export const reassignMentorSchema = z.object({
  mentorId: z.string().uuid(),
  reason: z.string().min(5, 'Reason required'),
});

export const adminReviewOverrideSchema = z.object({
  decision: z.enum(['APPROVED', 'REVISION_REQUESTED']),
  feedback: z.string().min(5, 'Feedback required'),
  overallRating: z.number().int().min(1).max(10),
});

export const createAnnouncementSchema = z.object({
  title: z.string().min(2),
  body: z.string().min(5),
  audience: z.enum(['ALL', 'MENTORS', 'GROUPS', 'BATCH']),
  batchId: z.string().uuid().optional(),
});
