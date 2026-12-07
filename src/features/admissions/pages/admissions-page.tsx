import { Armchair, CalendarClock, Globe, Inbox, KanbanSquare, List, Percent, Plus, UserCheck, UserPlus, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';

import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { DemoNotice } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { EnquiryDetailSheet } from '@/features/admissions/components/enquiry-detail-sheet';
import { EnquiryFormDialog } from '@/features/admissions/components/enquiry-form-dialog';
import { EnquiryList } from '@/features/admissions/components/enquiry-list';
import { PipelineBoard } from '@/features/admissions/components/pipeline-board';
import { SeatMatrixTable } from '@/features/admissions/components/seat-matrix-table';
import { useEnquiries } from '@/features/admissions/hooks';
import { isFollowUpDue } from '@/features/admissions/stages';
import type { Enquiry } from '@/features/admissions/types';
import { formatPercent } from '@/lib/format';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

const VIEWS = ['pipeline', 'list', 'seats'] as const;
type View = (typeof VIEWS)[number];

export function AdmissionsPage() {
  const perms = usePermissions();
  const [params, setParams] = useSearchParams();
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string>();

  const all = useEnquiries();
  const view: View = VIEWS.includes(params.get('view') as View) ? (params.get('view') as View) : 'pipeline';
  const setView = (v: string) => setParams({ view: v }, { replace: true });

  const stats = useMemo(() => {
    const list = all.data ?? [];
    const month = DEMO_TODAY_ISO.slice(0, 7);
    const admitted = list.filter((e) => e.stage === 'Admitted');
    const admittedThisMonth = admitted.filter((e) => {
      const at = [...e.history].reverse().find((h) => h.stage === 'Admitted')?.at ?? e.updatedAt;
      return at.slice(0, 7) === month;
    }).length;
    const lost = list.filter((e) => e.stage === 'Lost').length;
    const denominator = list.length - lost;
    return {
      total: list.length,
      followUpsDue: list.filter((e) => isFollowUpDue(e)).length,
      offers: list.filter((e) => e.stage === 'Offer made').length,
      admittedThisMonth,
      conversion: denominator > 0 ? (admitted.length / denominator) * 100 : 0,
      online: list.filter((e) => e.onlineApplication).length,
    };
  }, [all.data]);

  const openEnquiry = (e: Enquiry) => setSelectedId(e.id);

  if (all.isError) return <ErrorState onRetry={() => all.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Admissions"
        title="Admissions"
        description="Track every enquiry from first contact to admission, and keep seat availability up to date."
        actions={
          perms.has('admissions:create') ? (
            <>
              <Button onClick={() => setCreateOpen(true)} data-testid="new-enquiry">
                <Plus /> New enquiry
              </Button>
              <Button variant="outline" asChild>
                <Link to="/admissions/take" data-testid="take-admission">
                  <UserPlus /> Take admission
                </Link>
              </Button>
            </>
          ) : null
        }
      />

      <DemoNotice className="mb-4">
        The public online application form and SMS confirmations to parents are simulated — enquiries flagged as online were entered locally and no messages are sent.
      </DemoNotice>

      <StatGrid className="mb-6 xl:grid-cols-6">
        <StatCard label="Enquiries" value={stats.total} hint="This session" icon={Inbox} testId="stat-enquiries" />
        <StatCard
          label="Follow-ups due"
          value={stats.followUpsDue}
          hint="Due today or earlier"
          icon={CalendarClock}
          tone={stats.followUpsDue ? 'warning' : 'default'}
          onClick={() => setView('list')}
          testId="stat-follow-ups"
        />
        <StatCard label="Offers made" value={stats.offers} hint="Awaiting admission" icon={UserCheck} />
        <StatCard label="Admitted" value={stats.admittedThisMonth} hint="This month" icon={Users} tone="success" />
        <StatCard label="Conversion" value={formatPercent(stats.conversion)} hint="Admitted ÷ active enquiries" icon={Percent} />
        <StatCard label="Online applications" value={stats.online} hint="Via website form" icon={Globe} />
      </StatGrid>

      <Tabs value={view} onValueChange={setView}>
        <TabsList className="flex-wrap">
          <TabsTrigger value="pipeline" data-testid="view-pipeline">
            <KanbanSquare /> Pipeline
          </TabsTrigger>
          <TabsTrigger value="list" data-testid="view-list">
            <List /> List
          </TabsTrigger>
          <TabsTrigger value="seats" data-testid="view-seats">
            <Armchair /> Seats
          </TabsTrigger>
        </TabsList>
        <TabsContent value="pipeline">
          <PipelineBoard enquiries={(all.data ?? []).filter((e) => e.stage !== 'Lost')} loading={all.isLoading} onOpen={openEnquiry} />
          {all.data?.some((e) => e.stage === 'Lost') ? (
            <p className="mt-2 text-xs text-muted-foreground">
              {all.data.filter((e) => e.stage === 'Lost').length} lost enquiries are hidden here — filter the List view by stage to review them.
            </p>
          ) : null}
        </TabsContent>
        <TabsContent value="list">
          <EnquiryList onOpen={openEnquiry} />
        </TabsContent>
        <TabsContent value="seats">
          <SeatMatrixTable />
        </TabsContent>
      </Tabs>

      <EnquiryFormDialog open={createOpen} onOpenChange={setCreateOpen} onSaved={(e) => setSelectedId(e.id)} />
      <EnquiryDetailSheet enquiryId={selectedId} onClose={() => setSelectedId(undefined)} />
    </>
  );
}
