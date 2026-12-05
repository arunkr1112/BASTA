import { HeartPulse } from 'lucide-react';

import { KeyValueList } from '@/components/section';
import { CardSkeleton } from '@/components/loading-state';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useGuardians } from '@/features/students/hooks';
import { MobilePage, PhoneCard } from '@/layouts/mobile-page';
import { formatDate, initials, maskPhone } from '@/lib/format';

import { useStudentContext } from '../lib';

export function StudentProfilePage() {
  const ctx = useStudentContext();
  const guardians = useGuardians({ studentId: ctx.studentId });

  if (ctx.isLoading || guardians.isLoading) return <MobilePage title="My profile" back><CardSkeleton /></MobilePage>;
  if (ctx.isError || guardians.isError) return <MobilePage title="My profile" back><ErrorState onRetry={() => void Promise.all([ctx.refetch(), guardians.refetch()])} /></MobilePage>;
  if (!ctx.student) return <MobilePage title="My profile" back><EmptyState title="No student record linked" /></MobilePage>;

  const s = ctx.student;

  return (
    <MobilePage title="My profile" back>
      <PhoneCard>
        <div className="flex items-center gap-3">
          <Avatar className="size-14">
            <AvatarFallback className="bg-navy text-primary-foreground">{initials(s.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="truncate font-display text-lg font-semibold">{s.name}</div>
            <div className="text-xs text-muted-foreground">
              Class {ctx.lookup.sectionLabel(s.sectionId)} · Roll {s.rollNo}
            </div>
          </div>
        </div>
      </PhoneCard>

      <PhoneCard title="Details">
        <KeyValueList
          items={[
            { label: 'Admission no.', value: s.admissionNo },
            { label: 'Date of birth', value: formatDate(s.dob) },
            { label: 'Gender', value: s.gender },
            { label: 'Blood group', value: s.bloodGroup ?? '—' },
            { label: 'House', value: ctx.lookup.houseName(s.houseId) },
            { label: 'Admitted on', value: formatDate(s.admissionDate) },
          ]}
        />
      </PhoneCard>

      <PhoneCard title="Guardians">
        {guardians.data?.length ? (
          <ul className="divide-y divide-line">
            {guardians.data.map((g) => (
              <li key={g.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                <div className="min-w-0">
                  <div className="font-medium">
                    {g.name} {g.isPrimary ? <span className="text-xs text-teal-ink">(primary)</span> : null}
                  </div>
                  <div className="text-xs text-muted-foreground">{g.relation}</div>
                </div>
                <span className="text-xs text-muted-foreground">{maskPhone(g.mobile)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState compact title="No guardians recorded" />
        )}
      </PhoneCard>

      <PhoneCard title="Health">
        <div className="flex items-center gap-2 text-sm">
          <HeartPulse className="size-4 text-destructive" aria-hidden />
          {s.medical.allergies.length ? `Allergies: ${s.medical.allergies.join(', ')}` : 'No known allergies'}
        </div>
      </PhoneCard>
    </MobilePage>
  );
}
