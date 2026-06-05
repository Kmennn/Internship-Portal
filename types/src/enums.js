"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditActorType = exports.NotificationType = exports.RecipientType = exports.AnnouncementAudience = exports.ReviewDecision = exports.ReportStatus = exports.GroupStatus = exports.BatchStatus = exports.MentorStatus = exports.AccountType = void 0;
// Account types used across the system
var AccountType;
(function (AccountType) {
    AccountType["ADMIN"] = "ADMIN";
    AccountType["MENTOR"] = "MENTOR";
    AccountType["GROUP"] = "GROUP";
})(AccountType || (exports.AccountType = AccountType = {}));
// Mentor account status
var MentorStatus;
(function (MentorStatus) {
    MentorStatus["ACTIVE"] = "ACTIVE";
    MentorStatus["DISABLED"] = "DISABLED";
})(MentorStatus || (exports.MentorStatus = MentorStatus = {}));
// Batch lifecycle status
var BatchStatus;
(function (BatchStatus) {
    BatchStatus["UPCOMING"] = "UPCOMING";
    BatchStatus["ACTIVE"] = "ACTIVE";
    BatchStatus["COMPLETED"] = "COMPLETED";
})(BatchStatus || (exports.BatchStatus = BatchStatus = {}));
// Group account status
var GroupStatus;
(function (GroupStatus) {
    GroupStatus["ACTIVE"] = "ACTIVE";
    GroupStatus["DISABLED"] = "DISABLED";
})(GroupStatus || (exports.GroupStatus = GroupStatus = {}));
// Weekly report submission status
var ReportStatus;
(function (ReportStatus) {
    ReportStatus["DRAFT"] = "DRAFT";
    ReportStatus["SUBMITTED"] = "SUBMITTED";
    ReportStatus["APPROVED"] = "APPROVED";
    ReportStatus["REVISION_REQUESTED"] = "REVISION_REQUESTED";
})(ReportStatus || (exports.ReportStatus = ReportStatus = {}));
// Mentor review decision
var ReviewDecision;
(function (ReviewDecision) {
    ReviewDecision["APPROVED"] = "APPROVED";
    ReviewDecision["REVISION_REQUESTED"] = "REVISION_REQUESTED";
})(ReviewDecision || (exports.ReviewDecision = ReviewDecision = {}));
// Announcement audience scope
var AnnouncementAudience;
(function (AnnouncementAudience) {
    AnnouncementAudience["ALL"] = "ALL";
    AnnouncementAudience["MENTORS"] = "MENTORS";
    AnnouncementAudience["GROUPS"] = "GROUPS";
    AnnouncementAudience["BATCH"] = "BATCH";
})(AnnouncementAudience || (exports.AnnouncementAudience = AnnouncementAudience = {}));
// Notification recipient type
var RecipientType;
(function (RecipientType) {
    RecipientType["MENTOR"] = "MENTOR";
    RecipientType["GROUP"] = "GROUP";
})(RecipientType || (exports.RecipientType = RecipientType = {}));
// Notification types for categorization
var NotificationType;
(function (NotificationType) {
    NotificationType["ACCOUNT_CREATED"] = "ACCOUNT_CREATED";
    NotificationType["PASSWORD_RESET"] = "PASSWORD_RESET";
    NotificationType["REPORT_SUBMITTED"] = "REPORT_SUBMITTED";
    NotificationType["REVIEW_COMPLETED"] = "REVIEW_COMPLETED";
    NotificationType["REVISION_REQUESTED"] = "REVISION_REQUESTED";
    NotificationType["DEADLINE_REMINDER"] = "DEADLINE_REMINDER";
    NotificationType["ANNOUNCEMENT"] = "ANNOUNCEMENT";
    NotificationType["MENTOR_ASSIGNED"] = "MENTOR_ASSIGNED";
})(NotificationType || (exports.NotificationType = NotificationType = {}));
// Audit log actor types
var AuditActorType;
(function (AuditActorType) {
    AuditActorType["ADMIN"] = "ADMIN";
    AuditActorType["MENTOR"] = "MENTOR";
    AuditActorType["GROUP"] = "GROUP";
})(AuditActorType || (exports.AuditActorType = AuditActorType = {}));
//# sourceMappingURL=enums.js.map