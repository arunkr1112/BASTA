import type { ColumnDef } from '@tanstack/react-table';
import { Download, UserPlus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { PersonCell } from '@/features/shared/components/person-cell';
import { useStudents, useStudentsLookup } from '@/features/students/hooks';
import { useAllocations, useRouteOccupancy, useRoutes, useTransportLookup, useTransportMutations } from '@/features/transport/hooks';
import type { TransportAllocation } from '@/features/transport/types';
import { TRANSPORT_EYEBROW } from '@/features/transport/utils';
import { useDebounce } from '@/hooks/use-debounce';
import { downloadCsv } from '@/lib/csv';
import { formatDate, formatINR } from '@/lib/format';

const ANY = '__any__';

export function TransportAllocationPage() {
  const routes = useRoutes();
  const occupancy = useRouteOccupancy();
  const [routeFilter, setRouteFilter] = useState<string>();
  const [statusFilter, setStatusFilter] = useState<TransportAllocation['status']>();
  const allocations = useAllocations({ routeId: routeFilter, status: statusFilter });
  const lookup = useTransportLookup();
  const academics = useAcademicsLookup();
  const studentsLookup = useStudentsLookup();
  const { allocate, cancelAllocation } = useTransportMutations();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search);
  const matches = useStudents(debouncedSearch.trim().length >= 2 ? { search: debouncedSearch.trim(), status: 'Active' } : undefined);

  const [pickedStudentId, setPickedStudentId] = useState<string>();
  const [pickedRouteId, setPickedRouteId] = useState<string>();
  const [pickedStopId, setPickedStopId] = useState<string>();
  const [confirmCancel, setConfirmCancel] = useState<TransportAllocation | null>(null);

  const stopsOfPickedRoute = lookup.stopsOf(pickedRouteId);

  const kpis = useMemo(
    () =>
      (occupancy.data ?? []).map((o) => ({
        ...o,
        name: lookup.routeName(o.routeId),
        percent: o.seats ? Math.round((o.allocated / o.seats) * 100) : 0,
      })),
    [occupancy.data, lookup],
  );

  const waitingList = useMemo(() => (allocations.data ?? []).filter((a) => a.status === 'Waiting'), [allocations.data]);

  const columns = useMemo<ColumnDef<TransportAllocation>[]>(
    () => [
      {
        id: 'student',
        header: 'Student',
        accessorFn: (a) => studentsLookup.name(a.studentId),
        cell: ({ row }) => {
          const s = studentsLookup.get(row.original.studentId);
          return <PersonCell name={s?.name ?? row.original.studentId} sub={s?.admissionNo} />;
        },
      },
      { id: 'class', header: 'Class', accessorFn: (a) => academics.sectionLabel(studentsLookup.get(a.studentId)?.sectionId), size: 100 },
      { id: 'route', header: 'Route', accessorFn: (a) => lookup.routeName(a.routeId), size: 150 },
      { id: 'stop', header: 'Stop', accessorFn: (a) => lookup.stopName(a.stopId), size: 150 },
      { accessorKey: 'slab', header: 'Slab', cell: ({ getValue }) => <Badge variant="secondary">{getValue<string>()}</Badge>, size: 90 },
      { accessorKey: 'monthlyFee', header: 'Fee', cell: ({ getValue }) => formatINR(getValue<number>()), size: 100 },
      { accessorKey: 'since', header: 'Since', cell: ({ getValue }) => formatDate(getValue<string>()), size: 110 },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 100 },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) =>
          row.original.status !== 'Cancelled' ? (
            <div className="flex justify-end">
              <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); setConfirmCancel(row.original); }}>
                Cancel
              </Button>
            </div>
          ) : null,
      },
    ],
    [studentsLookup, academics, lookup],
  );

  const exportCsv = () =>
    downloadCsv(
      'transport-allocations',
      ['Student', 'Admission no', 'Class', 'Route', 'Stop', 'Slab', 'Monthly fee', 'Since', 'Status'],
      (allocations.data ?? []).map((a) => {
        const s = studentsLookup.get(a.studentId);
        return [s?.name, s?.admissionNo, academics.sectionLabel(s?.sectionId), lookup.routeName(a.routeId), lookup.stopName(a.stopId), a.slab, a.monthlyFee, a.since, a.status];
      }),
    );

  const submitAllocation = () => {
    if (!pickedStudentId || !pickedStopId) return;
    allocate.mutate(
      { studentId: pickedStudentId, stopId: pickedStopId },
      {
        onSuccess: () => {
          setPickedStudentId(undefined);
          setPickedRouteId(undefined);
          setPickedStopId(undefined);
          setSearch('');
        },
      },
    );
  };

  if (routes.isError || allocations.isError) {
    return (
      <ErrorState
        onRetry={() => {
          void routes.refetch();
          void allocations.refetch();
        }}
      />
    );
  }

  return (
    <>
      <PageHeader eyebrow={TRANSPORT_EYEBROW} title="Student Allocation" description="Assign students to a route and stop, and track seats against capacity." />

      <Section title="Route capacity" className="mb-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {kpis.map((k) => (
            <div key={k.routeId} className="rounded-xl border border-line p-3">
              <div className="mb-1 flex items-center justify-between text-sm font-medium">
                <span className="truncate">{k.name}</span>
                <span className="tabular text-muted-foreground">
                  {k.allocated}/{k.seats || '—'}
                </span>
              </div>
              <Progress value={Math.min(100, k.percent)} indicatorClassName={k.percent >= 100 ? 'bg-destructive' : k.percent >= 85 ? 'bg-amber-ink' : undefined} />
              {k.waiting ? <div className="mt-1 text-xs text-amber-ink">{k.waiting} waiting</div> : null}
            </div>
          ))}
        </div>
      </Section>

      <Section title="Allocate transport" description="Search a student, then choose a route and stop" className="mb-4">
        <div className="grid gap-3 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-muted-foreground" htmlFor="allocate-student-search">
              Student
            </label>
            <Select
              value={pickedStudentId ?? ''}
              onValueChange={(v) => setPickedStudentId(v)}
            >
              <SelectTrigger aria-label="Student" className="w-full">
                <SelectValue placeholder={search.trim().length < 2 ? 'Type to search…' : 'Select a student'} />
              </SelectTrigger>
              <SelectContent>
                {(matches.data ?? []).map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name} · {s.admissionNo} · {academics.sectionLabel(s.sectionId)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              id="allocate-student-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or admission no (min 2 chars)"
              className="mt-2"
              data-testid="allocate-student-search"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Route</label>
            <Select
              value={pickedRouteId ?? ''}
              onValueChange={(v) => {
                setPickedRouteId(v);
                setPickedStopId(undefined);
              }}
            >
              <SelectTrigger aria-label="Route">
                <SelectValue placeholder="Select route" />
              </SelectTrigger>
              <SelectContent>
                {(routes.data ?? [])
                  .filter((r) => r.active)
                  .map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Stop</label>
            <Select value={pickedStopId ?? ''} onValueChange={setPickedStopId} disabled={!pickedRouteId}>
              <SelectTrigger aria-label="Stop">
                <SelectValue placeholder="Select stop" />
              </SelectTrigger>
              <SelectContent>
                {stopsOfPickedRoute.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name} · {s.slab}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="mt-3 flex justify-end">
          <Button onClick={submitAllocation} disabled={!pickedStudentId || !pickedStopId} loading={allocate.isPending} data-testid="allocate-submit">
            <UserPlus /> Allocate
          </Button>
        </div>
      </Section>

      <Section
        title="Allocations"
        actions={
          <Button variant="outline" onClick={exportCsv} disabled={!allocations.data?.length}>
            <Download /> Export CSV
          </Button>
        }
      >
        <DataTable
          columns={columns}
          data={allocations.data ?? []}
          loading={allocations.isLoading}
          searchPlaceholder="Search allocations"
          getRowId={(a) => a.id}
          emptyTitle="No allocations match"
          testId="allocations-table"
          toolbar={
            <>
              <Select value={routeFilter ?? ANY} onValueChange={(v) => setRouteFilter(v === ANY ? undefined : v)}>
                <SelectTrigger className="w-[160px]" aria-label="Filter by route">
                  <SelectValue placeholder="All routes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ANY}>All routes</SelectItem>
                  {(routes.data ?? []).map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={statusFilter ?? ANY} onValueChange={(v) => setStatusFilter(v === ANY ? undefined : (v as TransportAllocation['status']))}>
                <SelectTrigger className="w-[130px]" aria-label="Filter by status">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ANY}>Active + waiting</SelectItem>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Waiting">Waiting</SelectItem>
                  <SelectItem value="Cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </>
          }
        />
      </Section>

      {waitingList.length ? (
        <Section title="Waiting list" description="Allocated once a seat frees up on the route" className="mt-4">
          <ul className="divide-y divide-line">
            {waitingList.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <PersonCell name={studentsLookup.name(a.studentId)} sub={lookup.routeName(a.routeId)} />
                <Badge variant="warning">Waiting since {formatDate(a.since)}</Badge>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      <ConfirmDialog
        open={!!confirmCancel}
        onOpenChange={(open) => !open && setConfirmCancel(null)}
        title="Cancel this transport allocation?"
        description={confirmCancel ? `${studentsLookup.name(confirmCancel.studentId)} will be removed from ${lookup.routeName(confirmCancel.routeId)}.` : undefined}
        destructive
        confirmLabel="Cancel allocation"
        onConfirm={() => {
          if (confirmCancel) cancelAllocation.mutate(confirmCancel.id);
        }}
      />
    </>
  );
}
