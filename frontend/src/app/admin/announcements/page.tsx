'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useState } from 'react';
import { toast } from 'sonner';
import { Plus, Megaphone, Trash2, Edit } from 'lucide-react';

export default function AnnouncementsPage() {
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ title: '', body: '', audience: 'ALL', batchId: '' });

  const { data, isLoading } = useQuery({ queryKey: ['announcements'], queryFn: async () => { const r = await api.get('/admin/announcements'); return r.data.data; } });
  const { data: batches } = useQuery({ queryKey: ['batches'], queryFn: async () => { const r = await api.get('/admin/batches'); return r.data.data; } });

  const create = useMutation({
    mutationFn: async () => { await api.post('/admin/announcements', { ...form, batchId: form.audience === 'BATCH' ? form.batchId : undefined }); },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['announcements'] }); setShowCreate(false); setEditingId(null); setForm({ title: '', body: '', audience: 'ALL', batchId: '' }); toast.success('Announcement posted!'); },
    onError: (e: any) => toast.error(e.response?.data?.error || 'Failed'),
  });

  const update = useMutation({
    mutationFn: async () => { await api.put(`/admin/announcements/${editingId}`, { ...form, batchId: form.audience === 'BATCH' ? form.batchId : undefined }); },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['announcements'] }); setEditingId(null); setForm({ title: '', body: '', audience: 'ALL', batchId: '' }); toast.success('Announcement updated!'); },
    onError: (e: any) => toast.error(e.response?.data?.error || 'Failed'),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => { await api.delete(`/admin/announcements/${id}`); },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['announcements'] }); toast.success('Announcement deleted!'); },
    onError: (e: any) => toast.error(e.response?.data?.error || 'Failed'),
  });

  const audienceColors: Record<string, 'default' | 'success' | 'warning'> = { ALL: 'default', MENTORS: 'success', GROUPS: 'warning', BATCH: 'secondary' as any };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between"><div><h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Announcements</h1><p className="text-sm text-gray-500 mt-1">Broadcast messages to users</p></div><Button onClick={() => { setShowCreate(true); setEditingId(null); setForm({ title: '', body: '', audience: 'ALL', batchId: '' }); }}><Plus className="h-4 w-4 mr-2" />New Announcement</Button></div>

      {showCreate && (
        <Card><CardHeader><CardTitle className="text-base">Create Announcement</CardTitle></CardHeader><CardContent>
          <div className="space-y-4">
            <div><Label>Title *</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
            <div><Label>Body *</Label><textarea className="flex w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm min-h-[100px] dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></div>
            <div className="flex gap-4">
              <div><Label>Audience</Label><select className="flex h-10 rounded-md border border-gray-300 bg-white px-3 text-sm dark:bg-gray-800 dark:border-gray-600" value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}><option value="ALL">All</option><option value="MENTORS">Mentors Only</option><option value="GROUPS">Groups Only</option><option value="BATCH">Specific Batch</option></select></div>
              {form.audience === 'BATCH' && <div><Label>Batch</Label><select className="flex h-10 rounded-md border border-gray-300 bg-white px-3 text-sm dark:bg-gray-800 dark:border-gray-600" value={form.batchId} onChange={(e) => setForm({ ...form, batchId: e.target.value })}><option value="">Select batch</option>{batches?.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>}
            </div>
          </div>
          <div className="flex gap-2 mt-4"><Button onClick={() => create.mutate()} isLoading={create.isPending}>Post</Button><Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button></div>
        </CardContent></Card>
      )}

      {editingId && (
        <Card><CardHeader><CardTitle className="text-base">Edit Announcement</CardTitle></CardHeader><CardContent>
          <div className="space-y-4">
            <div><Label>Title *</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
            <div><Label>Body *</Label><textarea className="flex w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm min-h-[100px] dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></div>
            <div className="flex gap-4">
              <div><Label>Audience</Label><select className="flex h-10 rounded-md border border-gray-300 bg-white px-3 text-sm dark:bg-gray-800 dark:border-gray-600" value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}><option value="ALL">All</option><option value="MENTORS">Mentors Only</option><option value="GROUPS">Groups Only</option><option value="BATCH">Specific Batch</option></select></div>
              {form.audience === 'BATCH' && <div><Label>Batch</Label><select className="flex h-10 rounded-md border border-gray-300 bg-white px-3 text-sm dark:bg-gray-800 dark:border-gray-600" value={form.batchId} onChange={(e) => setForm({ ...form, batchId: e.target.value })}><option value="">Select batch</option>{batches?.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>}
            </div>
          </div>
          <div className="flex gap-2 mt-4"><Button onClick={() => update.mutate()} isLoading={update.isPending}>Update</Button><Button variant="outline" onClick={() => { setEditingId(null); setForm({ title: '', body: '', audience: 'ALL', batchId: '' }); }}>Cancel</Button></div>
        </CardContent></Card>
      )}

      {isLoading ? <div className="flex justify-center py-10"><div className="h-6 w-6 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div> : (
        <div className="space-y-3">
          {data?.map((a: any) => (
            <Card key={a.id}><CardContent className="p-5"><div className="flex items-start justify-between"><div className="flex items-start gap-3"><Megaphone className="h-5 w-5 text-indigo-500 mt-0.5 shrink-0" /><div><h3 className="font-semibold text-gray-900 dark:text-gray-100">{a.title}</h3><p className="text-sm text-gray-600 dark:text-gray-400 mt-1 whitespace-pre-wrap">{a.body}</p><p className="text-xs text-gray-400 mt-2">{new Date(a.createdAt).toLocaleString()}</p></div></div>
            <div className="flex flex-col items-end gap-2">
              <Badge variant={audienceColors[a.audience]}>{a.audience}</Badge>
              <div className="flex gap-1 mt-2">
                <Button variant="ghost" size="sm" onClick={() => { setEditingId(a.id); setShowCreate(false); setForm({ title: a.title, body: a.body, audience: a.audience, batchId: a.batchId || '' }); }}><Edit className="h-3 w-3 text-gray-500" /></Button>
                <Button variant="ghost" size="sm" onClick={() => { if(confirm('Are you sure?')) remove.mutate(a.id); }}><Trash2 className="h-3 w-3 text-red-500" /></Button>
              </div>
            </div>
            </div></CardContent></Card>
          ))}
          {data?.length === 0 && <p className="text-gray-400 text-center py-10">No announcements yet.</p>}
        </div>
      )}
    </div>
  );
}
