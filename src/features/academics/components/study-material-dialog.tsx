import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAcademicsLookup, useAcademicsMutations } from '@/features/academics/hooks';
import { emptyStudyMaterialForm, MATERIAL_TYPES, studyMaterialFormSchema, type StudyMaterialFormValues } from '@/features/academics/schemas-content';
import { useSession } from '@/store/session';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

interface StudyMaterialDialogProps {
  open: boolean;
  onClose: () => void;
}

export function StudyMaterialDialog({ open, onClose }: StudyMaterialDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(o) => (o ? undefined : onClose())}>
      <DialogContent>{open ? <UploadForm onDone={onClose} /> : null}</DialogContent>
    </Dialog>
  );
}

function UploadForm({ onDone }: { onDone: () => void }) {
  const lookup = useAcademicsLookup();
  const { createStudyMaterial } = useAcademicsMutations();
  const uploadedBy = useSession((s) => s.user?.name) ?? 'Staff';

  const form = useForm<StudyMaterialFormValues>({
    resolver: zodResolver(studyMaterialFormSchema),
    defaultValues: emptyStudyMaterialForm,
    mode: 'onBlur',
  });

  const classId = form.watch('classId');
  const subjectOptions = lookup.subjects.filter((s) => !classId || s.classIds.includes(classId));

  const submit = async (values: StudyMaterialFormValues) => {
    try {
      await createStudyMaterial.mutateAsync({ ...values, uploadedBy, uploadedOn: DEMO_TODAY_ISO, downloads: 0 });
      onDone();
    } catch {
      // toasted by useRepoMutation
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Upload study material</DialogTitle>
        <DialogDescription>Shared with students and parents of the selected class.</DialogDescription>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="study-material-form">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="classId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Class</FormLabel>
                  <Select
                    onValueChange={(v) => {
                      field.onChange(v);
                      form.setValue('subjectId', '');
                    }}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select class" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {lookup.classes.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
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
              name="subjectId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Subject</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value} disabled={!classId}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={classId ? 'Select subject' : 'Pick a class first'} />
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
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Title</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Chapter 5 notes" autoFocus {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Type</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {MATERIAL_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onDone} disabled={createStudyMaterial.isPending}>
              Cancel
            </Button>
            <Button type="submit" loading={createStudyMaterial.isPending} data-testid="study-material-submit">
              Upload
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </>
  );
}
