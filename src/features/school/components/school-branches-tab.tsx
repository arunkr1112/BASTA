import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { Section } from '@/components/section';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { useSchoolMutations } from '@/features/school/hooks';
import { branchFormSchema, branchToForm, emptyBranchForm, type BranchFormValues } from '@/features/school/schemas';
import type { Branch, SchoolProfile } from '@/features/school/types';
import { newId } from '@/lib/id';

interface SchoolBranchesTabProps {
  school: SchoolProfile;
  canEdit: boolean;
}

/** Keeps exactly one main branch: the flagged one wins, otherwise the first. */
function normaliseMain(branches: Branch[], preferredId?: string): Branch[] {
  if (branches.length === 0) return branches;
  const mainId = preferredId && branches.some((b) => b.id === preferredId) ? preferredId : (branches.find((b) => b.isMain) ?? branches[0]!).id;
  return branches.map((b) => ({ ...b, isMain: b.id === mainId }));
}

export function SchoolBranchesTab({ school, canEdit }: SchoolBranchesTabProps) {
  const { update } = useSchoolMutations();
  const [dialog, setDialog] = useState<{ open: boolean; editing?: Branch }>({ open: false });
  const [removing, setRemoving] = useState<Branch>();
  const branches = school.branches;

  const save = async (values: BranchFormValues, editing?: Branch) => {
    const id = editing?.id ?? newId('br');
    const next = editing ? branches.map((b) => (b.id === id ? { ...b, ...values } : b)) : [...branches, { id, ...values }];
    await update.mutateAsync({ branches: normaliseMain(next, values.isMain ? id : undefined) });
  };

  const remove = async (branch: Branch) => {
    await update.mutateAsync({ branches: normaliseMain(branches.filter((b) => b.id !== branch.id)) });
  };

  return (
    <Section
      title="Branches"
      description="Campuses that share this school's configuration. Staff and students are tagged to a branch."
      actions={
        canEdit ? (
          <Button size="sm" onClick={() => setDialog({ open: true })} data-testid="add-branch">
            <Plus /> Add branch
          </Button>
        ) : undefined
      }
    >
      {branches.length === 0 ? (
        <EmptyState compact title="No branches" description="Add the main campus first, then any additional branches." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line">
          <Table data-testid="branches-table">
            <TableHeader className="bg-paper-2/60">
              <TableRow className="hover:bg-transparent">
                <TableHead className="min-w-40">Branch</TableHead>
                <TableHead className="min-w-56">Address</TableHead>
                <TableHead className="min-w-32">Phone</TableHead>
                {canEdit ? <TableHead className="w-24" /> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {branches.map((b) => (
                <TableRow key={b.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{b.name}</span>
                      {b.isMain ? <Badge variant="success">Main</Badge> : null}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{b.address}</TableCell>
                  <TableCell>{b.phone}</TableCell>
                  {canEdit ? (
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon-sm" aria-label={`Edit ${b.name}`} onClick={() => setDialog({ open: true, editing: b })}>
                          <Pencil />
                        </Button>
                        <Button variant="ghost" size="icon-sm" aria-label={`Remove ${b.name}`} onClick={() => setRemoving(b)} disabled={branches.length <= 1}>
                          <Trash2 />
                        </Button>
                      </div>
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={dialog.open} onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{dialog.editing ? `Edit ${dialog.editing.name}` : 'Add branch'}</DialogTitle>
            <DialogDescription>Only one branch can be the main campus; it is used as the default on new records.</DialogDescription>
          </DialogHeader>
          <BranchForm
            editing={dialog.editing}
            onlyBranch={branches.length === 0 || (branches.length === 1 && dialog.editing?.id === branches[0]?.id)}
            pending={update.isPending}
            onSubmit={async (values) => {
              try {
                await save(values, dialog.editing);
                setDialog({ open: false });
              } catch {
                // Toasted by useRepoMutation.
              }
            }}
            onCancel={() => setDialog({ open: false })}
          />
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!removing}
        onOpenChange={(open) => !open && setRemoving(undefined)}
        title={`Remove ${removing?.name ?? 'branch'}?`}
        description={removing?.isMain ? 'This is the main campus. Another branch will become main. Staff and students tagged to it keep their branch id.' : 'Staff and students tagged to this branch keep their branch id until reassigned.'}
        confirmLabel="Remove branch"
        destructive
        loading={update.isPending}
        onConfirm={async () => {
          if (!removing) return;
          await remove(removing).catch(() => undefined);
        }}
      />
    </Section>
  );
}

function BranchForm({
  editing,
  onlyBranch,
  pending,
  onSubmit,
  onCancel,
}: {
  editing?: Branch;
  onlyBranch: boolean;
  pending: boolean;
  onSubmit: (values: BranchFormValues) => Promise<void>;
  onCancel: () => void;
}) {
  const form = useForm<BranchFormValues>({
    resolver: zodResolver(branchFormSchema),
    defaultValues: editing ? branchToForm(editing) : emptyBranchForm(onlyBranch),
    mode: 'onBlur',
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate data-testid="branch-form">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Branch name</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Main Campus" autoFocus {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="address"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Address</FormLabel>
              <FormControl>
                <Textarea rows={2} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="phone"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Phone</FormLabel>
              <FormControl>
                <Input inputMode="tel" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="isMain"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Campus type</FormLabel>
              <FormControl>
                <RadioGroup value={field.value ? 'main' : 'other'} onValueChange={(v) => field.onChange(v === 'main')} className="flex gap-6" disabled={onlyBranch}>
                  <Label className="cursor-pointer font-normal">
                    <RadioGroupItem value="main" aria-label="Main campus" /> Main campus
                  </Label>
                  <Label className="cursor-pointer font-normal">
                    <RadioGroupItem value="other" aria-label="Additional branch" /> Additional branch
                  </Label>
                </RadioGroup>
              </FormControl>
              <FormDescription>{onlyBranch ? 'The only branch is always the main campus.' : 'Marking this as main un-marks the current main campus.'}</FormDescription>
            </FormItem>
          )}
        />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" loading={pending} data-testid="branch-form-submit">
            {editing ? 'Save changes' : 'Add branch'}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
