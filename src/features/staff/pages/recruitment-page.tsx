import type { ColumnDef } from '@tanstack/react-table';
import { Plus, UserPlus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { ApplicantDialog } from '@/features/staff/components/applicant-dialog';
import { VacancyDialog } from '@/features/staff/components/vacancy-dialog';
import { useApplicants, useStaffMutations, useVacancies } from '@/features/staff/hooks';
import { APPLICANT_STAGES, VACANCY_STATUSES } from '@/features/staff/schemas';
import type { Applicant, Vacancy } from '@/features/staff/types';
import { formatDate } from '@/lib/format';

export function RecruitmentPage() {
  const perms = usePermissions();
  const vacancies = useVacancies();
  const applicants = useApplicants();
  const { updateVacancy, updateApplicant } = useStaffMutations();

  const [selectedId, setSelectedId] = useState<string>();
  const [vacancyOpen, setVacancyOpen] = useState(false);
  const [applicantOpen, setApplicantOpen] = useState(false);

  const list = useMemo(() => vacancies.data ?? [], [vacancies.data]);
  const selected = list.find((v) => v.id === selectedId) ?? list[0];
  const canEdit = perms.has('staff:create') || perms.has('staff:edit');

  const countByVacancy = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of applicants.data ?? []) m.set(a.vacancyId, (m.get(a.vacancyId) ?? 0) + 1);
    return m;
  }, [applicants.data]);

  const selectedApplicants = useMemo(() => (applicants.data ?? []).filter((a) => a.vacancyId === selected?.id), [applicants.data, selected?.id]);

  const stats = useMemo(() => {
    const open = list.filter((v) => v.status !== 'Closed');
    const all = applicants.data ?? [];
    return {
      openPositions: open.reduce((a, v) => a + v.openings, 0),
      applicants: all.length,
      interviews: all.filter((a) => a.stage === 'Interview scheduled').length,
      offered: all.filter((a) => a.stage === 'Offered' || a.stage === 'Joined').length,
    };
  }, [list, applicants.data]);

  const columns = useMemo<ColumnDef<Vacancy>[]>(
    () => [
      { accessorKey: 'title', header: 'Position', cell: ({ row }) => <div><div className="font-medium">{row.original.title}</div><div className="text-xs text-muted-foreground">{row.original.department}</div></div> },
      { accessorKey: 'openings', header: 'Openings', size: 90 },
      { id: 'applicants', header: 'Applicants', accessorFn: (v) => countByVacancy.get(v.id) ?? 0, size: 100 },
      { accessorKey: 'deadline', header: 'Deadline', cell: ({ getValue }) => formatDate(getValue<string>()), size: 110 },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 110 },
    ],
    [countByVacancy],
  );

  if (vacancies.isError) return <ErrorState onRetry={() => vacancies.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Teachers & Staff"
        title="Recruitment"
        description="Vacancies and the applicant pipeline from application to joining."
        actions={
          canEdit ? (
            <Button onClick={() => setVacancyOpen(true)} data-testid="post-vacancy">
              <Plus /> Post vacancy
            </Button>
          ) : null
        }
      />

      <StatGrid className="mb-6">
        <StatCard label="Open positions" value={stats.openPositions} />
        <StatCard label="Applicants" value={stats.applicants} />
        <StatCard label="Interviews scheduled" value={stats.interviews} tone={stats.interviews ? 'warning' : 'default'} />
        <StatCard label="Offered / joined" value={stats.offered} tone="success" />
      </StatGrid>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <Section title="Vacancies" description="Select a vacancy to manage its applicants.">
          <DataTable
            columns={columns}
            data={list}
            loading={vacancies.isLoading}
            searchPlaceholder="Search positions"
            paginate={false}
            onRowClick={(v) => setSelectedId(v.id)}
            getRowId={(v) => v.id}
            rowClassName={(row) => (row.original.id === selected?.id ? 'bg-teal-soft/40' : undefined)}
            emptyTitle="No vacancies posted"
            emptyAction={canEdit ? <Button size="sm" onClick={() => setVacancyOpen(true)}>Post vacancy</Button> : undefined}
            testId="vacancies-table"
          />
        </Section>

        <Section
          title={selected ? selected.title : 'Applicants'}
          description={selected ? `${selected.department} · ${selected.openings} opening${selected.openings === 1 ? '' : 's'} · deadline ${formatDate(selected.deadline)}` : undefined}
          actions={
            selected && canEdit ? (
              <div className="flex items-center gap-2">
                <Select value={selected.status} onValueChange={(v) => updateVacancy.mutate({ id: selected.id, patch: { status: v as Vacancy['status'] } })}>
                  <SelectTrigger className="h-8 w-[130px]" aria-label="Vacancy status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {VACANCY_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button size="sm" onClick={() => setApplicantOpen(true)} data-testid="add-applicant">
                  <UserPlus /> Add applicant
                </Button>
              </div>
            ) : null
          }
        >
          {!selected ? (
            <EmptyState compact title="No vacancy selected" />
          ) : selectedApplicants.length ? (
            <Table data-testid="applicants-table">
              <TableHeader>
                <TableRow>
                  <TableHead>Applicant</TableHead>
                  <TableHead>Qualification</TableHead>
                  <TableHead>Exp</TableHead>
                  <TableHead>Mobile</TableHead>
                  <TableHead>Stage</TableHead>
                  <TableHead>Interview</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {selectedApplicants.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium">{a.name}</TableCell>
                    <TableCell className="text-muted-foreground">{a.qualification}</TableCell>
                    <TableCell className="tabular">{a.experienceYears} y</TableCell>
                    <TableCell className="tabular">{a.mobile}</TableCell>
                    <TableCell>
                      {canEdit ? (
                        <Select value={a.stage} onValueChange={(v) => updateApplicant.mutate({ id: a.id, patch: { stage: v as Applicant['stage'] } })}>
                          <SelectTrigger className="h-8 w-[170px]" aria-label={`Stage for ${a.name}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {APPLICANT_STAGES.map((s) => (
                              <SelectItem key={s} value={s}>
                                {s}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <StatusBadge status={a.stage} />
                      )}
                    </TableCell>
                    <TableCell>
                      {canEdit && a.stage === 'Interview scheduled' ? (
                        <Input type="date" value={a.interviewOn ?? ''} onChange={(e) => updateApplicant.mutate({ id: a.id, patch: { interviewOn: e.target.value || undefined } })} className="h-8 w-[150px]" aria-label={`Interview date for ${a.name}`} />
                      ) : (
                        <span className="text-muted-foreground">{formatDate(a.interviewOn)}</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <EmptyState compact title="No applicants yet" description="Add applicants as they come in." action={canEdit ? <Button size="sm" variant="outline" onClick={() => setApplicantOpen(true)}>Add applicant</Button> : undefined} />
          )}
        </Section>
      </div>

      <VacancyDialog open={vacancyOpen} onOpenChange={setVacancyOpen} onCreated={setSelectedId} />
      {selected ? <ApplicantDialog key={selected.id} vacancyId={selected.id} vacancyTitle={selected.title} open={applicantOpen} onOpenChange={setApplicantOpen} /> : null}
    </>
  );
}
