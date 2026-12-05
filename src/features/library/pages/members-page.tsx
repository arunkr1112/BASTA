import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { AddMemberDialog } from '@/features/library/components/add-member-dialog';
import { MemberHistorySheet } from '@/features/library/components/member-history-sheet';
import { ReasonDialog } from '@/features/library/components/reason-dialog';
import { useLibraryMembers, useLibraryMutations, useLoans } from '@/features/library/hooks';
import type { LibraryMember } from '@/features/library/types';

const ANY = '__any__';
const MEMBER_TYPES: LibraryMember['type'][] = ['Student', 'Staff'];

export function MembersPage() {
  const perms = usePermissions();
  const canEdit = perms.has('library:catalogue');
  const [type, setType] = useState<LibraryMember['type']>();
  const [blockedOnly, setBlockedOnly] = useState(false);
  const [addType, setAddType] = useState<LibraryMember['type']>();
  const [blocking, setBlocking] = useState<LibraryMember>();
  const [viewing, setViewing] = useState<LibraryMember>();

  const members = useLibraryMembers({ type, blockedOnly });
  const allMembers = useLibraryMembers();
  const loans = useLoans({ memberId: undefined, status: 'Issued' });
  const { setBlocked } = useLibraryMutations();

  const booksOutByMember = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of loans.data ?? []) map.set(l.memberId, (map.get(l.memberId) ?? 0) + 1);
    return map;
  }, [loans.data]);

  const rows = members.data ?? [];

  const columns = useMemo<ColumnDef<LibraryMember>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Name',
        cell: ({ row }) => (
          <div className="min-w-0">
            <div className="truncate font-medium">{row.original.name}</div>
            {row.original.classLabel ? <div className="truncate text-xs text-muted-foreground">Class {row.original.classLabel}</div> : null}
          </div>
        ),
      },
      { accessorKey: 'type', header: 'Type', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 100 },
      { id: 'class', header: 'Class', accessorFn: (r) => r.classLabel ?? '—', size: 100 },
      {
        id: 'booksOut',
        header: 'Books out',
        accessorFn: (r) => booksOutByMember.get(r.id) ?? 0,
        cell: ({ row }) => {
          const out = booksOutByMember.get(row.original.id) ?? 0;
          return (
            <span className="tabular">
              {out} / {row.original.maxBooks}
            </span>
          );
        },
        size: 100,
      },
      { accessorKey: 'maxBooks', header: 'Limit', cell: ({ getValue }) => <span className="tabular">{getValue<number>()}</span>, size: 80 },
      {
        id: 'blocked',
        header: 'Status',
        accessorFn: (r) => (r.blocked ? 'Blocked' : 'Active'),
        cell: ({ row }) => (row.original.blocked ? <Badge variant="destructive">Blocked</Badge> : <Badge variant="success">Active</Badge>),
        size: 100,
      },
      ...(canEdit
        ? [
            {
              id: 'actions',
              header: '',
              enableSorting: false,
              size: 120,
              cell: ({ row }) => (
                <div className="flex justify-end">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (row.original.blocked) {
                        setBlocked.mutate({ id: row.original.id, blocked: false });
                      } else {
                        setBlocking(row.original);
                      }
                    }}
                    data-testid="member-block-toggle"
                  >
                    {row.original.blocked ? 'Unblock' : 'Block'}
                  </Button>
                </div>
              ),
            } satisfies ColumnDef<LibraryMember>,
          ]
        : []),
    ],
    [canEdit, booksOutByMember, setBlocked],
  );

  if (members.isError) return <ErrorState onRetry={() => members.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Library"
        title="Members"
        description={`${rows.length} ${type ? type.toLowerCase() : 'library'} member${rows.length === 1 ? '' : 's'}${blockedOnly ? ', blocked only' : ''}.`}
        actions={
          canEdit ? (
            <>
              <Button variant="outline" onClick={() => setAddType('Student')} data-testid="add-student-member">
                <Plus /> Add student
              </Button>
              <Button onClick={() => setAddType('Staff')} data-testid="add-staff-member">
                <Plus /> Add staff
              </Button>
            </>
          ) : null
        }
      />

      <DataTable
        columns={columns}
        data={rows}
        loading={members.isLoading}
        searchPlaceholder="Search members"
        getRowId={(m) => m.id}
        onRowClick={setViewing}
        emptyTitle="No members match"
        emptyDescription={blockedOnly ? 'No members are currently blocked.' : 'Add a student or staff member to the library.'}
        testId="members-table"
        initialSorting={[{ id: 'name', desc: false }]}
        toolbar={
          <>
            <Select value={type ?? ANY} onValueChange={(v) => setType(v === ANY ? undefined : (v as LibraryMember['type']))}>
              <SelectTrigger className="w-[140px]" aria-label="Member type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>All types</SelectItem>
                {MEMBER_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={blockedOnly} onCheckedChange={setBlockedOnly} aria-label="Blocked only" data-testid="blocked-only" />
              Blocked only
            </label>
          </>
        }
      />

      {addType ? (
        <AddMemberDialog open={!!addType} onOpenChange={(o) => !o && setAddType(undefined)} type={addType} members={allMembers.data ?? []} />
      ) : null}

      <ReasonDialog
        open={!!blocking}
        onOpenChange={(o) => !o && setBlocking(undefined)}
        title={`Block ${blocking?.name ?? 'this member'}?`}
        description="They will not be able to borrow further books until unblocked."
        confirmLabel="Block member"
        destructive
        loading={setBlocked.isPending}
        testId="block-member"
        onConfirm={async (reason) => {
          if (!blocking) return;
          await setBlocked.mutateAsync({ id: blocking.id, blocked: true, reason });
        }}
      />

      <MemberHistorySheet member={viewing} onClose={() => setViewing(undefined)} />
    </>
  );
}
