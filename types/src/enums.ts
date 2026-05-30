// Account types used across the system
export enum AccountType {
  ADMIN = 'ADMIN',
  MENTOR = 'MENTOR',
  GROUP = 'GROUP',
}

// Mentor account status
export enum MentorStatus {
  ACTIVE = 'ACTIVE',
  DISABLED = 'DISABLED',
}

// Batch lifecycle status
export enum BatchStatus {
  UPCOMING = 'UPCOMING',
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
}

// Group account status
export enum GroupStatus {
  ACTIVE = 'ACTIVE',
  DISABLED = 'DISABLED',
}

// Weekly report submission status
export enum ReportStatus {
  DRAFT = 'DRAFT',
  SUBMITTED = 'SUBMITTED',
  APPROVED = 'APPROVED',
  REVISION_REQUESTED = 'REVISION_REQUESTED',
}

// Mentor review decision
export enum ReviewDecision {
  APPROVED = 'APPROVED',
  REVISION_REQUESTED = 'REVISION_REQUESTED',
}

// Announcement audience scope
export enum AnnouncementAudience {
  ALL = 'ALL',
  MENTORS = 'MENTORS',
  GROUPS = 'GROUPS',
  BATCH = 'BATCH',
}

// Notification recipient type
export enum RecipientType {
  MENTOR = 'MENTOR',
  GROUP = 'GROUP',
}

// Notification types for categorization
export enum NotificationType {
  ACCOUNT_CREATED = 'ACCOUNT_CREATED',
  PASSWORD_RESET = 'PASSWORD_RESET',
  REPORT_SUBMITTED = 'REPORT_SUBMITTED',
  REVIEW_COMPLETED = 'REVIEW_COMPLETED',
  REVISION_REQUESTED = 'REVISION_REQUESTED',
  DEADLINE_REMINDER = 'DEADLINE_REMINDER',
  ANNOUNCEMENT = 'ANNOUNCEMENT',
  MENTOR_ASSIGNED = 'MENTOR_ASSIGNED',
}

// Audit log actor types
export enum AuditActorType {
  ADMIN = 'ADMIN',
  MENTOR = 'MENTOR',
  GROUP = 'GROUP',
}
