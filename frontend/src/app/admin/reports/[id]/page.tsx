'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useState } from 'react';
import { toast } from 'sonner';
import Link from 'next/link';
import {
  ArrowLeft, User, Paperclip, Star, MessageSquare,
  CheckCircle, AlertTriangle, Shield,
} from 'lucide-react';

export default function AdminReportDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [showOverride, setShowOverride] = useState(false);
  const [overrideForm, setOverrideForm] = useState({ decision: 'APPROVED', feedback: '', overallRating: 7 });

  const { data: report, isLoading } = useQuery({
    queryKey: ['admin-report', id],
    queryFn: async () => { const r = await api.get(`/admin/reports/${id}`); return r.data.data; },
  });

  const overrideMutation = useMutation({
    mutationFn: async () => {
      await api.post(`/admin/reports/${id}/override`, overrideForm);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-report', id] });
      setShowOverride(false);
      toast.success('Report decision overridden!');
    },
    onError: (e: any) => toast.error(e.response?.data?.error || 'Failed'),
  });

  if (isLoading) return <div className="flex justify-center py-20"><div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div>;
  if (!report) return <p className="text-center py-20 text-gray-400">Report not found</p>;

  const content = report.content as any;
  const statusBadge: Record<string, 'default' | 'success' | 'warning' | 'destructive'> = {
    DRAFT: 'default', SUBMITTED: 'warning', APPROVED: 'success', REVISION_REQUESTED: 'destructive',
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              {report.group?.groupCode} — Week {report.weekNumber}
            </h1>
            <p className="text-sm text-gray-500">
              {report.group?.projectTitle} · {report.group?.batch?.name}
            </p>
          </div>
          <Badge variant={statusBadge[report.status]}>{report.status.replace(/_/g, ' ')}</Badge>
        </div>
        <Button variant="outline" onClick={() => setShowOverride(!showOverride)}>
          <Shield className="h-4 w-4 mr-2" />
          {showOverride ? 'Cancel' : 'Admin Override'}
        </Button>
      </div>

      {/* Admin Override Panel */}
      {showOverride && (
        <Card className="border-red-200 dark:border-red-800 bg-red-50/30 dark:bg-red-900/10">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2 text-red-700 dark:text-red-300">
              <Shield className="h-4 w-4" />Admin Override
            </CardTitle>
            <p className="text-xs text-red-500 mt-1">
              This will override any existing mentor review and notify the group.
            </p>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label>Decision</Label>
                <select
                  className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100"
                  value={overrideForm.decision}
                  onChange={(e) => setOverrideForm({ ...overrideForm, decision: e.target.value })}
                >
                  <option value="APPROVED">Approve</option>
                  <option value="REVISION_REQUESTED">Request Revision</option>
                </select>
              </div>
              <div>
                <Label>Overall Rating (1-10)</Label>
                <Input
                  type="number" min={1} max={10}
                  value={overrideForm.overallRating}
                  onChange={(e) => setOverrideForm({ ...overrideForm, overallRating: parseInt(e.target.value) || 1 })}
                />
              </div>
              <div>
                <Label>Admin Feedback *</Label>
                <textarea
                  className="flex w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm min-h-[80px] dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100"
                  value={overrideForm.feedback}
                  onChange={(e) => setOverrideForm({ ...overrideForm, feedback: e.target.value })}
                  placeholder="Explain the reason for this override..."
                />
              </div>
              <div className="flex gap-3">
                {overrideForm.decision === 'APPROVED' ? (
                  <Button variant="success" onClick={() => overrideMutation.mutate()}
                    isLoading={overrideMutation.isPending} disabled={overrideForm.feedback.length < 5}>
                    <CheckCircle className="h-4 w-4 mr-2" />Force Approve
                  </Button>
                ) : (
                  <Button variant="destructive" onClick={() => overrideMutation.mutate()}
                    isLoading={overrideMutation.isPending} disabled={overrideForm.feedback.length < 5}>
                    <AlertTriangle className="h-4 w-4 mr-2" />Force Revision
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Report Content */}
      <Card>
        <CardHeader><CardTitle className="text-base">Work Completed</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{content?.workCompleted}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Challenges</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{content?.challenges}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Planned Next Week</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{content?.plannedNextWeek}</p>
          <p className="text-sm text-gray-500 mt-2">Total hours: <span className="font-semibold">{content?.totalHours}</span></p>
        </CardContent>
      </Card>

      {/* Google Drive Link */}
      {report.driveLink && (
        <Card>
          <CardHeader><CardTitle className="text-base">Google Drive Link</CardTitle></CardHeader>
          <CardContent>
            <a href={report.driveLink.startsWith('http') ? report.driveLink : `https://${report.driveLink}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-indigo-600 hover:underline">
              <Paperclip className="h-4 w-4" /> Open External Document
            </a>
          </CardContent>
        </Card>
      )}

      {/* Member Contributions */}
      {report.memberContributions?.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Member Contributions</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-3">{report.memberContributions.map((mc: any) => (
              <div key={mc.id} className="p-3 rounded-lg border border-gray-100 dark:border-gray-800">
                <div className="flex items-center justify-between mb-1">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <User className="h-3.5 w-3.5 text-gray-400" />{mc.member?.name}
                  </span>
                  <span className="text-xs text-gray-500">{mc.hoursSpent}h</span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400">{mc.description}</p>
                {mc.individualRating && (
                  <div className="mt-2 flex items-center gap-2">
                    <Star className="h-3 w-3 text-amber-500" />
                    <span className="text-xs font-medium">{mc.individualRating}/10</span>
                    {mc.individualFeedback && <span className="text-xs text-gray-400">— {mc.individualFeedback}</span>}
                  </div>
                )}
              </div>
            ))}</div>
          </CardContent>
        </Card>
      )}

      {/* Existing Review */}
      {report.review && (
        <Card className="border-indigo-200 dark:border-indigo-800">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              {report.review.feedback?.startsWith('[ADMIN OVERRIDE]') ? 'Admin Override Review' : 'Mentor Review'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Badge variant={report.review.decision === 'APPROVED' ? 'success' : 'destructive'}>
                  {report.review.decision}
                </Badge>
                <span className="flex items-center gap-1 text-sm">
                  <Star className="h-3.5 w-3.5 text-amber-500" />{report.review.overallRating}/10
                </span>
                <span className="text-xs text-gray-400">
                  by {report.review.mentor?.name} · {new Date(report.review.reviewedAt).toLocaleString()}
                </span>
              </div>
              <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{report.review.feedback}</p>
              {(report.review.inlineComments as any[])?.filter((c: any) => c.comment).length > 0 && (
                <div className="mt-3 space-y-2">
                  {(report.review.inlineComments as any[]).filter((c: any) => c.comment).map((c: any, i: number) => (
                    <div key={i} className="p-2 rounded bg-gray-50 dark:bg-gray-800 text-sm">
                      <p className="text-xs font-medium text-gray-500 uppercase">{c.section.replace(/([A-Z])/g, ' $1').trim()}</p>
                      <p className="text-gray-700 dark:text-gray-300 mt-1">{c.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Navigation */}
      <div className="flex gap-2 text-sm">
        <Link href={`/admin/groups/${report.group?.id}`} className="text-indigo-600 hover:underline">← View Group</Link>
        {report.group?.mentor && (
          <Link href={`/admin/mentors/${report.group.mentor.id}`} className="text-indigo-600 hover:underline ml-4">View Mentor →</Link>
        )}
      </div>
    </div>
  );
}
