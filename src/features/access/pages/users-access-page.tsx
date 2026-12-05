import type { ColumnDef } from '@tanstack/react-table';
import { KeyRound, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { PageHeader } from '@/components/page-header';
import { DemoNotice, Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AssignRolesDialog } from '@/features/access/components/assign-roles-dialog';
import { useAccessMutations, useRoleAssignments, useRoleDefinitions } from '@/features/access/hooks/use-role-definitions';
import type { RoleAssignment } from '@/features/access/types';
import { useAuditEvents } from '@/features/audit/hooks';
import { formatDateTime } from '@/lib/format';
import { DEMO_USERS } from '@/mocks/demo-users';

export function UsersAccessPage() {
  const roles = useRoleDefinitions();
  const assignments = useRoleAssignments();
  const logins = useAuditEvents({ search: 'login' });
  const m = useAccessMutations();
  const [assignFor, setAssignFor] = useState<RoleAssignment | null>(null);
  const [removeFor, setRemoveFor] = useState<RoleAssignment | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [invite, setInvite] = useState({ userName: '', designation: '', department: '', roleIds: [] as string[] });

  const roleList = useMemo(() => roles.data ?? [], [roles.data]);
  const lastLogin = useMemo(() => {
    const map = new Map<string, string>();
    for (const e of logins.data ?? []) if (/login/i.test(e.action) && !map.has(e.actor)) map.set(e.actor, e.at);
    return map;
  }, [logins.data]);

  const columns = useMemo<ColumnDef<RoleAssignment>[]>(
    () => [
      { accessorKey: 'userName', header: 'Name', cell: ({ row }) => <span className="font-medium">{row.original.userName}</span> },
      { accessorKey: 'designation', header: 'Designation', cell: ({ getValue }) => getValue<string>() ?? '—' },
      { accessorKey: 'department', header: 'Department', cell: ({ getValue }) => getValue<string>() ?? '—' },
      {
        id: 'roles',
        header: 'Roles',
        accessorFn: (a) => a.roleIds.map((r) => roleList.find((x) => x.id === r)?.name ?? r).join(', '),
        cell: ({ row }) => <div className="flex flex-wrap gap-1">{row.original.roleIds.map((rid) => <StatusBadge key={rid} status={roleList.find((r) => r.id === rid)?.name ?? rid} />)}</div>,
      },
      {
        id: 'login',
        header: 'Sign-in',
        accessorFn: (a) => (DEMO_USERS.some((u) => u.id === a.userId) ? 'Demo persona' : 'Invited'),
        cell: ({ row }) => {
          const demo = DEMO_USERS.some((u) => u.id === row.original.userId);
          const last = lastLogin.get(row.original.userName);
          return <div className="text-sm"><StatusBadge status={demo ? 'Active' : 'Invited'} /><div className="mt-0.5 text-xs text-muted-foreground">{last ? `Last sign-in ${formatDateTime(last)}` : 'No sign-in recorded'}</div></div>;
        },
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex justify-end gap-1">
            <Button variant="outline" size="sm" onClick={() => setAssignFor(row.original)}>Edit roles</Button>
            <Button variant="ghost" size="icon-sm" aria-label="Remove user" onClick={() => setRemoveFor(row.original)}><Trash2 /></Button>
          </div>
        ),
      },
    ],
    [roleList, lastLogin],
  );

  const data = assignments.data ?? [];
  const admins = data.filter((a) => a.roleIds.includes('admin')).length;
  const multi = data.filter((a) => a.roleIds.length > 1).length;

  return (
    <>
      <PageHeader
        eyebrow="Settings"
        title="Users & Access"
        description="Who can sign in and with which roles. Permissions for each role live in Roles & Permissions."
        actions={
          <>
            <Button variant="outline" asChild><Link to="/settings/roles"><KeyRound /> Roles & Permissions</Link></Button>
            <Button onClick={() => setInviteOpen(true)} data-testid="invite-user"><Plus /> Add user</Button>
          </>
        }
      />
      <StatGrid className="mb-6">
        <StatCard label="Users" value={data.length} />
        <StatCard label="Admins" value={admins} tone={admins === 1 ? 'warning' : 'default'} hint={admins === 1 ? 'Only one admin — add a backup' : undefined} />
        <StatCard label="Multi-role users" value={multi} />
        <StatCard label="Roles" value={roleList.length} hint={`${roleList.filter((r) => !r.builtIn).length} custom`} />
      </StatGrid>
      <DemoNotice className="mb-4">Sign-in here is a demo role switcher. Passwords, OTP and lockouts will be enforced by the backend.</DemoNotice>
      <Section title="Login policy" className="mb-4">
        <div className="grid gap-3 text-sm sm:grid-cols-3">
          <div className="rounded-lg border border-line p-3"><div className="text-xs text-muted-foreground uppercase">Sign-in method</div><div className="font-medium">Mobile number + OTP</div></div>
          <div className="rounded-lg border border-line p-3"><div className="text-xs text-muted-foreground uppercase">Password rules</div><div className="font-medium">8+ characters, rotate every 90 days</div></div>
          <div className="rounded-lg border border-line p-3"><div className="text-xs text-muted-foreground uppercase">Lockout</div><div className="font-medium">5 failed attempts → 15 minutes</div></div>
        </div>
      </Section>
      <DataTable columns={columns} data={data} loading={assignments.isLoading} searchPlaceholder="Search users" getRowId={(a) => a.userId} testId="users-table" />

      <AssignRolesDialog open={!!assignFor} onOpenChange={(o) => !o && setAssignFor(null)} assignment={assignFor} roles={roleList} saving={m.setAssignment.isPending} onSave={(roleIds) => m.setAssignment.mutateAsync({ userId: assignFor!.userId, roleIds })} />
      <ConfirmDialog
        open={!!removeFor}
        onOpenChange={(o) => !o && setRemoveFor(null)}
        title={`Remove ${removeFor?.userName}?`}
        description="They will no longer be able to sign in. Their records in other modules are kept."
        confirmLabel="Remove user"
        destructive
        onConfirm={async () => {
          if (removeFor) await m.removeUser.mutateAsync(removeFor.userId);
        }}
      />

      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add a user</DialogTitle>
            <DialogDescription>In production an invite SMS/email is sent. Here the user appears immediately.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1.5"><Label htmlFor="inv-name">Full name</Label><Input id="inv-name" value={invite.userName} onChange={(e) => setInvite({ ...invite, userName: e.target.value })} data-testid="invite-name" /></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5"><Label htmlFor="inv-desig">Designation</Label><Input id="inv-desig" value={invite.designation} onChange={(e) => setInvite({ ...invite, designation: e.target.value })} /></div>
              <div className="grid gap-1.5"><Label htmlFor="inv-dept">Department</Label><Input id="inv-dept" value={invite.department} onChange={(e) => setInvite({ ...invite, department: e.target.value })} /></div>
            </div>
            <div className="grid gap-1.5">
              <Label>Roles</Label>
              <div className="grid grid-cols-2 gap-1.5">
                {roleList.map((r) => (
                  <label key={r.id} className="flex items-center gap-2 text-sm">
                    <Checkbox checked={invite.roleIds.includes(r.id)} onCheckedChange={(v) => setInvite({ ...invite, roleIds: v === true ? [...invite.roleIds, r.id] : invite.roleIds.filter((x) => x !== r.id) })} />
                    {r.name}
                  </label>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setInviteOpen(false)}>Cancel</Button>
            <Button
              disabled={invite.userName.trim().length < 2 || !invite.roleIds.length}
              loading={m.createUser.isPending}
              data-testid="invite-save"
              onClick={() => m.createUser.mutate({ userName: invite.userName.trim(), designation: invite.designation || undefined, department: invite.department || undefined, roleIds: invite.roleIds }, { onSuccess: () => { setInviteOpen(false); setInvite({ userName: '', designation: '', department: '', roleIds: [] }); } })}
            >
              Add user
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
