'use client';

import { useQuery, useMutation } from '@tanstack/react-query';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import { Send, Save, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function SubmitReportPage() {
  const router = useRouter();
  const [weekNumber, setWeekNumber] = useState(0);
  const [content, setContent] = useState({ workCompleted: '', challenges: '', plannedNextWeek: '', totalHours: 0 });
  const [contributions, setContributions] = useState<{ memberId: string; description: string; hoursSpent: number }[]>([]);
  const [driveLink, setDriveLink] = useState('');
  const autoSaveTimer = useRef<NodeJS.Timeout | null>(null);
  const [initialized, setInitialized] = useState(false);

  // Fetch dashboard data for current week info
  const { data: dashboard } = useQuery({
    queryKey: ['group-dashboard'],
    queryFn: async () => { const r = await api.get('/group/dashboard'); return r.data.data; },
  });

  // Fetch group members
  const { data: members } = useQuery({
    queryKey: ['group-members'],
    queryFn: async () => { const r = await api.get('/group/members'); return r.data.data; },
  });

  // Set initial week from dashboard
  useEffect(() => {
    if (dashboard?.currentWeek && !initialized) {
      // Find the next week that hasn't been submitted
      const nextWeek = dashboard.submittedThisWeek
        ? Math.min(dashboard.currentWeek + 1, dashboard.totalWeeks)
        : dashboard.currentWeek;
      setWeekNumber(nextWeek);
      setInitialized(true);
    }
  }, [dashboard, initialized]);

  // Load existing draft/report for current week
  const { data: existing, isLoading: loadingExisting } = useQuery({
    queryKey: ['group-draft', weekNumber],
    queryFn: async () => { const r = await api.get(`/group/reports/week/${weekNumber}`); return r.data.data; },
    enabled: weekNumber > 0,
  });

  // Reset form when week changes
  useEffect(() => {
    if (weekNumber <= 0) return;

    if (existing) {
      // Load existing report data into form
      const c = existing.content as any;
      setContent({
        workCompleted: c?.workCompleted || '',
        challenges: c?.challenges || '',
        plannedNextWeek: c?.plannedNextWeek || '',
        totalHours: c?.totalHours || 0,
      });
      setDriveLink(existing.driveLink || '');

      if (existing.memberContributions?.length > 0) {
        setContributions(
          existing.memberContributions.map((mc: any) => ({
            memberId: mc.memberId,
            description: mc.description || '',
            hoursSpent: mc.hoursSpent || 0,
          }))
        );
      } else if (members) {
        setContributions(members.map((m: any) => ({ memberId: m.id, description: '', hoursSpent: 0 })));
      }
    } else {
      // Fresh form for new week
      setContent({ workCompleted: '', challenges: '', plannedNextWeek: '', totalHours: 0 });
      setDriveLink('');
      if (members) {
        setContributions(members.map((m: any) => ({ memberId: m.id, description: '', hoursSpent: 0 })));
      }
    }
  }, [existing, weekNumber, members]);

  const saveDraft = useCallback(async () => {
    if (!content.workCompleted && !content.challenges) return;
    try {
      await api.post('/group/reports/draft', {
        weekNumber,
        content,
        memberContributions: contributions.filter((c) => c.description),
        driveLink,
      });
      toast.success('Draft saved', { duration: 1500 });
    } catch {
      /* silent */
    }
  }, [weekNumber, content, contributions, driveLink]);

  useEffect(() => {
    autoSaveTimer.current = setInterval(saveDraft, 30000);
    return () => {
      if (autoSaveTimer.current) clearInterval(autoSaveTimer.current);
    };
  }, [saveDraft]);

  // Submit report
  const submitMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/group/reports/submit', {
        weekNumber,
        content,
        memberContributions: contributions,
        driveLink,
      });
    },
    onSuccess: () => {
      toast.success('Report submitted successfully!');
      router.push('/group/reports');
    },
    onError: (e: any) => toast.error(e.response?.data?.error || 'Failed to submit report'),
  });

  const isSubmitted = existing?.status === 'SUBMITTED' || existing?.status === 'APPROVED';
  const isRevision = existing?.status === 'REVISION_REQUESTED';

  // Validation checks with individual feedback
  const checks = {
    workCompleted: content.workCompleted.length >= 10,
    challenges: content.challenges.length >= 5,
    plannedNextWeek: content.plannedNextWeek.length >= 5,
    contributions: contributions.length > 0 && contributions.every((c) => c.description.length >= 5),
  };
  const allFilled = checks.workCompleted && checks.challenges && checks.plannedNextWeek && checks.contributions;

  if (weekNumber <= 0) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Submit Weekly Report
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Week {weekNumber} of {dashboard?.totalWeeks || '—'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Label className="text-sm">Week:</Label>
          <Input
            type="number"
            className="w-20"
            min={1}
            max={dashboard?.totalWeeks || 52}
            value={weekNumber}
            onChange={(e) => setWeekNumber(parseInt(e.target.value) || 1)}
          />
        </div>
      </div>

      {/* Status banners */}
      {isSubmitted && (
        <Card className="border-green-200 bg-green-50 dark:bg-green-900/20">
          <CardContent className="p-4 text-sm text-green-700 dark:text-green-300 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            This week&apos;s report has already been {existing?.status === 'APPROVED' ? 'approved' : 'submitted'}.
            You can view it in Past Reports.
          </CardContent>
        </Card>
      )}

      {isRevision && existing?.review && (
        <Card className="border-amber-200 bg-amber-50 dark:bg-amber-900/20">
          <CardContent className="p-4">
            <p className="text-sm font-medium text-amber-700 dark:text-amber-300 flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              Revision requested by mentor:
            </p>
            <p className="text-sm text-amber-600 mt-1">{existing.review.feedback}</p>
          </CardContent>
        </Card>
      )}

      {/* Form fields */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            Work Completed *
            {checks.workCompleted && <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <textarea
            className="flex w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm min-h-[100px] dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            value={content.workCompleted}
            onChange={(e) => setContent({ ...content, workCompleted: e.target.value })}
            placeholder="Describe what your team accomplished this week (min 10 characters)..."
            disabled={isSubmitted}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            Challenges *
            {checks.challenges && <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <textarea
            className="flex w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm min-h-[80px] dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            value={content.challenges}
            onChange={(e) => setContent({ ...content, challenges: e.target.value })}
            placeholder="What challenges did you face? (min 5 characters)"
            disabled={isSubmitted}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            Planned Next Week *
            {checks.plannedNextWeek && <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <textarea
            className="flex w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm min-h-[80px] dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            value={content.plannedNextWeek}
            onChange={(e) => setContent({ ...content, plannedNextWeek: e.target.value })}
            placeholder="What do you plan to do next week? (min 5 characters)"
            disabled={isSubmitted}
          />
          <div className="mt-3">
            <Label>Total Group Hours</Label>
            <Input
              type="number"
              className="w-32 mt-1"
              value={content.totalHours}
              onChange={(e) => setContent({ ...content, totalHours: parseFloat(e.target.value) || 0 })}
              disabled={isSubmitted}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            Member Contributions *
            {checks.contributions && <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />}
          </CardTitle>
          <p className="text-xs text-gray-500 mt-1">
            Describe each member&apos;s contribution (min 5 characters each)
          </p>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {members?.map((m: any, i: number) => {
              const mc = contributions[i] || { memberId: m.id, description: '', hoursSpent: 0 };
              const filled = mc.description.length >= 5;
              return (
                <div
                  key={m.id}
                  className={`p-3 rounded-lg border transition-colors ${
                    filled
                      ? 'border-green-200 dark:border-green-800'
                      : 'border-gray-100 dark:border-gray-800'
                  }`}
                >
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
                    {m.name}{' '}
                    <span className="text-gray-400 font-normal">({m.rollNumber})</span>
                    {filled && <CheckCircle2 className="h-3 w-3 text-green-500 inline ml-1.5" />}
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                    <div className="md:col-span-3">
                      <Input
                        placeholder="What did this member work on?"
                        value={mc.description}
                        onChange={(e) => {
                          const c = [...contributions];
                          c[i] = { ...mc, description: e.target.value };
                          setContributions(c);
                        }}
                        disabled={isSubmitted}
                      />
                    </div>
                    <div>
                      <Input
                        type="number"
                        placeholder="Hours"
                        value={mc.hoursSpent || ''}
                        onChange={(e) => {
                          const c = [...contributions];
                          c[i] = { ...mc, hoursSpent: parseFloat(e.target.value) || 0 };
                          setContributions(c);
                        }}
                        disabled={isSubmitted}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Drive Link */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Google Drive Link (optional)</CardTitle>
        </CardHeader>
        <CardContent>
          <Input
            type="url"
            placeholder="https://drive.google.com/..."
            value={driveLink}
            onChange={(e) => setDriveLink(e.target.value)}
            disabled={isSubmitted}
            className="w-full"
          />
          <p className="text-xs text-gray-500 mt-2">
            Paste a link to any supporting documents, diagrams, or presentations. Ensure the link has &quot;Anyone with the link can view&quot; access.
          </p>
        </CardContent>
      </Card>

      {/* Validation status + Submit buttons */}
      {!isSubmitted && (
        <div className="space-y-3">
          {/* Validation checklist */}
          {!allFilled && (
            <Card className="border-amber-100 bg-amber-50/50 dark:bg-amber-900/10 dark:border-amber-900">
              <CardContent className="p-3">
                <p className="text-xs font-medium text-amber-700 dark:text-amber-300 mb-1.5">
                  Complete all fields to enable submission:
                </p>
                <div className="grid grid-cols-2 gap-1 text-xs">
                  <span className={checks.workCompleted ? 'text-green-600' : 'text-amber-600'}>
                    {checks.workCompleted ? '✓' : '○'} Work Completed
                  </span>
                  <span className={checks.challenges ? 'text-green-600' : 'text-amber-600'}>
                    {checks.challenges ? '✓' : '○'} Challenges
                  </span>
                  <span className={checks.plannedNextWeek ? 'text-green-600' : 'text-amber-600'}>
                    {checks.plannedNextWeek ? '✓' : '○'} Planned Next Week
                  </span>
                  <span className={checks.contributions ? 'text-green-600' : 'text-amber-600'}>
                    {checks.contributions ? '✓' : '○'} All Member Contributions
                  </span>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="flex gap-3">
            <Button onClick={() => saveDraft()} variant="outline">
              <Save className="h-4 w-4 mr-2" />
              Save Draft
            </Button>
            <Button
              onClick={() => submitMutation.mutate()}
              isLoading={submitMutation.isPending}
              disabled={!allFilled}
            >
              <Send className="h-4 w-4 mr-2" />
              Submit Report
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
