'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Clock, FileText } from 'lucide-react';

export default function MentorReviewsPage() {
  const { data, isLoading } = useQuery({ queryKey: ['mentor-pending'], queryFn: async () => { const r = await api.get('/mentor/reviews/pending'); return r.data.data; } });

  return (
    <div className="space-y-6 animate-fade-in">
      <div><h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Pending Reviews</h1><p className="text-sm text-gray-500 mt-1">Reports waiting for your review</p></div>
      {isLoading ? <div className="flex justify-center py-10"><div className="h-6 w-6 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div> : data?.length === 0 ? <div className="text-center py-20"><FileText className="h-12 w-12 text-gray-300 mx-auto mb-3" /><p className="text-gray-400">No reports pending review. All caught up!</p></div> : (
        <div className="space-y-2">{data?.map((r: any) => (
          <Link key={r.id} href={`/mentor/reviews/${r.id}`} className="flex items-center justify-between p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors">
            <div><p className="font-medium text-gray-900 dark:text-gray-100">{r.group?.groupCode} — Week {r.weekNumber}</p><p className="text-sm text-gray-500">{r.group?.projectTitle}</p></div>
            <div className="flex items-center gap-2"><span className="text-xs text-gray-400 flex items-center gap-1"><Clock className="h-3 w-3" />{r.submittedAt ? new Date(r.submittedAt).toLocaleDateString() : ''}</span><Badge variant="warning">Review</Badge></div>
          </Link>
        ))}</div>
      )}
    </div>
  );
}
