'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Clock, Monitor } from 'lucide-react';

export default function SessionsPage() {
  const { data, isLoading } = useQuery({ queryKey: ['sessions'], queryFn: async () => { const r = await api.get('/admin/sessions'); return r.data.data; } });

  return (
    <div className="space-y-6 animate-fade-in">
      <div><h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Login Activity</h1><p className="text-sm text-gray-500 mt-1">Recent logins across all accounts</p></div>
      {isLoading ? <div className="flex justify-center py-10"><div className="h-6 w-6 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div> : (
        <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700"><table className="w-full text-sm"><thead><tr className="bg-gray-50 dark:bg-gray-800 border-b"><th className="text-left px-4 py-3 font-medium text-gray-600">Account Type</th><th className="text-left px-4 py-3 font-medium text-gray-600">IP</th><th className="text-left px-4 py-3 font-medium text-gray-600">User Agent</th><th className="text-left px-4 py-3 font-medium text-gray-600">Started</th><th className="text-left px-4 py-3 font-medium text-gray-600">Last Active</th></tr></thead>
          <tbody>{data?.map((s: any) => (
            <tr key={s.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50"><td className="px-4 py-3"><Badge variant="secondary">{s.accountType}</Badge></td><td className="px-4 py-3 font-mono text-xs text-gray-500">{s.ip || '—'}</td><td className="px-4 py-3 text-xs text-gray-400 max-w-[300px] truncate flex items-center gap-1"><Monitor className="h-3 w-3 shrink-0" />{s.userAgent?.substring(0, 60) || '—'}</td><td className="px-4 py-3 text-xs text-gray-400"><Clock className="h-3 w-3 inline mr-1" />{new Date(s.startedAt).toLocaleString()}</td><td className="px-4 py-3 text-xs text-gray-400">{new Date(s.lastActiveAt).toLocaleString()}</td></tr>
          ))}</tbody></table>
        </div>
      )}
    </div>
  );
}
