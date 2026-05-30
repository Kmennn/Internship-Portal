'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MessageSquare, User, Clock, Mail, Reply, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';

export default function AdminMessagesPage() {
  const queryClient = useQueryClient();
  const [replyingTo, setReplyingTo] = useState<{ id: string, type: string, name: string } | null>(null);
  const [replyMessage, setReplyMessage] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-messages'],
    queryFn: async () => {
      const res = await api.get('/admin/messages');
      return res.data.data;
    },
  });

  const sendReply = useMutation({
    mutationFn: async () => { await api.post('/admin/messages/reply', { recipientType: replyingTo?.type, recipientId: replyingTo?.id, message: replyMessage }); },
    onSuccess: () => { setReplyingTo(null); setReplyMessage(''); toast.success('Reply sent!'); },
    onError: () => toast.error('Failed to send reply'),
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Mentor Messages</h1>
          <p className="text-sm text-gray-500 mt-1">Help requests and acknowledgements from mentors</p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
        </div>
      ) : (
        <div className="space-y-4">
          {data?.length === 0 && (
            <div className="text-center py-20">
              <MessageSquare className="h-10 w-10 text-gray-300 dark:text-gray-700 mx-auto mb-3" />
              <p className="text-gray-500">No messages from mentors yet.</p>
            </div>
          )}

          {data?.map((msg: any) => (
            <Card key={msg.id} className="overflow-hidden border-indigo-100 dark:border-indigo-900/50">
              <CardContent className="p-0">
                <div className="flex flex-col md:flex-row">
                  {/* Sender Info */}
                  <div className="bg-gray-50 dark:bg-gray-900 md:w-64 p-5 border-b md:border-b-0 md:border-r border-gray-100 dark:border-gray-800 shrink-0">
                    <div className="flex items-center gap-2 mb-3">
                      <div className={`h-8 w-8 rounded-full flex items-center justify-center ${msg.senderType === 'MENTOR' ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600' : 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600'}`}>
                        {msg.senderType === 'MENTOR' ? <User className="h-4 w-4" /> : <Users className="h-4 w-4" />}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900 dark:text-gray-100 text-sm">
                          {msg.senderType === 'MENTOR' ? msg.senderData?.name : msg.senderData?.projectTitle || 'Unknown'}
                        </p>
                        <p className="text-xs text-gray-500">{msg.senderType === 'MENTOR' ? msg.senderData?.mentorCode : msg.senderData?.groupCode}</p>
                      </div>
                    </div>
                    {msg.senderType === 'MENTOR' && msg.senderData?.email && (
                      <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
                        <Mail className="h-3 w-3" /> {msg.senderData.email}
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-xs text-gray-400 mt-3">
                      <Clock className="h-3 w-3" /> {new Date(msg.createdAt).toLocaleString()}
                    </div>
                  </div>

                  {/* Message Content */}
                  <div className="p-5 flex-1 bg-white dark:bg-gray-950 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-xs font-semibold text-indigo-500 uppercase tracking-wider">Message</h4>
                        <Button variant="ghost" size="sm" className="h-7 text-xs text-gray-500" onClick={() => setReplyingTo({ id: msg.senderId, type: msg.senderType, name: msg.senderType === 'MENTOR' ? msg.senderData?.name : msg.senderData?.groupCode })}>
                          <Reply className="h-3 w-3 mr-1" /> Reply
                        </Button>
                      </div>
                      <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed">
                        {msg.message}
                      </p>
                    </div>

                    {replyingTo && replyingTo.id === msg.senderId && (
                      <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 animate-fade-in">
                        <p className="text-xs text-gray-500 mb-2">Replying to {replyingTo.name}...</p>
                        <textarea className="w-full text-sm p-2 border border-gray-200 dark:border-gray-700 rounded-md bg-transparent mb-2 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500" rows={3} value={replyMessage} onChange={e => setReplyMessage(e.target.value)} placeholder="Type your reply here..." />
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="sm" onClick={() => { setReplyingTo(null); setReplyMessage(''); }}>Cancel</Button>
                          <Button size="sm" onClick={() => sendReply.mutate()} isLoading={sendReply.isPending} disabled={!replyMessage.trim()}>Send</Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
