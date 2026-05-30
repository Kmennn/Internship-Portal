'use client';

import { useQuery, useMutation } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useState } from 'react';
import { toast } from 'sonner';
import { ArrowLeft, CheckCircle, AlertTriangle, User, Paperclip } from 'lucide-react';
import Link from 'next/link';

export default function ReviewReportPage() {
  const { id } = useParams();
  const router = useRouter();
  const [overallRating, setOverallRating] = useState(7);
  const [feedback, setFeedback] = useState('');
  const [inlineComments, setInlineComments] = useState([{ section: 'workCompleted', comment: '' }, { section: 'challenges', comment: '' }, { section: 'plannedNextWeek', comment: '' }]);
  const [memberRatings, setMemberRatings] = useState<{ contributionId: string; rating: number; feedback: string }[]>([]);

  const { data: report, isLoading } = useQuery({
    queryKey: ['mentor-report', id],
    queryFn: async () => { const r = await api.get(`/mentor/reports/${id}`); return r.data.data; },
    enabled: !!id,
  });

  // Initialize member ratings when report loads
  const initMemberRatings = () => {
    if (report?.memberContributions && memberRatings.length === 0) {
      setMemberRatings(report.memberContributions.map((mc: any) => ({ contributionId: mc.id, rating: mc.individualRating || 7, feedback: mc.individualFeedback || '' })));
    }
  };
  if (report && memberRatings.length === 0) initMemberRatings();

  const reviewMutation = useMutation({
    mutationFn: async (decision: string) => {
      await api.post(`/mentor/reports/${id}/review`, {
        overallRating, feedback, decision,
        inlineComments: inlineComments.filter((c) => c.comment.trim()),
        memberRatings: memberRatings.filter((mr) => mr.rating > 0),
      });
    },
    onSuccess: () => { toast.success('Review submitted!'); router.push('/mentor'); },
    onError: (e: any) => {
      const details = e.response?.data?.details;
      if (details && details.length > 0) {
        toast.error(`Validation failed: ${details[0].field} - ${details[0].message}`);
      } else {
        toast.error(e.response?.data?.error || 'Failed');
      }
    },
  });

  if (isLoading) return <div className="flex justify-center py-20"><div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div>;
  if (!report) return <p className="text-center py-20 text-gray-400">Report not found</p>;

  const content = report.content as any;
  const canReview = report.status === 'SUBMITTED' || report.status === 'REVISION_REQUESTED';

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <div className="flex items-center gap-3"><Link href="/mentor"><Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button></Link><div><h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{report.group?.groupCode} — Week {report.weekNumber}</h1><p className="text-sm text-gray-500">{report.group?.batch?.name}</p></div><Badge variant={report.status === 'APPROVED' ? 'success' : report.status === 'SUBMITTED' ? 'warning' : 'destructive'}>{report.status.replace(/_/g, ' ')}</Badge></div>

      {/* Report Content */}
      <Card><CardHeader><CardTitle className="text-base">Work Completed</CardTitle></CardHeader><CardContent><p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{content?.workCompleted}</p>{canReview && <div className="mt-3"><Input placeholder="Add comment on work completed..." value={inlineComments[0]?.comment || ''} onChange={(e) => { const c = [...inlineComments]; c[0] = { ...c[0], comment: e.target.value }; setInlineComments(c); }} /></div>}</CardContent></Card>

      <Card><CardHeader><CardTitle className="text-base">Challenges</CardTitle></CardHeader><CardContent><p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{content?.challenges}</p>{canReview && <div className="mt-3"><Input placeholder="Add comment on challenges..." value={inlineComments[1]?.comment || ''} onChange={(e) => { const c = [...inlineComments]; c[1] = { ...c[1], comment: e.target.value }; setInlineComments(c); }} /></div>}</CardContent></Card>

      <Card><CardHeader><CardTitle className="text-base">Planned Next Week</CardTitle></CardHeader><CardContent><p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{content?.plannedNextWeek}</p><p className="text-sm text-gray-500 mt-2">Total hours: <span className="font-semibold">{content?.totalHours}</span></p>{canReview && <div className="mt-3"><Input placeholder="Add comment on plans..." value={inlineComments[2]?.comment || ''} onChange={(e) => { const c = [...inlineComments]; c[2] = { ...c[2], comment: e.target.value }; setInlineComments(c); }} /></div>}</CardContent></Card>

      {/* Drive Link */}
      {report.driveLink && (
        <Card><CardHeader><CardTitle className="text-base">Google Drive Link</CardTitle></CardHeader><CardContent>
          <a href={report.driveLink.startsWith('http') ? report.driveLink : `https://${report.driveLink}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-indigo-600 hover:underline">
            <Paperclip className="h-4 w-4" /> Open External Document
          </a>
        </CardContent></Card>
      )}

      {/* Member Contributions */}
      <Card><CardHeader><CardTitle className="text-base">Member Contributions</CardTitle></CardHeader><CardContent>
        <div className="space-y-4">{report.memberContributions?.map((mc: any, i: number) => (
          <div key={mc.id} className="p-3 rounded-lg border border-gray-100 dark:border-gray-800">
            <div className="flex items-center gap-2 mb-2"><User className="h-4 w-4 text-gray-400" /><span className="font-medium text-sm">{mc.member?.name}</span><span className="text-xs text-gray-500">{mc.hoursSpent}h</span></div>
            <p className="text-sm text-gray-600 dark:text-gray-400">{mc.description}</p>
            {canReview && memberRatings[i] && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div><Label className="text-xs">Rating (1-10)</Label><Input type="number" min={1} max={10} value={memberRatings[i].rating} onChange={(e) => { const mr = [...memberRatings]; mr[i] = { ...mr[i], rating: parseInt(e.target.value) || 1 }; setMemberRatings(mr); }} /></div>
                <div><Label className="text-xs">Feedback</Label><Input value={memberRatings[i].feedback} onChange={(e) => { const mr = [...memberRatings]; mr[i] = { ...mr[i], feedback: e.target.value }; setMemberRatings(mr); }} placeholder="Individual feedback..." /></div>
              </div>
            )}
          </div>
        ))}</div>
      </CardContent></Card>

      {/* Existing Review */}
      {report.review && (
        <Card className="border-green-200 dark:border-green-800"><CardHeader><CardTitle className="text-base text-green-700 dark:text-green-300">Previous Review</CardTitle></CardHeader><CardContent>
          <p className="text-sm"><span className="font-medium">Rating:</span> {report.review.overallRating}/10</p>
          <p className="text-sm mt-1"><span className="font-medium">Decision:</span> <Badge variant={report.review.decision === 'APPROVED' ? 'success' : 'destructive'}>{report.review.decision}</Badge></p>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">{report.review.feedback}</p>
        </CardContent></Card>
      )}

      {/* Review Form */}
      {canReview && (
        <Card className="border-indigo-200 dark:border-indigo-800"><CardHeader><CardTitle className="text-base">Submit Review</CardTitle></CardHeader><CardContent>
          <div className="space-y-4">
            <div><Label>Overall Rating (1-10)</Label><Input type="number" min={1} max={10} value={overallRating} onChange={(e) => setOverallRating(parseInt(e.target.value) || 1)} /></div>
            <div><Label>Overall Feedback *</Label><textarea className="flex w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm min-h-[100px] dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Provide detailed feedback for the group (min 5 characters)..." /></div>
            <div className="flex gap-3">
              <Button variant="success" onClick={() => reviewMutation.mutate('APPROVED')} isLoading={reviewMutation.isPending} disabled={feedback.trim().length < 5}><CheckCircle className="h-4 w-4 mr-2" />Approve</Button>
              <Button variant="destructive" onClick={() => reviewMutation.mutate('REVISION_REQUESTED')} isLoading={reviewMutation.isPending} disabled={feedback.trim().length < 5}><AlertTriangle className="h-4 w-4 mr-2" />Request Revision</Button>
            </div>
          </div>
        </CardContent></Card>
      )}
    </div>
  );
}
