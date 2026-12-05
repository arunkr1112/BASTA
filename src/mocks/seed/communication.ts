import type { Complaint, CommunicationState, MessageLog, MessageTemplate, Notice, PtmEvent, SchoolEvent, Survey } from '@/features/communication/types';
import type { Section, SubjectMapping } from '@/features/academics/types';
import type { Student } from '@/features/students/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { addDays, createSeedRng, ts } from '@/mocks/seed/context';

export function seedCommunication(students: Student[], sections: Section[], mappings: SubjectMapping[]): CommunicationState {
  const rng = createSeedRng(79);
  const parents = students.length;
  const notice = (id: string, title: string, body: string, audience: string, category: Notice['category'], back: number, status: Notice['status'] = 'Published', channels: Notice['channels'] = ['App', 'SMS']): Notice => ({
    id, title, body, audience, channels, publishOn: addDays(DEMO_TODAY_ISO, -back), status, sentTo: status === 'Published' ? (audience === 'All' || audience === 'Parents' ? parents : 40) : 0, readCount: status === 'Published' ? Math.round((audience === 'All' || audience === 'Parents' ? parents : 40) * (0.55 + rng.next() * 0.35)) : 0, createdBy: 'Admin', category, ...ts(),
  });
  const notices: Notice[] = [
    notice('nt_1', 'Winter uniform from 15 December', 'All students must wear the winter uniform (navy blazer, grey trousers/skirt) from Monday, 15 December.', 'Parents', 'General', 2),
    notice('nt_2', 'PTM schedule for Classes 1–5', 'The Parent–Teacher Meeting for Classes 1–5 is on Saturday, 12 December, 9:00–12:30. Book your slot in the app.', 'Parents', 'Event', 3),
    notice('nt_3', 'Unit Test 2 timetable', 'Unit Test 2 runs from 1 to 6 December. The subject-wise timetable is attached in the app.', 'All', 'Academic', 9),
    notice('nt_4', 'Fee reminder — December instalment', 'The December tuition instalment is due by 10 December. Pay online through the app to avoid late fees.', 'Parents', 'Fees', 4, 'Published', ['App', 'SMS', 'WhatsApp']),
    notice('nt_5', 'Route 3 timing change', 'Route 3 pickup will start 10 minutes earlier from Monday due to road work on Faizabad Road.', 'Parents', 'Transport', 1),
    notice('nt_6', 'Science exhibition — call for projects', 'Students of Classes 6–10 may submit project ideas to their science teacher by 20 December.', 'Students', 'Academic', 5, 'Published', ['App']),
    notice('nt_7', 'Staff meeting on Monday', 'All teaching staff to attend the planning meeting at 2:15 PM in the seminar hall.', 'Staff', 'General', 1, 'Published', ['App', 'Email']),
    notice('nt_8', 'Winter break dates', 'School remains closed from 26 December to 3 January for the winter break.', 'All', 'Holiday', -5, 'Scheduled'),
    notice('nt_9', 'Annual day rehearsals', 'Rehearsals begin 8 January after school hours for selected students.', 'Parents', 'Event', 0, 'Draft'),
    notice('nt_10', 'Sports day volunteers needed', 'Parents who wish to volunteer on Sports Day (15 January) may register at the front office.', 'Parents', 'Event', 0, 'Pending approval'),
  ];
  const templates: MessageTemplate[] = [
    { id: 'mt_1', name: 'Absence alert', channel: 'SMS', body: 'Dear parent, {student} was marked absent today ({date}). Please inform the class teacher. — Sunrise Public School', dltApproved: true, variables: ['student', 'date'], ...ts() },
    { id: 'mt_2', name: 'Fee reminder', channel: 'SMS', body: 'Dear parent, fee of Rs {amount} for {student} is due on {date}. Pay via the app. — SPS', dltApproved: true, variables: ['student', 'amount', 'date'], ...ts() },
    { id: 'mt_3', name: 'Fee reminder (WhatsApp)', channel: 'WhatsApp', body: 'Hello! A friendly reminder that Rs {amount} for {student} is due on {date}. Tap to pay: {link}', dltApproved: true, variables: ['student', 'amount', 'date', 'link'], ...ts() },
    { id: 'mt_4', name: 'PTM reminder', channel: 'WhatsApp', body: 'Reminder: your PTM slot for {student} is on {date} at {time}. See you there!', dltApproved: true, variables: ['student', 'date', 'time'], ...ts() },
    { id: 'mt_5', name: 'Holiday notice', channel: 'SMS', body: 'School will remain closed on {date} on account of {reason}. — SPS', dltApproved: true, variables: ['date', 'reason'], ...ts() },
    { id: 'mt_6', name: 'Bus delay', channel: 'SMS', body: 'Route {route} is running {minutes} minutes late today. Sorry for the inconvenience. — SPS Transport', dltApproved: false, variables: ['route', 'minutes'], ...ts() },
    { id: 'mt_7', name: 'Login OTP', channel: 'SMS', body: 'Your Vidyalaya login OTP is {otp}. Valid for 10 minutes.', dltApproved: true, variables: ['otp'], ...ts() },
  ];
  const messages: MessageLog[] = [];
  let n = 1;
  const log = (back: number, time: string, templateName: string, audience: string, channel: MessageLog['channel'], recipients: number, preview: string) => {
    const failed = rng.int(0, Math.max(0, Math.round(recipients * 0.05)));
    messages.push({ id: `ml_${n++}`, date: addDays(DEMO_TODAY_ISO, -back), time, templateName, audience, channel, recipients, delivered: recipients - failed, failed, status: failed === 0 ? 'Sent' : 'Partially delivered', sentBy: back === 0 ? 'Priya Singh' : 'Admin', preview, ...ts() });
  };
  log(0, '09:40', 'Absence alert', 'Parents of absent students', 'SMS', 9, 'Dear parent, your child was marked absent today…');
  log(1, '10:05', 'Fee reminder', 'Defaulters (30+ days)', 'SMS', 34, 'Dear parent, fee of Rs … is due…');
  log(1, '10:06', 'Fee reminder (WhatsApp)', 'Defaulters (30+ days)', 'WhatsApp', 34, 'Hello! A friendly reminder…');
  log(2, '14:30', 'Notice: Winter uniform', 'Parents', 'App', parents, 'All students must wear the winter uniform…');
  log(3, '16:00', 'PTM reminder', 'Parents of Classes 1–5', 'WhatsApp', 64, 'Reminder: your PTM slot…');
  log(5, '08:15', 'Bus delay', 'Route 3 parents', 'SMS', 22, 'Route 3 is running 20 minutes late…');
  log(9, '12:00', 'Notice: Unit Test 2 timetable', 'All', 'App', parents + 26, 'Unit Test 2 runs from 1 to 6 December…');
  log(12, '09:00', 'Absence alert', 'Parents of absent students', 'SMS', 7, 'Dear parent, your child was marked absent today…');
  log(18, '11:30', 'Holiday notice', 'All', 'SMS', parents + 26, 'School will remain closed on 24 November…');
  log(26, '10:00', 'Fee reminder', 'Defaulters (30+ days)', 'SMS', 41, 'Dear parent, fee of Rs … is due…');

  const teachersFor = (classIds: string[]) => [...new Set(mappings.filter((m) => m.teacherId && sections.some((s) => s.id === m.sectionId && classIds.includes(s.classId))).map((m) => m.teacherId!))].slice(0, 6);
  const mkPtm = (id: string, title: string, date: string, classIds: string[], booked: number): PtmEvent => {
    const teacherIds = teachersFor(classIds);
    const bookings: PtmEvent['bookings'] = [];
    const kids = students.filter((s) => classIds.includes(s.classId));
    let k = 0;
    for (let h = 9; h < 12; h++) for (const m of ['00', '20', '40']) for (const tid of teacherIds) {
      const st = k < booked ? kids[k] : undefined;
      bookings.push({ time: `${String(h).padStart(2, '0')}:${m}`, teacherId: tid, studentId: st?.id, guardianName: st ? `Parent of ${st.name}` : undefined, status: st ? 'Booked' : 'Open' });
      k++;
    }
    return { id, title, date, classIds, slotMins: 20, start: '09:00', end: '12:00', bookings, status: 'Scheduled', ...ts() };
  };
  const ptm: PtmEvent[] = [
    mkPtm('ptm_1', 'PTM — Classes 1 to 5', '2026-12-12', ['cls_4', 'cls_5', 'cls_6', 'cls_7', 'cls_8'], 42),
    mkPtm('ptm_2', 'PTM — Classes 6 to 10', '2026-12-14', ['cls_9', 'cls_10', 'cls_11', 'cls_12', 'cls_13'], 28),
  ];
  const events: SchoolEvent[] = [
    { id: 'ev_1', title: 'Science exhibition', date: '2027-01-10', venue: 'Lab block', audience: 'All', rsvpYes: 0, rsvpNo: 0, status: 'Planning', description: 'Projects from Classes 6–10', ...ts() },
    { id: 'ev_2', title: 'Sports day', date: '2027-01-15', venue: 'School ground', audience: 'All', rsvpYes: 96, rsvpNo: 12, status: 'Open', ...ts() },
    { id: 'ev_3', title: 'Annual day', date: '2027-02-20', venue: 'Auditorium', audience: 'Parents', rsvpYes: 58, rsvpNo: 4, status: 'Open', ...ts() },
    { id: 'ev_4', title: 'Diwali celebration', date: '2026-11-06', venue: 'Assembly ground', audience: 'All', rsvpYes: 140, rsvpNo: 10, status: 'Completed', ...ts() },
  ];
  const surveys: Survey[] = [
    { id: 'sv_1', title: 'Parent satisfaction — Term 1', audience: 'Parents', questions: ['Teaching quality', 'Communication from school', 'Facilities and cleanliness', 'Transport service', 'Overall satisfaction'], sentOn: '2026-10-05', sent: parents, responses: Math.round(parents * 0.77), status: 'Closed', avgRating: 4.2, ratings: { 'Teaching quality': 4.5, 'Communication from school': 4.0, 'Facilities and cleanliness': 3.8, 'Transport service': 4.1, 'Overall satisfaction': 4.2 }, ...ts() },
    { id: 'sv_2', title: 'Teacher feedback — Class 6', audience: 'class:cls_9', questions: ['Explains clearly', 'Encourages questions', 'Homework is reasonable'], sentOn: addDays(DEMO_TODAY_ISO, -6), sent: 16, responses: 12, status: 'Active', avgRating: 4.3, ...ts() },
    { id: 'sv_3', title: 'Canteen feedback', audience: 'Students', questions: ['Food quality', 'Variety', 'Hygiene'], sentOn: addDays(DEMO_TODAY_ISO, -10), sent: 80, responses: 56, status: 'Active', avgRating: 3.6, ...ts() },
    { id: 'sv_4', title: 'Annual feedback 2026-27', audience: 'Parents', questions: ['Overall experience', 'Would you recommend us?'], sent: 0, responses: 0, status: 'Draft', ...ts() },
  ];
  const complaints: Complaint[] = [
    { id: 'cp_1', ticketNo: 'CMP-0001', parentName: 'Mrs. Pandey', studentId: students[30]?.id, subject: 'Bus was late by 20 minutes', description: 'Route 3 reached our stop at 7:40 instead of 7:20.', category: 'Transport', date: addDays(DEMO_TODAY_ISO, -3), assignedTo: 'Alok Pandey', status: 'In progress', slaDays: 3, ...ts() },
    { id: 'cp_2', ticketNo: 'CMP-0002', parentName: 'Mr. Sharma', studentId: students[60]?.id, subject: 'Homework load too heavy', category: 'Academic', date: addDays(DEMO_TODAY_ISO, -4), assignedTo: 'Rahul Verma', status: 'In progress', slaDays: 5, ...ts() },
    { id: 'cp_3', ticketNo: 'CMP-0003', parentName: 'Mrs. Singh', subject: 'Fee receipt not received', category: 'Fees', date: addDays(DEMO_TODAY_ISO, -7), assignedTo: 'Sanjay Kumar', status: 'Resolved', resolution: 'Receipt re-sent on WhatsApp', resolvedOn: addDays(DEMO_TODAY_ISO, -6), slaDays: 2, ...ts() },
    { id: 'cp_4', ticketNo: 'CMP-0004', parentName: 'Mr. Gupta', subject: 'Washroom near Block B not clean', category: 'Facility', date: addDays(DEMO_TODAY_ISO, -10), assignedTo: 'Admin', status: 'Resolved', resolution: 'Cleaning frequency increased to thrice daily', resolvedOn: addDays(DEMO_TODAY_ISO, -8), slaDays: 3, ...ts() },
    { id: 'cp_5', ticketNo: 'CMP-0005', parentName: 'Mrs. Verma', studentId: students[75]?.id, subject: 'Child missed lunch on Tuesday', category: 'Canteen', date: addDays(DEMO_TODAY_ISO, -1), status: 'Open', slaDays: 2, ...ts() },
    { id: 'cp_6', ticketNo: 'CMP-0006', parentName: 'Mr. Khan', subject: 'Request for sibling concession', category: 'Fees', date: addDays(DEMO_TODAY_ISO, -2), status: 'Open', slaDays: 5, ...ts() },
    { id: 'cp_7', ticketNo: 'CMP-0007', parentName: 'Mrs. Rathore', studentId: students[110]?.id, subject: 'Repeated teasing by classmates', category: 'Behaviour', date: addDays(DEMO_TODAY_ISO, -9), assignedTo: 'Anjali Nair', status: 'Escalated', slaDays: 2, ...ts() },
    { id: 'cp_8', ticketNo: 'CMP-0008', parentName: 'Mr. Das', subject: 'Marks not visible in app', category: 'Academic', date: addDays(DEMO_TODAY_ISO, -15), assignedTo: 'Admin', status: 'Resolved', resolution: 'Results were published on 25 Nov', resolvedOn: addDays(DEMO_TODAY_ISO, -14), slaDays: 3, ...ts() },
  ];
  return { notices, templates, messages, ptm, events, surveys, complaints, credits: { sms: 7240, whatsapp: 4800, smsUsedThisMonth: 342 }, complaintCounter: complaints.length + 1 };
}
