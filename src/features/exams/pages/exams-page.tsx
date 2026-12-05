import { BarChart3, CheckCircle2, ClipboardList, GraduationCap } from 'lucide-react';
import { useMemo } from 'react';
import { useSearchParams } from 'react-router';

import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { StatCard, StatGrid } from '@/components/stat-card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ExamsTab } from '@/features/exams/components/exams-tab';
import { GradeScaleTab } from '@/features/exams/components/grade-scale-tab';
import { MarksEntryTab } from '@/features/exams/components/marks-entry-tab';
import { ReevaluationTab } from '@/features/exams/components/reevaluation-tab';
import { ScheduleTab } from '@/features/exams/components/schedule-tab';
import { useEntryStatus, useExams } from '@/features/exams/hooks';
import { pickActiveExam } from '@/features/exams/utils';

export function ExamsPage() {
  const [params, setParams] = useSearchParams();
  const exams = useExams();
  const tab = params.get('tab') ?? 'exams';

  const activeExam = useMemo(() => pickActiveExam(exams.data), [exams.data]);
  const entryStatus = useEntryStatus(activeExam?.id);
  const pendingSubjects = useMemo(() => (entryStatus.data ?? []).filter((s) => s.entered < s.total).length, [entryStatus.data]);

  if (exams.isError) return <ErrorState onRetry={() => exams.refetch()} />;
  if (exams.isLoading || !exams.data) return <PageSkeleton />;

  const publishedCount = exams.data.filter((e) => e.status === 'Published').length;
  const marksEntryCount = exams.data.filter((e) => e.status === 'Marks entry').length;

  return (
    <>
      <PageHeader eyebrow="Academics" title="Exams & Marks" description="Set up exams, schedule papers, enter marks, grade and publish results." />

      <StatGrid className="mb-6">
        <StatCard label="Exams this session" value={exams.data.length} icon={GraduationCap} />
        <StatCard label="In marks entry" value={marksEntryCount} icon={ClipboardList} tone={marksEntryCount ? 'warning' : 'default'} />
        <StatCard label="Published" value={publishedCount} icon={CheckCircle2} tone="success" />
        <StatCard
          label="Pending subjects"
          value={activeExam ? pendingSubjects : '—'}
          hint={activeExam ? activeExam.name : 'No active exam'}
          icon={BarChart3}
          tone={pendingSubjects ? 'warning' : 'default'}
        />
      </StatGrid>

      <Tabs value={tab} onValueChange={(v) => setParams({ tab: v }, { replace: true })}>
        <TabsList className="flex-wrap">
          <TabsTrigger value="exams">Exams</TabsTrigger>
          <TabsTrigger value="schedule">Schedule</TabsTrigger>
          <TabsTrigger value="entry">Marks entry</TabsTrigger>
          <TabsTrigger value="grades">Grade scale</TabsTrigger>
          <TabsTrigger value="reevaluation">Re-evaluation</TabsTrigger>
        </TabsList>

        <TabsContent value="exams">
          <ExamsTab exams={exams.data} />
        </TabsContent>
        <TabsContent value="schedule">
          <ScheduleTab exams={exams.data} />
        </TabsContent>
        <TabsContent value="entry">
          <MarksEntryTab exams={exams.data} />
        </TabsContent>
        <TabsContent value="grades">
          <GradeScaleTab />
        </TabsContent>
        <TabsContent value="reevaluation">
          <ReevaluationTab exams={exams.data} />
        </TabsContent>
      </Tabs>
    </>
  );
}
