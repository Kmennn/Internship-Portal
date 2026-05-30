'use client';

import { useState, useEffect } from 'react';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import Link from 'next/link';
import {
  ArrowLeft, Users, Star, FileText, RotateCcw, Shield,
  CheckCircle, Clock, Edit, Save,
} from 'lucide-react';

export default function AdminMentorDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ mentorCode: '', name: '', phone: '', domain: '', expertiseTags: '', maxGroups: 5, status: '' });

  const { data: mentor, isLoading } = useQuery({
    queryKey: ['admin-mentor', id],
    queryFn: async () => { const r = await api.get(`/admin/mentors/${id}`); return r.data.data; },
  });

  const { data: reviewsData } = useQuery({
    queryKey: ['admin-mentor-reviews', id],
    queryFn: async () => { const r = await api.get(`/admin/mentors/${id}/reviews`, { params: { limit: 50 } }); return r.data.data; },
  });

  useEffect(() => {
    if (mentor) {
      setForm({
        mentorCode: mentor.mentorCode || '',
        name: mentor.name || '',
        phone: mentor.phone || '',
        domain: mentor.domain || '',
        expertiseTags: mentor.expertiseTags?.join(', ') || '',
        maxGroups: mentor.maxGroups || 5,
        status: mentor.status || 'ACTIVE'
      });
    }
  }, [mentor]);

  const updateMentor = useMutation({
    mutationFn: async () => {
      await api.put(`/admin/mentors/${id}`, {
        ...form,
        expertiseTags: form.expertiseTags.split(',').map((t: string) => t.trim()).filter(Boolean),
        maxGroups: Number(form.maxGroups)
      });
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-mentor', id] }); setEditing(false); toast.success('Mentor updated!'); },
    onError: (e: any) => toast.error(e.response?.data?.error || 'Failed to update mentor'),
  });

  const resetPw = useMutation({
    mutationFn: async () => { const r = await api.post(`/admin/mentors/${id}/reset-password`); return r.data.data; },
    onSuccess: (d) => toast.success(`New password: ${d.tempPassword}`),
  });

  const toggleStatus = useMutation({
    mutationFn: async () => {
      await api.put(`/admin/mentors/${id}`, { status: mentor.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE' });
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-mentor', id] }); toast.success('Status updated'); },
  });

  if (isLoading) return <div className="flex justify-center py-20"><div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div>;
  if (!mentor) return <p className="text-center py-20 text-gray-400">Mentor not found</p>;

  const avgRating = reviewsData?.items?.length > 0
    ? (reviewsData.items.reduce((sum: number, r: any) => sum + r.overallRating, 0) / reviewsData.items.length).toFixed(1)
    : '—';

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.push('/admin/mentors')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="h-12 w-12 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
            <span className="text-indigo-700 dark:text-indigo-300 font-bold">{mentor.name.split(' ').map((n: string) => n[0]).join('')}</span>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{mentor.name} {mentor.mentorCode && <span className="text-lg text-gray-400 font-normal ml-2">#{mentor.mentorCode}</span>}</h1>
            <p className="text-sm text-gray-500">{mentor.email} · {mentor.phone || 'No phone'} · <span className="font-medium text-indigo-600 dark:text-indigo-400">{mentor.domain || 'No Domain'}</span></p>
          </div>
          <Badge variant={mentor.status === 'ACTIVE' ? 'success' : 'destructive'}>{mentor.status}</Badge>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setEditing(!editing)}>
            <Edit className="h-3 w-3 mr-1" />{editing ? 'Cancel' : 'Edit'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => resetPw.mutate()}>
            <RotateCcw className="h-3 w-3 mr-1" />Reset Password
          </Button>
          <Button variant={mentor.status === 'ACTIVE' ? 'destructive' : 'success'} size="sm" onClick={() => toggleStatus.mutate()}>
            <Shield className="h-3 w-3 mr-1" />{mentor.status === 'ACTIVE' ? 'Disable' : 'Enable'}
          </Button>
        </div>
      </div>

      {editing && (
        <Card className="border-indigo-200 dark:border-indigo-800">
          <CardHeader><CardTitle className="text-base">Edit Mentor Details</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><Label>Mentor ID *</Label><Input value={form.mentorCode} onChange={(e) => setForm({ ...form, mentorCode: e.target.value })} /></div>
              <div><Label>Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div><Label>Domain *</Label><Input value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} /></div>
              <div><Label>Max Groups *</Label><Input type="number" value={form.maxGroups} onChange={(e) => setForm({ ...form, maxGroups: parseInt(e.target.value) || 5 })} /></div>
              <div><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
              <div><Label>Status</Label>
                <select className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="ACTIVE">Active</option><option value="DISABLED">Disabled</option>
                </select>
              </div>
              <div className="md:col-span-2"><Label>Expertise Tags (comma-separated)</Label><Input value={form.expertiseTags} onChange={(e) => setForm({ ...form, expertiseTags: e.target.value })} /></div>
            </div>
            <Button className="mt-4" onClick={() => updateMentor.mutate()} isLoading={updateMentor.isPending}>
              <Save className="h-4 w-4 mr-2" />Save Changes
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        {[
          { label: 'Assigned Groups', value: mentor.groups?.length || 0, icon: Users, color: 'text-indigo-600' },
          { label: 'Total Reviews', value: reviewsData?.total || 0, icon: FileText, color: 'text-blue-600' },
          { label: 'Avg Rating Given', value: avgRating, icon: Star, color: 'text-amber-600' },
          { label: 'Max Groups', value: mentor.maxGroups, icon: CheckCircle, color: 'text-green-600' },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500">{s.label}</p>
                  <p className="text-xl font-bold text-gray-900 dark:text-gray-100 mt-0.5">{s.value}</p>
                </div>
                <s.icon className={`h-5 w-5 ${s.color}`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Expertise */}
      {mentor.expertiseTags?.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Expertise</CardTitle></CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {mentor.expertiseTags.map((tag: string) => (
                <Badge key={tag} variant="outline">{tag}</Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Assigned Groups */}
      <Card>
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><Users className="h-4 w-4" />Assigned Groups ({mentor.groups?.length})</CardTitle></CardHeader>
        <CardContent>
          {mentor.groups?.length === 0 ? (
            <p className="text-gray-400 text-center py-4">No groups assigned</p>
          ) : (
            <div className="space-y-2">
              {mentor.groups?.map((g: any) => (
                <Link key={g.id} href={`/admin/groups/${g.id}`}
                  className="flex items-center justify-between py-3 px-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 border border-gray-100 dark:border-gray-800 transition-colors">
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{g.groupCode}</p>
                    <p className="text-xs text-gray-500">{g.projectTitle} · {g.batch?.name}</p>
                  </div>
                  <Badge variant={g.status === 'ACTIVE' ? 'success' : 'destructive'}>{g.status}</Badge>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* All Reviews by This Mentor */}
      <Card>
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><Star className="h-4 w-4" />All Reviews ({reviewsData?.total || 0})</CardTitle></CardHeader>
        <CardContent>
          {!reviewsData?.items?.length ? (
            <p className="text-gray-400 text-center py-4">No reviews yet</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 text-gray-500 font-medium">Group</th>
                    <th className="text-left py-2 text-gray-500 font-medium">Week</th>
                    <th className="text-left py-2 text-gray-500 font-medium">Rating</th>
                    <th className="text-left py-2 text-gray-500 font-medium">Decision</th>
                    <th className="text-left py-2 text-gray-500 font-medium">Feedback</th>
                    <th className="text-left py-2 text-gray-500 font-medium">Date</th>
                    <th className="text-right py-2 text-gray-500 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {reviewsData.items.map((rev: any) => (
                    <tr key={rev.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                      <td className="py-2.5">
                        <Link href={`/admin/groups/${rev.report?.group?.id}`} className="font-medium text-indigo-600 hover:underline">
                          {rev.report?.group?.groupCode}
                        </Link>
                        <p className="text-xs text-gray-400">{rev.report?.group?.batch?.name}</p>
                      </td>
                      <td className="py-2.5">Week {rev.report?.weekNumber}</td>
                      <td className="py-2.5">
                        <span className="flex items-center gap-1 text-amber-600">
                          <Star className="h-3 w-3" />{rev.overallRating}/10
                        </span>
                      </td>
                      <td className="py-2.5">
                        <Badge variant={rev.decision === 'APPROVED' ? 'success' : 'destructive'}>
                          {rev.decision}
                        </Badge>
                      </td>
                      <td className="py-2.5 max-w-[200px] truncate text-gray-500 text-xs">{rev.feedback}</td>
                      <td className="py-2.5 text-xs text-gray-400 flex items-center gap-1">
                        <Clock className="h-3 w-3" />{new Date(rev.reviewedAt).toLocaleDateString()}
                      </td>
                      <td className="py-2.5 text-right">
                        <Link href={`/admin/reports/${rev.report?.id}`}>
                          <Button variant="ghost" size="sm">View</Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
