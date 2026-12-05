import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { DemoNotice } from '@/components/section';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { NumberInput } from '@/features/library/components/number-input';
import { useLibraryMutations } from '@/features/library/hooks';
import { DIGITAL_TYPES, digitalResourceFormSchema, emptyDigitalResourceForm, type DigitalResourceFormValues } from '@/features/library/schemas';

interface DigitalResourceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DigitalResourceDialog({ open, onOpenChange }: DigitalResourceDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Upload resource</DialogTitle>
          <DialogDescription>Add an e-book, PDF, video or audio file to the digital library.</DialogDescription>
        </DialogHeader>
        {open ? <ResourceForm onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function ResourceForm({ onDone }: { onDone: () => void }) {
  const { createDigital } = useLibraryMutations();
  const form = useForm<DigitalResourceFormValues>({
    resolver: zodResolver(digitalResourceFormSchema),
    defaultValues: emptyDigitalResourceForm,
    mode: 'onBlur',
  });

  const submit = async (values: DigitalResourceFormValues) => {
    await createDigital.mutateAsync(values);
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="grid gap-4" noValidate data-testid="digital-form">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input placeholder="e.g. NCERT Science 7" autoComplete="off" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="subject"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Subject</FormLabel>
                <FormControl>
                  <Input autoComplete="off" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="classRange"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Class range</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Class 6–8 or All" autoComplete="off" {...field} />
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
                    {DIGITAL_TYPES.map((t) => (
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
          <FormField
            control={form.control}
            name="licences"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Licences</FormLabel>
                <FormControl>
                  <NumberInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} min={1} step={1} />
                </FormControl>
                <FormDescription>Use 999 for unlimited access.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="digital-file">File</Label>
          <Input id="digital-file" type="file" accept=".pdf,.epub,.mp4,.mp3" />
          <DemoNotice>The file is not uploaded anywhere; only the catalogue entry is saved locally.</DemoNotice>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" loading={createDigital.isPending} data-testid="digital-submit">
            Add resource
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
