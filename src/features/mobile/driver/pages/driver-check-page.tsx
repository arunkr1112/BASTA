import { CheckCircle2, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router';
import { useState } from 'react';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { DemoNotice } from '@/components/section';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useTransportMutations } from '@/features/transport/hooks';
import { VEHICLE_CHECK_ITEMS } from '@/features/transport/types';
import { MobilePage, PhoneCard } from '@/layouts/mobile-page';
import { cn } from '@/lib/utils';

import { TODAY, useDriverContext } from '../lib';

export function DriverCheckPage() {
  const navigate = useNavigate();
  const ctx = useDriverContext();
  const { submitCheck } = useTransportMutations();
  const [items, setItems] = useState<Record<string, boolean>>(() => Object.fromEntries(VEHICLE_CHECK_ITEMS.map((label) => [label, true])));
  const [note, setNote] = useState('');

  if (ctx.isLoading) return <MobilePage title="Vehicle check" back><PageSkeleton /></MobilePage>;
  if (ctx.isError) return <MobilePage title="Vehicle check" back><ErrorState onRetry={ctx.refetch} /></MobilePage>;
  if (!ctx.route || !ctx.vehicle) return <MobilePage title="Vehicle check" back><EmptyState title="No vehicle assigned" /></MobilePage>;

  const failing = Object.values(items).filter((v) => !v).length;

  const submit = async () => {
    await submitCheck.mutateAsync({
      vehicleId: ctx.vehicle!.id,
      routeId: ctx.route!.id,
      date: TODAY,
      items: VEHICLE_CHECK_ITEMS.map((label) => ({ label, ok: items[label] ?? false })),
      note: note || undefined,
    });
    navigate('/driver');
  };

  if (ctx.checkedToday) {
    return (
      <MobilePage title="Vehicle check" back>
        <PhoneCard>
          <div className="flex items-center gap-2 text-sm">
            {ctx.todaysCheck?.allOk ? <CheckCircle2 className="size-5 text-teal-ink" aria-hidden /> : <XCircle className="size-5 text-destructive" aria-hidden />}
            <span className="font-medium">{ctx.todaysCheck?.allOk ? 'All OK — already submitted today' : 'Issues were reported today'}</span>
          </div>
          {ctx.todaysCheck?.note ? <p className="mt-2 text-sm text-muted-foreground">{ctx.todaysCheck.note}</p> : null}
          <ul className="mt-3 divide-y divide-line">
            {ctx.todaysCheck?.items.map((it) => (
              <li key={it.label} className="flex items-center justify-between py-2 text-sm">
                <span>{it.label}</span>
                {it.ok ? <CheckCircle2 className="size-4 text-teal-ink" aria-hidden /> : <XCircle className="size-4 text-destructive" aria-hidden />}
              </li>
            ))}
          </ul>
        </PhoneCard>
      </MobilePage>
    );
  }

  return (
    <MobilePage title="Vehicle check" subtitle={`${ctx.vehicle.regNo} · ${ctx.route.name}`} back>
      <PhoneCard>
        <ul className="divide-y divide-line">
          {VEHICLE_CHECK_ITEMS.map((label) => (
            <li key={label} className="flex items-center justify-between gap-3 py-3">
              <span className="text-sm font-medium">{label}</span>
              <Switch checked={items[label] ?? false} onCheckedChange={(v) => setItems((p) => ({ ...p, [label]: v }))} aria-label={label} />
            </li>
          ))}
        </ul>
      </PhoneCard>

      {failing > 0 ? (
        <div className={cn('rounded-lg border border-destructive/30 bg-red-soft px-3 py-2 text-xs text-destructive')}>
          {failing} item{failing > 1 ? 's' : ''} marked not OK. Describe the issue below — the trip can still start, but it will be flagged.
        </div>
      ) : null}

      <Textarea rows={3} placeholder="Notes (optional)" value={note} onChange={(e) => setNote(e.target.value)} />

      <DemoNotice>This checklist is self-reported by the driver; no hardware sensors are involved.</DemoNotice>

      <Button className="h-12 w-full" onClick={() => void submit()} loading={submitCheck.isPending} data-testid="check-submit">
        Submit check
      </Button>
    </MobilePage>
  );
}
