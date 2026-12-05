import { Mail, Phone } from 'lucide-react';

import { KeyValueList } from '@/components/section';
import { CardSkeleton } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';
import { StatusBadge } from '@/components/status-badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useStaffMember } from '@/features/staff/hooks';
import { MobilePage, PhoneCard } from '@/layouts/mobile-page';
import { formatDate, initials, maskPhone } from '@/lib/format';

import { useTeacherContext } from '../lib';

export function TeacherProfilePage() {
  const { user, staffId, lookup, classSection, myMappings } = useTeacherContext();
  const staff = useStaffMember(staffId);

  return (
    <MobilePage title="My profile" back>
      {staff.isLoading ? (
        <CardSkeleton />
      ) : staff.isError ? (
        <ErrorState onRetry={() => staff.refetch()} />
      ) : (
        <>
          <PhoneCard>
            <div className="flex items-center gap-3">
              <Avatar className="size-14">
                <AvatarFallback className="bg-navy text-primary-foreground">{initials(user?.name ?? '')}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="truncate font-display text-lg font-semibold">{user?.name}</div>
                <div className="text-xs text-muted-foreground">
                  {staff.data?.designation} · {staff.data?.department}
                </div>
                <div className="mt-1">
                  <StatusBadge status={staff.data?.status ?? 'Active'} />
                </div>
              </div>
            </div>
            {staff.data?.mobile ? (
              <div className="mt-4 flex flex-col gap-2 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="size-4" aria-hidden /> {maskPhone(staff.data.mobile)}
                </div>
                {staff.data.email ? (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Mail className="size-4" aria-hidden /> {staff.data.email}
                  </div>
                ) : null}
              </div>
            ) : null}
          </PhoneCard>

          <PhoneCard title="Employment">
            <KeyValueList
              items={[
                { label: 'Employee code', value: staff.data?.empCode ?? '—' },
                { label: 'Employment type', value: staff.data?.employmentType ?? '—' },
                { label: 'Joined on', value: formatDate(staff.data?.joiningDate) },
                { label: 'Qualification', value: staff.data?.qualification ?? '—' },
                { label: 'Experience', value: staff.data?.experienceYears != null ? `${staff.data.experienceYears} years` : '—' },
              ]}
            />
          </PhoneCard>

          <PhoneCard title="Teaching assignment">
            <KeyValueList
              items={[
                { label: 'Class teacher of', value: classSection ? `Class ${lookup.sectionLabel(classSection.id)}` : 'Not a class teacher' },
                { label: 'Subjects mapped', value: myMappings.length },
              ]}
            />
            {myMappings.length ? (
              <ul className="mt-3 divide-y divide-line">
                {myMappings.map((m) => (
                  <li key={m.id} className="flex items-center justify-between py-2 text-sm">
                    <span className="font-medium">{lookup.subjectName(m.subjectId)}</span>
                    <span className="text-xs text-muted-foreground">Class {lookup.sectionLabel(m.sectionId)}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </PhoneCard>
        </>
      )}
    </MobilePage>
  );
}
