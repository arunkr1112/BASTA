import type { Backup, DataRequest, ImportJob, Integration, Invoice, SettingsState, SupportTicket } from '@/features/settings/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { addDays, ts } from '@/mocks/seed/context';

export function seedSettings(): SettingsState {
  const integrations: Integration[] = [
    { id: 'int_1', key: 'razorpay', name: 'Payment gateway', category: 'Payments', provider: 'Razorpay', status: 'Connected', lastSyncAt: `${DEMO_TODAY_ISO}T08:30:00.000Z`, description: 'UPI, cards and net banking for online fee payment.', config: { 'Merchant ID': 'rzp_live_••••••••3kQ', 'Settlement account': 'XXXXXX4412' }, ...ts() },
    { id: 'int_2', key: 'sms', name: 'SMS provider', category: 'Messaging', provider: 'MSG91', status: 'Connected', lastSyncAt: `${DEMO_TODAY_ISO}T09:10:00.000Z`, description: 'Transactional SMS with DLT-registered templates.', config: { 'Sender ID': 'SPSLKO', 'DLT entity': '1101••••••••7890', 'Templates approved': '6 of 7' }, ...ts() },
    { id: 'int_3', key: 'whatsapp', name: 'WhatsApp Business', category: 'Messaging', provider: 'Meta Cloud API', status: 'Pending', description: 'Notices, reminders and receipts on WhatsApp.', config: { 'Business number': '+91 ••••• •••10', 'Verification': 'Awaiting Meta review' }, ...ts() },
    { id: 'int_4', key: 'biometric', name: 'Biometric attendance', category: 'Devices', provider: 'eSSL', status: 'Connected', lastSyncAt: `${DEMO_TODAY_ISO}T07:55:00.000Z`, description: 'Staff punch-in devices at the main gate and staff room.', config: { Devices: '2 online', 'Sync interval': '15 min' }, ...ts() },
    { id: 'int_5', key: 'rfid', name: 'RFID student cards', category: 'Devices', provider: 'Zebra', status: 'Not connected', description: 'Tap-in attendance and library issue with student ID cards.', config: {}, ...ts() },
    { id: 'int_6', key: 'gps', name: 'Bus GPS tracking', category: 'Transport', provider: 'Trakzee', status: 'Connected', lastSyncAt: `${DEMO_TODAY_ISO}T09:12:00.000Z`, description: 'Live location, geofences and trip replay for buses.', config: { 'Vehicles linked': '3 of 3', 'Ping interval': '30 s' }, ...ts() },
    { id: 'int_7', key: 'tally', name: 'Accounting export', category: 'Accounting', provider: 'Tally Prime', status: 'Error', lastSyncAt: addDays(DEMO_TODAY_ISO, -2) + 'T18:00:00.000Z', description: 'Daily voucher export of receipts and expenses.', config: { Company: 'Sunrise Public School', 'Last error': 'Ledger "Transport fee" missing in Tally' }, ...ts() },
    { id: 'int_8', key: 'meet', name: 'Google Meet', category: 'Meetings', provider: 'Google Workspace', status: 'Connected', lastSyncAt: addDays(DEMO_TODAY_ISO, -1) + 'T15:00:00.000Z', description: 'Online classes and PTM video links.', config: { Domain: 'sunrisepublic.edu.in' }, ...ts() },
    { id: 'int_9', key: 'zoom', name: 'Zoom', category: 'Meetings', provider: 'Zoom', status: 'Not connected', description: 'Alternative video platform for online classes.', config: {}, ...ts() },
    { id: 'int_10', key: 'udise', name: 'UDISE+ / APAAR', category: 'Government', provider: 'MoE portals', status: 'Pending', description: 'Prepare and validate government data submissions.', config: { 'UDISE code': '09120100912' }, ...ts() },
  ];
  const invoices: Invoice[] = [
    { id: 'inv_1', no: 'VID-2026-0412', date: '2026-04-01', period: 'Apr 2026 – Mar 2027 (annual)', amount: 84000, status: 'Paid', paidOn: '2026-04-05', ...ts() },
    { id: 'inv_2', no: 'VID-2026-0731', date: '2026-07-01', period: 'SMS top-up · 10,000 credits', amount: 2360, status: 'Paid', paidOn: '2026-07-02', ...ts() },
    { id: 'inv_3', no: 'VID-2026-1104', date: '2026-11-01', period: 'Add-on: Parent app branding (Nov–Mar)', amount: 5900, status: 'Due', ...ts() },
  ];
  const backups: Backup[] = [
    { id: 'bk_1', at: `${DEMO_TODAY_ISO}T02:00:00.000Z`, type: 'Scheduled', sizeMb: 186, status: 'Successful', ...ts() },
    { id: 'bk_2', at: addDays(DEMO_TODAY_ISO, -1) + 'T02:00:00.000Z', type: 'Scheduled', sizeMb: 185, status: 'Successful', ...ts() },
    { id: 'bk_3', at: addDays(DEMO_TODAY_ISO, -2) + 'T02:00:00.000Z', type: 'Scheduled', sizeMb: 185, status: 'Successful', ...ts() },
    { id: 'bk_4', at: addDays(DEMO_TODAY_ISO, -3) + 'T11:42:00.000Z', type: 'Manual', sizeMb: 184, status: 'Successful', note: 'Before fee structure changes', ...ts() },
    { id: 'bk_5', at: addDays(DEMO_TODAY_ISO, -3) + 'T02:00:00.000Z', type: 'Scheduled', sizeMb: 184, status: 'Successful', ...ts() },
    { id: 'bk_6', at: addDays(DEMO_TODAY_ISO, -4) + 'T02:00:00.000Z', type: 'Scheduled', sizeMb: 0, status: 'Failed', note: 'Storage quota exceeded; retried successfully at 02:40', ...ts() },
  ];
  const tickets: SupportTicket[] = [
    { id: 'tk_1', no: 'TKT-0012', subject: 'Report card PDF cuts off the remarks column', category: 'Bug', priority: 'High', status: 'In progress', updates: [{ at: addDays(DEMO_TODAY_ISO, -2) + 'T10:00:00.000Z', by: 'Admin', text: 'Happens for Class 8 report cards only.' }, { at: addDays(DEMO_TODAY_ISO, -1) + 'T16:20:00.000Z', by: 'Vidyalaya Support', text: 'Reproduced. Fix scheduled for the next release.' }], ...ts() },
    { id: 'tk_2', no: 'TKT-0011', subject: 'How do I give a teacher library access?', category: 'How-to', priority: 'Normal', status: 'Resolved', updates: [{ at: addDays(DEMO_TODAY_ISO, -6) + 'T09:00:00.000Z', by: 'Vidyalaya Support', text: 'Assign the Librarian role in Settings → Roles & Permissions → User assignments.' }], ...ts() },
    { id: 'tk_3', no: 'TKT-0010', subject: 'Request: bulk WhatsApp for fee reminders', category: 'Feature request', priority: 'Low', status: 'Waiting on you', updates: [{ at: addDays(DEMO_TODAY_ISO, -9) + 'T12:00:00.000Z', by: 'Vidyalaya Support', text: 'Available once the WhatsApp Business integration is verified. Can you share the business verification status?' }], ...ts() },
  ];
  const dataRequests: DataRequest[] = [
    { id: 'drq_1', type: 'Export', requestedBy: 'Parent — Mrs. Verma', subject: 'All records of her child', studentId: 'stu_075', date: addDays(DEMO_TODAY_ISO, -3), status: 'Open', ...ts() },
    { id: 'drq_2', type: 'Deletion', requestedBy: 'Parent — Mr. Khan', subject: 'Delete records of a withdrawn student', date: addDays(DEMO_TODAY_ISO, -12), status: 'Done', resolvedOn: addDays(DEMO_TODAY_ISO, -8), note: 'Records anonymised; TC copy retained per policy', ...ts() },
    { id: 'drq_3', type: 'Correction', requestedBy: 'Parent — Mrs. Nair', subject: 'Correct date of birth', studentId: 'stu_120', date: addDays(DEMO_TODAY_ISO, -1), status: 'Open', ...ts() },
  ];
  const imports: ImportJob[] = [
    { id: 'imp_1', entity: 'Students', fileName: 'students-2026-27.xlsx', rows: 168, valid: 168, invalid: 0, errors: [], status: 'Committed', date: '2026-03-28', by: 'Admin', ...ts() },
    { id: 'imp_2', entity: 'Fee dues', fileName: 'opening-dues.csv', rows: 54, valid: 52, invalid: 2, errors: ['Row 17: admission number SPS-2024-0199 not found', 'Row 41: amount is not a number'], status: 'Committed', date: '2026-04-02', by: 'Sanjay Kumar', ...ts() },
    { id: 'imp_3', entity: 'Books', fileName: 'library-catalogue.csv', rows: 30, valid: 30, invalid: 0, errors: [], status: 'Committed', date: '2026-06-01', by: 'Meera Nair', ...ts() },
  ];
  return {
    integrations,
    billing: { plan: 'Growth', pricePerStudentPerYear: 500, studentsLimit: 500, staffLimit: 50, branchesLimit: 3, storageGb: 10, storageUsedGb: 1.2, renewalDate: '2027-03-31', smsCreditsIncluded: 10000, addons: [{ name: 'Parent app branding', price: 5900, active: true }, { name: 'GPS tracking module', price: 12000, active: true }, { name: 'Hostel module', price: 8000, active: true }, { name: 'Multi-branch', price: 15000, active: false }] },
    invoices,
    backups,
    tickets,
    dataRequests,
    retention: [
      { entity: 'Student academic records', years: 10, note: 'Board requirement' },
      { entity: 'Fee receipts and ledgers', years: 8, note: 'Income-tax and audit' },
      { entity: 'Attendance registers', years: 3, note: '' },
      { entity: 'CCTV / gate logs', years: 1, note: 'Rolling deletion' },
      { entity: 'Health room records', years: 5, note: 'Minors — restricted access' },
      { entity: 'Audit logs', years: 7, note: '' },
    ],
    imports,
    privacy: { consentRequired: true, minorsDataAccess: 'Admin and class teacher', analyticsEnabled: false },
    counters: { ticket: 13 },
  };
}
