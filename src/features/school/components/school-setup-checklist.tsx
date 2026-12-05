import { ArrowRight, CheckCircle2, Rocket } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { Section } from '@/components/section';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { useSchoolMutations } from '@/features/school/hooks';
import { SETUP_STEPS } from '@/features/school/schemas';
import type { SchoolProfile } from '@/features/school/types';
import { cn } from '@/lib/utils';

interface SchoolSetupChecklistProps {
  school: SchoolProfile;
  canEdit: boolean;
}

export function SchoolSetupChecklist({ school, canEdit }: SchoolSetupChecklistProps) {
  const { setSetupDone, goLive } = useSchoolMutations();
  const [confirm, setConfirm] = useState(false);

  const done = SETUP_STEPS.filter((s) => school.setupDone[s.key]);
  const requiredPending = SETUP_STEPS.filter((s) => s.required && !school.setupDone[s.key]);
  const percent = Math.round((done.length / SETUP_STEPS.length) * 100);
  const canGoLive = canEdit && !school.live && requiredPending.length === 0;

  return (
    <div className="space-y-4" data-testid="setup-checklist">
      <Section
        title={school.live ? 'Your school is live' : 'Setup progress'}
        description={
          school.live
            ? 'Parents and staff can sign in. You can still revisit any step below.'
            : requiredPending.length
              ? `${requiredPending.length} required step${requiredPending.length === 1 ? '' : 's'} left before you can go live.`
              : 'All required steps are done. You are ready to go live.'
        }
        actions={
          school.live ? (
            <Badge variant="success" className="gap-1">
              <CheckCircle2 /> Live
            </Badge>
          ) : canEdit ? (
            <Button onClick={() => setConfirm(true)} disabled={!canGoLive} data-testid="go-live">
              <Rocket /> Go live
            </Button>
          ) : null
        }
      >
        <div className="flex items-center gap-3">
          <Progress value={percent} className="h-2.5" indicatorClassName={school.live ? 'bg-teal' : undefined} aria-label={`${done.length} of ${SETUP_STEPS.length} steps complete`} />
          <span className="shrink-0 text-sm font-medium tabular-nums">
            {done.length} / {SETUP_STEPS.length}
          </span>
        </div>
      </Section>

      <Section title="Setup checklist" description="Tick a step once it is configured. Required steps must be done before going live.">
        <ol className="divide-y divide-line">
          {SETUP_STEPS.map((step, i) => {
            const isDone = !!school.setupDone[step.key];
            const switchId = `setup-${step.key}`;
            return (
              <li key={step.key} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-4" data-testid={`setup-step-${step.key}`}>
                <div className={cn('flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold', isDone ? 'bg-teal-soft text-teal-ink' : 'bg-paper-2 text-muted-foreground')} aria-hidden>
                  {isDone ? <CheckCircle2 className="size-4" /> : i + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <Label htmlFor={switchId} className="cursor-pointer">
                    {step.label}
                    {!step.required ? <span className="text-xs font-normal text-muted-foreground">(optional)</span> : null}
                  </Label>
                  <p className="mt-0.5 text-xs text-muted-foreground">{step.description}</p>
                </div>
                <div className="flex items-center gap-3 sm:shrink-0">
                  <Button asChild variant="link" size="sm" className="h-auto px-0">
                    <Link to={step.to}>
                      Open <ArrowRight />
                    </Link>
                  </Button>
                  <Switch
                    id={switchId}
                    checked={isDone}
                    disabled={!canEdit || setSetupDone.isPending}
                    onCheckedChange={(checked) => setSetupDone.mutate({ step: step.key, done: checked })}
                    aria-label={`Mark ${step.label} as ${isDone ? 'pending' : 'done'}`}
                  />
                </div>
              </li>
            );
          })}
        </ol>
      </Section>

      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Go live?"
        description="Parents and staff will be able to sign in and all modules will be active. This cannot be undone from the app."
        confirmLabel="Go live"
        loading={goLive.isPending}
        onConfirm={async () => {
          await goLive.mutateAsync().catch(() => undefined);
        }}
      />
    </div>
  );
}
