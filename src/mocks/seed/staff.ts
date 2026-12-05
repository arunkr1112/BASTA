import type { Staff } from '@/features/staff/types';
import { ts } from '@/mocks/seed/context';

type Row = [
  id: string,
  name: string,
  designation: Staff['designation'],
  department: Staff['department'],
  gender: Staff['gender'],
  joining: string,
  basic: number,
  qualification: string,
  exp: number,
  userId?: string,
];

const ROWS: Row[] = [
  ['stf_001', 'Dr. Anita Sharma', 'Principal', 'Administration', 'Female', '2012-04-01', 90000, 'Ph.D (Education), M.Ed', 22, 'usr_principal'],
  ['stf_002', 'Rajesh Kumar', 'Vice Principal', 'Administration', 'Male', '2014-06-15', 70000, 'M.Sc (Physics), B.Ed', 18],
  ['stf_003', 'Priya Singh', 'PRT', 'Teaching', 'Female', '2018-07-02', 32000, 'B.A, B.Ed', 8, 'usr_teacher'],
  ['stf_004', 'Rahul Verma', 'TGT', 'Teaching', 'Male', '2016-04-05', 38000, 'M.Sc (Maths), B.Ed', 11],
  ['stf_005', 'Meena Gupta', 'PRT', 'Teaching', 'Female', '2019-04-01', 30000, 'B.Sc, B.Ed', 6],
  ['stf_006', 'Amit Mishra', 'TGT', 'Teaching', 'Male', '2015-07-01', 40000, 'M.Sc (Chemistry), B.Ed', 13],
  ['stf_007', 'Sunil Yadav', 'TGT', 'Teaching', 'Male', '2017-04-03', 36000, 'M.A (Hindi), B.Ed', 10],
  ['stf_008', 'Neha Kapoor', 'PRT', 'Teaching', 'Female', '2020-04-01', 29000, 'B.A (English), B.Ed', 5],
  ['stf_009', 'Kavita Joshi', 'PGT', 'Teaching', 'Female', '2013-04-01', 48000, 'M.A (English), M.Ed', 16],
  ['stf_010', 'Sanjay Kumar', 'Accountant', 'Accounts', 'Male', '2015-01-10', 35000, 'M.Com, Tally certified', 12, 'usr_accountant'],
  ['stf_011', 'Kavita Joshi', 'Front Office Executive', 'Administration', 'Female', '2021-02-01', 24000, 'B.Com', 5, 'usr_frontoffice'],
  ['stf_012', 'Alok Pandey', 'Transport In-charge', 'Transport', 'Male', '2016-08-01', 30000, 'B.A', 14, 'usr_transport'],
  ['stf_013', 'Meera Nair', 'Librarian', 'Library', 'Female', '2017-06-12', 28000, 'M.Lib.Sc', 9, 'usr_librarian'],
  ['stf_014', 'Ramesh Prasad', 'Driver', 'Transport', 'Male', '2014-03-01', 18000, 'Class 10, HMV licence', 15, 'usr_driver'],
  ['stf_015', 'Mahesh Yadav', 'Driver', 'Transport', 'Male', '2018-03-01', 17000, 'Class 10, HMV licence', 9],
  ['stf_016', 'Dinesh Kumar', 'Driver', 'Transport', 'Male', '2020-03-01', 16000, 'Class 12, HMV licence', 6],
  ['stf_017', 'Pooja Tiwari', 'TGT', 'Teaching', 'Female', '2019-07-01', 36000, 'M.A (Social Science), B.Ed', 7],
  ['stf_018', 'Vikas Srivastava', 'TGT', 'Teaching', 'Male', '2018-04-02', 37000, 'MCA, B.Ed', 9],
  ['stf_019', 'Shalini Dubey', 'PRT', 'Teaching', 'Female', '2022-04-01', 27000, 'B.A, D.El.Ed', 3],
  ['stf_020', 'Arun Tripathi', 'PRT', 'Teaching', 'Female', '2021-07-01', 28000, 'B.Sc, B.Ed', 4],
  ['stf_021', 'Ritu Agarwal', 'PRT', 'Teaching', 'Female', '2020-07-01', 28500, 'B.A (Music)', 6],
  ['stf_022', 'Deepak Chauhan', 'PRT', 'Teaching', 'Male', '2019-04-01', 29000, 'B.P.Ed', 7],
  ['stf_023', 'Sarita Devi', 'Nurse', 'Support', 'Female', '2018-04-01', 20000, 'GNM', 10],
  ['stf_024', 'Anjali Nair', 'Counsellor', 'Support', 'Female', '2021-04-01', 30000, 'M.A (Psychology)', 6],
  ['stf_025', 'Manoj Lal', 'Lab Assistant', 'Support', 'Male', '2016-04-01', 18000, 'B.Sc', 11],
  ['stf_026', 'Geeta Rawat', 'Attendant', 'Transport', 'Female', '2019-04-01', 12000, 'Class 12', 7],
];

export function seedStaff(): Staff[] {
  return ROWS.map(([id, name, designation, department, gender, joiningDate, basic, qualification, exp, userId], i) => ({
    id,
    empCode: `EMP-${String(i + 1).padStart(3, '0')}`,
    name,
    designation,
    department,
    mobile: `98765432${String(10 + i).padStart(2, '0')}`,
    email: `${name.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '')}@sunrisepublic.edu.in`,
    gender,
    dob: `${1975 + (i % 20)}-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 27) + 1).padStart(2, '0')}`,
    joiningDate,
    employmentType: i % 7 === 6 ? 'Contract' : 'Permanent',
    status: 'Active',
    qualification,
    experienceYears: exp,
    branchId: 'br_main',
    salary: { basic, hra: Math.round(basic * 0.4), da: Math.round(basic * 0.1), allowances: 2000 },
    bankMasked: `XXXXXX${String(4000 + i * 37).slice(-4)}`,
    isTeaching: department === 'Teaching',
    userId,
    ...ts(),
  }));
}

/** Teaching staff ids by what they can teach (used by mapping/timetable seed). */
export const TEACHER_SUBJECTS: Record<string, string[]> = {
  stf_003: ['sub_eng', 'sub_evs'],
  stf_004: ['sub_mat'],
  stf_005: ['sub_mat', 'sub_evs'],
  stf_006: ['sub_sci', 'sub_evs'],
  stf_007: ['sub_hin', 'sub_san'],
  stf_008: ['sub_eng', 'sub_hin'],
  stf_009: ['sub_eng'],
  stf_017: ['sub_sst', 'sub_hin'],
  stf_018: ['sub_com', 'sub_mat'],
  stf_019: ['sub_hin', 'sub_evs'],
  stf_020: ['sub_mat', 'sub_sci'],
  stf_021: ['sub_mus', 'sub_art'],
  stf_022: ['sub_pe'],
  stf_002: ['sub_sci'],
};

/** Class teacher assignments for sections (sectionId -> staffId). */
export const CLASS_TEACHERS: Record<string, string> = {
  sec_1a: 'stf_019',
  sec_2a: 'stf_021',
  sec_3a: 'stf_008',
  sec_4a: 'stf_003', // Class 1-A: Priya Singh
  sec_4b: 'stf_005',
  sec_5a: 'stf_020',
  sec_5b: 'stf_019',
  sec_6a: 'stf_008',
  sec_6b: 'stf_005',
  sec_7a: 'stf_003',
  sec_7b: 'stf_020',
  sec_8a: 'stf_021',
  sec_8b: 'stf_022',
  sec_9a: 'stf_004',
  sec_9b: 'stf_006',
  sec_10a: 'stf_007',
  sec_10b: 'stf_017',
  sec_11a: 'stf_018',
  sec_11b: 'stf_009',
  sec_12a: 'stf_006',
  sec_13a: 'stf_004',
};
