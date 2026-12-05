import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAcademicsLookup, useAcademicsMutations } from '@/features/academics/hooks';
import { NONE_VALUE } from '@/features/academics/schemas';
import { UNASSIGNED_TEACHER, slotFormSchema, type SlotFormValues } from '@/features/academics/schemas-content';
import { DAY_LABELS, type PeriodDef, type TimetableSlot } from '@/features/academics/types';
import { useStaffLookup } from '@/features/staff/hooks';

export interface SlotTarget {
  sectionId: string;
  day: number;
  period: PeriodDef;
  slot?: TimetableSlot;
}

interface SlotDialogProps {
  target: SlotTarget | null;
  onClose: () => void;
}

export function TimetableSlotDialog({ target, onClose }: SlotDialogProps) {
  return (
    <Dialog open={!!target} onOpenChange={(o) => (o ? undefined : onClose())}>
      <DialogContent>
        {target ? <SlotForm key={`${target.sectionId}-${target.day}-${target.period.period}`} target={target} onDone={onClose} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function SlotForm({ target, onDone }: { target: SlotTarget; onDone: () => void }) {
  const lookup = useAcademicsLookup();
  const staff = useStaffLookup();
  const { setSlot, removeSlot } = useAcademicsMutations();
  const [clashMessage, setClashMessage] = useState<string | null>(null);

  const mappings = lookup.mappings.filter((m) => m.sectionId === target.sectionId);
  const subjectOptions = mappings
    .map((m) => ({ id: m.subjectId, name: lookup.subjectName(m.subjectId), teacherId: m.teacherId }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const form = useForm<SlotFormValues>({
    resolver: zodResolver(slotFormSchema),
    defaultValues: {
      subjectId: target.slot?.subjectId ?? '',
      teacherId: target.slot?.teacherId ?? '',
      roomId: target.slot?.roomId,
    },
    mode: 'onBlur',
  });

  /** Picking a subject defaults the teacher to whoever is mapped for it in this section. */
  const onSubjectChange = (subjectId: string) => {
    form.setValue('subjectId', subjectId, { shouldValidate: true });
    const mapped = mappings.find((m) => m.subjectId === subjectId)?.teacherId;
    form.setValue('teacherId', mapped ?? UNASSIGNED_TEACHER, { shouldValidate: true });
    setClashMessage(null);
  };

  const submit = async (values: SlotFormValues) => {
    setClashMessage(null);
    try {
      const result = await setSlot.mutateAsync({
        id: target.slot?.id,
        sectionId: target.sectionId,
        day: target.day,
        period: target.period.period,
        subjectId: values.subjectId,
        teacherId: values.teacherId,
        roomId: values.roomId || undefined,
      });
      if (result.clash) {
        setClashMessage(
          `${staff.name(result.clash.teacherId)} already teaches Class ${lookup.sectionLabel(result.clash.sectionId)} on ${DAY_LABELS[result.clash.day]} ${target.period.label}. Pick another teacher or move that slot first.`,
        );
        return;
      }
      onDone();
    } catch {
      // Repository errors are toasted by useRepoMutation.
    }
  };

  const clear = async () => {
    if (!target.slot) return;
    try {
      await removeSlot.mutateAsync(target.slot.id);
      onDone();
    } catch {
      // toasted
    }
  };

  const pending = setSlot.isPending || removeSlot.isPending;

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {DAY_LABELS[target.day]} · {target.period.label}
        </DialogTitle>
        <DialogDescription>
          Class {lookup.sectionLabel(target.sectionId)} · {target.period.start}–{target.period.end}. Teachers are checked for clashes across all sections.
        </DialogDescription>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="slot-form">
          <FormField
            control={form.control}
            name="subjectId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Subject</FormLabel>
                <Select onValueChange={onSubjectChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select subject" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {subjectOptions.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {subjectOptions.length === 0 ? <FormDescription>No subjects are mapped to this section yet. Map them under Classes, Sections &amp; Subjects.</FormDescription> : null}
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="teacherId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Teacher</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select teacher" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value={UNASSIGNED_TEACHER}>Unassigned</SelectItem>
                    {staff.teachers.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name} · {t.designation}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormDescription>Defaults to the teacher mapped for the subject.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="roomId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Room</FormLabel>
                <Select onValueChange={(v) => field.onChange(v === NONE_VALUE ? undefined : v)} value={field.value ?? NONE_VALUE}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value={NONE_VALUE}>Section's own room</SelectItem>
                    {lookup.rooms.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.name} · {r.type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormItem>
            )}
          />

          {clashMessage ? (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-red-soft px-3 py-2 text-sm text-destructive" data-testid="slot-clash">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>{clashMessage}</span>
            </div>
          ) : null}

          <DialogFooter className="sm:justify-between">
            <div>
              {target.slot ? (
                <Button type="button" variant="ghost" className="text-destructive" onClick={clear} disabled={pending} data-testid="slot-clear">
                  Clear slot
                </Button>
              ) : null}
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button type="button" variant="outline" onClick={onDone} disabled={pending}>
                Cancel
              </Button>
              <Button type="submit" loading={setSlot.isPending} disabled={subjectOptions.length === 0} data-testid="slot-submit">
                Save slot
              </Button>
            </div>
          </DialogFooter>
        </form>
      </Form>
    </>
  );
}
