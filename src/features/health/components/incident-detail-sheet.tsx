import { useState } from 'react';

import { KeyValueList } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { useHealthMutations } from '@/features/health/hooks';
import { INCIDENT_STATUSES } from '@/features/health/schemas';
import type { SafetyIncident } from '@/features/health/types';
import { formatDate } from '@/lib/format';

interface IncidentDetailSheetProps {
  incident?: SafetyIncident;
  studentName?: string;
  canEdit: boolean;
  onClose: () => void;
}

/** Side panel with an incident's full details and an editable follow-up note. */
export function IncidentDetailSheet({ incident, studentName, canEdit, onClose }: IncidentDetailSheetProps) {
  return (
    <Sheet open={!!incident} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg" data-testid="incident-sheet">
        {incident ? <IncidentDetailBody key={incident.id} incident={incident} studentName={studentName} canEdit={canEdit} /> : null}
      </SheetContent>
    </Sheet>
  );
}

function IncidentDetailBody({ incident, studentName, canEdit }: { incident: SafetyIncident; studentName?: string; canEdit: boolean }) {
  const [followUp, setFollowUp] = useState(incident.followUp ?? '');
  const { updateIncident } = useHealthMutations();

  const save = () => updateIncident.mutate({ id: incident.id, patch: { followUp } });

  return (
    <>
      <SheetHeader className="pr-10">
        <div className="flex flex-wrap items-center gap-2">
          <SheetTitle>{incident.type}</SheetTitle>
          <StatusBadge status={incident.severity} />
          {canEdit ? null : <StatusBadge status={incident.status} />}
        </div>
        <SheetDescription>
          {formatDate(incident.date)} · {incident.time} · {incident.location}
        </SheetDescription>
      </SheetHeader>
      <div className="space-y-5 px-5 pb-5">
        <KeyValueList
          items={[
            { label: 'Reported by', value: incident.reportedBy },
            { label: 'Student involved', value: studentName ?? '—' },
            { label: 'Parent informed', value: incident.parentInformed ? 'Yes' : 'No' },
          ]}
        />
        <div>
          <h3 className="mb-2 text-sm font-semibold">Status</h3>
          {canEdit ? (
            <Select value={incident.status} onValueChange={(v) => updateIncident.mutate({ id: incident.id, patch: { status: v as SafetyIncident['status'] } })}>
              <SelectTrigger className="w-[160px]" aria-label="Status" data-testid="incident-status-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {INCIDENT_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <StatusBadge status={incident.status} />
          )}
        </div>
        <div>
          <h3 className="mb-2 text-sm font-semibold">Description</h3>
          <p className="text-sm text-muted-foreground">{incident.description}</p>
        </div>
        <div>
          <h3 className="mb-2 text-sm font-semibold">Follow-up</h3>
          {canEdit ? (
            <div className="space-y-2">
              <Textarea
                rows={3}
                value={followUp}
                onChange={(e) => setFollowUp(e.target.value)}
                placeholder="What was done to resolve this, or what's still pending"
                data-testid="incident-followup-input"
              />
              <Button
                size="sm"
                loading={updateIncident.isPending}
                disabled={followUp === (incident.followUp ?? '')}
                onClick={save}
                data-testid="incident-followup-save"
              >
                Save follow-up
              </Button>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{incident.followUp || 'No follow-up recorded yet.'}</p>
          )}
        </div>
      </div>
    </>
  );
}
