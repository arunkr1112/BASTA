import { ArrowRight, School } from 'lucide-react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';

const PILLARS = [
  ['Admissions to alumni', 'Enquiry, admission, promotion, TC and alumni in one record.'],
  ['Attendance & academics', 'Daily attendance, timetable, homework, exams and report cards.'],
  ['Fees & accounts', 'Fee structure, collection, dues, concessions and receipts.'],
  ['Transport, library, hostel', 'Routes and live tracking, catalogue and circulation, rooms and mess.'],
  ['Parents & communication', 'Notices, SMS and WhatsApp, PTM slots, surveys and a parent app.'],
  ['Compliance & reports', 'UDISE+, APAAR, safety certificates and a report centre.'],
];

export function LandingPage() {
  return (
    <div className="min-h-dvh bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl bg-navy text-orange">
            <School className="size-5" />
          </div>
          <span className="font-display text-xl font-semibold">Vidyalaya</span>
        </div>
        <Button asChild>
          <Link to="/login">
            Open demo <ArrowRight />
          </Link>
        </Button>
      </header>

      <section className="mx-auto max-w-6xl px-6 pt-10 pb-16 sm:pt-20">
        <p className="mb-3 text-xs font-semibold tracking-[0.14em] text-teal uppercase">
          School management, end to end
        </p>
        <h1 className="max-w-3xl font-display text-4xl leading-tight font-semibold sm:text-6xl">
          Run the whole school from one calm, well-organised place.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-muted-foreground">
          Vidyalaya covers setup, daily operations and management reporting for Indian schools —
          with separate experiences for admins, principals, teachers, accountants, parents, students
          and drivers.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button size="lg" asChild>
            <Link to="/login">
              Try the clickable demo <ArrowRight />
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <a href="#modules">See what's inside</a>
          </Button>
        </div>
      </section>

      <section id="modules" className="mx-auto max-w-6xl px-6 pb-20">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PILLARS.map(([title, body]) => (
            <div key={title} className="rounded-2xl border border-line bg-card p-5">
              <h3 className="font-display text-lg font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-line py-6 text-center text-xs text-muted-foreground">
        Demo build. Data lives in your browser only — nothing is sent to a server.
      </footer>
    </div>
  );
}
