import {
  AccountType,
  MentorStatus,
  BatchStatus,
  GroupStatus,
  ReportStatus,
  ReviewDecision,
  AnnouncementAudience,
  RecipientType,
  NotificationType,
  AuditActorType,
} from './enums';

// ── Admin ────────────────────────────────────────────
export interface Admin {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  lastLoginAt: string | null;
}

// ── Mentor ───────────────────────────────────────────
export interface Mentor {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  expertiseTags: string[];
  maxGroups: number;
  status: MentorStatus;
  mustChangePassword: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

// ── Batch ────────────────────────────────────────────
export interface Batch {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  totalWeeks: number;
  status: BatchStatus;
  config: Record<string, unknown>;
  createdAt: string;
  _count?: {
    groups: number;
  };
}

// ── Group ────────────────────────────────────────────
export interface Group {
  id: string;
  batchId: string;
  groupCode: string;
  username: string;
  projectTitle: string;
  projectDescription: string | null;
  mentorId: string | null;
  status: GroupStatus;
  mustChangePassword: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  mentor?: Pick<Mentor, 'id' | 'name' | 'email'> | null;
  batch?: Pick<Batch, 'id' | 'name'>;
  members?: GroupMember[];
  _count?: {
    reports: number;
    members: number;
  };
}

// ── Group Member ─────────────────────────────────────
export interface GroupMember {
  id: string;
  groupId: string;
  name: string;
  rollNumber: string;
  email: string;
  phone: string | null;
  orderIndex: number;
}

// ── Report Content (JSON structure) ──────────────────
export interface ReportContent {
  workCompleted: string;
  challenges: string;
  plannedNextWeek: string;
  totalHours: number;
}

// ── Report ───────────────────────────────────────────
export interface Report {
  id: string;
  groupId: string;
  weekNumber: number;
  content: ReportContent;
  status: ReportStatus;
  submittedAt: string | null;
  submittedFromIp: string | null;
  group?: Pick<Group, 'id' | 'groupCode' | 'projectTitle'> & {
    mentor?: Pick<Mentor, 'id' | 'name'> | null;
    batch?: Pick<Batch, 'id' | 'name'>;
  };
  attachments?: ReportAttachment[];
  memberContributions?: MemberContribution[];
  review?: Review | null;
}

// ── Report Attachment ────────────────────────────────
export interface ReportAttachment {
  id: string;
  reportId: string;
  fileName: string;
  fileUrl: string;
  fileSize: number;
  mimeType: string;
  uploadedAt: string;
}

// ── Member Contribution ──────────────────────────────
export interface MemberContribution {
  id: string;
  reportId: string;
  memberId: string;
  description: string;
  hoursSpent: number;
  individualRating: number | null;
  individualFeedback: string | null;
  member?: GroupMember;
}

// ── Review ───────────────────────────────────────────
export interface InlineComment {
  section: string;
  comment: string;
}

export interface Review {
  id: string;
  reportId: string;
  mentorId: string;
  overallRating: number;
  feedback: string;
  decision: ReviewDecision;
  inlineComments: InlineComment[];
  reviewedAt: string;
  mentor?: Pick<Mentor, 'id' | 'name'>;
}

// ── Announcement ─────────────────────────────────────
export interface Announcement {
  id: string;
  authorId: string;
  title: string;
  body: string;
  audience: AnnouncementAudience;
  batchId: string | null;
  createdAt: string;
}

// ── Notification ─────────────────────────────────────
export interface Notification {
  id: string;
  recipientType: RecipientType;
  recipientId: string;
  type: NotificationType;
  title: string;
  body: string;
  link: string | null;
  read: boolean;
  createdAt: string;
}

// ── Audit Log ────────────────────────────────────────
export interface AuditLog {
  id: string;
  actorType: AuditActorType;
  actorId: string;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, unknown> | null;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
}

// ── Session ──────────────────────────────────────────
export interface Session {
  id: string;
  accountType: AccountType;
  accountId: string;
  ip: string | null;
  userAgent: string | null;
  startedAt: string;
  lastActiveAt: string;
}
