import type { Certificate, ComplianceState, GovReturn, Inspection } from '@/features/compliance/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { addDays, ts } from '@/mocks/seed/context';

export function seedCompliance(): ComplianceState {
  const certificates: Certificate[] = [
    { id: 'cert_1', name: 'CBSE Affiliation', authority: 'CBSE', number: '2130999', type: 'Affiliation', issuedOn: '2020-04-01', expiresOn: '2030-03-31', responsible: 'Dr. Anita Sharma', fileUploaded: true, ...ts() },
    { id: 'cert_2', name: 'State recognition (UP Board)', authority: 'Government of Uttar Pradesh', number: 'REG/2005/1234', type: 'Licence', issuedOn: '2005-01-15', responsible: 'Admin', fileUploaded: true, notes: 'Permanent', ...ts() },
    { id: 'cert_3', name: 'Society registration', authority: 'Registrar of Societies', number: 'SOC/2005/5678', type: 'Licence', issuedOn: '2005-01-10', responsible: 'Admin', fileUploaded: true, notes: 'Permanent', ...ts() },
    { id: 'cert_4', name: 'Building NOC', authority: 'Lucknow Municipal Corporation', number: 'NOC/2024/001', type: 'Safety', issuedOn: '2024-01-05', expiresOn: addDays(DEMO_TODAY_ISO, 26), responsible: 'Admin', fileUploaded: true, ...ts() },
    { id: 'cert_5', name: 'Fire NOC', authority: 'UP Fire Services', number: 'FIRE/LKO/2026/0412', type: 'Safety', issuedOn: '2026-01-15', expiresOn: '2027-01-14', responsible: 'Admin', fileUploaded: true, ...ts() },
    { id: 'cert_6', name: 'Building stability certificate', authority: 'Chartered structural engineer', number: 'BSC/2026/88', type: 'Safety', issuedOn: '2026-03-01', expiresOn: '2027-02-28', responsible: 'Admin', fileUploaded: true, ...ts() },
    { id: 'cert_7', name: 'Health & sanitation certificate', authority: 'Lucknow Municipal Corporation', number: 'HS/2026/771', type: 'Health', issuedOn: '2026-07-01', expiresOn: '2027-06-30', responsible: 'Sarita Devi', fileUploaded: false, ...ts() },
    { id: 'cert_8', name: 'Drinking water test report', authority: 'State PHE Lab', number: 'WT/2026/3321', type: 'Health', issuedOn: '2026-09-10', expiresOn: '2027-03-09', responsible: 'Admin', fileUploaded: true, ...ts() },
    { id: 'cert_9', name: 'Vehicle fitness — UP32 AB 1234', authority: 'RTO Lucknow', number: 'FIT/1234', type: 'Transport', issuedOn: '2026-04-01', expiresOn: '2027-03-31', responsible: 'Alok Pandey', fileUploaded: true, ...ts() },
    { id: 'cert_10', name: 'Vehicle fitness — UP32 AB 2345', authority: 'RTO Lucknow', number: 'FIT/2345', type: 'Transport', issuedOn: '2026-04-01', expiresOn: '2027-03-31', responsible: 'Alok Pandey', fileUploaded: true, ...ts() },
    { id: 'cert_11', name: 'PUC — UP32 AB 3456', authority: 'Authorised PUC centre', number: 'PUC/3456', type: 'Transport', issuedOn: '2026-06-20', expiresOn: addDays(DEMO_TODAY_ISO, 15), responsible: 'Alok Pandey', fileUploaded: true, ...ts() },
    { id: 'cert_12', name: 'Lift inspection', authority: 'UP Lift Inspectorate', number: 'LIFT/2025/19', type: 'Safety', issuedOn: '2025-10-01', expiresOn: addDays(DEMO_TODAY_ISO, -12), responsible: 'Admin', fileUploaded: true, ...ts() },
    { id: 'cert_13', name: 'Electrical safety audit', authority: 'Licensed electrical contractor', number: 'ESA/2026/02', type: 'Safety', issuedOn: '2026-02-10', expiresOn: '2027-02-09', responsible: 'Admin', fileUploaded: true, ...ts() },
  ];
  const returns: GovReturn[] = [
    { id: 'ret_1', name: 'UDISE+ annual data', authority: 'MoE / UDISE+', period: '2025-26', dueDate: '2026-10-15', submittedOn: '2026-10-12', reference: 'UDISE-2526-09120100912', status: 'Submitted', ...ts() },
    { id: 'ret_2', name: 'UDISE+ annual data', authority: 'MoE / UDISE+', period: '2026-27', dueDate: '2027-01-31', status: 'In progress', ...ts() },
    { id: 'ret_3', name: 'RTE reimbursement claim', authority: 'Basic Shiksha Adhikari', period: '2026-27', dueDate: '2027-03-31', status: 'Pending', ...ts() },
    { id: 'ret_4', name: 'Annual school return (Form 3)', authority: 'District Inspector of Schools', period: '2025-26', dueDate: '2026-07-31', submittedOn: '2026-07-20', reference: 'ASR/2526/0441', status: 'Submitted', ...ts() },
    { id: 'ret_5', name: 'CBSE OASIS data update', authority: 'CBSE', period: '2026-27', dueDate: '2026-11-30', status: 'Overdue', ...ts() },
    { id: 'ret_6', name: 'Mid-day meal utilisation', authority: 'District Education Office', period: 'Q3 2026-27', dueDate: '2027-01-10', status: 'Pending', ...ts() },
    { id: 'ret_7', name: 'EPF monthly ECR', authority: 'EPFO', period: '2026-11', dueDate: '2026-12-15', status: 'Pending', ...ts() },
    { id: 'ret_8', name: 'TDS quarterly return (24Q)', authority: 'Income Tax Department', period: 'Q2 2026-27', dueDate: '2026-10-31', submittedOn: '2026-10-28', reference: 'TDS/24Q/Q2', status: 'Submitted', ...ts() },
  ];
  const inspections: Inspection[] = [
    { id: 'insp_1', date: '2025-03-14', inspector: 'Mr. R. Kumar', authority: 'CBSE', result: 'Satisfactory', reportUploaded: true, notes: 'Lab equipment and library adequate; advised more sports facilities', ...ts() },
    { id: 'insp_2', date: '2024-10-22', inspector: 'Ms. S. Devi', authority: 'UP Fire Services', result: 'Compliant', reportUploaded: true, ...ts() },
    { id: 'insp_3', date: '2026-08-05', inspector: 'Dr. P. Mehta', authority: 'District Health Office', result: 'Observations', reportUploaded: false, notes: 'Replace two water coolers; recheck in 3 months', ...ts() },
    { id: 'insp_4', date: '2026-02-18', inspector: 'Mr. A. Siddiqui', authority: 'RTO Lucknow', result: 'Compliant', reportUploaded: true, notes: 'All three buses checked', ...ts() },
  ];
  return { certificates, returns, inspections };
}
