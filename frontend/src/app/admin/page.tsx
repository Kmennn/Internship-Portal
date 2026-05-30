'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, UserCog, FolderKanban, FileText, TrendingUp, AlertTriangle, Clock } from 'lucide-react';
import Link from 'next/link';

export default function AdminDashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: async () => { const res = await api.get('/admin/dashboard'); return res.data.data; },
  });

  if (isLoading) return <div className="flex justify-center py-20"><div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div>;

  const stats = [
    { label: 'Total Batches', value: data?.totalBatches ?? 0, icon: FolderKanban, color: 'text-indigo-600' },
    { label: 'Active Groups', value: data?.activeGroups ?? 0, icon: Users, color: 'text-green-600' },
    { label: 'Active Mentors', value: data?.activeMentors ?? 0, icon: UserCog, color: 'text-blue-600' },
    { label: 'Pending Reviews', value: data?.pendingReviews ?? 0, icon: FileText, color: 'text-amber-600', href: '/admin/reports?status=PENDING' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">Overview of your internship program</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <Card key={s.label} className="hover:border-gray-300 dark:hover:border-gray-600 transition-colors">
            <CardContent className="p-5">
              {s.href ? (
                <Link href={s.href} className="flex items-center justify-between cursor-pointer group">
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400 group-hover:text-amber-600 transition-colors">{s.label}</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-1">{s.value}</p>
                  </div>
                  <div className={`p-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 ${s.color}`}><s.icon className="h-5 w-5" /></div>
                </Link>
              ) : (
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{s.label}</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-1">{s.value}</p>
                  </div>
                  <div className={`p-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 ${s.color}`}><s.icon className="h-5 w-5" /></div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Recent Activity</CardTitle></CardHeader>
        <CardContent>
          {data?.recentActivity?.length === 0 && <p className="text-sm text-gray-400 py-4 text-center">No recent activity</p>}
          <div className="space-y-1">
            {data?.recentActivity?.map((item: { id: string; action: string; actorType: string; entityType: string; createdAt: string }) => (
              <div key={item.id} className="flex items-center justify-between py-2.5 border-b border-gray-100 dark:border-gray-800 last:border-0">
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {item.action === 'LOGIN' && (item as any).metadata?.name ? `${(item as any).metadata.name} (LOGIN)` : item.action.replace(/_/g, ' ')}
                  </p>
                  {item.action === 'ADMIN_HELP_REQUESTED' && (item as any).metadata?.message && (
                    <p className="text-sm text-indigo-700 dark:text-indigo-400 italic mt-1 bg-indigo-50 dark:bg-indigo-900/20 p-2 rounded-md">"{ (item as any).metadata.message }"</p>
                  )}
                  <p className="text-xs text-gray-500 mt-1">{item.actorType} → {item.entityType}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{item.actorType}</Badge>
                  <span className="text-xs text-gray-400 flex items-center gap-1"><Clock className="h-3 w-3" />{new Date(item.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
