'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, Star, FileText, UserCog, Megaphone, LifeBuoy, Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';

export default function GroupDashboardPage() {
  const { data, isLoading } = useQuery({ queryKey: ['group-dashboard'], queryFn: async () => { const r = await api.get('/group/dashboard'); return r.data.data; } });
  const { data: announcements } = useQuery({ queryKey: ['group-announcements'], queryFn: async () => { const r = await api.get('/group/announcements'); return r.data.data; } });
  const { data: notifData } = useQuery({ queryKey: ['group-notifications'], queryFn: async () => { const r = await api.get('/group/notifications'); return r.data.data; } });

  const [showHelp, setShowHelp] = useState(false);
  const [helpMessage, setHelpMessage] = useState('');

  const sendHelp = useMutation({
    mutationFn: async () => { await api.post('/group/help', { message: helpMessage }); },
    onSuccess: () => { setShowHelp(false); setHelpMessage(''); toast.success('Message sent to Admin!'); },
    onError: () => toast.error('Failed to send message'),
  });

  if (isLoading) return <div className="flex justify-center py-20"><div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div>;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Dashboard</h1><p className="text-sm text-gray-500 mt-1">Your group progress at a glance</p></div>
        <Button variant="outline" onClick={() => setShowHelp(true)}><LifeBuoy className="h-4 w-4 mr-2 text-indigo-500" /> Contact Admin</Button>
      </div>

      {showHelp && (
        <Card className="border-indigo-200 dark:border-indigo-800 shadow-md">
          <CardHeader className="pb-2"><CardTitle className="text-base flex items-center gap-2"><LifeBuoy className="h-4 w-4 text-indigo-500" /> Send Message to Admin</CardTitle></CardHeader>
          <CardContent>
            <textarea placeholder="Need to report an issue or ask admin a question?" className="flex w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm min-h-[80px] dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100 mb-3" value={helpMessage} onChange={(e) => setHelpMessage(e.target.value)} />
            <div className="flex gap-2 justify-end">
              <Button variant="ghost" size="sm" onClick={() => setShowHelp(false)}>Cancel</Button>
              <Button size="sm" onClick={() => sendHelp.mutate()} isLoading={sendHelp.isPending} disabled={!helpMessage.trim()}>Send</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Current Week', value: `Week ${data?.currentWeek || '—'} / ${data?.totalWeeks || '—'}`, icon: Calendar, color: 'text-indigo-600' },
          { label: 'This Week', value: data?.submittedThisWeek ? 'Submitted ✓' : 'Not submitted', icon: Clock, color: data?.submittedThisWeek ? 'text-green-600' : 'text-amber-600' },
          { label: 'Avg Rating', value: data?.cumulativeRating ? `${data.cumulativeRating.toFixed(1)}/10` : '—', icon: Star, color: 'text-yellow-600' },
          { label: 'Reports', value: `${data?.approvedReports || 0}/${data?.totalReports || 0}`, icon: FileText, color: 'text-blue-600' },
        ].map((s) => (
          <Card key={s.label} className="hover:border-gray-300 transition-colors"><CardContent className="p-5"><div className="flex items-center justify-between"><div><p className="text-sm text-gray-500">{s.label}</p><p className="text-xl font-bold text-gray-900 dark:text-gray-100 mt-1">{s.value}</p></div><div className={`p-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 ${s.color}`}><s.icon className="h-5 w-5" /></div></div></CardContent></Card>
        ))}
      </div>

      {data?.mentor && (
        <Card><CardContent className="p-5 flex items-center gap-3"><UserCog className="h-5 w-5 text-indigo-500" /><div><p className="text-sm font-medium text-gray-900 dark:text-gray-100">Mentor: {data.mentor.name}</p><p className="text-xs text-gray-500">{data.mentor.email}</p></div></CardContent></Card>
      )}

      {data?.lastReviewFeedback && (
        <Card><CardContent className="p-5"><h3 className="font-semibold text-sm text-gray-900 dark:text-gray-100 mb-2">Latest Review Feedback</h3><p className="text-sm text-gray-600 dark:text-gray-400">{data.lastReviewFeedback}</p>{data.lastReviewRating && <Badge variant="default" className="mt-2">{data.lastReviewRating}/10</Badge>}</CardContent></Card>
      )}

      {announcements && announcements.length > 0 && (
        <Card className="border-blue-100 dark:border-blue-900/50">
          <CardContent className="p-5">
            <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-blue-500" /> Announcements
            </h3>
            <div className="space-y-3">
              {announcements.map((a: any) => (
                <div key={a.id} className="p-3 rounded-lg bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100/50 dark:border-blue-800/30">
                  <div className="flex justify-between items-start mb-1">
                    <p className="text-sm font-semibold text-blue-900 dark:text-blue-200">{a.title}</p>
                    <span className="text-[10px] text-gray-500">{new Date(a.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="text-sm text-blue-800/80 dark:text-blue-300/80 whitespace-pre-wrap">{a.body}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
      {notifData?.notifications && notifData.notifications.length > 0 && (
        <Card className="border-emerald-100 dark:border-emerald-900/50">
          <CardContent className="p-5">
            <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
              <Bell className="h-4 w-4 text-emerald-500" /> Notifications & Replies
            </h3>
            <div className="space-y-3">
              {notifData.notifications.map((n: any) => (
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
