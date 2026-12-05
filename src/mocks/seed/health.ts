import type { CampusVisitor, Drill, EmergencyContact, HealthState, HealthVisit, SafetyIncident } from '@/features/health/types';
import type { Student } from '@/features/students/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { addDays, createSeedRng, ts } from '@/mocks/seed/context';

const COMPLAINTS: [string, string, string][] = [
  ['Stomach ache', 'ORS', 'Rested 30 min, sent to class'],
  ['Headache', 'Paracetamol', 'Rested, sent home'],
  ['Minor scrape', 'Antiseptic + bandage', 'First aid, sent to class'],
  ['Fever', '—', 'Sent home, hospital referral'],
  ['Nose bleed', '—', 'First aid, rested 15 min'],
  ['Vomiting', 'ORS', 'Sent home'],
  ['Sprained ankle', 'Ice pack', 'Rested, parent picked up'],
  ['Allergic rash', 'Antihistamine', 'Observed 30 min, sent to class'],
];

export function seedHealth(students: Student[]): HealthState {
  const rng = createSeedRng(73);
  const visits: HealthVisit[] = [];
  let n = 1;
  for (let back = 30; back >= 0; back--) {
    const date = addDays(DEMO_TODAY_ISO, -back);
    if (new Date(date + 'T00:00:00').getDay() === 0) continue;
    const count = back === 0 ? 3 : rng.int(0, 3);
    for (let i = 0; i < count; i++) {
      const [complaint, medicineGiven, action] = rng.pick(COMPLAINTS);
      const serious = /home|hospital/.test(action);
      visits.push({ id: `hv_${n++}`, studentId: rng.pick(students).id, date, time: `${rng.int(8, 13)}:${String(rng.int(0, 59)).padStart(2, '0')}`, complaint, medicineGiven: medicineGiven === '—' ? undefined : medicineGiven, action, parentNotified: serious || rng.chance(0.4), referredTo: /hospital/.test(action) ? 'City Hospital' : undefined, nurseName: 'Sarita Devi', ...ts() });
    }
  }
  const visitors: CampusVisitor[] = [
    { id: 'cv_1', passNo: 'V-001', name: 'Rajiv Malhotra', toMeet: 'Dr. Anita Sharma', purpose: 'Meeting', date: DEMO_TODAY_ISO, inTime: '09:20', preApproved: true, idVerified: true, ...ts() },
    { id: 'cv_2', passNo: 'V-002', name: 'Seema Jain', toMeet: 'Sanjay Kumar', purpose: 'Fee query', date: DEMO_TODAY_ISO, inTime: '10:05', preApproved: false, idVerified: true, ...ts() },
    { id: 'cv_3', passNo: 'V-003', name: 'Courier — BlueDart', toMeet: 'Front Office', purpose: 'Delivery', date: DEMO_TODAY_ISO, inTime: '11:10', outTime: '11:18', preApproved: false, idVerified: false, ...ts() },
    { id: 'cv_4', passNo: 'V-004', name: 'Mrs. Kapoor', toMeet: 'Kavita Joshi', purpose: 'Admission enquiry', date: DEMO_TODAY_ISO, inTime: '11:40', outTime: '12:15', preApproved: false, idVerified: true, ...ts() },
    { id: 'cv_5', passNo: 'V-005', name: 'Amit Saxena', toMeet: 'Dr. Anita Sharma', purpose: 'Meeting', date: addDays(DEMO_TODAY_ISO, -1), inTime: '14:00', outTime: '15:10', preApproved: true, idVerified: true, ...ts() },
    { id: 'cv_6', passNo: 'V-006', name: 'Sharma Stationers', toMeet: 'Manoj Lal', purpose: 'Vendor', date: addDays(DEMO_TODAY_ISO, -1), inTime: '10:30', outTime: '11:00', preApproved: false, idVerified: true, ...ts() },
  ];
  const incidents: SafetyIncident[] = [
    { id: 'si_1', date: addDays(DEMO_TODAY_ISO, -4), time: '12:40', type: 'Injury', location: 'Playground', description: 'Student fell from the swing, minor bruise on the knee', severity: 'Medium', reportedBy: 'Deepak Chauhan', studentId: students[40]!.id, status: 'Resolved', followUp: 'First aid given, parent informed', parentInformed: true, ...ts() },
    { id: 'si_2', date: addDays(DEMO_TODAY_ISO, -7), time: '09:15', type: 'Hazard', location: 'Corridor, Block B', description: 'Water spill near the washroom made the floor slippery', severity: 'Low', reportedBy: 'Housekeeping', status: 'Resolved', followUp: 'Wet-floor sign placed, mopped', parentInformed: false, ...ts() },
    { id: 'si_3', date: addDays(DEMO_TODAY_ISO, -2), time: '13:50', type: 'Fight', location: 'Bus — Route 1', description: 'Two Class 8 students fighting on the bus', severity: 'Medium', reportedBy: 'Geeta Rawat', status: 'In progress', followUp: 'Counsellor to meet both students', parentInformed: true, ...ts() },
    { id: 'si_4', date: addDays(DEMO_TODAY_ISO, -1), time: '10:20', type: 'Property damage', location: 'Room 9A', description: 'Window pane broken by a cricket ball', severity: 'Low', reportedBy: 'Rahul Verma', status: 'Open', parentInformed: false, ...ts() },
    { id: 'si_5', date: addDays(DEMO_TODAY_ISO, -20), time: '11:00', type: 'Medical emergency', location: 'Science Lab', description: 'Student fainted during the practical; recovered after rest', severity: 'High', reportedBy: 'Amit Mishra', studentId: students[88]!.id, status: 'Resolved', followUp: 'Parents advised a check-up', parentInformed: true, ...ts() },
  ];
  const drills: Drill[] = [
    { id: 'dr_1', type: 'Fire evacuation', date: '2026-11-12', durationMins: 4, participants: 'All students and staff', result: 'All clear', notes: 'Evacuated in 3 min 20 sec', ...ts() },
    { id: 'dr_2', type: 'Earthquake', date: '2026-10-18', durationMins: 5, participants: 'All students and staff', result: 'All clear', ...ts() },
    { id: 'dr_3', type: 'Lockdown', date: '2026-09-15', durationMins: 3, participants: 'All students and staff', result: 'Issues found', notes: 'Two classroom doors could not be locked from inside; fixed on 20 Sep', ...ts() },
    { id: 'dr_4', type: 'First-aid', date: addDays(DEMO_TODAY_ISO, 12), participants: 'Class teachers and support staff', result: 'Scheduled', ...ts() },
  ];
  const contacts: EmergencyContact[] = [
    { id: 'ec_1', name: 'Dr. Anita Sharma', role: 'Principal', phone: '98765432XX', available: '24/7', order: 1, ...ts() },
    { id: 'ec_2', name: 'Sarita Devi', role: 'School nurse', phone: '98765432XX', available: 'School hours', order: 2, ...ts() },
    { id: 'ec_3', name: 'City Hospital', role: 'Nearest hospital (2.1 km)', phone: '0522 1234567', available: '24/7', order: 3, ...ts() },
    { id: 'ec_4', name: 'Ambulance', role: 'Emergency', phone: '108', available: '24/7', order: 4, ...ts() },
    { id: 'ec_5', name: 'Fire station', role: 'Emergency', phone: '101', available: '24/7', order: 5, ...ts() },
    { id: 'ec_6', name: 'Police', role: 'Emergency', phone: '100', available: '24/7', order: 6, ...ts() },
    { id: 'ec_7', name: 'Alok Pandey', role: 'Transport In-charge', phone: '98765432XX', available: 'School hours', order: 7, ...ts() },
  ];
  return { visits, visitors, incidents, drills, contacts, visitorCounter: visitors.length + 1 };
}
