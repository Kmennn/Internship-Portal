'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, FileText } from 'lucide-react';
import Link from 'next/link';

export default function MentorGroupsPage() {
  const { data: groups, isLoading } = useQuery({ queryKey: ['mentor-groups'], queryFn: async () => { const r = await api.get('/mentor/groups'); return r.data.data; } });

  if (isLoading) return <div className="flex justify-center py-20"><div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div>;

  return (
    <div className="space-y-6 animate-fade-in">
      <div><h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">My Groups</h1><p className="text-sm text-gray-500 mt-1">Groups assigned to you</p></div>
      {groups?.length === 0 && <p className="text-gray-400 text-center py-20">No groups assigned yet.</p>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {groups?.map((g: any) => (
          <Link key={g.id} href={`/mentor/groups/${g.id}`}>
            <Card className="hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors cursor-pointer"><CardContent className="p-5">
              <div className="flex items-start justify-between"><h3 className="font-semibold text-gray-900 dark:text-gray-100">{g.groupCode}</h3><Badge variant="success">{g.status}</Badge></div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{g.projectTitle}</p>
              <div className="flex gap-4 mt-3 text-xs text-gray-500"><span className="flex items-center gap-1"><Users className="h-3 w-3" />{g._count?.members} members</span><span className="flex items-center gap-1"><FileText className="h-3 w-3" />{g._count?.reports} reports</span><span>{g.batch?.name}</span></div>
              {g.members && <div className="mt-3 flex flex-wrap gap-1">{g.members.map((m: any) => <Badge key={m.id} variant="outline" className="text-[10px]">{m.name}</Badge>)}</div>}
            </CardContent></Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
