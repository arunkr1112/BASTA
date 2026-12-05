import type { ColumnDef } from '@tanstack/react-table';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { DietDialog } from '@/features/hostel/components/diet-dialog';
import { EditMenuDialog } from '@/features/hostel/components/edit-menu-dialog';
import { NumberInput } from '@/features/hostel/components/number-input';
import { useHostelMutations, useMessAttendance, useMessMenu, useSpecialDiets } from '@/features/hostel/hooks';
import type { MessAttendance, MessMenu, SpecialDiet } from '@/features/hostel/types';
import { useStudentsLookup } from '@/features/students/hooks';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const DAY_LABELS: Record<number, string> = { 0: 'Sunday', 1: 'Monday', 2: 'Tuesday', 3: 'Wednesday', 4: 'Thursday', 5: 'Friday', 6: 'Saturday' };
const MEALS: MessAttendance['meal'][] = ['Breakfast', 'Lunch', 'Snacks', 'Dinner'];

interface MenuRow {
  day: number;
  menu?: MessMenu;
}

export function HostelMessPage() {
  const perms = usePermissions();
  const canManage = perms.has('hostel:mess');

  const menu = useMessMenu();
  const attendance = useMessAttendance(DEMO_TODAY_ISO);
  const diets = useSpecialDiets();
  const studentsLookup = useStudentsLookup();
  const { removeDiet } = useHostelMutations();

  const [editDay, setEditDay] = useState<number | null>(null);
  const [dietDialogOpen, setDietDialogOpen] = useState(false);
  const [editDiet, setEditDiet] = useState<SpecialDiet | null>(null);
  const [removeTarget, setRemoveTarget] = useState<SpecialDiet | null>(null);

  const menuByDay = useMemo(() => new Map((menu.data ?? []).map((m) => [m.day, m])), [menu.data]);
  const attendanceByMeal = useMemo(() => new Map((attendance.data ?? []).map((a) => [a.meal, a])), [attendance.data]);

  const menuRows = useMemo<MenuRow[]>(() => DAY_ORDER.map((day) => ({ day, menu: menuByDay.get(day) })), [menuByDay]);

  const menuColumns = useMemo<ColumnDef<MenuRow>[]>(
    () => [
      { id: 'day', header: 'Day', accessorFn: (r) => DAY_LABELS[r.day], size: 110 },
      { id: 'breakfast', header: 'Breakfast', accessorFn: (r) => r.menu?.breakfast ?? '—' },
      { id: 'lunch', header: 'Lunch', accessorFn: (r) => r.menu?.lunch ?? '—' },
      { id: 'snacks', header: 'Snacks', accessorFn: (r) => r.menu?.snacks ?? '—' },
      { id: 'dinner', header: 'Dinner', accessorFn: (r) => r.menu?.dinner ?? '—' },
      ...(canManage
        ? [
            {
              id: 'actions',
              header: '',
              enableSorting: false,
              cell: ({ row }: { row: { original: MenuRow } }) => (
                <Button variant="ghost" size="icon-sm" aria-label={`Edit ${DAY_LABELS[row.original.day]}'s menu`} onClick={() => setEditDay(row.original.day)}>
                  <Pencil className="size-4" />
                </Button>
              ),
              size: 60,
            } satisfies ColumnDef<MenuRow>,
          ]
        : []),
    ],
    [canManage],
  );

  const dietColumns = useMemo<ColumnDef<SpecialDiet>[]>(
    () => [
      { id: 'student', header: 'Student', accessorFn: (d) => studentsLookup.name(d.studentId) },
      { accessorKey: 'diet', header: 'Diet' },
      { accessorKey: 'notes', header: 'Notes', cell: ({ getValue }) => <span className="text-sm text-muted-foreground">{getValue<string>() || '—'}</span> },
      ...(canManage
        ? [
            {
              id: 'actions',
              header: '',
              enableSorting: false,
              cell: ({ row }: { row: { original: SpecialDiet } }) => (
                <div className="flex justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Edit diet for ${studentsLookup.name(row.original.studentId)}`}
                    onClick={() => {
                      setEditDiet(row.original);
                      setDietDialogOpen(true);
                    }}
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <Button variant="ghost" size="icon-sm" aria-label={`Remove diet for ${studentsLookup.name(row.original.studentId)}`} onClick={() => setRemoveTarget(row.original)}>
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              ),
              size: 90,
            } satisfies ColumnDef<SpecialDiet>,
          ]
        : []),
    ],
    [studentsLookup, canManage],
  );

  if (menu.isError || diets.isError) {
    return (
      <ErrorState
        onRetry={() => {
          void menu.refetch();
          void diets.refetch();
        }}
      />
    );
  }

  return (
    <>
      <PageHeader eyebrow="Hostel" title="Mess Management" description="Weekly menu, today's meal attendance and special diets." />

      <Section title="Weekly menu" className="mb-6">
        <DataTable columns={menuColumns} data={menuRows} loading={menu.isLoading} searchable={false} paginate={false} getRowId={(r) => String(r.day)} testId="menu-table" />
      </Section>

      <Section title="Today's mess attendance" description="Record how many boarders were present for each meal." className="mb-6">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {MEALS.map((meal) => (
            <MealAttendanceCard key={`${meal}-${attendanceByMeal.get(meal)?.present ?? 'none'}`} meal={meal} record={attendanceByMeal.get(meal)} canManage={canManage} loading={attendance.isLoading} />
          ))}
        </div>
      </Section>

      <Section
        title="Special diets"
        description="Flagged diet requirements for the mess staff."
        actions={
          canManage ? (
            <Button
              size="sm"
              onClick={() => {
                setEditDiet(null);
                setDietDialogOpen(true);
              }}
            >
              <Plus /> Add diet
            </Button>
          ) : null
        }
      >
        <DataTable columns={dietColumns} data={diets.data ?? []} loading={diets.isLoading} searchPlaceholder="Search diets" getRowId={(d) => d.id} emptyTitle="No special diets recorded" testId="diets-table" />
      </Section>

      <EditMenuDialog open={editDay !== null} onOpenChange={(v) => !v && setEditDay(null)} day={editDay ?? 0} menu={editDay !== null ? menuByDay.get(editDay) : undefined} />
      <DietDialog open={dietDialogOpen} onOpenChange={setDietDialogOpen} diet={editDiet} />
      <ConfirmDialog
        open={!!removeTarget}
        onOpenChange={(v) => !v && setRemoveTarget(null)}
        title="Remove this special diet?"
        description={removeTarget ? `${studentsLookup.name(removeTarget.studentId)}'s diet flag will be removed.` : undefined}
        confirmLabel="Remove"
        destructive
        onConfirm={async () => {
          if (removeTarget) await removeDiet.mutateAsync(removeTarget.id);
        }}
      />
    </>
  );
}

function MealAttendanceCard({ meal, record, canManage, loading }: { meal: MessAttendance['meal']; record?: MessAttendance; canManage: boolean; loading: boolean }) {
  const { recordMessAttendance } = useHostelMutations();
  const [present, setPresent] = useState(record?.present ?? 0);

  const save = () => recordMessAttendance.mutate({ date: DEMO_TODAY_ISO, meal, present });

  return (
    <div className="rounded-2xl border border-line bg-card p-4" data-testid={`meal-card-${meal.toLowerCase()}`}>
      <div className="font-medium">{meal}</div>
      <div className="mt-1 text-xs text-muted-foreground">{loading ? '…' : record ? `${record.present} of ${record.total} present` : 'Not recorded yet'}</div>
      {canManage ? (
        <div className="mt-3 flex items-center gap-2">
          <NumberInput value={present} onChange={setPresent} className="h-9" aria-label={`Present for ${meal}`} />
          <Button size="sm" variant="outline" loading={recordMessAttendance.isPending} onClick={save}>
            Save
          </Button>
        </div>
      ) : null}
    </div>
  );
}
