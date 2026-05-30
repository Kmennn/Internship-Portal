'use client';

import { useQuery, useMutation } from '@tanstack/react-query';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  User, Mail, Phone, Tag, BookOpen, Users, Star,
  Calendar, Clock, Lock, Eye, EyeOff, CheckCircle, AlertCircle,
} from 'lucide-react';

export default function MentorProfilePage() {
  const [showPwForm, setShowPwForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);

  const { data: profile, isLoading } = useQuery({
    queryKey: ['mentor-profile'],
    queryFn: async () => {
      const r = await api.get('/auth/me');
      return r.data.data;
    },
  });

  const changePwMutation = useMutation({
    mutationFn: async () => {
      await api.post('/auth/change-password', { currentPassword, newPassword });
    },
    onSuccess: () => {
      toast.success('Password changed successfully!');
      setShowPwForm(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    },
    onError: (e: any) => toast.error(e.response?.data?.error || 'Failed to change password'),
  });

  const pwChecks = {
    length: newPassword.length >= 8,
    upper: /[A-Z]/.test(newPassword),
    lower: /[a-z]/.test(newPassword),
    digit: /[0-9]/.test(newPassword),
    special: /[^A-Za-z0-9]/.test(newPassword),
    match: newPassword === confirmPassword && confirmPassword.length > 0,
  };
  const pwValid = Object.values(pwChecks).every(Boolean);

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">My Profile</h1>
        <p className="text-sm text-gray-500 mt-1">Your account information and settings</p>
      </div>

      {/* Profile Header Card */}
      <Card className="overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600" />
        <CardContent className="relative px-6 pb-6 pt-0">
          <div className="flex flex-col sm:flex-row sm:items-start gap-4 mb-6">
            <div className="-mt-10 h-20 w-20 shrink-0 rounded-2xl bg-white dark:bg-gray-800 border-4 border-white dark:border-gray-900 shadow-lg flex items-center justify-center">
              <span className="text-2xl font-bold text-emerald-600">
                {profile?.name?.split(' ').map((n: string) => n[0]).join('').toUpperCase() || 'M'}
              </span>
            </div>
            <div className="pt-2 sm:pt-3 pb-1">
              <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">{profile?.name}</h2>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant={profile?.status === 'ACTIVE' ? 'success' : 'destructive'}>
                  {profile?.status}
                </Badge>
                {profile?.mentorCode && (
                  <Badge variant="default" className="bg-emerald-600 font-mono">
                    {profile.mentorCode}
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            <div className="text-center p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
              <p className="text-lg font-bold text-emerald-600">{profile?._count?.groups || 0}</p>
              <p className="text-xs text-gray-500">Groups Assigned</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
              <p className="text-lg font-bold text-blue-600">{profile?._count?.reviews || 0}</p>
              <p className="text-xs text-gray-500">Reviews Done</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
              <p className="text-lg font-bold text-purple-600">{profile?.maxGroups || 5}</p>
              <p className="text-xs text-gray-500">Max Groups</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
              <p className="text-lg font-bold text-amber-600">{profile?.expertiseTags?.length || 0}</p>
              <p className="text-xs text-gray-500">Expertise Tags</p>
            </div>
          </div>

          {/* Info Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
              <Mail className="h-4 w-4 text-gray-400" />
              <div>
                <p className="text-xs text-gray-500">Email</p>
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{profile?.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
              <Phone className="h-4 w-4 text-gray-400" />
              <div>
                <p className="text-xs text-gray-500">Phone</p>
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{profile?.phone || 'Not set'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
              <BookOpen className="h-4 w-4 text-gray-400" />
              <div>
                <p className="text-xs text-gray-500">Domain</p>
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{profile?.domain || 'Not specified'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
              <Calendar className="h-4 w-4 text-gray-400" />
              <div>
                <p className="text-xs text-gray-500">Account Created</p>
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
              <Clock className="h-4 w-4 text-gray-400" />
              <div>
                <p className="text-xs text-gray-500">Last Login</p>
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  {profile?.lastLoginAt ? new Date(profile.lastLoginAt).toLocaleString('en-IN') : 'Never'}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Expertise Tags */}
      {profile?.expertiseTags?.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Tag className="h-4 w-4" /> Expertise Tags
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {profile.expertiseTags.map((tag: string, i: number) => (
                <span
                  key={i}
                  className="px-3 py-1.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
                >
                  {tag}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Change Password */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Lock className="h-4 w-4" /> Security
            </CardTitle>
            <Button variant="outline" size="sm" onClick={() => setShowPwForm(!showPwForm)}>
              {showPwForm ? 'Cancel' : 'Change Password'}
            </Button>
          </div>
        </CardHeader>
        {showPwForm && (
          <CardContent>
            <div className="space-y-4 max-w-md">
              <div>
                <Label>Current Password</Label>
                <div className="relative mt-1">
                  <Input
                    type={showCurrent ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    onClick={() => setShowCurrent(!showCurrent)}
                  >
                    {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div>
                <Label>New Password</Label>
                <div className="relative mt-1">
                  <Input
                    type={showNew ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    onClick={() => setShowNew(!showNew)}
                  >
                    {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div>
                <Label>Confirm New Password</Label>
                <Input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="mt-1"
                />
              </div>

              {newPassword.length > 0 && (
                <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50 space-y-1.5">
                  <p className="text-xs font-medium text-gray-500 mb-2">Password Requirements:</p>
                  {[
                    { check: pwChecks.length, label: 'At least 8 characters' },
                    { check: pwChecks.upper, label: 'One uppercase letter' },
                    { check: pwChecks.lower, label: 'One lowercase letter' },
                    { check: pwChecks.digit, label: 'One digit' },
                    { check: pwChecks.special, label: 'One special character' },
                    { check: pwChecks.match, label: 'Passwords match' },
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs">
                      {item.check ? (
                        <CheckCircle className="h-3.5 w-3.5 text-green-500" />
                      ) : (
                        <AlertCircle className="h-3.5 w-3.5 text-gray-300" />
                      )}
                      <span className={item.check ? 'text-green-600 dark:text-green-400' : 'text-gray-400'}>
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <Button
                onClick={() => changePwMutation.mutate()}
                isLoading={changePwMutation.isPending}
                disabled={!pwValid || !currentPassword}
              >
                Update Password
              </Button>
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
