'use client';

import { useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ArrowLeft, User, Paperclip, Star, MessageSquare } from 'lucide-react';
import Link from 'next/link';

export default function GroupReportDetailPage() {
  const { id } = useParams();
  const { data: report, isLoading } = useQuery({ queryKey: ['group-report', id], queryFn: async () => { const r = await api.get(`/group/reports/${id}`); return r.data.data; } });

  if (isLoading) return <div className="flex justify-center py-20"><div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div>;
  if (!report) return <p className="text-center py-20 text-gray-400">Report not found</p>;

  const content = report.content as any;
  const statusBadge: Record<string, 'success' | 'warning' | 'destructive' | 'default'> = { APPROVED: 'success', SUBMITTED: 'warning', REVISION_REQUESTED: 'destructive', DRAFT: 'default' };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <div className="flex items-center gap-3"><Link href="/group/reports"><Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button></Link><div><h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Week {report.weekNumber} Report</h1><p className="text-sm text-gray-500">Submitted {report.submittedAt ? new Date(report.submittedAt).toLocaleString() : '—'}</p></div><Badge variant={statusBadge[report.status]}>{report.status.replace(/_/g, ' ')}</Badge></div>

      <Card><CardHeader><CardTitle className="text-base">Work Completed</CardTitle></CardHeader><CardContent><p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{content?.workCompleted}</p></CardContent></Card>
      <Card><CardHeader><CardTitle className="text-base">Challenges</CardTitle></CardHeader><CardContent><p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{content?.challenges}</p></CardContent></Card>
      <Card><CardHeader><CardTitle className="text-base">Planned Next Week</CardTitle></CardHeader><CardContent><p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{content?.plannedNextWeek}</p><p className="text-sm text-gray-500 mt-2">Total hours: <span className="font-semibold">{content?.totalHours}</span></p></CardContent></Card>

      {report.memberContributions?.length > 0 && (
        <Card><CardHeader><CardTitle className="text-base">Member Contributions</CardTitle></CardHeader><CardContent><div className="space-y-3">{report.memberContributions.map((mc: any) => (
          <div key={mc.id} className="p-3 rounded-lg border border-gray-100 dark:border-gray-800">
            <div className="flex items-center justify-between mb-1"><span className="flex items-center gap-2 text-sm font-medium"><User className="h-3.5 w-3.5 text-gray-400" />{mc.member?.name}</span><span className="text-xs text-gray-500">{mc.hoursSpent}h</span></div>
            <p className="text-sm text-gray-600 dark:text-gray-400">{mc.description}</p>
            {mc.individualRating && <div className="mt-2 flex items-center gap-2"><Star className="h-3 w-3 text-amber-500" /><span className="text-xs font-medium">{mc.individualRating}/10</span>{mc.individualFeedback && <span className="text-xs text-gray-400">— {mc.individualFeedback}</span>}</div>}
          </div>
        ))}</div></CardContent></Card>
      )}

      {report.driveLink && (
        <Card><CardHeader><CardTitle className="text-base">Google Drive Link</CardTitle></CardHeader><CardContent>
          <a href={report.driveLink.startsWith('http') ? report.driveLink : `https://${report.driveLink}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-indigo-600 hover:underline">
            <Paperclip className="h-4 w-4" /> Open External Document
          </a>
        </CardContent></Card>
      )}

      {report.review && (
        <Card className="border-indigo-200 dark:border-indigo-800"><CardHeader><CardTitle className="text-base flex items-center gap-2"><MessageSquare className="h-4 w-4" />Mentor Review</CardTitle></CardHeader><CardContent>
          <div className="space-y-3">
            <div className="flex items-center gap-3"><Badge variant={report.review.decision === 'APPROVED' ? 'success' : 'destructive'}>{report.review.decision}</Badge><span className="flex items-center gap-1 text-sm"><Star className="h-3.5 w-3.5 text-amber-500" />{report.review.overallRating}/10</span><span className="text-xs text-gray-400">by {report.review.mentor?.name}</span></div>
            <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{report.review.feedback}</p>
            {(report.review.inlineComments as any[])?.filter((c: any) => c.comment).length > 0 && (
              <div className="mt-3 space-y-2">{(report.review.inlineComments as any[]).filter((c: any) => c.comment).map((c: any, i: number) => (
                <div key={i} className="p-2 rounded bg-gray-50 dark:bg-gray-800 text-sm"><p className="text-xs font-medium text-gray-500 uppercase">{c.section.replace(/([A-Z])/g, ' $1').trim()}</p><p className="text-gray-700 dark:text-gray-300 mt-1">{c.comment}</p></div>
              ))}</div>
            )}
          </div>
        </CardContent></Card>
      )}
    </div>
  );
}
