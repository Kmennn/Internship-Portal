'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, FileText, Clock, CheckCircle, Megaphone, LifeBuoy, Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import Link from 'next/link';

export default function MentorDashboardPage() {
  const { data: stats } = useQuery({ queryKey: ['mentor-dashboard'], queryFn: async () => { const r = await api.get('/mentor/dashboard'); return r.data.data; } });
  const { data: pending } = useQuery({ queryKey: ['mentor-pending'], queryFn: async () => { const r = await api.get('/mentor/reviews/pending'); return r.data.data; } });
  const { data: announcements } = useQuery({ queryKey: ['mentor-announcements'], queryFn: async () => { const r = await api.get('/mentor/announcements'); return r.data.data; } });
  const { data: notifications } = useQuery({ queryKey: ['mentor-notifications'], queryFn: async () => { const r = await api.get('/mentor/notifications'); return r.data.data; } });

  const [showHelp, setShowHelp] = useState(false);
  const [helpMessage, setHelpMessage] = useState('');

  const sendHelp = useMutation({
    mutationFn: async () => { await api.post('/mentor/help', { message: helpMessage }); },
    onSuccess: () => { setShowHelp(false); setHelpMessage(''); toast.success('Message sent to Admin!'); },
    onError: () => toast.error('Failed to send message'),
  });

  const kpis = [
    { label: 'Assigned Groups', value: stats?.assignedGroups ?? '—', icon: Users, color: 'text-indigo-600' },
    { label: 'Pending Reviews', value: stats?.pendingReviews ?? '—', icon: Clock, color: 'text-amber-600' },
    { label: 'Reviewed This Week', value: stats?.reviewedThisWeek ?? '—', icon: CheckCircle, color: 'text-green-600' },
    { label: 'Total Reviews', value: stats?.totalReviews ?? '—', icon: FileText, color: 'text-blue-600' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Dashboard</h1><p className="text-sm text-gray-500 mt-1">Welcome back!</p></div>
        <Button variant="outline" onClick={() => setShowHelp(true)}><LifeBuoy className="h-4 w-4 mr-2 text-indigo-500" /> Contact Admin</Button>
      </div>

      {showHelp && (
        <Card className="border-indigo-200 dark:border-indigo-800 shadow-md">
          <CardHeader className="pb-2"><CardTitle className="text-base flex items-center gap-2"><LifeBuoy className="h-4 w-4 text-indigo-500" /> Send Message to Admin</CardTitle></CardHeader>
          <CardContent>
            <textarea placeholder="How can we help? Or what issue needs admin attention?" className="flex w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm min-h-[80px] dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100 mb-3" value={helpMessage} onChange={(e) => setHelpMessage(e.target.value)} />
            <div className="flex gap-2 justify-end">
              <Button variant="ghost" size="sm" onClick={() => setShowHelp(false)}>Cancel</Button>
              <Button size="sm" onClick={() => sendHelp.mutate()} isLoading={sendHelp.isPending} disabled={!helpMessage.trim()}>Send</Button>
            </div>
          </CardContent>
        </Card>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((s) => (
          <Card key={s.label} className="hover:border-gray-300 transition-colors"><CardContent className="p-5"><div className="flex items-center justify-between"><div><p className="text-sm text-gray-500">{s.label}</p><p className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-1">{s.value}</p></div><div className={`p-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 ${s.color}`}><s.icon className="h-5 w-5" /></div></div></CardContent></Card>
        ))}
      </div>

      {pending && pending.length > 0 && (
        <Card><CardContent className="p-5"><h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">Pending Reviews</h3>
          <div className="space-y-2">{pending.map((r: any) => (
            <Link key={r.id} href={`/mentor/reviews/${r.id}`} className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors border border-gray-100 dark:border-gray-800">
              <div><p className="text-sm font-medium text-gray-900 dark:text-gray-100">{r.group?.groupCode} — Week {r.weekNumber}</p><p className="text-xs text-gray-500">{r.group?.projectTitle}</p></div>
              <Badge variant="warning">Needs Review</Badge>
            </Link>
          ))}</div>
        </CardContent></Card>
      )}

      {announcements && announcements.length > 0 && (
        <Card className="border-indigo-100 dark:border-indigo-900/50">
          <CardContent className="p-5">
            <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-indigo-500" /> Announcements
            </h3>
            <div className="space-y-3">
              {announcements.map((a: any) => (
                <div key={a.id} className="p-3 rounded-lg bg-indigo-50/50 dark:bg-indigo-900/10 border border-indigo-100/50 dark:border-indigo-800/30">
                  <div className="flex justify-between items-start mb-1">
                    <p className="text-sm font-semibold text-indigo-900 dark:text-indigo-200">{a.title}</p>
                    <span className="text-[10px] text-gray-500">{new Date(a.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="text-sm text-indigo-800/80 dark:text-indigo-300/80 whitespace-pre-wrap">{a.body}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
      {notifications && notifications.length > 0 && (
        <Card className="border-emerald-100 dark:border-emerald-900/50">
          <CardContent className="p-5">
            <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
              <Bell className="h-4 w-4 text-emerald-500" /> Notifications & Replies
            </h3>
            <div className="space-y-3">
              {notifications.map((n: any) => (
                <div key={n.id} className={`p-3 rounded-lg border ${n.read ? 'bg-gray-50/50 dark:bg-gray-900/10 border-gray-100 dark:border-gray-800' : 'bg-emerald-50/50 dark:bg-emerald-900/10 border-emerald-100/50 dark:border-emerald-800/30'}`}>
                  <div className="flex justify-between items-start mb-1">
                    <p className={`text-sm font-semibold ${n.read ? 'text-gray-700 dark:text-gray-300' : 'text-emerald-900 dark:text-emerald-200'}`}>{n.title}</p>
                    <span className="text-[10px] text-gray-500">{new Date(n.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className={`text-sm whitespace-pre-wrap ${n.read ? 'text-gray-600 dark:text-gray-400' : 'text-emerald-800/80 dark:text-emerald-300/80'}`}>{n.body}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

    </div>
  );
}
