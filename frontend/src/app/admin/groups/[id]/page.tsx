'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import Link from 'next/link';
import {
  ArrowLeft, Edit, Save, X, User, Plus, RotateCcw, FileText,
  Star, Calendar, Shield, UserCog,
} from 'lucide-react';

export default function AdminGroupDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [editingMembers, setEditingMembers] = useState(false);
  const [showReassign, setShowReassign] = useState(false);
  const [form, setForm] = useState({ projectTitle: '', projectDescription: '', domain: '', problemStatement: '', status: '' });
  const [members, setMembers] = useState<{ name: string; email: string; phone: string }[]>([]);
  const [reassign, setReassign] = useState({ mentorId: '', reason: '' });

  const { data: group, isLoading } = useQuery({
    queryKey: ['admin-group', id],
    queryFn: async () => { const r = await api.get(`/admin/groups/${id}`); return r.data.data; },
  });

  const { data: mentors } = useQuery({
    queryKey: ['mentors-list'],
    queryFn: async () => { const r = await api.get('/admin/mentors', { params: { status: 'ACTIVE', limit: 50 } }); return r.data.data; },
  });

  // Init edit form when group loads
  useEffect(() => {
    if (group) {
      setForm({ projectTitle: group.projectTitle, projectDescription: group.projectDescription || '', domain: group.domain || '', problemStatement: group.problemStatement || '', status: group.status });
      setMembers(group.members?.map((m: any) => ({ name: m.name, email: m.email, phone: m.phone || '' })) || []);
    }
  }, [group]);

  const updateGroup = useMutation({
    mutationFn: async () => { await api.put(`/admin/groups/${id}`, form); },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-group', id] }); setEditing(false); toast.success('Group updated!'); },
    onError: (e: any) => toast.error(e.response?.data?.error || 'Failed'),
  });

  const updateMembers = useMutation({
    mutationFn: async () => { await api.put(`/admin/groups/${id}/members`, { members }); },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-group', id] }); setEditingMembers(false); toast.success('Members updated!'); },
    onError: (e: any) => toast.error(e.response?.data?.error || 'Failed'),
  });

  const reassignMentor = useMutation({
    mutationFn: async () => { await api.post(`/admin/groups/${id}/reassign-mentor`, reassign); },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-group', id] }); setShowReassign(false); setReassign({ mentorId: '', reason: '' }); toast.success('Mentor reassigned!'); },
    onError: (e: any) => toast.error(e.response?.data?.error || 'Failed'),
  });

  const resetPw = useMutation({
    mutationFn: async () => { const r = await api.post(`/admin/groups/${id}/reset-password`); return r.data.data; },
    onSuccess: (d) => { toast.success(`New password: ${d.tempPassword}`); },
  });

  if (isLoading) return <div className="flex justify-center py-20"><div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div>;
  if (!group) return <p className="text-center py-20 text-gray-400">Group not found</p>;

  const statusBadge: Record<string, 'default' | 'success' | 'warning' | 'destructive'> = {
    DRAFT: 'default', SUBMITTED: 'warning', APPROVED: 'success', REVISION_REQUESTED: 'destructive',
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.push('/admin/groups')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{group.groupCode}</h1>
            <p className="text-sm text-gray-500">{group.projectTitle} · {group.batch?.name}</p>
          </div>
          <Badge variant={group.status === 'ACTIVE' ? 'success' : 'destructive'}>{group.status}</Badge>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => resetPw.mutate()}>
            <RotateCcw className="h-3 w-3 mr-1" />Reset Password
          </Button>
          <Button variant="outline" size="sm" onClick={() => { setEditing(!editing); }}>
            <Edit className="h-3 w-3 mr-1" />{editing ? 'Cancel' : 'Edit'}
          </Button>
        </div>
      </div>

      {/* Edit Project Details */}
      {editing && (
        <Card className="border-indigo-200 dark:border-indigo-800">
          <CardHeader><CardTitle className="text-base">Edit Group Details</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><Label>Project Title</Label><Input value={form.projectTitle} onChange={(e) => setForm({ ...form, projectTitle: e.target.value })} /></div>
              <div><Label>Status</Label>
                <select className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="ACTIVE">Active</option><option value="DISABLED">Disabled</option>
                </select>
              </div>
              <div><Label>Domain</Label><Input value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} /></div>
              <div><Label>Problem Statement</Label><Input value={form.problemStatement} onChange={(e) => setForm({ ...form, problemStatement: e.target.value })} /></div>
              <div className="md:col-span-2"><Label>Project Description</Label>
                <textarea className="flex w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm min-h-[80px] dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" value={form.projectDescription} onChange={(e) => setForm({ ...form, projectDescription: e.target.value })} />
              </div>
            </div>
            <Button className="mt-4" onClick={() => updateGroup.mutate()} isLoading={updateGroup.isPending}>
              <Save className="h-4 w-4 mr-2" />Save Changes
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Mentor Info + Reassign */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2"><UserCog className="h-4 w-4" />Assigned Mentor</CardTitle>
              <Button variant="outline" size="sm" onClick={() => setShowReassign(!showReassign)}>Reassign</Button>
            </div>
          </CardHeader>
          <CardContent>
            {group.mentor ? (
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                  <span className="text-indigo-700 dark:text-indigo-300 font-semibold text-sm">{group.mentor.name.split(' ').map((n: string) => n[0]).join('')}</span>
                </div>
                <div>
                  <Link href={`/admin/mentors/${group.mentor.id}`} className="text-sm font-medium text-gray-900 dark:text-gray-100 hover:text-indigo-600">{group.mentor.name}</Link>
                  <p className="text-xs text-gray-500">{group.mentor.email}</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-400">No mentor assigned</p>
            )}

            {showReassign && (
              <div className="mt-4 p-3 rounded-lg border border-amber-200 bg-amber-50/50 dark:bg-amber-900/10 dark:border-amber-900 space-y-3">
                <div><Label>New Mentor</Label>
                  <select className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" value={reassign.mentorId} onChange={(e) => setReassign({ ...reassign, mentorId: e.target.value })}>
                    <option value="">Select mentor</option>
                    {mentors?.items?.map((m: any) => <option key={m.id} value={m.id}>{m.name} ({m._count?.groups || 0} groups)</option>)}
                  </select>
                </div>
                <div><Label>Reason for Reassignment</Label><Input value={reassign.reason} onChange={(e) => setReassign({ ...reassign, reason: e.target.value })} placeholder="Why is this mentor being changed?" /></div>
                <Button size="sm" onClick={() => reassignMentor.mutate()} disabled={!reassign.mentorId || reassign.reason.length < 5} isLoading={reassignMentor.isPending}>Confirm Reassignment</Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Group Info */}
        <Card>
          <CardHeader><CardTitle className="text-base">Group Info</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-gray-500">Username</span><span className="font-mono">{group.username}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Batch</span><span>{group.batch?.name}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Domain</span><span className="font-medium">{group.domain || '—'}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Problem Statement</span><span className="text-right max-w-[200px] truncate" title={group.problemStatement}>{group.problemStatement || '—'}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Total Reports</span><span>{group.reports?.length || 0}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Created</span><span>{new Date(group.createdAt).toLocaleDateString()}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Last Login</span><span>{group.lastLoginAt ? new Date(group.lastLoginAt).toLocaleString() : 'Never'}</span></div>
          </CardContent>
        </Card>
      </div>

      {/* Members */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2"><User className="h-4 w-4" />Members ({group.members?.length})</CardTitle>
            <Button variant="outline" size="sm" onClick={() => setEditingMembers(!editingMembers)}>
              <Edit className="h-3 w-3 mr-1" />{editingMembers ? 'Cancel' : 'Edit Members'}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {editingMembers ? (
            <div className="space-y-3">
              {members.map((m, i) => (
                <div key={i} className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  <Input placeholder="Name" value={m.name} onChange={(e) => { const u = [...members]; u[i] = { ...m, name: e.target.value }; setMembers(u); }} />
                  <Input placeholder="Email" value={m.email} onChange={(e) => { const u = [...members]; u[i] = { ...m, email: e.target.value }; setMembers(u); }} />
                  <Input placeholder="Phone" value={m.phone} onChange={(e) => { const u = [...members]; u[i] = { ...m, phone: e.target.value }; setMembers(u); }} />
                  {members.length > 1 && <Button variant="ghost" size="icon" onClick={() => setMembers(members.filter((_, idx) => idx !== i))}><X className="h-4 w-4" /></Button>}
                </div>
              ))}
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setMembers([...members, { name: '', email: '', phone: '' }])}>
                  <Plus className="h-3 w-3 mr-1" />Add Member
                </Button>
                <Button size="sm" onClick={() => updateMembers.mutate()} isLoading={updateMembers.isPending}>
                  <Save className="h-3 w-3 mr-1" />Save Members
                </Button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b"><th className="text-left py-2 text-gray-500 font-medium">Name</th><th className="text-left py-2 text-gray-500 font-medium">Email</th><th className="text-left py-2 text-gray-500 font-medium">Phone</th></tr></thead>
                <tbody>{group.members?.map((m: any) => (
                  <tr key={m.id} className="border-b border-gray-100 dark:border-gray-800">
                    <td className="py-2.5 font-medium text-gray-900 dark:text-gray-100">{m.name}</td>
                    <td className="py-2.5 text-gray-600">{m.email}</td>
                    <td className="py-2.5 text-gray-400">{m.phone || '—'}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reports */}
      <Card>
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><FileText className="h-4 w-4" />Reports</CardTitle></CardHeader>
        <CardContent>
          {group.reports?.length === 0 ? (
            <p className="text-gray-400 text-center py-6">No reports submitted yet.</p>
          ) : (
            <div className="space-y-2">
              {group.reports?.map((r: any) => (
                <Link key={r.id} href={`/admin/reports/${r.id}`}
                  className="flex items-center justify-between py-3 px-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 border border-gray-100 dark:border-gray-800 transition-colors">
                  <div className="flex items-center gap-3">
                    <FileText className="h-4 w-4 text-gray-400" />
                    <div>
                      <p className="text-sm font-medium">Week {r.weekNumber}</p>
                      <p className="text-xs text-gray-500">{r.submittedAt ? new Date(r.submittedAt).toLocaleDateString() : 'Not submitted'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={statusBadge[r.status]}>{r.status.replace(/_/g, ' ')}</Badge>
                    {r.review?.overallRating && (
                      <span className="text-sm font-medium text-amber-600 flex items-center gap-1">
                        <Star className="h-3 w-3" />{r.review.overallRating}/10
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
