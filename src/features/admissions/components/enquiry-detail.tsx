import { ArrowRight, Check, ClipboardCheck, ExternalLink, Globe, Pencil, UserCheck, XCircle } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';

import { KeyValueList, Section } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { AdmitDialog } from '@/features/admissions/components/admit-dialog';
import { EnquiryFormDialog } from '@/features/admissions/components/enquiry-form-dialog';
import { StageDialog } from '@/features/admissions/components/stage-dialog';
import { TestScoreDialog } from '@/features/admissions/components/test-score-dialog';
import { useAdmissionsMutations } from '@/features/admissions/hooks';
import { PIPELINE_STAGES, isFollowUpDue, isFollowUpOverdue, isTerminal, nextStage, sourceVariant, stageIndex } from '@/features/admissions/stages';
import type { Enquiry, EnquiryStage } from '@/features/admissions/types';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

interface EnquiryDetailProps {
  enquiry: Enquiry;
  /** Single-column layout for the side sheet. */
  compact?: boolean;
}

export function EnquiryDetail({ enquiry: e, compact }: EnquiryDetailProps) {
  const perms = usePermissions();
  const { className } = useAcademicsLookup();
  const { update } = useAdmissionsMutations();

  const [stageDialog, setStageDialog] = useState<{ stage: EnquiryStage; lock?: boolean } | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [scoreOpen, setScoreOpen] = useState(false);
  const [admitOpen, setAdmitOpen] = useState(false);

  const canProcess = perms.has('admissions:process');
  const canApprove = perms.has('admissions:approve');
  const terminal = isTerminal(e.stage);
  const next = nextStage(e.stage);
  const overdue = isFollowUpOverdue(e);
  const due = isFollowUpDue(e);

  const details = [
    { label: 'Class applied for', value: className(e.classId) },
    { label: 'Date of birth', value: formatDate(e.dob) },
    { label: 'Gender', value: e.gender ?? '—' },
    { label: 'Parent / guardian', value: e.parentName },
    { label: 'Mobile', value: <span className="font-mono text-xs">{e.mobile}</span> },
    { label: 'Email', value: e.email || '—' },
    { label: 'Source', value: <Badge variant={sourceVariant[e.source]}>{e.source}</Badge> },
    { label: 'Enquired on', value: formatDate(e.enquiredOn) },
    {
      label: 'Follow-up',
      value: e.followUpOn ? (
        <span className={cn(overdue && 'text-destructive', due && !overdue && 'text-amber-ink')}>
          {formatDate(e.followUpOn)}
          {overdue ? ' · overdue' : due ? ' · today' : ''}
        </span>
      ) : (
        '—'
      ),
    },
    { label: 'Assigned to', value: e.assignedTo ?? '—' },
    { label: 'Entrance test score', value: e.testScore !== undefined ? `${e.testScore} / 100` : '—' },
  ];

  const actions = (
    <div className="flex flex-wrap gap-2">
      {canProcess && next ? (
        <Button size="sm" onClick={() => setStageDialog({ stage: next })} data-testid="move-next-stage">
          <ArrowRight /> Move to {next}
        </Button>
      ) : null}
      {canApprove && e.stage === 'Offer made' ? (
        <Button size="sm" variant="accent" onClick={() => setAdmitOpen(true)} disabled={!e.documentsComplete} data-testid="admit-student">
          <UserCheck /> Admit student
        </Button>
      ) : null}
      {canProcess && e.stage === 'Entrance test' ? (
        <Button size="sm" variant="outline" onClick={() => setScoreOpen(true)} data-testid="record-test-score">
          <ClipboardCheck /> {e.testScore !== undefined ? 'Update test score' : 'Record test score'}
        </Button>
      ) : null}
      {canProcess && e.stage !== 'Admitted' ? (
        <Button size="sm" variant="outline" onClick={() => setStageDialog({ stage: next ?? e.stage })} data-testid="change-stage">
          Change stage
        </Button>
      ) : null}
      {canProcess ? (
        <Button size="sm" variant="outline" onClick={() => setEditOpen(true)} data-testid="edit-enquiry">
          <Pencil /> Edit
        </Button>
      ) : null}
      {canProcess && !terminal ? (
        <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setStageDialog({ stage: 'Lost', lock: true })} data-testid="mark-lost">
          <XCircle /> Mark lost
        </Button>
      ) : null}
    </div>
  );

  return (
    <div className={cn('grid gap-4', !compact && 'lg:grid-cols-[minmax(0,1fr)_320px]')}>
      <div className="space-y-4">
        {e.stage === 'Offer made' && !e.documentsComplete && canApprove ? (
          <p className="rounded-lg border border-amber-ink/20 bg-amber-soft px-3 py-2 text-xs text-amber-ink">
            Admission is blocked until the documents are marked complete below.
          </p>
        ) : null}
        {e.stage === 'Admitted' && e.convertedStudentId ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-teal-ink/20 bg-teal-soft px-3 py-2 text-sm text-teal-ink">
            <span className="inline-flex items-center gap-1.5">
              <Check className="size-4" aria-hidden /> Admitted — student record created.
            </span>
            <Button size="sm" variant="outline" asChild>
              <Link to={`/students/${e.convertedStudentId}`} data-testid="open-student">
                View student <ExternalLink />
              </Link>
            </Button>
          </div>
        ) : null}

        {actions}

        <Section title="Enquiry details">
          <KeyValueList items={details} />
          {e.notes ? (
            <div className="mt-3 rounded-lg bg-paper-2 px-3 py-2 text-sm">
              <div className="text-xs font-medium text-muted-foreground">Notes</div>
              <p className="mt-0.5 whitespace-pre-line">{e.notes}</p>
            </div>
          ) : null}
        </Section>

        <Section title="Checklist" description="Documents must be complete before the offer can be converted.">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor={`docs-${e.id}`} className="font-normal">
              Documents complete
            </Label>
            <Switch
              id={`docs-${e.id}`}
              checked={e.documentsComplete}
              disabled={!canProcess || update.isPending || e.stage === 'Admitted'}
              onCheckedChange={(v) => update.mutate({ id: e.id, patch: { documentsComplete: v } })}
              aria-label="Documents complete"
              data-testid="documents-complete"
            />
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 text-sm">
            <span className="text-muted-foreground">Online application</span>
            <span className="inline-flex items-center gap-1">
              {e.onlineApplication ? (
                <>
                  <Globe className="size-4 text-teal-ink" aria-hidden /> Yes
                </>
              ) : (
                'No'
              )}
            </span>
          </div>
        </Section>
      </div>

      <Section title="Progress" contentClassName="space-y-4">
        <StageStepper current={e.stage} />
        <ol className="space-y-3 border-t border-line pt-3" aria-label="Stage history">
          {[...e.history].reverse().map((h, i) => (
            <li key={`${h.at}-${h.stage}-${i}`} className="flex gap-3 text-sm">
              <div className="mt-1.5 size-2 shrink-0 rounded-full bg-teal" aria-hidden />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2">
                  <StatusBadge status={h.stage} />
                  <span className="text-xs text-muted-foreground">{formatDate(h.at)}</span>
                </div>
                <div className="text-xs text-muted-foreground">by {h.by}</div>
                {h.note ? <p className="mt-0.5 text-xs">{h.note}</p> : null}
              </div>
            </li>
          ))}
        </ol>
      </Section>

      {stageDialog ? (
        <StageDialog
          key={`${stageDialog.stage}-${stageDialog.lock ? 'lock' : 'free'}`}
          open
          onOpenChange={(o) => !o && setStageDialog(null)}
          enquiry={e}
          initialStage={stageDialog.stage}
          lockStage={stageDialog.lock}
        />
      ) : null}
      <EnquiryFormDialog open={editOpen} onOpenChange={setEditOpen} enquiry={e} />
      {scoreOpen ? <TestScoreDialog open onOpenChange={(o) => !o && setScoreOpen(false)} enquiry={e} /> : null}
      {admitOpen ? <AdmitDialog open onOpenChange={(o) => !o && setAdmitOpen(false)} enquiry={e} /> : null}
    </div>
  );
}

function StageStepper({ current }: { current: EnquiryStage }) {
  const lost = current === 'Lost';
  const idx = stageIndex(current);
  return (
    <ol className="space-y-1" aria-label="Stage progress">
      {PIPELINE_STAGES.map((s, i) => {
        const done = !lost && i < idx;
        const active = !lost && i === idx;
        return (
          <li key={s} className="flex items-center gap-2 text-sm">
            <span
              className={cn(
                'flex size-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold',
                done && 'border-teal bg-teal text-white',
                active && 'border-navy bg-navy text-white',
                !done && !active && 'border-line-2 text-muted-foreground',
              )}
              aria-hidden
            >
              {done ? <Check className="size-3" /> : i + 1}
            </span>
            <span className={cn(active && 'font-semibold', !done && !active && 'text-muted-foreground')}>{s}</span>
            {active ? <span className="sr-only">(current)</span> : null}
          </li>
        );
      })}
      {lost ? (
        <li className="flex items-center gap-2 pt-1 text-sm text-destructive">
          <XCircle className="size-5 shrink-0" aria-hidden /> <span className="font-semibold">Lost</span>
        </li>
      ) : null}
    </ol>
  );
}
