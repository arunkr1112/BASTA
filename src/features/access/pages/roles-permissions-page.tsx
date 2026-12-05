import { Plus, RotateCcw, Shield, Trash2, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { DemoNotice, Section } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { AssignRolesDialog } from '@/features/access/components/assign-roles-dialog';
import { PermissionMatrix } from '@/features/access/components/permission-matrix';
import { ScopeRuleDialog } from '@/features/access/components/scope-rule-dialog';
import { useAccessMutations, useRoleAssignments, useRoleDefinitions, useScopeRules } from '@/features/access/hooks/use-role-definitions';
import { describePermission } from '@/features/access/lib';
import type { RoleAssignment, RoleDefinition } from '@/features/access/types';
import { cn } from '@/lib/utils';
import { allPermissions, type Permission } from '@/types/access';

const TOTAL = allPermissions().length;

/** Draft editor for one role; keyed by role id so the draft resets when the selection changes. */
function RoleEditor({ role, saving, onSave }: { role: RoleDefinition; saving: boolean; onSave: (permissions: Permission[]) => void }) {
  const [draft, setDraft] = useState<Set<Permission>>(() => new Set(role.permissions));
  const dirty = useMemo(() => draft.size !== role.permissions.length || role.permissions.some((p) => !draft.has(p)), [draft, role.permissions]);
  const locked = role.id === 'admin';
  return (
    <>
      {locked ? <DemoNotice className="mb-3">The Admin role always has every permission and cannot be edited, so the school can never lock itself out.</DemoNotice> : null}
      <PermissionMatrix value={draft} onChange={setDraft} readOnly={locked} />
      {!locked ? (
        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="text-sm text-muted-foreground">{dirty ? <span className="text-amber-ink">Unsaved changes</span> : `${draft.size} permissions enabled`}</div>
          <div className="flex gap-2">
            <Button variant="outline" disabled={!dirty} onClick={() => setDraft(new Set(role.permissions))}>
              Discard
            </Button>
            <Button disabled={!dirty} loading={saving} data-testid="save-permissions" onClick={() => onSave([...draft])}>
              Save changes
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}

export function RolesPermissionsPage() {
  const [params, setParams] = useSearchParams();
  const roles = useRoleDefinitions();
  const assignments = useRoleAssignments();
  const scopes = useScopeRules();
  const m = useAccessMutations();

  const tab = params.get('tab') ?? 'roles';
  const selectedId = params.get('role') ?? 'admin';
  const selected = roles.data?.find((r) => r.id === selectedId) ?? roles.data?.[0];

  const [addOpen, setAddOpen] = useState(false);
  const [newRole, setNewRole] = useState({ name: '', description: '', copyFrom: '' });
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [assignFor, setAssignFor] = useState<RoleAssignment | null>(null);
  const [scopeOpen, setScopeOpen] = useState(false);

  if (roles.isLoading || assignments.isLoading || scopes.isLoading) return <PageSkeleton />;
  const roleList = roles.data ?? [];
  const usersOf = (roleId: string) => (assignments.data ?? []).filter((a) => a.roleIds.includes(roleId));

  return (
    <>
      <PageHeader
        eyebrow="Settings"
        title="Roles & Permissions"
        description="Decide who can do what. Give people one or more roles, and fine-tune what each role may do in every module."
        actions={
          <Button onClick={() => setAddOpen(true)} data-testid="add-role">
            <Plus /> Add custom role
          </Button>
        }
      />

      <Tabs value={tab} onValueChange={(v) => setParams({ tab: v, role: selectedId }, { replace: true })}>
        <TabsList>
          <TabsTrigger value="roles"><Shield /> Roles & permissions</TabsTrigger>
          <TabsTrigger value="users"><Users /> People & their roles</TabsTrigger>
          <TabsTrigger value="scope">Limit to specific classes</TabsTrigger>
        </TabsList>

        <TabsContent value="roles">
          <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
            <div className="overflow-hidden rounded-2xl border border-line bg-card">
              <div className="border-b border-line px-4 py-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Roles ({roleList.length})</div>
              <ul>
                {roleList.map((r) => {
                  const active = r.id === selected?.id;
                  return (
                    <li key={r.id}>
                      <button
                        type="button"
                        data-testid={`role-${r.id}`}
                        onClick={() => setParams({ tab: 'roles', role: r.id }, { replace: true })}
                        className={cn('flex w-full flex-col items-start gap-0.5 border-l-[3px] px-4 py-3 text-left transition-colors hover:bg-paper-2/60', active ? 'border-navy bg-paper-2' : 'border-transparent')}
                      >
                        <span className="flex items-center gap-1.5 font-medium">
                          {r.name}
                          {!r.builtIn ? <Badge variant="info">Custom</Badge> : null}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {usersOf(r.id).length} {usersOf(r.id).length === 1 ? 'person' : 'people'} · {r.permissions.length} / {TOTAL} permissions
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {selected ? (
              <Section
                title={selected.name}
                description={selected.description}
                actions={
                  <>
                    {selected.builtIn && selected.id !== 'admin' ? (
                      <Button variant="outline" size="sm" onClick={() => setResetOpen(true)}>
                        <RotateCcw /> Reset to default
                      </Button>
                    ) : null}
                    {!selected.builtIn ? (
                      <Button variant="ghost" size="sm" onClick={() => setDeleteOpen(true)}>
                        <Trash2 /> Delete role
                      </Button>
                    ) : null}
                  </>
                }
              >
                <RoleEditor
                  key={`${selected.id}:${selected.updatedAt}`}
                  role={selected}
                  saving={m.updateRole.isPending}
                  onSave={(permissions) => m.updateRole.mutate({ id: selected.id, patch: { permissions } })}
                />
                {usersOf(selected.id).length ? (
                  <div className="mt-5 border-t border-line pt-4">
                    <div className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">People with this role</div>
                    <div className="flex flex-wrap gap-1.5">
                      {usersOf(selected.id).map((a) => (
                        <Badge key={a.userId} variant="secondary">{a.userName}</Badge>
                      ))}
                    </div>
                  </div>
                ) : null}
              </Section>
            ) : null}
          </div>
        </TabsContent>

        <TabsContent value="users">
          <Section title="People and their roles" description="Each person's access is the sum of all their roles.">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Designation</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Roles</TableHead>
                  <TableHead>Permissions</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {(assignments.data ?? []).sort((a, b) => a.userName.localeCompare(b.userName)).map((a) => {
                  const eff = new Set(roleList.filter((r) => a.roleIds.includes(r.id)).flatMap((r) => r.permissions));
                  return (
                    <TableRow key={a.userId}>
                      <TableCell className="font-medium">{a.userName}</TableCell>
                      <TableCell>{a.designation ?? '—'}</TableCell>
                      <TableCell>{a.department ?? '—'}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {a.roleIds.map((rid) => <StatusBadge key={rid} status={roleList.find((r) => r.id === rid)?.name ?? rid} />)}
                        </div>
                      </TableCell>
                      <TableCell className="tabular">{eff.size} / {TOTAL}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="outline" size="sm" onClick={() => setAssignFor(a)} data-testid={`edit-roles-${a.userId}`}>Edit roles</Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Section>
          <Section title="How multiple roles work" className="mt-4">
            <div className="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr_auto_1fr]">
              <div className="rounded-xl border border-line p-4"><div className="font-medium">Teacher</div><div className="text-sm text-muted-foreground">Mark attendance, enter marks, assign homework</div></div>
              <div className="text-center font-display text-2xl">+</div>
              <div className="rounded-xl border border-line p-4"><div className="font-medium">Librarian</div><div className="text-sm text-muted-foreground">Issue and return books, manage the catalogue</div></div>
              <div className="text-center font-display text-2xl">=</div>
              <div className="rounded-xl border border-teal-ink/30 bg-teal-soft p-4"><div className="font-medium text-teal-ink">Both</div><div className="text-sm text-teal-ink/80">Priya Singh teaches Class 1-A and runs the library desk.</div></div>
            </div>
          </Section>
        </TabsContent>

        <TabsContent value="scope">
          <Section
            title="Limit a permission to specific classes"
            description="Without a rule, a permission applies everywhere in that module. Add a rule to restrict or extend it to particular classes."
            actions={<Button onClick={() => setScopeOpen(true)} data-testid="add-scope"><Plus /> Add rule</Button>}
          >
            {scopes.data?.length ? (
              <Table>
                <TableHeader>
                  <TableRow><TableHead>Role</TableHead><TableHead>Permission</TableHead><TableHead>Applies to</TableHead><TableHead /></TableRow>
                </TableHeader>
                <TableBody>
                  {scopes.data.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">{roleList.find((r) => r.id === s.roleId)?.name ?? s.roleId}</TableCell>
                      <TableCell>{describePermission(s.permission)}</TableCell>
                      <TableCell><StatusBadge status={s.label} /></TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon-sm" aria-label="Remove rule" onClick={() => m.removeScope.mutate(s.id)}><Trash2 /></Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <EmptyState compact title="No scope rules" description="Permissions currently apply to all classes." />
            )}
            <div className="mt-4 rounded-xl border border-line p-4 text-sm">
              <div className="font-medium">Example</div>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-muted-foreground">
                <Badge variant="secondary">Role: Teacher</Badge>→<Badge variant="secondary">Attendance → Mark</Badge>→<Badge variant="success">Class 7-A, Class 7-B</Badge>
                <span className="ml-1">lets a teacher mark attendance for Class 7 even though it is not their own class.</span>
              </div>
            </div>
          </Section>
        </TabsContent>
      </Tabs>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add a custom role</DialogTitle>
            <DialogDescription>Start empty or copy permissions from an existing role, then adjust.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1.5"><Label htmlFor="role-name">Role name</Label><Input id="role-name" value={newRole.name} onChange={(e) => setNewRole({ ...newRole, name: e.target.value })} placeholder="e.g. Exam Cell" data-testid="new-role-name" /></div>
            <div className="grid gap-1.5"><Label htmlFor="role-desc">Description</Label><Textarea id="role-desc" rows={2} value={newRole.description} onChange={(e) => setNewRole({ ...newRole, description: e.target.value })} placeholder="What this role is for" /></div>
            <div className="grid gap-1.5">
              <Label>Copy permissions from</Label>
              <Select value={newRole.copyFrom || '__none__'} onValueChange={(v) => setNewRole({ ...newRole, copyFrom: v === '__none__' ? '' : v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Start with no permissions</SelectItem>
                  {roleList.map((r) => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button
              disabled={newRole.name.trim().length < 2}
              loading={m.createRole.isPending}
              data-testid="new-role-save"
              onClick={() =>
                m.createRole.mutate(
                  { name: newRole.name.trim(), description: newRole.description.trim() || 'Custom role', permissions: roleList.find((r) => r.id === newRole.copyFrom)?.permissions ?? [] },
                  { onSuccess: (r) => { setAddOpen(false); setNewRole({ name: '', description: '', copyFrom: '' }); setParams({ tab: 'roles', role: r.id }, { replace: true }); } },
                )
              }
            >
              Create role
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AssignRolesDialog
        open={!!assignFor}
        onOpenChange={(o) => !o && setAssignFor(null)}
        assignment={assignFor}
        roles={roleList}
        saving={m.setAssignment.isPending}
        onSave={(roleIds) => m.setAssignment.mutateAsync({ userId: assignFor!.userId, roleIds })}
      />
      <ScopeRuleDialog open={scopeOpen} onOpenChange={setScopeOpen} roles={roleList} saving={m.addScope.isPending} onSave={(rule) => m.addScope.mutateAsync(rule)} />
      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title={`Reset ${selected?.name} to default permissions?`}
        description="Any changes you made to this role will be undone."
        confirmLabel="Reset"
        onConfirm={async () => {
          if (selected) await m.resetRole.mutateAsync(selected.id);
        }}
      />
      <ConfirmDialog open={deleteOpen} onOpenChange={setDeleteOpen} title={`Delete the ${selected?.name} role?`} description="People holding this role will lose it. This cannot be undone." confirmLabel="Delete role" destructive onConfirm={async () => { if (selected) { await m.deleteRole.mutateAsync(selected.id); setParams({ tab: 'roles', role: 'admin' }, { replace: true }); } }} />
    </>
  );
}
