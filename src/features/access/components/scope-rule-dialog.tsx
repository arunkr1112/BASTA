import { useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { describePermission } from '@/features/access/lib';
import type { RoleDefinition, ScopeRule } from '@/features/access/types';
import type { Permission } from '@/types/access';

interface ScopeRuleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roles: RoleDefinition[];
  onSave: (rule: Omit<ScopeRule, 'id' | 'createdAt' | 'updatedAt'>) => Promise<unknown>;
  saving?: boolean;
}

/**
 * "Allow <role> to <action> on <these classes>" — the simple, IAM-like scope builder.
 * The form is mounted fresh on each open so its state starts clean.
 */
export function ScopeRuleDialog({ open, onOpenChange, roles, onSave, saving }: ScopeRuleDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        {open ? <ScopeRuleForm roles={roles} onSave={onSave} saving={saving} onCancel={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function ScopeRuleForm({
  roles,
  onSave,
  saving,
  onCancel,
}: {
  roles: RoleDefinition[];
  onSave: (rule: Omit<ScopeRule, 'id' | 'createdAt' | 'updatedAt'>) => Promise<unknown>;
  saving?: boolean;
  onCancel: () => void;
}) {
  const lookup = useAcademicsLookup();
  const [roleId, setRoleId] = useState('teacher');
  const [permission, setPermission] = useState<Permission | ''>('');
  const [mode, setMode] = useState<'own' | 'sections'>('sections');
  const [sectionIds, setSectionIds] = useState<string[]>([]);

  const role = roles.find((r) => r.id === roleId);
  const perms = useMemo(() => [...(role?.permissions ?? [])].sort(), [role]);
  const label = mode === 'own' ? 'Own class only' : sectionIds.map((id) => lookup.sectionLabel(id)).join(', ');
  const valid = !!role && !!permission && (mode === 'own' || sectionIds.length > 0);

  return (
    <>
      <DialogHeader>
        <DialogTitle>Add a scope rule</DialogTitle>
        <DialogDescription>
          Narrow a permission to specific classes. Example: allow <b>Teacher</b> to <b>mark attendance</b> for <b>Class 7-A</b> even if it is not their own class.
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label>Role</Label>
          <Select
            value={roleId}
            onValueChange={(v) => {
              setRoleId(v);
              setPermission('');
            }}
          >
            <SelectTrigger data-testid="scope-role">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {roles
                .filter((r) => r.id !== 'admin')
                .map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.name}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label>Permission</Label>
          <Select value={permission} onValueChange={(v) => setPermission(v as Permission)}>
            <SelectTrigger data-testid="scope-permission">
              <SelectValue placeholder="Choose what they can do" />
            </SelectTrigger>
            <SelectContent>
              {perms.map((p) => (
                <SelectItem key={p} value={p}>
                  {describePermission(p)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {role && !perms.length ? <p className="text-xs text-muted-foreground">This role has no permissions yet.</p> : null}
        </div>
      </div>
      <div className="grid gap-2">
        <Label>Applies to</Label>
        <RadioGroup value={mode} onValueChange={(v) => setMode(v as 'own' | 'sections')} className="gap-2">
          <label className="flex items-center gap-2 text-sm">
            <RadioGroupItem value="own" /> Only the classes already assigned to the person (own class)
          </label>
          <label className="flex items-center gap-2 text-sm">
            <RadioGroupItem value="sections" /> These specific classes:
          </label>
        </RadioGroup>
        {mode === 'sections' ? (
          <div className="grid max-h-44 grid-cols-2 gap-1.5 overflow-y-auto rounded-lg border border-line p-3 sm:grid-cols-3">
            {lookup.sections.map((s) => (
              <label key={s.id} className="flex items-center gap-2 text-sm">
                <Checkbox checked={sectionIds.includes(s.id)} onCheckedChange={(v) => setSectionIds((x) => (v === true ? [...x, s.id] : x.filter((y) => y !== s.id)))} />
                {lookup.sectionLabel(s.id)}
              </label>
            ))}
          </div>
        ) : null}
      </div>
      {valid ? (
        <div className="rounded-lg bg-teal-soft px-3 py-2 text-sm text-teal-ink">
          Allow <b>{role?.name}</b> to <b>{describePermission(permission as Permission)}</b> for <b>{label}</b>.
        </div>
      ) : null}
      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          disabled={!valid}
          loading={saving}
          data-testid="scope-save"
          onClick={() => void onSave({ roleId, permission: permission as Permission, label, targetIds: mode === 'own' ? ['own'] : sectionIds }).then(onCancel)}
        >
          Add rule
        </Button>
      </DialogFooter>
    </>
  );
}
