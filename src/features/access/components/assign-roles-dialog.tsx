import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { RoleAssignment, RoleDefinition } from '@/features/access/types';

interface AssignRolesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assignment: RoleAssignment | null;
  roles: RoleDefinition[];
  onSave: (roleIds: string[]) => Promise<unknown>;
  saving?: boolean;
}

export function AssignRolesDialog({ open, onOpenChange, assignment, roles, onSave, saving }: AssignRolesDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        {assignment ? (
          <AssignRolesForm key={assignment.userId} assignment={assignment} roles={roles} onSave={onSave} saving={saving} onCancel={() => onOpenChange(false)} />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

/** Mounted fresh each time the dialog opens, so state initialises from the assignment. */
function AssignRolesForm({
  assignment,
  roles,
  onSave,
  saving,
  onCancel,
}: {
  assignment: RoleAssignment;
  roles: RoleDefinition[];
  onSave: (roleIds: string[]) => Promise<unknown>;
  saving?: boolean;
  onCancel: () => void;
}) {
  const [selected, setSelected] = useState<string[]>(assignment.roleIds);
  const effective = new Set(roles.filter((r) => selected.includes(r.id)).flatMap((r) => r.permissions));

  return (
    <>
      <DialogHeader>
        <DialogTitle>Roles for {assignment.userName}</DialogTitle>
        <DialogDescription>
          A person can hold several roles. They get everything each role allows — for example a Teacher who is also the Librarian can run the library desk.
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-2 sm:grid-cols-2">
        {roles.map((r) => {
          const on = selected.includes(r.id);
          return (
            <label key={r.id} className="flex cursor-pointer items-start gap-3 rounded-lg border border-line p-3 hover:bg-paper-2/60 has-[[data-state=checked]]:border-navy">
              <Checkbox checked={on} onCheckedChange={(v) => setSelected((s) => (v === true ? [...s, r.id] : s.filter((x) => x !== r.id)))} data-testid={`assign-role-${r.id}`} />
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 font-medium">
                  {r.name}
                  {!r.builtIn ? <Badge variant="info">Custom</Badge> : null}
                </span>
                <span className="block text-xs text-muted-foreground">{r.description}</span>
              </span>
            </label>
          );
        })}
      </div>
      <div className="rounded-lg bg-paper-2 px-3 py-2 text-xs text-muted-foreground">
        Effective access: <span className="font-medium text-foreground">{effective.size} permissions</span> across {new Set([...effective].map((p) => p.split(':')[0])).size} modules.
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button disabled={!selected.length} loading={saving} onClick={() => void onSave(selected).then(onCancel)} data-testid="assign-roles-save">
          Save roles
        </Button>
      </DialogFooter>
    </>
  );
}
