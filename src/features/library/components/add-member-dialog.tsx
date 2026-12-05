import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { NumberInput } from '@/features/library/components/number-input';
import { useLibraryMutations, useLibraryRules } from '@/features/library/hooks';
import { memberFormSchema, type MemberFormValues } from '@/features/library/schemas';
import type { LibraryMember } from '@/features/library/types';
import { useStaffLookup } from '@/features/staff/hooks';
import { useStudentsLookup } from '@/features/students/hooks';

interface AddMemberDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: LibraryMember['type'];
  /** Existing members, used to hide people who already hold a membership. */
  members: LibraryMember[];
}

export function AddMemberDialog({ open, onOpenChange, type, members }: AddMemberDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{type === 'Staff' ? 'Add staff member' : 'Add student member'}</DialogTitle>
          <DialogDescription>Only {type === 'Staff' ? 'active staff' : 'active students'} without a library membership are listed.</DialogDescription>
        </DialogHeader>
        {open ? <MemberForm key={type} type={type} members={members} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

interface Candidate {
  id: string;
  name: string;
  sub: string;
  classLabel?: string;
}

function MemberForm({ type, members, onDone }: { type: LibraryMember['type']; members: LibraryMember[]; onDone: () => void }) {
  const { upsertMember } = useLibraryMutations();
  const rules = useLibraryRules();
  const staff = useStaffLookup();
  const students = useStudentsLookup();
  const academics = useAcademicsLookup();

  const candidates = useMemo<Candidate[]>(() => {
    const taken = new Set(members.map((m) => m.personId));
    if (type === 'Staff') {
      return staff.all
        .filter((s) => s.status === 'Active' && !taken.has(s.id))
        .map((s) => ({ id: s.id, name: s.name, sub: `${s.empCode} · ${s.designation}` }))
        .sort((a, b) => a.name.localeCompare(b.name));
    }
    return students.all
      .filter((s) => s.status === 'Active' && !taken.has(s.id))
      .map((s) => {
        const cls = academics.classOf(s.sectionId);
        const sec = academics.sections.find((x) => x.id === s.sectionId);
        // Matches the seed's compact label ("5A") so dashboard grouping by class stays consistent.
        const classLabel = cls && sec ? `${cls.order}${sec.name}` : s.sectionId.replace('sec_', '').toUpperCase();
        return { id: s.id, name: s.name, sub: `${s.admissionNo} · ${academics.sectionLabel(s.sectionId)}`, classLabel };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [type, members, staff.all, students.all, academics]);

  const defaultLimit = type === 'Staff' ? rules.data?.maxBooksStaff ?? 5 : rules.data?.maxBooksStudent ?? 2;
  const form = useForm<MemberFormValues>({
    resolver: zodResolver(memberFormSchema),
    defaultValues: { personId: '', maxBooks: defaultLimit },
    mode: 'onBlur',
  });

  const submit = async (values: MemberFormValues) => {
    const person = candidates.find((c) => c.id === values.personId);
    if (!person) return;
    await upsertMember.mutateAsync({ personId: person.id, type, name: person.name, classLabel: person.classLabel, maxBooks: values.maxBooks, blocked: false, blockedReason: undefined });
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="grid gap-4" noValidate data-testid="member-form">
        <FormField
          control={form.control}
          name="personId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{type === 'Staff' ? 'Staff member' : 'Student'}</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger data-testid="member-person">
                    <SelectValue placeholder={candidates.length ? `Select ${type.toLowerCase()}` : 'Everyone already has a membership'} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {candidates.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} <span className="text-muted-foreground">· {c.sub}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="maxBooks"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Borrowing limit</FormLabel>
              <FormControl>
                <NumberInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} min={1} step={1} className="w-32" />
              </FormControl>
              <FormDescription>Library rules default to {defaultLimit} for {type.toLowerCase()} members.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" loading={upsertMember.isPending} disabled={!candidates.length} data-testid="member-submit">
            Add member
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
