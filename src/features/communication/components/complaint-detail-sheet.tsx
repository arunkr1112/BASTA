import { differenceInCalendarDays } from 'date-fns';
import { AlertTriangle, ArrowUpCircle, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';

import { KeyValueList } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { useCommunicationMutations } from '@/features/communication/hooks';
import type { Complaint } from '@/features/communication/types';
import { useStaffLookup } from '@/features/staff/hooks';
import { useStudentsLookup } from '@/features/students/hooks';
import { formatDate } from '@/lib/format';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

interface ComplaintDetailSheetProps {
  complaint?: Complaint;
  onClose: () => void;
}

export function ComplaintDetailSheet({ complaint, onClose }: ComplaintDetailSheetProps) {
  return (
    <Sheet open={!!complaint} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg" data-testid="complaint-sheet">
        {complaint ? <ComplaintDetail key={complaint.id} complaint={complaint} /> : null}
      </SheetContent>
    </Sheet>
  );
}

function ComplaintDetail({ complaint: c }: { complaint: Complaint }) {
  const perms = usePermissions();
  const canManage = perms.has('communication:view');
  const staff = useStaffLookup();
  const students = useStudentsLookup();
  const { assignComplaint, resolveComplaint, escalateComplaint } = useCommunicationMutations();
  const [resolution, setResolution] = useState('');

  const daysElapsed = differenceInCalendarDays(new Date(`${DEMO_TODAY_ISO}T00:00:00`), new Date(`${c.date}T00:00:00`));
  const overdue = c.status !== 'Resolved' && daysElapsed > c.slaDays;
  const resolveError = resolution.trim().length > 0 && resolution.trim().length < 5;

  return (
    <>
      <SheetHeader className="pr-10">
        <div className="flex flex-wrap items-center gap-2">
          <SheetTitle>{c.ticketNo}</SheetTitle>
          <StatusBadge status={c.status} />
          {overdue ? <Badge variant="destructive">SLA breached</Badge> : null}
        </div>
        <SheetDescription>{c.subject}</SheetDescription>
      </SheetHeader>

      <div className="space-y-5 px-5 pb-5">
        <KeyValueList
          items={[
            { label: 'Parent', value: c.parentName },
            { label: 'Student', value: c.studentId ? students.name(c.studentId) : '—' },
            { label: 'Category', value: c.category },
            { label: 'Logged on', value: formatDate(c.date) },
            { label: 'SLA', value: overdue ? `${daysElapsed - c.slaDays}d overdue (target ${c.slaDays}d)` : `${c.slaDays}d target · day ${daysElapsed}` },
            { label: 'Assigned to', value: c.assignedTo || 'Unassigned' },
          ]}
        />

        {c.description ? (
          <div>
            <div className="mb-1 text-sm font-medium">Description</div>
            <p className="rounded-lg border border-line bg-paper-2 p-3 text-sm whitespace-pre-wrap">{c.description}</p>
          </div>
        ) : null}

        {c.status === 'Resolved' ? (
          <div>
            <div className="mb-1 flex items-center gap-1.5 text-sm font-medium text-teal-ink">
              <CheckCircle2 className="size-4" aria-hidden /> Resolved {c.resolvedOn ? `on ${formatDate(c.resolvedOn)}` : ''}
            </div>
            <p className="rounded-lg border border-line bg-paper-2 p-3 text-sm whitespace-pre-wrap">{c.resolution}</p>
          </div>
        ) : canManage ? (
          <div className="flex flex-col gap-3 border-t border-line pt-4">
            <div>
              <div className="mb-1.5 text-sm font-medium">Assign to</div>
              <Select value={c.assignedTo ?? ''} onValueChange={(v) => assignComplaint.mutate({ id: c.id, assignedTo: v })}>
                <SelectTrigger aria-label="Assign to staff member" data-testid="assign-select">
                  <SelectValue placeholder="Choose a staff member" />
                </SelectTrigger>
                <SelectContent>
                  {staff.all
                    .filter((s) => s.status === 'Active')
                    .map((s) => (
                      <SelectItem key={s.id} value={s.name}>
                        {s.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <div className="mb-1.5 text-sm font-medium">Resolve</div>
              <Textarea rows={3} placeholder="Describe how this was resolved" value={resolution} onChange={(e) => setResolution(e.target.value)} data-testid="resolve-text" />
              {resolveError ? <p className="mt-1 text-xs text-destructive">Describe how it was resolved (at least 5 characters).</p> : null}
              <Button
                className="mt-2"
                size="sm"
                disabled={resolution.trim().length < 5 || resolveComplaint.isPending}
                loading={resolveComplaint.isPending}
                onClick={async () => {
                  await resolveComplaint.mutateAsync({ id: c.id, resolution: resolution.trim() });
                  setResolution('');
                }}
                data-testid="resolve-submit"
              >
                <CheckCircle2 /> Mark resolved
              </Button>
            </div>

            {c.status !== 'Escalated' ? (
              <Button variant="outline" size="sm" className="self-start" loading={escalateComplaint.isPending} onClick={() => escalateComplaint.mutate(c.id)} data-testid="escalate-submit">
                <ArrowUpCircle /> Escalate to Principal
              </Button>
            ) : (
              <p className="flex items-center gap-1.5 text-sm text-amber-ink">
                <AlertTriangle className="size-4" aria-hidden /> Escalated — awaiting the Principal's review.
              </p>
            )}
          </div>
        ) : null}
      </div>
    </>
  );
}
