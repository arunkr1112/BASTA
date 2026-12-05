import { HeartPulse, Phone, Stethoscope } from 'lucide-react';

import { EmptyState } from '@/components/empty-state';
import { StatusBadge } from '@/components/status-badge';
import { ParentPage } from '@/features/mobile/parent/components/parent-page';
import { PhoneCard } from '@/layouts/mobile-page';

export function ParentHealthPage() {
  return (
    <ParentPage title="Health" back hideSwitcher>
      {(ctx) => <HealthBody medical={ctx.child.medical} bloodGroup={ctx.child.bloodGroup} />}
    </ParentPage>
  );
}

function HealthBody({ medical, bloodGroup }: { medical: { allergies: string[]; conditions: string[]; vaccinationsUpToDate: boolean; emergencyContact?: string; doctorName?: string }; bloodGroup?: string }) {
  return (
    <>
      <PhoneCard>
        <div className="flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-red-soft text-destructive">
            <HeartPulse className="size-5" aria-hidden />
          </div>
          <div>
            <div className="font-semibold">Blood group</div>
            <div className="text-sm text-muted-foreground">{bloodGroup ?? 'Not recorded'}</div>
          </div>
          <div className="ml-auto">
            <StatusBadge status={medical.vaccinationsUpToDate ? 'Up to date' : 'Pending'} />
          </div>
        </div>
      </PhoneCard>

      <PhoneCard title="Allergies">
        {medical.allergies.length === 0 ? (
          <EmptyState compact title="No known allergies" />
        ) : (
          <div className="flex flex-wrap gap-2">
            {medical.allergies.map((a) => (
              <span key={a} className="rounded-full bg-red-soft px-3 py-1 text-xs font-medium text-destructive">
                {a}
              </span>
            ))}
          </div>
        )}
      </PhoneCard>

      <PhoneCard title="Medical conditions">
        {medical.conditions.length === 0 ? (
          <EmptyState compact title="No known conditions" />
        ) : (
          <div className="flex flex-wrap gap-2">
            {medical.conditions.map((c) => (
              <span key={c} className="rounded-full bg-amber-soft px-3 py-1 text-xs font-medium text-amber-ink">
                {c}
              </span>
            ))}
          </div>
        )}
      </PhoneCard>

      <PhoneCard title="Emergency contact">
        <div className="flex flex-col gap-2 text-sm">
          {medical.emergencyContact ? (
            <a href={`tel:${medical.emergencyContact}`} className="flex items-center gap-2 font-medium text-teal-ink">
              <Phone className="size-4" aria-hidden /> {medical.emergencyContact}
            </a>
          ) : (
            <span className="text-muted-foreground">Not recorded</span>
          )}
          {medical.doctorName ? (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Stethoscope className="size-4" aria-hidden /> Dr. {medical.doctorName}
            </div>
          ) : null}
        </div>
      </PhoneCard>
    </>
  );
}
