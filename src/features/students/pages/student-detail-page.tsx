import { CalendarCheck, Coins, FileText, HeartPulse, Pencil, ShieldAlert, UserRound, Users } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { KeyValueList, Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { StatusBadge } from '@/components/status-badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { useStudentAttendance, useStudentAttendanceSummary } from '@/features/attendance/hooks';
import { useExams, useStudentResults } from '@/features/exams/hooks';
import { useLedger, useReceipts } from '@/features/fees/hooks';
import { useDiscipline, useGuardians, useStudent, useStudentDocuments, useStudentLeaves, useStudentMutations } from '@/features/students/hooks';
import { DOCUMENT_TYPES, type StudentDocument } from '@/features/students/types';
import { useSession } from '@/store/session';
import { formatDate, formatINR, initials } from '@/lib/format';

export function StudentDetailPage() {
  const { id = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const perms = usePermissions();
  const user = useSession((s) => s.user);
  const lookup = useAcademicsLookup();

  const student = useStudent(id);
  const guardians = useGuardians({ studentId: id });
  const attendance = useStudentAttendanceSummary(id);
  const attendanceRecords = useStudentAttendance(id);
  const results = useStudentResults(id);
  const exams = useExams();
  const ledger = useLedger(id);
  const receipts = useReceipts({ studentId: id });
  const documents = useStudentDocuments({ studentId: id });
  const discipline = useDiscipline({ studentId: id });
  const leaves = useStudentLeaves({ studentId: id });
  const { markLeft, requestDocument } = useStudentMutations();

  const [leaveOpen, setLeaveOpen] = useState(false);
  const [docType, setDocType] = useState<StudentDocument['type']>('Bonafide certificate');

  if (student.isLoading) return <PageSkeleton />;
  if (student.isError || !student.data) return <ErrorState title="Student not found" description="This record may have been removed." onRetry={() => student.refetch()} />;
  const s = student.data;

  const due = (ledger.data ?? []).filter((e) => e.status === 'Due' || e.status === 'Partial');
  const totalDue = due.reduce((a, e) => a + e.amount - e.concession + e.fine - e.paid, 0);
  const tab = params.get('tab') ?? 'profile';

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: 'Students', to: '/students' }, { label: s.name }]}
        title={s.name}
        description={`${s.admissionNo} · ${lookup.sectionLabel(s.sectionId)} · Roll ${s.rollNo}`}
        actions={
          <>
            {perms.has('fees:collect') && totalDue > 0 ? (
              <Button variant="accent" asChild>
                <Link to={`/finance/collect?student=${s.id}`}>
                  <Coins /> Collect {formatINR(totalDue)}
                </Link>
              </Button>
            ) : null}
            {perms.has('students:edit') ? (
              <Button variant="outline" asChild>
                <Link to={`/students/${s.id}/edit`}>
                  <Pencil /> Edit
                </Link>
              </Button>
            ) : null}
            {perms.has('students:delete') && s.status === 'Active' ? (
              <Button variant="ghost" onClick={() => setLeaveOpen(true)}>
                Mark as left
              </Button>
            ) : null}
          </>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-card p-4">
        <Avatar className="size-14">
          <AvatarFallback className="text-lg">{initials(s.name)}</AvatarFallback>
        </Avatar>
        <div className="flex flex-1 flex-wrap gap-x-6 gap-y-1 text-sm">
          <span><span className="text-muted-foreground">DOB</span> {formatDate(s.dob)}</span>
          <span><span className="text-muted-foreground">Gender</span> {s.gender}</span>
          <span><span className="text-muted-foreground">House</span> {lookup.houseName(s.houseId)}</span>
          <span><span className="text-muted-foreground">Category</span> {s.category}</span>
          <span><span className="text-muted-foreground">Blood</span> {s.bloodGroup ?? '—'}</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <StatusBadge status={s.status} />
          {s.rteAdmission ? <Badge variant="info">RTE</Badge> : null}
          {s.documentsMissing.length ? <Badge variant="warning">{s.documentsMissing.length} documents missing</Badge> : null}
        </div>
      </div>

      <StatGrid className="mb-6">
        <StatCard label="Attendance" value={attendance.data ? `${attendance.data.percent}%` : '—'} hint={attendance.data ? `${attendance.data.present}/${attendance.data.workingDays} days` : undefined} icon={CalendarCheck} tone={attendance.data && attendance.data.percent < 75 ? 'danger' : 'default'} />
        <StatCard label="Last exam" value={results.data?.length ? `${results.data[results.data.length - 1]!.percent}%` : '—'} hint={results.data?.length ? `Rank ${results.data[results.data.length - 1]!.rank} · Grade ${results.data[results.data.length - 1]!.grade}` : 'No results yet'} icon={FileText} />
        <StatCard label="Fee dues" value={formatINR(totalDue)} hint={due.length ? `${due.length} pending lines` : 'All clear'} icon={Coins} tone={totalDue > 0 ? 'warning' : 'success'} />
        <StatCard label="Open issues" value={(discipline.data ?? []).filter((d) => d.status === 'Open' || d.status === 'In progress').length} hint="Discipline / counselling" icon={ShieldAlert} />
      </StatGrid>

      <Tabs value={tab} onValueChange={(v) => setParams({ tab: v }, { replace: true })}>
        <TabsList className="flex-wrap">
          <TabsTrigger value="profile"><UserRound /> Profile</TabsTrigger>
          <TabsTrigger value="guardians"><Users /> Guardians</TabsTrigger>
          <TabsTrigger value="attendance"><CalendarCheck /> Attendance</TabsTrigger>
          <TabsTrigger value="results"><FileText /> Results</TabsTrigger>
          <TabsTrigger value="fees"><Coins /> Fees</TabsTrigger>
          <TabsTrigger value="health"><HeartPulse /> Health</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="discipline">Discipline & leave</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <div className="grid gap-4 lg:grid-cols-2">
            <Section title="Admission">
              <KeyValueList items={[
                { label: 'Admission number', value: s.admissionNo },
                { label: 'Admission date', value: formatDate(s.admissionDate) },
                { label: 'Class / section', value: lookup.sectionLabel(s.sectionId) },
                { label: 'Roll number', value: s.rollNo },
                { label: 'Previous school', value: s.previousSchool ?? '—' },
                { label: 'RTE admission', value: s.rteAdmission ? 'Yes' : 'No' },
              ]} />
            </Section>
            <Section title="Identity">
              <KeyValueList items={[
                { label: 'APAAR ID', value: s.apaarId ?? <span className="text-amber-ink">Not assigned</span> },
                { label: 'Aadhaar', value: s.aadhaarLast4 ? `XXXX XXXX ${s.aadhaarLast4}` : '—' },
                { label: 'Category', value: s.category },
                { label: 'Address', value: s.address },
              ]} />
            </Section>
          </div>
        </TabsContent>

        <TabsContent value="guardians">
          <Section title="Parents and guardians" description="Primary contact receives SMS, app alerts and fee reminders.">
            {guardians.data?.length ? (
              <Table>
                <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Relation</TableHead><TableHead>Mobile</TableHead><TableHead>Email</TableHead><TableHead>Occupation</TableHead><TableHead>App</TableHead><TableHead>Consent</TableHead></TableRow></TableHeader>
                <TableBody>
                  {guardians.data.map((g) => (
                    <TableRow key={g.id}>
                      <TableCell className="font-medium">{g.name} {g.isPrimary ? <Badge variant="info" className="ml-1">Primary</Badge> : null}</TableCell>
                      <TableCell>{g.relation}</TableCell>
                      <TableCell>{g.mobile}</TableCell>
                      <TableCell>{g.email || '—'}</TableCell>
                      <TableCell>{g.occupation ?? '—'}</TableCell>
                      <TableCell><StatusBadge status={g.appInstalled ? 'Installed' : 'Not installed'} /></TableCell>
                      <TableCell><StatusBadge status={g.consentGiven ? 'Given' : 'Pending'} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <EmptyState compact title="No guardians linked" action={<Button variant="outline" size="sm" asChild><Link to={`/students/${s.id}/edit`}>Add guardian</Link></Button>} />
            )}
          </Section>
        </TabsContent>

        <TabsContent value="attendance">
          <Section title="Recent attendance" description={attendance.data ? `${attendance.data.percent}% over ${attendance.data.workingDays} working days · ${attendance.data.absent} absent · ${attendance.data.late} late` : undefined}>
            {attendanceRecords.data?.length ? (
              <div className="flex flex-wrap gap-1.5">
                {attendanceRecords.data.slice(0, 30).map((r) => (
                  <div key={r.id} title={`${formatDate(r.date)} · ${r.status}`} className="flex w-12 flex-col items-center rounded-md border border-line py-1 text-[10px]">
                    <span className="text-muted-foreground">{r.date.slice(8)}/{r.date.slice(5, 7)}</span>
                    <StatusBadge status={r.status} className="mt-0.5 px-1 py-0 text-[10px]" />
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState compact title="No attendance recorded yet" />
            )}
          </Section>
        </TabsContent>

        <TabsContent value="results">
          <Section title="Exam results" description="Term-wise totals and ranks within the section.">
            {results.data?.length ? (
              <Table>
                <TableHeader><TableRow><TableHead>Exam</TableHead><TableHead>Total</TableHead><TableHead>Percent</TableHead><TableHead>Grade</TableHead><TableHead>Rank</TableHead><TableHead>Result</TableHead></TableRow></TableHeader>
                <TableBody>
                  {results.data.map((r) => {
                    const exam = exams.data?.find((e) => e.id === r.examId);
                    return (
                      <TableRow key={r.examId}>
                        <TableCell className="font-medium">{exam?.name ?? r.examId}</TableCell>
                        <TableCell className="tabular">{r.total} / {r.maxTotal}</TableCell>
                        <TableCell className="tabular">{r.percent}%</TableCell>
                        <TableCell><Badge variant="secondary">{r.grade}</Badge></TableCell>
                        <TableCell>{r.rank}</TableCell>
                        <TableCell><StatusBadge status={r.passed ? 'Pass' : 'Fail'} /></TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            ) : (
              <EmptyState compact title="No results published yet" />
            )}
          </Section>
        </TabsContent>

        <TabsContent value="fees">
          <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
            <Section title="Fee ledger" description="Every charge for this session with what has been paid.">
              <Table>
                <TableHeader><TableRow><TableHead>Item</TableHead><TableHead>Due</TableHead><TableHead className="text-right">Amount</TableHead><TableHead className="text-right">Paid</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                <TableBody>
                  {(ledger.data ?? []).map((e) => (
                    <TableRow key={e.id}>
                      <TableCell>{e.label}{e.concession ? <span className="ml-1 text-xs text-teal-ink">(−{formatINR(e.concession)})</span> : null}</TableCell>
                      <TableCell>{formatDate(e.dueDate)}</TableCell>
                      <TableCell className="text-right tabular">{formatINR(e.amount - e.concession + e.fine)}</TableCell>
                      <TableCell className="text-right tabular">{formatINR(e.paid)}</TableCell>
                      <TableCell><StatusBadge status={e.status} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Section>
            <Section title="Receipts">
              {receipts.data?.length ? (
                <ul className="divide-y divide-line">
                  {receipts.data.slice(0, 8).map((r) => (
                    <li key={r.id} className="flex items-center justify-between py-2 text-sm">
                      <div><div className="font-medium">{r.receiptNo}</div><div className="text-xs text-muted-foreground">{formatDate(r.date)} · {r.mode}</div></div>
                      <div className="text-right"><div className="tabular">{formatINR(r.amount)}</div><StatusBadge status={r.status} /></div>
                    </li>
                  ))}
                </ul>
              ) : <EmptyState compact title="No receipts yet" />}
            </Section>
          </div>
        </TabsContent>

        <TabsContent value="health">
          <Section title="Health record" description="Shared with the health room and class teacher only.">
            <KeyValueList items={[
              { label: 'Blood group', value: s.bloodGroup ?? '—' },
              { label: 'Allergies', value: s.medical.allergies.length ? s.medical.allergies.join(', ') : 'None reported' },
              { label: 'Conditions', value: s.medical.conditions.length ? s.medical.conditions.join(', ') : 'None reported' },
              { label: 'Vaccinations', value: <StatusBadge status={s.medical.vaccinationsUpToDate ? 'Up to date' : 'Due'} /> },
              { label: 'Emergency contact', value: s.medical.emergencyContact ?? '—' },
            ]} />
          </Section>
        </TabsContent>

        <TabsContent value="documents">
          <Section
            title="Certificates and ID cards"
            actions={
              perms.has('students:edit') ? (
                <div className="flex items-center gap-2">
                  <Select value={docType} onValueChange={(v) => setDocType(v as StudentDocument['type'])}>
                    <SelectTrigger className="w-[200px]" aria-label="Document type"><SelectValue /></SelectTrigger>
                    <SelectContent>{DOCUMENT_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                  <Button size="sm" loading={requestDocument.isPending} onClick={() => requestDocument.mutate({ studentId: s.id, type: docType, requestedBy: user?.name ?? 'Admin' })}>Request</Button>
                </div>
              ) : null
            }
          >
            {s.documentsMissing.length ? <div className="mb-3 rounded-lg bg-amber-soft px-3 py-2 text-xs text-amber-ink">Missing on file: {s.documentsMissing.join(', ')}</div> : null}
            {documents.data?.length ? (
              <Table>
                <TableHeader><TableRow><TableHead>Document</TableHead><TableHead>Requested</TableHead><TableHead>By</TableHead><TableHead>Serial</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                <TableBody>
                  {documents.data.map((d) => (
                    <TableRow key={d.id}><TableCell className="font-medium">{d.type}</TableCell><TableCell>{formatDate(d.requestedOn)}</TableCell><TableCell>{d.requestedBy}</TableCell><TableCell>{d.serialNo ?? '—'}</TableCell><TableCell><StatusBadge status={d.status} /></TableCell></TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : <EmptyState compact title="No documents requested" />}
          </Section>
        </TabsContent>

        <TabsContent value="discipline">
          <div className="grid gap-4 lg:grid-cols-2">
            <Section title="Discipline and counselling">
              {discipline.data?.length ? (
                <ul className="divide-y divide-line">
                  {discipline.data.map((d) => (
                    <li key={d.id} className="py-2.5 text-sm">
                      <div className="flex items-center justify-between gap-2"><span className="font-medium">{d.type}</span><StatusBadge status={d.status} /></div>
                      <div className="text-muted-foreground">{d.description}</div>
                      <div className="mt-0.5 text-xs text-muted-foreground">{formatDate(d.date)} · {d.action} · {d.recordedBy}</div>
                    </li>
                  ))}
                </ul>
              ) : <EmptyState compact title="No records" description="Nothing on file for this student." />}
            </Section>
            <Section title="Leave requests">
              {leaves.data?.length ? (
                <ul className="divide-y divide-line">
                  {leaves.data.map((l) => (
                    <li key={l.id} className="flex items-center justify-between py-2.5 text-sm">
                      <div><div className="font-medium">{l.type}</div><div className="text-xs text-muted-foreground">{formatDate(l.from)} – {formatDate(l.to)} · {l.reason}</div></div>
                      <StatusBadge status={l.status} />
                    </li>
                  ))}
                </ul>
              ) : <EmptyState compact title="No leave requests" />}
            </Section>
          </div>
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={leaveOpen}
        onOpenChange={setLeaveOpen}
        title={`Mark ${s.name} as left?`}
        description="The student will be removed from the active roster, attendance and fee generation. The record is kept for transfer certificates and reports."
        confirmLabel="Mark as left"
        destructive
        loading={markLeft.isPending}
        onConfirm={async () => {
          await markLeft.mutateAsync({ id: s.id, reason: 'Marked from student profile' });
          navigate('/students');
        }}
      />
    </>
  );
}
