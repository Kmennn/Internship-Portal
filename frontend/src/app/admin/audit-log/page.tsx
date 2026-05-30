'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useState } from 'react';
import { Search, Clock } from 'lucide-react';

export default function AuditLogPage() {
  const [search, setSearch] = useState('');
  const [actorType, setActorType] = useState('');
  const { data, isLoading } = useQuery({ queryKey: ['audit-logs', search, actorType], queryFn: async () => { const r = await api.get('/admin/audit-logs', { params: { search, actorType: actorType || undefined, limit: 50 } }); return r.data.data; } });

  return (
    <div className="space-y-6 animate-fade-in">
      <div><h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Audit Log</h1><p className="text-sm text-gray-500 mt-1">Track all system actions</p></div>
      <div className="flex gap-2">
        <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" /><Input className="pl-10" placeholder="Search actions..." value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <select className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm dark:bg-gray-800 dark:border-gray-600" value={actorType} onChange={(e) => setActorType(e.target.value)}><option value="">All actors</option><option value="ADMIN">Admin</option><option value="MENTOR">Mentor</option><option value="GROUP">Group</option></select>
      </div>
      {isLoading ? <div className="flex justify-center py-10"><div className="h-6 w-6 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div> : (
        <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700"><table className="w-full text-sm"><thead><tr className="bg-gray-50 dark:bg-gray-800 border-b"><th className="text-left px-4 py-3 font-medium text-gray-600">Action</th><th className="text-left px-4 py-3 font-medium text-gray-600">Actor</th><th className="text-left px-4 py-3 font-medium text-gray-600">Entity</th><th className="text-left px-4 py-3 font-medium text-gray-600">IP</th><th className="text-left px-4 py-3 font-medium text-gray-600">Time</th></tr></thead>
          <tbody>{data?.items?.map((l: any) => (
            <tr key={l.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50"><td className="px-4 py-3 font-medium text-gray-900 dark:text-gray-100">{l.action.replace(/_/g, ' ')}</td><td className="px-4 py-3"><Badge variant="secondary">{l.actorType}</Badge></td><td className="px-4 py-3 text-gray-500">{l.entityType}</td><td className="px-4 py-3 text-gray-400 font-mono text-xs">{l.ip || '—'}</td><td className="px-4 py-3 text-gray-400 text-xs flex items-center gap-1"><Clock className="h-3 w-3" />{new Date(l.createdAt).toLocaleString()}</td></tr>
          ))}{data?.items?.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-gray-400">No logs found.</td></tr>}</tbody></table>
        </div>
      )}
    </div>
  );
}
