'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { FileText, Star, Clock, ChevronRight } from 'lucide-react';

export default function GroupReportsPage() {
  const { data: reports, isLoading } = useQuery({ queryKey: ['group-reports'], queryFn: async () => { const r = await api.get('/group/reports'); return r.data.data; } });

  const statusBadge: Record<string, 'default' | 'success' | 'warning' | 'destructive'> = { DRAFT: 'secondary' as any, SUBMITTED: 'warning', APPROVED: 'success', REVISION_REQUESTED: 'destructive' };

  return (
    <div className="space-y-6 animate-fade-in">
      <div><h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Past Reports</h1><p className="text-sm text-gray-500 mt-1">View all submitted reports and reviews</p></div>
      {isLoading ? <div className="flex justify-center py-10"><div className="h-6 w-6 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div> : reports?.length === 0 ? <div className="text-center py-20"><FileText className="h-12 w-12 text-gray-300 mx-auto mb-3" /><p className="text-gray-400">No reports yet. Submit your first report!</p></div> : (
        <div className="space-y-2">{reports?.map((r: any) => (
          <Link key={r.id} href={`/group/reports/${r.id}`} className="flex items-center justify-between p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors">
            <div className="flex items-center gap-3"><FileText className="h-5 w-5 text-gray-400" /><div><p className="font-medium text-gray-900 dark:text-gray-100">Week {r.weekNumber}</p><p className="text-xs text-gray-500 flex items-center gap-1"><Clock className="h-3 w-3" />{r.submittedAt ? new Date(r.submittedAt).toLocaleDateString() : 'Draft'}</p></div></div>
            <div className="flex items-center gap-3">{r.review?.overallRating && <span className="flex items-center gap-1 text-sm text-amber-500"><Star className="h-3.5 w-3.5" />{r.review.overallRating}/10</span>}<Badge variant={statusBadge[r.status]}>{r.status.replace(/_/g, ' ')}</Badge><ChevronRight className="h-4 w-4 text-gray-400" /></div>
          </Link>
        ))}</div>
      )}
    </div>
  );
}
