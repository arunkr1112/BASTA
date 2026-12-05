import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { useFieldArray, useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Section } from '@/components/section';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { studentFormSchema, type StudentFormValues } from '@/features/students/schemas';
import { BLOOD_GROUPS, CATEGORIES } from '@/features/students/types';

interface StudentFormProps {
  defaultValues: StudentFormValues;
  onSubmit: (values: StudentFormValues) => void | Promise<void>;
  submitting?: boolean;
  submitLabel?: string;
  onCancel?: () => void;
}

export function StudentForm({ defaultValues, onSubmit, submitting, submitLabel = 'Save student', onCancel }: StudentFormProps) {
  const form = useForm<StudentFormValues>({ resolver: zodResolver(studentFormSchema), defaultValues, mode: 'onBlur' });
  const guardians = useFieldArray({ control: form.control, name: 'guardians' });
  const { classes, sectionsOf, houses } = useAcademicsLookup();
  const classId = form.watch('classId');

  return (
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

        <Section title="Health" description="Visible to the class teacher and the health room.">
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
  );
}
