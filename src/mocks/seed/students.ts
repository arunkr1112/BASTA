import type { SchoolClass, Section } from '@/features/academics/types';
import type { Guardian, Student } from '@/features/students/types';
import {
  LOCALITIES,
  OCCUPATIONS,
  SURNAMES,
  createSeedRng,
  dateBetween,
  fullName,
  mobile,
  pad,
  ts,
} from '@/mocks/seed/context';

const ALLERGIES = ['Dust', 'Peanuts', 'Pollen', 'Milk'];
const CONDITIONS = ['Asthma', 'Mild myopia', 'Eczema'];

export function seedStudentsAndGuardians(classes: SchoolClass[], sections: Section[]) {
  const rng = createSeedRng(7);
  const students: Student[] = [];
  const guardians: Guardian[] = [];
  let seq = 1;
  let gseq = 1;

  const classById = new Map(classes.map((c) => [c.id, c]));

  for (const sec of sections) {
    const cls = classById.get(sec.classId)!;
    const count = cls.order <= 3 ? 8 : 8;
    const yearBorn = 2026 - (cls.order + 2);
    for (let roll = 1; roll <= count; roll++) {
      const gender: Student['gender'] = rng.chance(0.48) ? 'Female' : 'Male';
      const surname = rng.pick(SURNAMES);
      const isFirst = seq === 1;
      const id = `stu_${pad(seq)}`;
      const name = isFirst ? 'Aarav Sharma' : fullName(rng, gender, surname);
      const famSurname = isFirst ? 'Sharma' : surname;

      const fatherId = `par_${pad(gseq++)}`;
      const motherId = `par_${pad(gseq++)}`;
      const fatherName = isFirst ? 'Rohit Sharma' : fullName(rng, 'Male', famSurname);
      const motherName = isFirst ? 'Sunita Sharma' : fullName(rng, 'Female', famSurname);
      const appInstalled = rng.chance(0.72);

      guardians.push(
        {
          id: fatherId,
          name: fatherName,
          relation: 'Father',
          mobile: isFirst ? '9876543210' : mobile(rng),
          email: rng.chance(0.6) ? `${fatherName.toLowerCase().replace(/\s+/g, '.')}@example.com` : '',
          occupation: rng.pick(OCCUPATIONS),
          isPrimary: true,
          appInstalled,
          consentGiven: rng.chance(0.85),
          lastLogin: appInstalled ? dateBetween(rng, '2026-11-01', '2026-12-05') : undefined,
          studentIds: [id],
          userId: isFirst ? 'usr_parent' : undefined,
          ...ts(),
        },
        {
          id: motherId,
          name: motherName,
          relation: 'Mother',
          mobile: mobile(rng),
          email: '',
          occupation: rng.pick(OCCUPATIONS),
          isPrimary: false,
          appInstalled: appInstalled && rng.chance(0.5),
          consentGiven: rng.chance(0.85),
          studentIds: [id],
          ...ts(),
        },
      );

      const rte = cls.order >= 4 && roll === count && rng.chance(0.6);
      const missing: string[] = [];
      if (rng.chance(0.08)) missing.push('Birth certificate');
      if (rng.chance(0.06)) missing.push('Transfer certificate');
      if (rng.chance(0.1)) missing.push('Photograph');

      students.push({
        id,
        admissionNo: `SPS-${2026 - Math.max(0, cls.order - 4)}-${pad(seq, 4)}`,
        name,
        gender: isFirst ? 'Male' : gender,
        dob: dateBetween(rng, `${yearBorn}-01-01`, `${yearBorn}-12-31`),
        classId: cls.id,
        sectionId: sec.id,
        rollNo: roll,
        houseId: rng.pick(['house_red', 'house_blue', 'house_green', 'house_yellow']),
        bloodGroup: rng.pick(['A+', 'B+', 'O+', 'AB+', 'A-', 'O-'] as const),
        category: rte ? 'EWS' : rng.pick(['General', 'General', 'General', 'OBC', 'SC', 'ST'] as const),
        apaarId: rng.chance(0.74) ? `${rng.int(100000000000, 999999999999)}` : undefined,
        aadhaarLast4: rng.chance(0.9) ? String(rng.int(1000, 9999)) : undefined,
        admissionDate: cls.order <= 4 ? dateBetween(rng, '2026-03-01', '2026-04-15') : `${2026 - (cls.order - 4)}-04-01`,
        previousSchool: cls.order > 4 && rng.chance(0.2) ? 'City Montessori' : undefined,
        address: `${rng.int(1, 200)}, ${rng.pick(LOCALITIES)}, Lucknow`,
        status: 'Active',
        rteAdmission: rte,
        guardianIds: [fatherId, motherId],
        medical: {
          allergies: rng.chance(0.12) ? [rng.pick(ALLERGIES)] : [],
          conditions: rng.chance(0.08) ? [rng.pick(CONDITIONS)] : [],
          vaccinationsUpToDate: rng.chance(0.88),
          emergencyContact: isFirst ? '9876543210' : undefined,
        },
        userId: isFirst ? 'usr_student' : undefined,
        documentsMissing: missing,
        admissionDocuments: [],
        healthHistory: [],
        ...ts(),
      });
      seq++;
    }
  }
  return { students, guardians };
}
