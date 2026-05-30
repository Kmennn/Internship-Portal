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
import { Plus, Search, Mail, Phone, Shield, RotateCcw, X, Eye, Upload, Download } from 'lucide-react';

export default function MentorsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [form, setForm] = useState({ mentorCode: '', name: '', email: '', phone: '', domain: '', expertiseTags: '', maxGroups: 5 });
  const [tempPw, setTempPw] = useState<{ name: string; password: string } | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['mentors', search],
    queryFn: async () => { const r = await api.get('/admin/mentors', { params: { search, limit: 50 } }); return r.data.data; },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/admin/mentors', { ...form, expertiseTags: form.expertiseTags.split(',').map((t: string) => t.trim()).filter(Boolean), maxGroups: Number(form.maxGroups) });
      return res.data.data;
    },
    onSuccess: (data) => { queryClient.invalidateQueries({ queryKey: ['mentors'] }); setShowCreate(false); setForm({ mentorCode: '', name: '', email: '', phone: '', domain: '', expertiseTags: '', maxGroups: 5 }); setTempPw({ name: data.name, password: data.tempPassword }); toast.success('Mentor created!'); },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Failed'),
  });

  const resetPwMutation = useMutation({
    mutationFn: async (id: string) => { const r = await api.post(`/admin/mentors/${id}/reset-password`); return r.data.data; },
    onSuccess: (data) => { setTempPw({ name: 'Mentor', password: data.tempPassword }); toast.success('Password reset!'); },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => { await api.put(`/admin/mentors/${id}`, { status }); },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['mentors'] }); toast.success('Status updated'); },
  });

  const importMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/admin/mentors/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['mentors'] });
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
    const headers = "mentorCode,name,email,domain,maxGroups,phone,expertiseTags\n";
    const sample = "MNT-001,Dr. John Doe,john@institute.edu,AI,5,+91-9876543210,\"Machine Learning, Python\"\n";
    const blob = new Blob([headers + sample], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mentors_template.csv';
    a.click();
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Mentors</h1><p className="text-sm text-gray-500 mt-1">Manage mentor accounts</p></div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowImport(true)}>
            <Upload className="h-4 w-4 mr-2" />
            Import CSV
          </Button>
          <Button onClick={() => setShowCreate(true)}><Plus className="h-4 w-4 mr-2" />Add Mentor</Button>
        </div>
      </div>

      {showImport && (
        <Card className="border-indigo-200 shadow-sm animate-fade-in">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Import Mentors via CSV</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 p-4 rounded-md">
                <p className="font-medium text-gray-900 dark:text-gray-100 mb-2">Required CSV Format:</p>
                <ul className="list-disc ml-5 space-y-1">
                  <li><strong>mentorCode</strong> (Required): Mentor ID</li>
                  <li><strong>name</strong> (Required): Full name of the mentor</li>
                  <li><strong>email</strong> (Required): Unique email address</li>
                  <li><strong>domain</strong> (Required): Technical or business domain</li>
                  <li><strong>maxGroups</strong> (Required): Max groups they can handle</li>
                  <li><strong>phone</strong> (Optional): Contact number</li>
                  <li><strong>expertiseTags</strong> (Optional): Comma-separated tags</li>
                </ul>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={handleDownloadTemplate}>
                  <Download className="h-4 w-4 mr-2" />
                  Download Template
                </Button>
                <Button onClick={() => document.getElementById('csv-upload')?.click()} isLoading={importMutation.isPending}>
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
        <Card className="border-green-200 bg-green-50 dark:bg-green-900/20 dark:border-green-800">
          <CardContent className="p-4 flex items-center justify-between">
            <div><p className="text-sm font-medium text-green-800 dark:text-green-200">Temporary password for {tempPw.name}:</p><p className="text-lg font-mono font-bold text-green-900 dark:text-green-100 mt-1">{tempPw.password}</p><p className="text-xs text-green-600 mt-1">Share this with the mentor. They will be required to change it on first login.</p></div>
            <Button variant="ghost" size="icon" onClick={() => setTempPw(null)}><X className="h-4 w-4" /></Button>
          </CardContent>
        </Card>
      )}

      {showCreate && (
        <Card><CardHeader><CardTitle className="text-base">Create New Mentor</CardTitle></CardHeader><CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><Label>Mentor ID *</Label><Input value={form.mentorCode} onChange={(e) => setForm({ ...form, mentorCode: e.target.value })} placeholder="MNT-001" /></div>
            <div><Label>Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Dr. John Doe" /></div>
            <div><Label>Email *</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="john@institute.edu" /></div>
            <div><Label>Domain *</Label><Input value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} placeholder="e.g. AI, Data Science" /></div>
            <div><Label>Groups Assigned (Max) *</Label><Input type="number" value={form.maxGroups} onChange={(e) => setForm({ ...form, maxGroups: parseInt(e.target.value) || 5 })} /></div>
            <div><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91-9876543210" /></div>
            <div className="md:col-span-2"><Label>Expertise Tags (comma-separated)</Label><Input value={form.expertiseTags} onChange={(e) => setForm({ ...form, expertiseTags: e.target.value })} placeholder="Machine Learning, Python, Web Dev" /></div>
          </div>
          <div className="flex gap-2 mt-4">
            <Button onClick={() => createMutation.mutate()} isLoading={createMutation.isPending}>Create Mentor</Button>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
          </div>
        </CardContent></Card>
      )}

      <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" /><Input className="pl-10" placeholder="Search mentors..." value={search} onChange={(e) => setSearch(e.target.value)} /></div>

      {isLoading ? <div className="flex justify-center py-10"><div className="h-6 w-6 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div> : (
        <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
          <table className="w-full text-sm">
            <thead><tr className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
              <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-300">Name</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-300">Email</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-300">Groups</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-300">Status</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600 dark:text-gray-300">Actions</th>
            </tr></thead>
            <tbody>
              {data?.items?.map((m: any) => (
                <tr key={m.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                  <td className="px-4 py-3"><Link href={`/admin/mentors/${m.id}`} className="font-medium text-indigo-600 hover:underline">{m.name}</Link>{m.expertiseTags?.length > 0 && <div className="flex gap-1 mt-1 flex-wrap">{m.expertiseTags.slice(0, 3).map((t: string) => <Badge key={t} variant="secondary" className="text-[10px]">{t}</Badge>)}</div>}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-400"><span className="flex items-center gap-1"><Mail className="h-3 w-3" />{m.email}</span></td>
                  <td className="px-4 py-3">{m._count?.groups ?? 0} / {m.maxGroups}</td>
                  <td className="px-4 py-3"><Badge variant={m.status === 'ACTIVE' ? 'success' : 'destructive'}>{m.status}</Badge></td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex gap-1 justify-end">
                      <Link href={`/admin/mentors/${m.id}`}><Button variant="ghost" size="sm"><Eye className="h-3 w-3" /></Button></Link>
                      <Button variant="ghost" size="sm" onClick={() => resetPwMutation.mutate(m.id)} title="Reset password"><RotateCcw className="h-3 w-3" /></Button>
                      <Button variant="ghost" size="sm" onClick={() => toggleMutation.mutate({ id: m.id, status: m.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE' })}><Shield className="h-3 w-3" /></Button>
                    </div>
                  </td>
                </tr>
              ))}
              {data?.items?.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-gray-400">No mentors found. Create one to get started.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
