import type { SchoolClass } from '@/features/academics/types';
import type { AdmissionsState, Enquiry } from '@/features/admissions/types';
import { ENQUIRY_SOURCES, ENQUIRY_STAGES } from '@/features/admissions/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { SURNAMES, addDays, createSeedRng, fullName, mobile, ts } from '@/mocks/seed/context';

export function seedAdmissions(classes: SchoolClass[]): AdmissionsState {
  const rng = createSeedRng(47);
  const enquiries: Enquiry[] = [];
  const targetClasses = classes.filter((c) => c.order <= 9);
  const stageWeights: Enquiry['stage'][] = ['Enquiry', 'Enquiry', 'Enquiry', 'School visit', 'School visit', 'Form submitted', 'Form submitted', 'Entrance test', 'Offer made', 'Admitted', 'Lost'];
  for (let i = 1; i <= 32; i++) {
    const gender = rng.chance(0.5) ? 'Female' : 'Male';
    const surname = rng.pick(SURNAMES);
    const stage = rng.pick(stageWeights);
    const enquiredOn = addDays(DEMO_TODAY_ISO, -rng.int(0, 40));
    const stageIdx = ENQUIRY_STAGES.indexOf(stage);
    const history = ENQUIRY_STAGES.slice(0, Math.max(1, stageIdx + 1))
      .filter((s) => s !== 'Lost')
      .map((s, j) => ({ at: addDays(enquiredOn, j * 3), stage: s, by: 'Kavita Joshi', note: j === 0 ? 'Initial enquiry' : undefined }));
    enquiries.push({
      id: `enq_${i}`,
      enquiryNo: `ENQ-${String(i).padStart(4, '0')}`,
      childName: fullName(rng, gender, surname),
      dob: `${2026 - rng.int(3, 12)}-${String(rng.int(1, 12)).padStart(2, '0')}-${String(rng.int(1, 28)).padStart(2, '0')}`,
      gender,
      classId: rng.pick(targetClasses).id,
      parentName: fullName(rng, rng.chance(0.7) ? 'Male' : 'Female', surname),
      mobile: mobile(rng),
      email: rng.chance(0.5) ? `${surname.toLowerCase()}${i}@example.com` : '',
      source: rng.pick(ENQUIRY_SOURCES),
      stage,
      enquiredOn,
      followUpOn: ['Enquiry', 'School visit', 'Form submitted', 'Offer made'].includes(stage) ? addDays(DEMO_TODAY_ISO, rng.int(-3, 7)) : undefined,
      notes: rng.chance(0.4) ? 'Parent asked about transport and fee instalments.' : undefined,
      onlineApplication: rng.chance(0.3),
      documentsComplete: stageIdx >= 2 ? rng.chance(0.75) : false,
      testScore: stageIdx >= 3 ? rng.int(45, 95) : undefined,
      assignedTo: 'Kavita Joshi',
      history,
      ...ts(),
    });
  }
  // One admission waiting for principal approval (Approvals inbox).
  const pending = enquiries.find((e) => e.stage === 'Offer made');
  if (pending) {
    pending.documentsComplete = true;
    pending.notes = 'Documents verified. Awaiting admission approval.';
  }
  return {
    enquiries,
    seatMatrix: classes.map((c) => ({ classId: c.id, capacity: c.order <= 3 ? 25 : c.order <= 11 ? 80 : 40, rteQuota: c.order === 4 ? 10 : 0 })),
  };
}
