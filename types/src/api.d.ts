export interface ApiResponse<T = unknown> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
}
export interface PaginationParams {
    page?: number;
    limit?: number;
    search?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
}
export interface PaginatedResponse<T> {
    items: T[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}
export interface AdminDashboardStats {
    totalBatches: number;
    activeBatches: number;
    totalMentors: number;
    activeMentors: number;
    totalGroups: number;
    activeGroups: number;
    pendingReviews: number;
    submissionRateThisWeek: number;
    recentActivity: ActivityItem[];
    missedDeadlineGroups: MissedDeadlineGroup[];
}
export interface ActivityItem {
    id: string;
    type: string;
    description: string;
    timestamp: string;
    actor: string;
}
export interface MissedDeadlineGroup {
    groupId: string;
    groupCode: string;
    batchName: string;
    lastSubmittedWeek: number;
    currentWeek: number;
}
export interface MentorDashboardStats {
    assignedGroups: number;
    pendingReviews: number;
    reviewedThisWeek: number;
    totalReviews: number;
}
export interface GroupDashboardStats {
    currentWeek: number;
    totalWeeks: number;
    submittedThisWeek: boolean;
    deadlineDate: string | null;
    daysUntilDeadline: number | null;
    lastReviewFeedback: string | null;
    lastReviewRating: number | null;
    cumulativeRating: number | null;
    totalReports: number;
    approvedReports: number;
}
export interface CreateMentorRequest {
    name: string;
    email: string;
    phone?: string;
    expertiseTags?: string[];
    maxGroups?: number;
}
export interface UpdateMentorRequest {
    name?: string;
    phone?: string;
    expertiseTags?: string[];
    maxGroups?: number;
    status?: 'ACTIVE' | 'DISABLED';
}
export interface CreateBatchRequest {
    name: string;
    startDate: string;
    endDate: string;
    totalWeeks: number;
    config?: Record<string, unknown>;
}
export interface UpdateBatchRequest {
    name?: string;
    startDate?: string;
    endDate?: string;
    totalWeeks?: number;
    status?: 'ACTIVE' | 'COMPLETED' | 'UPCOMING';
    config?: Record<string, unknown>;
}
export interface CreateGroupMemberInput {
    name: string;
    rollNumber: string;
    email: string;
    phone?: string;
}
export interface CreateGroupRequest {
    batchId: string;
    groupCode: string;
    projectTitle: string;
    projectDescription?: string;
    mentorId?: string;
    members: CreateGroupMemberInput[];
}
export interface UpdateGroupRequest {
    projectTitle?: string;
    projectDescription?: string;
    mentorId?: string;
    status?: 'ACTIVE' | 'DISABLED';
}
export interface SubmitReportRequest {
    weekNumber: number;
    content: {
        workCompleted: string;
        challenges: string;
        plannedNextWeek: string;
        totalHours: number;
    };
    memberContributions: {
        memberId: string;
        description: string;
        hoursSpent: number;
    }[];
}
export interface SaveDraftRequest {
    weekNumber: number;
    content: {
        workCompleted?: string;
        challenges?: string;
        plannedNextWeek?: string;
        totalHours?: number;
    };
    memberContributions?: {
        memberId: string;
        description: string;
        hoursSpent: number;
    }[];
}
export interface SubmitReviewRequest {
    overallRating: number;
    feedback: string;
    decision: 'APPROVED' | 'REVISION_REQUESTED';
    inlineComments?: {
        section: string;
        comment: string;
    }[];
    memberRatings?: {
        contributionId: string;
        rating: number;
        feedback?: string;
    }[];
}
export interface CreateAnnouncementRequest {
    title: string;
    body: string;
    audience: 'ALL' | 'MENTORS' | 'GROUPS' | 'BATCH';
    batchId?: string;
}
export interface ReassignMentorRequest {
    mentorId: string;
    reason: string;
}
//# sourceMappingURL=api.d.ts.map