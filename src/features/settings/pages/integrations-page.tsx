import { CreditCard, MessageSquare, Fingerprint, Bus, Calculator, Video, Landmark, Plug, RefreshCw } from 'lucide-react';
import { useState } from 'react';

import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { DemoNotice, KeyValueList, Section } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useIntegrations, useSettingsMutations } from '@/features/settings/hooks';
import type { Integration } from '@/features/settings/types';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { formatDateTime } from '@/lib/format';

const ICONS: Record<Integration['category'], typeof Plug> = {
  Payments: CreditCard,
  Messaging: MessageSquare,
  Devices: Fingerprint,
  Transport: Bus,
  Accounting: Calculator,
  Meetings: Video,
  Government: Landmark,
};

export function IntegrationsPage() {
  const integrations = useIntegrations();
  const m = useSettingsMutations();
  const perms = usePermissions();
  const canEdit = perms.has('settings:integrations');
  const [connectFor, setConnectFor] = useState<Integration | null>(null);
  const [apiKey, setApiKey] = useState('');

  if (integrations.isLoading) return <PageSkeleton />;
  const data = integrations.data ?? [];
  const connected = data.filter((i) => i.status === 'Connected').length;

  return (
    <>
      <PageHeader
        eyebrow="Settings"
        title="Integrations"
        description={`${connected} of ${data.length} services connected. Connect external providers for payments, messaging, devices, transport and accounting.`}
      />
      <DemoNotice className="mb-4">
        These connections are simulated. No real credentials are sent anywhere, and nothing is charged. The backend will hold real secrets server-side.
      </DemoNotice>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data.map((i) => {
          const Icon = ICONS[i.category] ?? Plug;
          return (
            <Section key={i.id} title={i.name} contentClassName="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex size-9 items-center justify-center rounded-lg bg-paper-2 text-ink-2"><Icon className="size-4" /></div>
                <StatusBadge status={i.status} />
              </div>
              <div className="text-sm text-muted-foreground">{i.description}</div>
              <div className="text-xs text-muted-foreground">{i.provider}{i.lastSyncAt ? ` · synced ${formatDateTime(i.lastSyncAt)}` : ''}</div>
              {Object.keys(i.config).length ? (
                <KeyValueList className="text-xs" items={Object.entries(i.config).map(([label, value]) => ({ label, value }))} />
              ) : null}
              {canEdit ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  {i.status === 'Connected' || i.status === 'Error' ? (
                    <>
                      <Button variant="outline" size="sm" loading={m.syncIntegration.isPending} onClick={() => m.syncIntegration.mutate(i.key)}><RefreshCw /> Sync now</Button>
                      <Button variant="ghost" size="sm" onClick={() => m.disconnectIntegration.mutate(i.key)}>Disconnect</Button>
                    </>
                  ) : (
                    <Button size="sm" onClick={() => { setConnectFor(i); setApiKey(''); }} data-testid={`connect-${i.key}`}>Connect</Button>
                  )}
                </div>
              ) : null}
            </Section>
          );
        })}
      </div>

      <Dialog open={!!connectFor} onOpenChange={(o) => !o && setConnectFor(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Connect {connectFor?.name}</DialogTitle>
            <DialogDescription>Enter the API key from {connectFor?.provider}. It is stored masked for this demo.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-1.5">
            <Label htmlFor="api-key">API key</Label>
            <Input id="api-key" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="sk_live_…" autoComplete="off" />
          </div>
          <DemoNotice>Simulated — any value works and nothing leaves your browser.</DemoNotice>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConnectFor(null)}>Cancel</Button>
            <Button
              disabled={apiKey.trim().length < 3}
              loading={m.connectIntegration.isPending}
              onClick={() => connectFor && m.connectIntegration.mutate({ key: connectFor.key, config: { 'API key': apiKey.trim() } }, { onSuccess: () => setConnectFor(null) })}
            >
              Connect
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
