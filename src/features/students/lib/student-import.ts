import type { SchoolClass, Section } from '@/features/academics/types';
import type { CreateStudentInput } from '@/features/students/repository';
import { BLOOD_GROUPS, CATEGORIES } from '@/features/students/types';

/** Columns the CSV template exposes, in order. Header matching is case/spacing-insensitive. */
export const STUDENT_IMPORT_HEADERS = [
  'Name',
  'Gender',
  'Date of birth',
  'Class',
  'Section',
  'Category',
  'Blood group',
  'Admission date',
  'Address',
  'RTE admission',
  'Guardian name',
  'Guardian relation',
  'Guardian mobile',
  'Guardian email',
];

export const STUDENT_IMPORT_EXAMPLE_ROW = [
  'Aisha Khan',
  'Female',
  '2016-05-12',
  'Class 3',
  'A',
  'General',
  'B+',
  '2026-04-01',
  '12, Hazratganj, Lucknow',
  'No',
  'Imran Khan',
  'Father',
  '9876501234',
  'imran.khan@example.com',
];

export interface StudentImportRow {
  /** 1-based line number as it appears in the file (header is line 1). */
  line: number;
  raw: Record<string, string>;
  errors: string[];
  data?: CreateStudentInput;
}

/** Minimal RFC 4180-ish CSV parser: handles quoted fields, embedded commas/newlines, CRLF and a leading BOM. */
function parseCsvText(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  const s = text.replace(/^\uFEFF/, '');

  const pushField = () => {
    row.push(field);
    field = '';
  };
  const pushRow = () => {
    pushField();
    rows.push(row);
    row = [];
  };

  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inQuotes) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
      continue;
    }
    if (c === '"') {
      inQuotes = true;
    } else if (c === ',') {
      pushField();
    } else if (c === '\r') {
      // ignore; '\n' (or end of string) closes the row
    } else if (c === '\n') {
      pushRow();
    } else {
      field += c;
    }
  }
  if (field.length > 0 || row.length > 0) pushRow();

  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

function normalizeHeader(h: string): string {
  return h.trim().toLowerCase().replace(/[^a-z0-9]+/g, '');
}

const HEADER_KEYS: Record<string, string> = {
  name: 'name',
  studentname: 'name',
  gender: 'gender',
  dateofbirth: 'dob',
  dob: 'dob',
  class: 'class',
  section: 'section',
  category: 'category',
  bloodgroup: 'bloodGroup',
  admissiondate: 'admissionDate',
  address: 'address',
  rteadmission: 'rte',
  rte: 'rte',
  guardianname: 'guardianName',
  guardianrelation: 'guardianRelation',
  guardianmobile: 'guardianMobile',
  guardianemail: 'guardianEmail',
};

function isYes(v: string): boolean {
  return ['yes', 'y', 'true', '1'].includes(v.trim().toLowerCase());
}

/** Parses a student-import CSV into one row per data line, each either ready to create or carrying validation errors. */
export function parseStudentImportCsv(text: string, classes: SchoolClass[], sections: Section[]): StudentImportRow[] {
  const table = parseCsvText(text);
  if (!table.length) return [];
  const [headerRow, ...dataRows] = table;
  const keys = (headerRow ?? []).map((h) => HEADER_KEYS[normalizeHeader(h)] ?? normalizeHeader(h));

  return dataRows.map((cols, idx) => {
    const raw: Record<string, string> = {};
    keys.forEach((k, i) => {
      raw[k] = (cols[i] ?? '').trim();
    });
    const errors: string[] = [];

    const name = raw.name ?? '';
    if (name.length < 2) errors.push('Name is required');

    const genderRaw = raw.gender ?? '';
    const gender = (['Female', 'Male', 'Other'] as const).find((g) => g.toLowerCase() === genderRaw.toLowerCase());
    if (!gender) errors.push('Gender must be Female, Male or Other');

    const dob = raw.dob ?? '';
    if (!dob) errors.push('Date of birth is required');

    const classNameRaw = raw.class ?? '';
    const cls = classes.find((c) => c.name.toLowerCase() === classNameRaw.toLowerCase());
    if (!cls) errors.push(`Unknown class "${classNameRaw}"`);

    const sectionNameRaw = raw.section ?? '';
    const sec = cls ? sections.find((sx) => sx.classId === cls.id && sx.name.toLowerCase() === sectionNameRaw.toLowerCase()) : undefined;
    if (cls && !sec) errors.push(`Unknown section "${sectionNameRaw}" for ${cls.name}`);

    const categoryRaw = raw.category || 'General';
    const category = CATEGORIES.find((c) => c.toLowerCase() === categoryRaw.toLowerCase());
    if (!category) errors.push(`Unknown category "${categoryRaw}"`);

    const bloodGroupRaw = raw.bloodGroup ?? '';
    const bloodGroup = bloodGroupRaw ? BLOOD_GROUPS.find((b) => b.toLowerCase() === bloodGroupRaw.toLowerCase()) : undefined;
    if (bloodGroupRaw && !bloodGroup) errors.push(`Unknown blood group "${bloodGroupRaw}"`);

    const admissionDate = raw.admissionDate || dob;
    const address = raw.address ?? '';
    if (!address) errors.push('Address is required');

    const rteAdmission = isYes(raw.rte ?? '');

    const guardianName = raw.guardianName ?? '';
    if (guardianName.length < 2) errors.push('Guardian name is required');
    const guardianMobile = raw.guardianMobile ?? '';
    if (!/^\d{10}$/.test(guardianMobile)) errors.push('Guardian mobile must be 10 digits');
    const relationRaw = raw.guardianRelation || 'Guardian';
    const guardianRelation = (['Father', 'Mother', 'Guardian'] as const).find((r) => r.toLowerCase() === relationRaw.toLowerCase()) ?? 'Guardian';

    let data: CreateStudentInput | undefined;
    if (!errors.length && cls && sec && gender && category) {
      data = {
        name,
        gender,
        dob,
        classId: cls.id,
        sectionId: sec.id,
        category,
        bloodGroup,
        admissionDate,
        address,
        rteAdmission,
        status: 'Active',
        medical: { allergies: [], conditions: [], vaccinationsUpToDate: true },
        guardians: [
          {
            name: guardianName,
            relation: guardianRelation,
            mobile: guardianMobile,
            email: raw.guardianEmail || '',
            isPrimary: true,
            appInstalled: false,
            consentGiven: false,
          },
        ],
      };
    }

    return { line: idx + 2, raw, errors, data };
  });
}
