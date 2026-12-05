import { LifeBuoy, Plus } from 'lucide-react';
import { useState } from 'react';

import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { useTickets, useSettingsMutations } from '@/features/settings/hooks';
import type { SupportTicket } from '@/features/settings/types';
import { formatDateTime } from '@/lib/format';

const HELP = [
  ['Getting started guide', 'Set up your school from scratch in under an hour.'],
  ['Fee collection walkthrough', 'Collect, reconcile and report on fees.'],
  ['Marks entry and report cards', 'Run exams end to end.'],
  ['Roles & permissions', 'Give staff exactly the access they need.'],
];

export function SupportPage() {
  const tickets = useTickets();
  const m = useSettingsMutations();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<SupportTicket | null>(null);
  const [reply, setReply] = useState('');
  const [form, setForm] = useState({ subject: '', description: '', category: 'How-to' as SupportTicket['category'], priority: 'Normal' as SupportTicket['priority'] });

  return (
    <>
      <PageHeader eyebrow="Settings" title="Support" description="Help articles and a direct line to the Vidyalaya team." actions={<Button onClick={() => setOpen(true)}><Plus /> Raise a ticket</Button>} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Help center">
          <ul className="divide-y divide-line">
            {HELP.map(([t, d]) => (
              <li key={t} className="flex items-start gap-3 py-3"><LifeBuoy className="mt-0.5 size-4 text-teal" /><div><div className="font-medium">{t}</div><div className="text-sm text-muted-foreground">{d}</div></div></li>
            ))}
          </ul>
        </Section>
        <Section title="Your tickets">
          {tickets.data?.length ? (
            <ul className="divide-y divide-line">
              {tickets.data.map((t) => (
                <li key={t.id}>
                  <button type="button" onClick={() => setView(t)} className="flex w-full items-center justify-between gap-3 py-3 text-left hover:opacity-80">
                    <div><div className="font-medium">{t.subject}</div><div className="text-xs text-muted-foreground">{t.no} · {t.category} · {t.priority}</div></div>
                    <StatusBadge status={t.status} />
                  </button>
                </li>
              ))}
            </ul>
          ) : <EmptyState compact title="No tickets yet" />}
        </Section>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Raise a support ticket</DialogTitle><DialogDescription>Describe the issue; the team usually replies within a working day.</DialogDescription></DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1.5"><Label htmlFor="tk-sub">Subject</Label><Input id="tk-sub" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5"><Label>Category</Label><Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v as SupportTicket['category'] })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{(['Bug', 'How-to', 'Feature request', 'Billing', 'Data', 'Other'] as const).map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
              <div className="grid gap-1.5"><Label>Priority</Label><Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v as SupportTicket['priority'] })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{(['Low', 'Normal', 'High', 'Urgent'] as const).map((pr) => <SelectItem key={pr} value={pr}>{pr}</SelectItem>)}</SelectContent></Select></div>
            </div>
            <div className="grid gap-1.5"><Label htmlFor="tk-desc">Details</Label><Textarea id="tk-desc" rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button disabled={form.subject.trim().length < 3} loading={m.createTicket.isPending} onClick={() => m.createTicket.mutate(form, { onSuccess: () => { setOpen(false); setForm({ subject: '', description: '', category: 'How-to', priority: 'Normal' }); } })}>Submit</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Sheet open={!!view} onOpenChange={(o) => !o && setView(null)}>
        <SheetContent className="flex flex-col">
          <SheetHeader><SheetTitle>{view?.subject}</SheetTitle><SheetDescription>{view?.no} · {view?.category} · {view?.priority} · {view?.status}</SheetDescription></SheetHeader>
          <div className="flex-1 space-y-3 overflow-y-auto px-5">
            {view?.updates.map((u, i) => (
              <div key={i} className="rounded-lg border border-line p-3"><div className="mb-1 flex items-center justify-between text-xs text-muted-foreground"><span className="font-medium text-foreground">{u.by}</span>{formatDateTime(u.at)}</div><div className="text-sm">{u.text}</div></div>
            ))}
          </div>
          {view && view.status !== 'Resolved' ? (
            <div className="space-y-2 p-5 pt-0">
              <Textarea rows={2} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Add a reply…" />
              <div className="flex gap-2">
                <Button className="flex-1" disabled={!reply.trim()} loading={m.addTicketUpdate.isPending} onClick={() => view && m.addTicketUpdate.mutate({ id: view.id, text: reply }, { onSuccess: () => setReply('') })}>Reply</Button>
                <Button variant="outline" onClick={() => view && m.closeTicket.mutate(view.id, { onSuccess: () => setView(null) })}>Close ticket</Button>
              </div>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  );
}
