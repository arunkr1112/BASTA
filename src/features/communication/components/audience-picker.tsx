import { useMemo, useState } from 'react';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { ClassSelect, SectionSelect } from '@/features/shared/components/class-section-select';
import { cn } from '@/lib/utils';

type Group = 'All' | 'Parents' | 'Students' | 'Staff' | 'class' | 'section';

const GROUP_OPTIONS: { value: Group; label: string }[] = [
  { value: 'All', label: 'Everyone' },
  { value: 'Parents', label: 'All parents' },
  { value: 'Students', label: 'All students' },
  { value: 'Staff', label: 'All staff' },
  { value: 'class', label: 'A class' },
  { value: 'section', label: 'A section' },
];

export function parseAudience(audience: string): { group: Group; classId?: string; sectionId?: string } {
  if (audience.startsWith('class:')) return { group: 'class', classId: audience.slice(6) || undefined };
  if (audience.startsWith('section:')) return { group: 'section', sectionId: audience.slice(8) || undefined };
  if (audience === 'All' || audience === 'Parents' || audience === 'Students' || audience === 'Staff') return { group: audience };
  return { group: 'All' };
}

type Lookup = Pick<ReturnType<typeof useAcademicsLookup>, 'className' | 'sectionLabel'>;

/** Human label for an audience string, resolving class:/section: ids. */
export function audienceLabel(audience: string, lookup: Lookup): string {
  const p = parseAudience(audience);
  switch (p.group) {
    case 'All':
      return 'Everyone';
    case 'Parents':
      return 'All parents';
    case 'Students':
      return 'All students';
    case 'Staff':
      return 'All staff';
    case 'class':
      return lookup.className(p.classId);
    case 'section':
      return lookup.sectionLabel(p.sectionId);
  }
}

/** Hook form of {@link audienceLabel} for tables and lists. */
export function useAudienceLabel() {
  const lookup = useAcademicsLookup();
  return useMemo(() => (audience: string) => audienceLabel(audience, lookup), [lookup]);
}

interface AudiencePickerProps {
  value: string;
  onChange: (audience: string) => void;
  className?: string;
  disabled?: boolean;
}

/** Group select plus class/section pickers; emits the canonical audience string. */
export function AudiencePicker({ value, onChange, className, disabled }: AudiencePickerProps) {
  const { classOf } = useAcademicsLookup();
  const parsed = parseAudience(value);
  const [pendingClassId, setPendingClassId] = useState<string>();
  const sectionClassId = parsed.sectionId ? classOf(parsed.sectionId)?.id : pendingClassId;

  const setGroup = (g: Group) => {
    if (g === 'class') onChange('class:');
    else if (g === 'section') onChange('section:');
    else onChange(g);
  };

  return (
    <div className={cn('flex flex-wrap gap-2', className)}>
      <Select value={parsed.group} onValueChange={(v) => setGroup(v as Group)} disabled={disabled}>
        <SelectTrigger className="w-[160px]" aria-label="Audience group" data-testid="audience-group">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {GROUP_OPTIONS.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {parsed.group === 'class' ? <ClassSelect value={parsed.classId} onChange={(cid) => onChange(`class:${cid ?? ''}`)} ariaLabel="Audience class" /> : null}
      {parsed.group === 'section' ? (
        <>
          <ClassSelect
            value={sectionClassId}
            onChange={(cid) => {
              setPendingClassId(cid);
              onChange('section:');
            }}
            ariaLabel="Audience class"
          />
          <SectionSelect classId={sectionClassId} value={parsed.sectionId} onChange={(sid) => onChange(`section:${sid ?? ''}`)} ariaLabel="Audience section" />
        </>
      ) : null}
    </div>
  );
}
