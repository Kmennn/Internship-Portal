'use client';

import { useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { ArrowLeft, User, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function MentorGroupDetailPage() {
  const { id } = useParams();
  const { data: group, isLoading } = useQuery({ queryKey: ['mentor-group', id], queryFn: async () => { const r = await api.get(`/mentor/groups/${id}`); return r.data.data; } });

  if (isLoading) return <div className="flex justify-center py-20"><div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div>;
  if (!group) return <p className="text-center py-20 text-gray-400">Group not found</p>;

  const statusBadge: Record<string, 'default' | 'success' | 'warning' | 'destructive'> = { DRAFT: 'secondary' as any, SUBMITTED: 'warning', APPROVED: 'success', REVISION_REQUESTED: 'destructive' };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-3"><Link href="/mentor/groups"><Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button></Link><div><h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{group.groupCode}</h1><p className="text-sm text-gray-500">{group.projectTitle}</p></div></div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card><CardHeader><CardTitle className="text-base">Members</CardTitle></CardHeader><CardContent>
          <div className="space-y-2">{group.members?.map((m: any) => (
            <div key={m.id} className="flex items-center gap-3 py-2 border-b border-gray-100 dark:border-gray-800 last:border-0"><User className="h-4 w-4 text-gray-400" /><div><p className="text-sm font-medium text-gray-900 dark:text-gray-100">{m.name}</p><p className="text-xs text-gray-500">{m.email}</p></div></div>
          ))}</div>
        </CardContent></Card>

        <Card><CardHeader><CardTitle className="text-base">Project Info</CardTitle></CardHeader><CardContent>
          <div className="space-y-2 text-sm"><p><span className="text-gray-500">Batch:</span> {group.batch?.name}</p><div className="flex items-center gap-2"><span className="text-gray-500">Status:</span> <Badge variant="success">{group.status}</Badge></div>{group.projectDescription && <p className="text-gray-600 dark:text-gray-400">{group.projectDescription}</p>}</div>
        </CardContent></Card>
      </div>

      <Card><CardHeader><CardTitle className="text-base">Weekly Reports</CardTitle></CardHeader><CardContent>
        {group.reports?.length === 0 && <p className="text-gray-400 text-center py-6">No reports submitted yet.</p>}
        <div className="space-y-2">{group.reports?.map((r: any) => (
          <Link key={r.id} href={`/mentor/reviews/${r.id}`} className="flex items-center justify-between py-3 px-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 border border-gray-100 dark:border-gray-800 transition-colors">
            <div className="flex items-center gap-3"><FileText className="h-4 w-4 text-gray-400" /><div><p className="text-sm font-medium">Week {r.weekNumber}</p><p className="text-xs text-gray-500">{r.submittedAt ? new Date(r.submittedAt).toLocaleDateString() : 'Not submitted'}</p></div></div>
            <div className="flex items-center gap-2"><Badge variant={statusBadge[r.status]}>{r.status.replace(/_/g, ' ')}</Badge>{r.review && <span className="text-sm font-medium text-indigo-600">{r.review.overallRating}/10</span>}</div>
          </Link>
        ))}</div>
      </CardContent></Card>
    </div>
  );
}
