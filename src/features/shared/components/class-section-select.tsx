import { useAcademicsLookup } from '@/features/academics/hooks';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

const ALL = '__all__';

interface ClassSelectProps {
  value?: string;
  onChange: (classId: string | undefined) => void;
  allowAll?: boolean;
  className?: string;
  placeholder?: string;
  ariaLabel?: string;
}

export function ClassSelect({ value, onChange, allowAll, className, placeholder = 'Class', ariaLabel = 'Class' }: ClassSelectProps) {
  const { classes } = useAcademicsLookup();
  return (
    <Select value={value ?? (allowAll ? ALL : '')} onValueChange={(v) => onChange(v === ALL ? undefined : v)}>
      <SelectTrigger className={cn('w-[150px]', className)} aria-label={ariaLabel}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {allowAll ? <SelectItem value={ALL}>All classes</SelectItem> : null}
        {classes.map((c) => (
          <SelectItem key={c.id} value={c.id}>
            {c.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

interface SectionSelectProps {
  classId?: string;
  value?: string;
  onChange: (sectionId: string | undefined) => void;
  allowAll?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function SectionSelect({ classId, value, onChange, allowAll, className, ariaLabel = 'Section' }: SectionSelectProps) {
  const { sectionsOf, sections } = useAcademicsLookup();
  const options = classId ? sectionsOf(classId) : sections;
  return (
    <Select value={value ?? (allowAll ? ALL : '')} onValueChange={(v) => onChange(v === ALL ? undefined : v)} disabled={!classId && !allowAll}>
      <SelectTrigger className={cn('w-[130px]', className)} aria-label={ariaLabel}>
        <SelectValue placeholder="Section" />
      </SelectTrigger>
      <SelectContent>
        {allowAll ? <SelectItem value={ALL}>All sections</SelectItem> : null}
        {options.map((s) => (
          <SelectItem key={s.id} value={s.id}>
            Section {s.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Combined picker that returns a section id (and keeps class in sync). */
export function SectionPicker({
  sectionId,
  onChange,
  className,
}: {
  sectionId?: string;
  onChange: (sectionId: string | undefined) => void;
  className?: string;
}) {
  const { classOf, sectionsOf } = useAcademicsLookup();
  const classId = classOf(sectionId)?.id;
  return (
    <div className={cn('flex gap-2', className)}>
      <ClassSelect
        value={classId}
        onChange={(cid) => {
          const first = cid ? sectionsOf(cid)[0] : undefined;
          onChange(first?.id);
        }}
      />
      <SectionSelect classId={classId} value={sectionId} onChange={onChange} />
    </div>
  );
}
