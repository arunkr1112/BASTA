import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, FileText, Plus, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { Section } from '@/components/section';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { emptyAdmissionDocumentForm, emptyHealthHistoryForm, studentFormSchema, type StudentFormValues } from '@/features/students/schemas';
import { BLOOD_GROUPS, CATEGORIES } from '@/features/students/types';
import { todayISO } from '@/lib/format';

interface StudentFormProps {
  defaultValues: StudentFormValues;
  onSubmit: (values: StudentFormValues) => void | Promise<void>;
  submitting?: boolean;
  submitLabel?: string;
  onCancel?: () => void;
}

interface DocumentPreview {
  name: string;
  fileName?: string;
  fileUrl?: string;
  fileType?: string;
}

export function StudentForm({ defaultValues, onSubmit, submitting, submitLabel = 'Save student', onCancel }: StudentFormProps) {
  const form = useForm<StudentFormValues>({ resolver: zodResolver(studentFormSchema), defaultValues, mode: 'onBlur' });
  const guardians = useFieldArray({ control: form.control, name: 'guardians' });
  const documents = useFieldArray({ control: form.control, name: 'documents' });
  const healthHistory = useFieldArray({ control: form.control, name: 'healthHistory' });
  const { classes, sectionsOf, houses } = useAcademicsLookup();
  const classId = form.watch('classId');
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [previewDoc, setPreviewDoc] = useState<DocumentPreview | null>(null);

  const handleFileChange = (index: number, file: File | null) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    form.setValue(`documents.${index}.fileName`, file.name, { shouldDirty: true });
    form.setValue(`documents.${index}.fileUrl`, url, { shouldDirty: true });
    form.setValue(`documents.${index}.fileType`, file.type, { shouldDirty: true });
  };

  return (
    <>
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate data-testid="student-form">
        <Section title="Student details" description="Name, date of birth and class allocation.">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem className="lg:col-span-2">
                  <FormLabel>Full name</FormLabel>
                  <FormControl>
                    <Input placeholder="As per birth certificate" autoComplete="off" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="gender"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Gender</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {(['Female', 'Male', 'Other'] as const).map((g) => (
                        <SelectItem key={g} value={g}>
                          {g}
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
              name="dob"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date of birth</FormLabel>
                  <FormControl>
                    <Input type="date" max={new Date().toISOString().slice(0, 10)} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="classId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Class</FormLabel>
                  <Select
                    onValueChange={(v) => {
                      field.onChange(v);
                      form.setValue('sectionId', sectionsOf(v)[0]?.id ?? '', { shouldValidate: true });
                    }}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select class" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {classes.map((c) => (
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
              name="sectionId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Section</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value} disabled={!classId}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select section" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {sectionsOf(classId).map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          Section {s.name}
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
              name="admissionDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Admission date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="houseId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>House</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value ?? ''}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Assign later" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {houses.map((h) => (
                        <SelectItem key={h.id} value={h.id}>
                          {h.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="previousSchool"
              render={({ field }) => (
                <FormItem className="lg:col-span-2">
                  <FormLabel>Previous school</FormLabel>
                  <FormControl>
                    <Input placeholder="Optional" {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>
        </Section>

        <Section title="Identity and category" description="Used for UDISE+, APAAR and RTE reporting. Aadhaar is never stored in full.">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="bloodGroup"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Blood group</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value ?? ''}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Unknown" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {BLOOD_GROUPS.map((b) => (
                        <SelectItem key={b} value={b}>
                          {b}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="apaarId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>APAAR ID</FormLabel>
                  <FormControl>
                    <Input inputMode="numeric" placeholder="12 digits" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="aadhaarLast4"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Aadhaar (last 4)</FormLabel>
                  <FormControl>
                    <Input inputMode="numeric" maxLength={4} placeholder="••••" {...field} />
                  </FormControl>
                  <FormDescription>Only the last 4 digits are kept.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem className="sm:col-span-2 lg:col-span-3">
                  <FormLabel>Address</FormLabel>
                  <FormControl>
                    <Textarea rows={2} placeholder="House, locality, city" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="rteAdmission"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start gap-2 pt-7">
                  <FormControl>
                    <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />
                  </FormControl>
                  <div className="leading-tight">
                    <FormLabel>RTE admission</FormLabel>
                    <FormDescription>25% quota under Right to Education</FormDescription>
                  </div>
                </FormItem>
              )}
            />
          </div>
        </Section>

        <Section
          title="Parents and guardians"
          description="The primary contact receives SMS, app notifications and fee reminders."
          actions={
            <Button type="button" variant="outline" size="sm" onClick={() => guardians.append({ name: '', relation: 'Mother', mobile: '', email: '', occupation: '', isPrimary: false })}>
              <Plus /> Add guardian
            </Button>
          }
        >
          <div className="space-y-4">
            {guardians.fields.map((g, i) => (
              <div key={g.id} className="grid gap-3 rounded-xl border border-line p-4 sm:grid-cols-2 lg:grid-cols-6" data-testid={`guardian-${i}`}>
                <FormField
                  control={form.control}
                  name={`guardians.${i}.name`}
                  render={({ field }) => (
                    <FormItem className="lg:col-span-2">
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name={`guardians.${i}.relation`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Relation</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {(['Father', 'Mother', 'Guardian'] as const).map((r) => (
                            <SelectItem key={r} value={r}>
                              {r}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name={`guardians.${i}.mobile`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Mobile</FormLabel>
                      <FormControl>
                        <Input inputMode="tel" placeholder="10 digits" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name={`guardians.${i}.email`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="Optional" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex items-end justify-between gap-2">
                  <FormField
                    control={form.control}
                    name={`guardians.${i}.isPrimary`}
                    render={({ field }) => (
                      <FormItem className="flex items-center gap-2 pb-2.5">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={(v) => {
                              const on = v === true;
                              field.onChange(on);
                              if (on) guardians.fields.forEach((_, j) => j !== i && form.setValue(`guardians.${j}.isPrimary`, false));
                            }}
                          />
                        </FormControl>
                        <FormLabel className="font-normal">Primary</FormLabel>
                      </FormItem>
                    )}
                  />
                  {guardians.fields.length > 1 ? (
                    <Button type="button" variant="ghost" size="icon-sm" aria-label="Remove guardian" onClick={() => guardians.remove(i)}>
                      <Trash2 />
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
            {form.formState.errors.guardians?.root || (typeof form.formState.errors.guardians?.message === 'string') ? (
              <p className="text-xs text-destructive">{form.formState.errors.guardians.message ?? form.formState.errors.guardians.root?.message}</p>
            ) : null}
          </div>
        </Section>

        <Section
          title="Documents"
          description="Upload admission documents (birth certificate, transfer certificate, photographs, etc). Uploads are simulated."
          actions={
            <Button type="button" variant="outline" size="sm" onClick={() => documents.append({ ...emptyAdmissionDocumentForm })}>
              <Plus /> Add document
            </Button>
          }
        >
          <div className="space-y-3">
            {documents.fields.map((d, i) => {
              const fileName = form.watch(`documents.${i}.fileName`);
              const fileUrl = form.watch(`documents.${i}.fileUrl`);
              return (
                <div key={d.id} className="grid items-end gap-3 rounded-xl border border-line p-4 sm:grid-cols-[2fr_2fr_auto_auto]" data-testid={`document-${i}`}>
                  <FormField
                    control={form.control}
                    name={`documents.${i}.name`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Document name</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Birth certificate" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid gap-1.5">
                    <span className="text-sm font-medium">File</span>
                    <div className="flex items-center gap-2">
                      <Button type="button" variant="outline" size="sm" onClick={() => fileInputRefs.current[d.id]?.click()}>
                        <Upload /> {fileName ? 'Replace' : 'Upload'}
                      </Button>
                      <input
                        ref={(el) => {
                          fileInputRefs.current[d.id] = el;
                        }}
                        type="file"
                        className="hidden"
                        onChange={(e) => {
                          handleFileChange(i, e.target.files?.[0] ?? null);
                          e.target.value = '';
                        }}
                      />
                      <span className="truncate text-xs text-muted-foreground">{fileName || 'No file chosen'}</span>
                    </div>
                  </div>
                  {fileUrl ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="View document"
                      onClick={() => setPreviewDoc({ name: form.getValues(`documents.${i}.name`) || 'Document', fileName, fileUrl, fileType: form.getValues(`documents.${i}.fileType`) })}
                    >
                      <Eye />
                    </Button>
                  ) : (
                    <span />
                  )}
                  <Button type="button" variant="ghost" size="icon-sm" aria-label="Remove document" onClick={() => documents.remove(i)}>
                    <Trash2 />
                  </Button>
                </div>
              );
            })}
            {!documents.fields.length ? <p className="text-sm text-muted-foreground">No documents added yet.</p> : null}
          </div>
        </Section>

        <Section
          title="Health"
          description="Visible to the class teacher and the health room."
          actions={
            <Button type="button" variant="outline" size="sm" onClick={() => healthHistory.append(emptyHealthHistoryForm(todayISO()))}>
              <Plus /> Add health record
            </Button>
          }
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FormField
              control={form.control}
              name="medical.allergies"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Allergies</FormLabel>
                  <FormControl>
                    <Input placeholder="Comma separated" {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="medical.conditions"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Medical conditions</FormLabel>
                  <FormControl>
                    <Input placeholder="Comma separated" {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="medical.emergencyContact"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Emergency contact</FormLabel>
                  <FormControl>
                    <Input inputMode="tel" placeholder="10 digits" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="medical.vaccinationsUpToDate"
              render={({ field }) => (
                <FormItem className="flex items-center gap-2 pt-7">
                  <FormControl>
                    <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />
                  </FormControl>
                  <FormLabel className="font-normal">Vaccinations up to date</FormLabel>
                </FormItem>
              )}
            />
          </div>

          <div className="mt-5 space-y-3">
            <h4 className="text-sm font-semibold">Health history</h4>
            {healthHistory.fields.map((h, i) => (
              <div key={h.id} className="grid items-end gap-3 rounded-xl border border-line p-4 sm:grid-cols-[2fr_1fr_3fr_auto]" data-testid={`health-record-${i}`}>
                <FormField
                  control={form.control}
                  name={`healthHistory.${i}.condition`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Condition</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Asthma" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name={`healthHistory.${i}.date`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date</FormLabel>
                      <FormControl>
                        <Input type="date" max={todayISO()} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name={`healthHistory.${i}.notes`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes</FormLabel>
                      <FormControl>
                        <Input placeholder="Treatment, follow-up, etc." {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <Button type="button" variant="ghost" size="icon-sm" aria-label="Remove health record" onClick={() => healthHistory.remove(i)}>
                  <Trash2 />
                </Button>
              </div>
            ))}
            {!healthHistory.fields.length ? <p className="text-sm text-muted-foreground">No past health records.</p> : null}
          </div>
        </Section>

        <div className="flex items-center justify-end gap-2">
          {onCancel ? (
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          ) : null}
          <Button type="submit" loading={submitting} data-testid="student-form-submit">
            {submitLabel}
          </Button>
        </div>
      </form>
    </Form>

    <Sheet open={!!previewDoc} onOpenChange={(o) => !o && setPreviewDoc(null)}>
      <SheetContent side="right">
        <SheetHeader>
          <SheetTitle>{previewDoc?.name || 'Document preview'}</SheetTitle>
          <SheetDescription>{previewDoc?.fileName ?? 'No file uploaded'}</SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-5 pb-5">
          {previewDoc?.fileUrl ? (
            previewDoc.fileType?.startsWith('image/') ? (
              <img src={previewDoc.fileUrl} alt={previewDoc.fileName ?? previewDoc.name} className="w-full rounded-lg border border-line object-contain" />
            ) : (
              <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-line p-10 text-center text-muted-foreground">
                <FileText className="size-10" />
                <p className="text-sm">{previewDoc.fileName}</p>
                <p className="text-xs">Preview is simulated for this file type.</p>
              </div>
            )
          ) : (
            <p className="text-sm text-muted-foreground">No file uploaded.</p>
          )}
        </div>
      </SheetContent>
    </Sheet>
    </>
  );
}
