import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { useFieldArray, useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { AudiencePicker } from '@/features/communication/components/audience-picker';
import { useCommunicationMutations } from '@/features/communication/hooks';
import { emptySurveyForm, surveyFormSchema, type SurveyFormValues } from '@/features/communication/schemas';

interface SurveyFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SurveyFormDialog({ open, onOpenChange }: SurveyFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create survey</DialogTitle>
          <DialogDescription>Add the questions parents, students or staff will be asked to rate.</DialogDescription>
        </DialogHeader>
        {open ? <SurveyForm onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function SurveyForm({ onDone }: { onDone: () => void }) {
  const { createSurvey } = useCommunicationMutations();
  const form = useForm<SurveyFormValues>({ resolver: zodResolver(surveyFormSchema), defaultValues: emptySurveyForm, mode: 'onBlur' });
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'questions' });

  const submit = async (v: SurveyFormValues) => {
    await createSurvey.mutateAsync({ title: v.title.trim(), audience: v.audience, questions: v.questions.map((q) => q.text.trim()) });
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="survey-form">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Parent satisfaction — Term 2" autoComplete="off" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="audience"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Audience</FormLabel>
              <AudiencePicker value={field.value} onChange={field.onChange} />
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="questions"
          render={() => (
            <FormItem>
              <FormLabel>Questions</FormLabel>
              <div className="flex flex-col gap-2">
                {fields.map((f, i) => (
                  <div key={f.id} className="flex items-start gap-2">
                    <FormField
                      control={form.control}
                      name={`questions.${i}.text`}
                      render={({ field }) => (
                        <FormItem className="flex-1">
                          <FormControl>
                            <Input placeholder={`Question ${i + 1}`} aria-label={`Question ${i + 1}`} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove question ${i + 1}`} onClick={() => remove(i)} disabled={fields.length <= 1} className="mt-0.5">
                      <Trash2 className="text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => append({ text: '' })}>
                <Plus /> Add question
              </Button>
            </FormItem>
          )}
        />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone} disabled={createSurvey.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={createSurvey.isPending} data-testid="survey-submit">
            Save survey
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
