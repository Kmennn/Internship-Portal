'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Bell, Check, CheckCheck } from 'lucide-react';

export default function GroupNotificationsPage() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['group-notifications'], queryFn: async () => { const r = await api.get('/group/notifications'); return r.data.data; } });

  const markRead = useMutation({ mutationFn: async (id: string) => { await api.post(`/group/notifications/${id}/read`); }, onSuccess: () => queryClient.invalidateQueries({ queryKey: ['group-notifications'] }) });
  const markAllRead = useMutation({ mutationFn: async () => { await api.post('/group/notifications/read-all'); }, onSuccess: () => queryClient.invalidateQueries({ queryKey: ['group-notifications'] }) });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Notifications</h1><p className="text-sm text-gray-500 mt-1">{data?.unreadCount || 0} unread</p></div>
        {data?.unreadCount > 0 && <Button variant="outline" size="sm" onClick={() => markAllRead.mutate()}><CheckCheck className="h-4 w-4 mr-1" />Mark all read</Button>}
      </div>
      {isLoading ? <div className="flex justify-center py-10"><div className="h-6 w-6 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div> : data?.notifications?.length === 0 ? <div className="text-center py-20"><Bell className="h-12 w-12 text-gray-300 mx-auto mb-3" /><p className="text-gray-400">No notifications yet.</p></div> : (
        <div className="space-y-2">{data?.notifications?.map((n: any) => (
          <div key={n.id} className={`flex items-start justify-between p-4 rounded-lg border transition-colors ${n.read ? 'border-gray-100 dark:border-gray-800' : 'border-indigo-200 dark:border-indigo-800 bg-indigo-50/50 dark:bg-indigo-900/10'}`}>
            <div><p className="text-sm font-medium text-gray-900 dark:text-gray-100">{n.title}</p><p className="text-sm text-gray-600 dark:text-gray-400 mt-0.5">{n.body}</p><p className="text-xs text-gray-400 mt-1">{new Date(n.createdAt).toLocaleString()}</p></div>
            {!n.read && <Button variant="ghost" size="sm" onClick={() => markRead.mutate(n.id)}><Check className="h-3 w-3" /></Button>}
          </div>
        ))}</div>
      )}
    </div>
  );
}
