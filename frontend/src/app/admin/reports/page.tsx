'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import Link from 'next/link';
import { Clock, Eye, Star } from 'lucide-react';

export default function ReportsPage() {
  const [filters, setFilters] = useState({ status: '', mentorId: '', page: 1 });

  const { data, isLoading } = useQuery({
    queryKey: ['admin-reports', filters],
    queryFn: async () => { const r = await api.get('/admin/reports', { params: { ...filters, limit: 30 } }); return r.data.data; },
  });

  const { data: mentors } = useQuery({
    queryKey: ['mentors-list'],
    queryFn: async () => { const r = await api.get('/admin/mentors', { params: { limit: 50 } }); return r.data.data; },
  });

  const statusBadge: Record<string, 'default' | 'success' | 'warning' | 'destructive'> = {
    DRAFT: 'default', SUBMITTED: 'warning', APPROVED: 'success', REVISION_REQUESTED: 'destructive',
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Reports Overview</h1>
        <p className="text-sm text-gray-500 mt-1">View and manage all reports across batches</p>
      </div>

      <div className="flex gap-2 flex-wrap">
        <select
          className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100"
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
        >
          <option value="">All statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="SUBMITTED">Submitted</option>
          <option value="APPROVED">Approved</option>
          <option value="REVISION_REQUESTED">Revision Requested</option>
        </select>
        <select
          className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100"
          value={filters.mentorId}
          onChange={(e) => setFilters({ ...filters, mentorId: e.target.value, page: 1 })}
        >
          <option value="">All mentors</option>
          {mentors?.items?.map((m: any) => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-10"><div className="h-6 w-6 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-800 border-b">
                <th className="text-left px-4 py-3 font-medium text-gray-600">Group</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Week</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Batch</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Mentor</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Rating</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Submitted</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data?.items?.map((r: any) => (
                <tr key={r.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <td className="px-4 py-3">
                    <Link href={`/admin/groups/${r.group?.id}`} className="font-medium text-indigo-600 hover:underline">
                      {r.group?.groupCode}
                    </Link>
                  </td>
                  <td className="px-4 py-3">Week {r.weekNumber}</td>
                  <td className="px-4 py-3 text-gray-500">{r.group?.batch?.name}</td>
                  <td className="px-4 py-3">
                    {r.group?.mentor ? (
                      <Link href={`/admin/mentors/${r.group.mentor.id}`} className="text-gray-600 hover:text-indigo-600">
                        {r.group.mentor.name}
                      </Link>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={statusBadge[r.status]}>{r.status.replace(/_/g, ' ')}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    {r.review?.overallRating ? (
                      <span className="flex items-center gap-1 text-amber-600">
                        <Star className="h-3 w-3" />{r.review.overallRating}/10
                      </span>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-3 text-gray-400 text-xs flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {r.submittedAt ? new Date(r.submittedAt).toLocaleDateString() : '—'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/admin/reports/${r.id}`}>
                      <Button variant="ghost" size="sm"><Eye className="h-3 w-3 mr-1" />View</Button>
                    </Link>
                  </td>
                </tr>
              ))}
              {data?.items?.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-10 text-center text-gray-400">No reports found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {data?.totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button variant="outline" size="sm" disabled={filters.page <= 1}
            onClick={() => setFilters({ ...filters, page: filters.page - 1 })}>Previous</Button>
          <span className="text-sm text-gray-500 py-1">Page {filters.page} of {data.totalPages}</span>
          <Button variant="outline" size="sm" disabled={filters.page >= data.totalPages}
            onClick={() => setFilters({ ...filters, page: filters.page + 1 })}>Next</Button>
        </div>
      )}
    </div>
  );
}
