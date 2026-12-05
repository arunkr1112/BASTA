import { Mail, Phone } from 'lucide-react';

import { KeyValueList } from '@/components/section';
import { ErrorState } from '@/components/error-state';
import { CardSkeleton } from '@/components/loading-state';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { useStaffLookup } from '@/features/staff/hooks';
import { MobilePage, PhoneCard } from '@/layouts/mobile-page';
import { formatDate, initials, maskPhone } from '@/lib/format';

import { useParentChild } from '../use-parent-child';

export function ParentProfilePage() {
  const ctx = useParentChild();
  const lookup = useAcademicsLookup();
  const staff = useStaffLookup();

  if (ctx.isLoading) return <MobilePage title="Profile" back><CardSkeleton /></MobilePage>;
  if (ctx.isError) return <MobilePage title="Profile" back><ErrorState onRetry={ctx.refetch} /></MobilePage>;

  return (
    <MobilePage title="Profile" back>
      <PhoneCard>
        <div className="flex items-center gap-3">
          <Avatar className="size-14">
            <AvatarFallback className="bg-navy text-primary-foreground">{initials(ctx.guardian?.name ?? '')}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="truncate font-display text-lg font-semibold">{ctx.guardian?.name}</div>
            <div className="text-xs text-muted-foreground">{ctx.guardian?.relation}</div>
          </div>
        </div>
        {ctx.guardian?.mobile ? (
          <div className="mt-4 flex flex-col gap-2 text-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Phone className="size-4" aria-hidden /> {maskPhone(ctx.guardian.mobile)}
            </div>
            {ctx.guardian.email ? (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Mail className="size-4" aria-hidden /> {ctx.guardian.email}
              </div>
            ) : null}
          </div>
        ) : null}
      </PhoneCard>

      <PhoneCard title="Your wards">
        <ul className="divide-y divide-line">
          {ctx.children.map((c) => (
            <li key={c.id} className="flex items-center justify-between py-2.5 text-sm">
              <div>
                <div className="font-medium">{c.name}</div>
                <div className="text-xs text-muted-foreground">
                  {lookup.sectionLabel(c.sectionId)} · Roll {c.rollNo}
                </div>
              </div>
              <span className="text-xs text-muted-foreground">{staff.name(lookup.sections.find((s) => s.id === c.sectionId)?.classTeacherId)}</span>
            </li>
          ))}
        </ul>
      </PhoneCard>

      <PhoneCard title="Account">
        <KeyValueList
          items={[
            { label: 'App installed', value: ctx.guardian?.appInstalled ? 'Yes' : 'No' },
            { label: 'Consent given', value: ctx.guardian?.consentGiven ? 'Yes' : 'No' },
            { label: 'Last login', value: formatDate(ctx.guardian?.lastLogin) },
          ]}
        />
      </PhoneCard>
    </MobilePage>
  );
}
