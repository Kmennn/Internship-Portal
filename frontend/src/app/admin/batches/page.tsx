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
import { Plus, Calendar, Users } from 'lucide-react';

export default function BatchesPage() {
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', startDate: '', endDate: '', totalWeeks: 12 });

  const { data: batches, isLoading } = useQuery({ queryKey: ['batches'], queryFn: async () => { const r = await api.get('/admin/batches'); return r.data.data; } });

  const createMutation = useMutation({
    mutationFn: async () => { await api.post('/admin/batches', form); },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['batches'] }); setShowCreate(false); setForm({ name: '', startDate: '', endDate: '', totalWeeks: 12 }); toast.success('Batch created!'); },
    onError: (e: any) => toast.error(e.response?.data?.error || 'Failed'),
  });

  const statusColors: Record<string, 'success' | 'default' | 'warning'> = { ACTIVE: 'success', UPCOMING: 'default', COMPLETED: 'warning' };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between"><div><h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Batches</h1><p className="text-sm text-gray-500 mt-1">Manage internship batches</p></div><Button onClick={() => setShowCreate(true)}><Plus className="h-4 w-4 mr-2" />New Batch</Button></div>

      {showCreate && (
        <Card><CardHeader><CardTitle className="text-base">Create New Batch</CardTitle></CardHeader><CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><Label>Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Summer Internship 2026" /></div>
            <div><Label>Total Weeks *</Label><Input type="number" value={form.totalWeeks} onChange={(e) => setForm({ ...form, totalWeeks: parseInt(e.target.value) || 12 })} /></div>
            <div><Label>Start Date *</Label><Input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></div>
            <div><Label>End Date *</Label><Input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></div>
          </div>
          <div className="flex gap-2 mt-4"><Button onClick={() => createMutation.mutate()} isLoading={createMutation.isPending}>Create</Button><Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button></div>
        </CardContent></Card>
      )}

      {isLoading ? <div className="flex justify-center py-10"><div className="h-6 w-6 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {batches?.map((b: any) => (
            <Card key={b.id} className="hover:border-gray-300 transition-colors">
              <CardContent className="p-5">
                <div className="flex items-start justify-between"><h3 className="font-semibold text-gray-900 dark:text-gray-100">{b.name}</h3><Badge variant={statusColors[b.status] || 'secondary'}>{b.status}</Badge></div>
                <div className="mt-3 space-y-2 text-sm text-gray-600 dark:text-gray-400">
                  <div className="flex items-center gap-2"><Calendar className="h-3.5 w-3.5" />{new Date(b.startDate).toLocaleDateString()} — {new Date(b.endDate).toLocaleDateString()}</div>
                  <div className="flex items-center gap-2"><Users className="h-3.5 w-3.5" />{b._count?.groups || 0} groups · {b.totalWeeks} weeks</div>
                </div>
              </CardContent>
            </Card>
          ))}
          {batches?.length === 0 && <p className="text-gray-400 col-span-full text-center py-10">No batches yet.</p>}
        </div>
      )}
    </div>
  );
}
