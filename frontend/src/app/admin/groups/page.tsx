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
import Link from 'next/link';
import { Plus, Search, X, Users, RotateCcw, Shield, Eye, Upload, Download } from 'lucide-react';

export default function GroupsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [importBatchId, setImportBatchId] = useState('');
  const [tempPw, setTempPw] = useState<{ name: string; password: string; username: string } | null>(null);
  const [form, setForm] = useState({ batchId: '', groupCode: '', projectTitle: '', projectDescription: '', domain: '', problemStatement: '', mentorId: '', members: [{ name: '', email: '', phone: '' }] });

  const { data, isLoading } = useQuery({ queryKey: ['groups', search], queryFn: async () => { const r = await api.get('/admin/groups', { params: { search, limit: 50 } }); return r.data.data; } });
  const { data: batches } = useQuery({ queryKey: ['batches'], queryFn: async () => { const r = await api.get('/admin/batches'); return r.data.data; } });
  const { data: mentors } = useQuery({ queryKey: ['mentors-list'], queryFn: async () => { const r = await api.get('/admin/mentors', { params: { status: 'ACTIVE', limit: 50 } }); return r.data.data; } });

  const addMember = () => { if (form.members.length < 5) setForm({ ...form, members: [...form.members, { name: '', email: '', phone: '' }] }); };
  const removeMember = (i: number) => setForm({ ...form, members: form.members.filter((_, idx) => idx !== i) });
  const updateMember = (i: number, field: string, value: string) => { const m = [...form.members]; (m[i] as any)[field] = value; setForm({ ...form, members: m }); };

  const createMutation = useMutation({
    mutationFn: async () => { const r = await api.post('/admin/groups', { ...form, mentorId: form.mentorId || undefined }); return r.data.data; },
    onSuccess: (d) => { queryClient.invalidateQueries({ queryKey: ['groups'] }); setShowCreate(false); setTempPw({ name: d.groupCode, password: d.tempPassword, username: d.username }); setForm({ batchId: '', groupCode: '', projectTitle: '', projectDescription: '', domain: '', problemStatement: '', mentorId: '', members: [{ name: '', email: '', phone: '' }] }); toast.success('Group created!'); },
    onError: (e: any) => toast.error(e.response?.data?.error || 'Failed'),
  });

  const resetPw = useMutation({ mutationFn: async (id: string) => { const r = await api.post(`/admin/groups/${id}/reset-password`); return r.data.data; }, onSuccess: (d) => { setTempPw({ name: 'Group', password: d.tempPassword, username: '' }); toast.success('Password reset!'); } });
  const toggle = useMutation({ mutationFn: async ({ id, status }: { id: string; status: string }) => { await api.put(`/admin/groups/${id}`, { status }); }, onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['groups'] }); toast.success('Updated'); } });

  const importMutation = useMutation({
    mutationFn: async (file: File) => {
      if (!importBatchId) throw new Error("Please select a batch first");
      const formData = new FormData();
      formData.append('file', file);
      formData.append('batchId', importBatchId);
      const res = await api.post('/admin/groups/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      toast.success(data.message || 'Import successful');
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Import failed'),
  });

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) importMutation.mutate(file);
    e.target.value = '';
    setShowImport(false);
  };

  const handleDownloadTemplate = () => {
    const headers = "groupCode,teamName,domain,problemStatement,projectDescription,mentorEmail,member1Name,member1Email,member2Name,member2Email,member3Name,member3Email,member4Name,member4Email,member5Name,member5Email\n";
    const sample = "GRP-004,Neural Ninjas,AI,Predicting stock prices,AI system,john@institute.edu,Alice Smith,alice@edu.in,Bob Jones,bob@edu.in,,,,,,\n";
    const blob = new Blob([headers + sample], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'groups_template.csv';
    a.click();
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Groups</h1><p className="text-sm text-gray-500 mt-1">Manage student groups</p></div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowImport(true)}>
            <Upload className="h-4 w-4 mr-2" />
            Import CSV
          </Button>
          <Button onClick={() => setShowCreate(true)}><Plus className="h-4 w-4 mr-2" />Add Group</Button>
        </div>
      </div>

      {showImport && (
        <Card className="border-indigo-200 shadow-sm animate-fade-in">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Import Groups via CSV</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 p-4 rounded-md">
                <div className="mb-4">
                  <Label>Target Batch for Import *</Label>
                  <select 
                    className="mt-1 flex h-10 w-full max-w-sm rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" 
                    value={importBatchId} 
                    onChange={(e) => setImportBatchId(e.target.value)}
                  >
                    <option value="">Select a batch...</option>
                    {batches?.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
                <p className="font-medium text-gray-900 dark:text-gray-100 mb-2">Required CSV Format:</p>
                <ul className="list-disc ml-5 space-y-1">
                  <li><strong>groupCode</strong> (Required): Unique group code (e.g. GRP-004)</li>
                  <li><strong>teamName</strong> (Required): Name of the team</li>
                  <li><strong>domain</strong> (Required): The technical or business domain (e.g. AI, Web)</li>
                  <li><strong>member[1-5]Name</strong> (Required for at least 1): Member name</li>
                  <li><strong>member[1-5]Email</strong> (Required for at least 1): Member email</li>
                  <li><strong>problemStatement</strong> (Optional): The core problem being solved</li>
                  <li><strong>projectDescription</strong> (Optional): Brief description</li>
                  <li><strong>mentorEmail</strong> (Optional): Email of the mentor to assign</li>
                </ul>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={handleDownloadTemplate}>
                  <Download className="h-4 w-4 mr-2" />
                  Download Template
                </Button>
                <Button onClick={() => document.getElementById('csv-upload')?.click()} isLoading={importMutation.isPending} disabled={!importBatchId}>
                  <Upload className="h-4 w-4 mr-2" />
                  Select & Upload CSV
                </Button>
                <input id="csv-upload" type="file" accept=".csv" className="hidden" onChange={handleImport} />
                <Button variant="ghost" onClick={() => setShowImport(false)}>Cancel</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {tempPw && (
        <Card className="border-green-200 bg-green-50 dark:bg-green-900/20"><CardContent className="p-4 flex items-center justify-between"><div><p className="text-sm font-medium text-green-800">Credentials for {tempPw.name}:</p>{tempPw.username && <p className="text-sm text-green-700">Username: <span className="font-mono font-bold">{tempPw.username}</span></p>}<p className="text-sm text-green-700">Password: <span className="font-mono font-bold">{tempPw.password}</span></p><p className="text-xs text-green-600 mt-1">They must change password on first login.</p></div><Button variant="ghost" size="icon" onClick={() => setTempPw(null)}><X className="h-4 w-4" /></Button></CardContent></Card>
      )}

      {showCreate && (
        <Card><CardHeader><CardTitle className="text-base">Create New Group</CardTitle></CardHeader><CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><Label>Batch *</Label><select className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" value={form.batchId} onChange={(e) => setForm({ ...form, batchId: e.target.value })}><option value="">Select batch</option>{batches?.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
            <div><Label>Group Code *</Label><Input value={form.groupCode} onChange={(e) => setForm({ ...form, groupCode: e.target.value })} placeholder="GRP-004" /></div>
            <div><Label>Team Name *</Label><Input value={form.projectTitle} onChange={(e) => setForm({ ...form, projectTitle: e.target.value })} placeholder="e.g. Neural Ninjas" /></div>
            <div><Label>Mentor</Label><select className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" value={form.mentorId} onChange={(e) => setForm({ ...form, mentorId: e.target.value })}><option value="">No mentor</option>{mentors?.items?.map((m: any) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
            <div><Label>Domain *</Label><Input value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} placeholder="e.g. AI, Web" /></div>
            <div><Label>Problem Statement</Label><Input value={form.problemStatement} onChange={(e) => setForm({ ...form, problemStatement: e.target.value })} placeholder="Core problem being solved" /></div>
            <div className="md:col-span-2"><Label>Project Description</Label><textarea className="flex w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100 min-h-[80px]" value={form.projectDescription} onChange={(e) => setForm({ ...form, projectDescription: e.target.value })} /></div>
          </div>
          <div className="mt-4"><Label>Members</Label>
            {form.members.map((m, i) => (
              <div key={i} className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-2">
                <Input placeholder="Name" value={m.name} onChange={(e) => updateMember(i, 'name', e.target.value)} />
                <Input placeholder="Email" value={m.email} onChange={(e) => updateMember(i, 'email', e.target.value)} />
                <Input placeholder="Phone" value={m.phone} onChange={(e) => updateMember(i, 'phone', e.target.value)} />
                {form.members.length > 1 && <Button variant="ghost" size="icon" onClick={() => removeMember(i)}><X className="h-4 w-4" /></Button>}
              </div>
            ))}
            {form.members.length < 5 && <Button variant="outline" size="sm" className="mt-2" onClick={addMember}><Plus className="h-3 w-3 mr-1" />Add Member</Button>}
          </div>
          <div className="flex gap-2 mt-4"><Button onClick={() => createMutation.mutate()} isLoading={createMutation.isPending}>Create Group</Button><Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button></div>
        </CardContent></Card>
      )}

      <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" /><Input className="pl-10" placeholder="Search groups..." value={search} onChange={(e) => setSearch(e.target.value)} /></div>

      {isLoading ? <div className="flex justify-center py-10"><div className="h-6 w-6 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div> : (
        <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700"><table className="w-full text-sm"><thead><tr className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700"><th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-300">Group</th><th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-300">Team Name</th><th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-300">Batch</th><th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-300">Mentor</th><th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-300">Members</th><th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-300">Status</th><th className="text-right px-4 py-3 font-medium text-gray-600 dark:text-gray-300">Actions</th></tr></thead>
          <tbody>{data?.items?.map((g: any) => (
            <tr key={g.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50">
              <td className="px-4 py-3">
                <Link href={`/admin/groups/${g.id}`} className="font-medium text-indigo-600 hover:underline">{g.groupCode}</Link>
              </td>
              <td className="px-4 py-3 text-gray-600 dark:text-gray-400 max-w-[200px] truncate">{g.projectTitle}</td>
              <td className="px-4 py-3"><Badge variant="secondary">{g.batch?.name}</Badge></td>
              <td className="px-4 py-3">
                {g.mentor ? (
                  <Link href={`/admin/mentors/${g.mentor.id}`} className="text-gray-600 dark:text-gray-400 hover:text-indigo-600">{g.mentor.name}</Link>
                ) : '—'}
              </td>
              <td className="px-4 py-3 flex items-center gap-1"><Users className="h-3 w-3" />{g._count?.members}</td>
              <td className="px-4 py-3"><Badge variant={g.status === 'ACTIVE' ? 'success' : 'destructive'}>{g.status}</Badge></td>
              <td className="px-4 py-3 text-right">
                <div className="flex gap-1 justify-end">
                  <Link href={`/admin/groups/${g.id}`}><Button variant="ghost" size="sm"><Eye className="h-3 w-3" /></Button></Link>
                  <Button variant="ghost" size="sm" onClick={() => resetPw.mutate(g.id)}><RotateCcw className="h-3 w-3" /></Button>
                  <Button variant="ghost" size="sm" onClick={() => toggle.mutate({ id: g.id, status: g.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE' })}><Shield className="h-3 w-3" /></Button>
                </div>
              </td>
            </tr>
          ))}{data?.items?.length === 0 && <tr><td colSpan={7} className="px-4 py-10 text-center text-gray-400">No groups found.</td></tr>}</tbody></table>
        </div>
      )}
    </div>
  );
}
