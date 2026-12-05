import type {
  Homework,
  LessonPlan,
  OnlineClass,
  SchoolClass,
  Section,
  StudyMaterial,
  Subject,
  SubjectMapping,
  Syllabus,
} from '@/features/academics/types';
import type { Student } from '@/features/students/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { addDays, createSeedRng, ts } from '@/mocks/seed/context';

const CHAPTERS: Record<string, string[]> = {
  sub_eng: ['Reading comprehension', 'Nouns and pronouns', 'Verbs and tenses', 'Story writing', 'Poetry appreciation', 'Letter writing', 'Grammar revision', 'Speaking skills'],
  sub_hin: ['वर्णमाला', 'संज्ञा', 'सर्वनाम', 'कहानी लेखन', 'कविता', 'पत्र लेखन', 'व्याकरण', 'निबंध'],
  sub_mat: ['Numbers', 'Addition and subtraction', 'Multiplication', 'Division', 'Fractions', 'Geometry', 'Measurement', 'Data handling', 'Mensuration', 'Algebra'],
  sub_evs: ['My family', 'Plants around us', 'Animals', 'Water', 'Food and health', 'Our environment', 'Safety', 'Festivals'],
  sub_sci: ['Food sources', 'Separation of substances', 'Getting to know plants', 'Body movements', 'Living organisms', 'Motion', 'Light', 'Electricity', 'Water cycle', 'Air'],
  sub_sst: ['Our past', 'Earth and maps', 'Diversity', 'Government', 'Rural livelihoods', 'Urban livelihoods', 'Climate', 'Resources'],
  sub_com: ['Computer basics', 'Typing and input', 'Paint and draw', 'Word processing', 'Internet safety', 'Scratch programming'],
  sub_san: ['वर्ण परिचय', 'शब्द रूप', 'धातु रूप', 'श्लोक'],
  sub_art: ['Colour theory', 'Sketching', 'Craft', 'Clay work'],
  sub_pe: ['Warm-up and fitness', 'Athletics', 'Team games', 'Yoga'],
  sub_mus: ['Rhythm basics', 'Vocal practice', 'Instruments'],
};

export function seedSyllabus(classes: SchoolClass[], subjects: Subject[], mappings: SubjectMapping[], sections: Section[]): Syllabus[] {
  const rng = createSeedRng(17);
  const out: Syllabus[] = [];
  let n = 1;
  for (const cls of classes) {
    for (const sub of subjects) {
      if (!sub.classIds.includes(cls.id)) continue;
      const firstSec = sections.find((s) => s.classId === cls.id);
      const teacher = mappings.find((m) => m.sectionId === firstSec?.id && m.subjectId === sub.id)?.teacherId;
      const chapters = CHAPTERS[sub.id] ?? ['Unit 1', 'Unit 2', 'Unit 3'];
      // Roughly 60–70% of the session has elapsed; vary completion per subject.
      const doneCount = Math.max(1, Math.round(chapters.length * (0.45 + rng.next() * 0.35)));
      out.push({
        id: `syl_${n++}`,
        classId: cls.id,
        subjectId: sub.id,
        teacherId: teacher,
        chapters: chapters.map((title, i) => ({
          id: `ch_${n}_${i + 1}`,
          title,
          plannedWeeks: 2 + (i % 3),
          status: i < doneCount ? 'Completed' : i === doneCount ? 'In progress' : 'Not started',
          completedOn: i < doneCount ? addDays('2026-04-15', i * 18) : undefined,
        })),
        ...ts(),
      });
    }
  }
  return out;
}

export function seedHomework(sections: Section[], mappings: SubjectMapping[], students: Student[]): Homework[] {
  const rng = createSeedRng(19);
  const out: Homework[] = [];
  const titles: Record<string, string[]> = {
    sub_eng: ['Read chapter and answer questions', 'Write a paragraph on your weekend', 'Grammar worksheet', 'Learn poem by heart'],
    sub_hin: ['पाठ पढ़कर प्रश्न उत्तर लिखें', 'निबंध लेखन', 'व्याकरण अभ्यास'],
    sub_mat: ['Exercise 4.2 Q1–10', 'Practice worksheet', 'Learn tables 12–15', 'Word problems'],
    sub_evs: ['Draw and label a plant', 'Collect leaves and paste', 'Water sources chart'],
    sub_sci: ['Lab report', 'Diagram of the digestive system', 'Chapter questions'],
    sub_sst: ['Map work: rivers of India', 'Timeline of events', 'Chapter summary'],
    sub_com: ['Scratch project', 'Typing practice 15 minutes'],
  };
  let n = 1;
  // Last ~12 school days, 1–2 homeworks per day across a few sections.
  for (let back = 14; back >= 0; back--) {
    const assignedOn = addDays(DEMO_TODAY_ISO, -back);
    if (new Date(assignedOn + 'T00:00:00').getDay() === 0) continue;
    const secs = rng.shuffle(sections).slice(0, 3);
    for (const sec of secs) {
      const maps = mappings.filter((m) => m.sectionId === sec.id && titles[m.subjectId]);
      if (!maps.length) continue;
      const m = rng.pick(maps);
      const due = addDays(assignedOn, rng.int(2, 4));
      const isPast = due < DEMO_TODAY_ISO;
      const kids = students.filter((s) => s.sectionId === sec.id);
      out.push({
        id: `hw_${n++}`,
        sectionId: sec.id,
        subjectId: m.subjectId,
        teacherId: m.teacherId ?? 'stf_003',
        title: rng.pick(titles[m.subjectId]!),
        description: 'Complete in your notebook and bring it to class.',
        assignedOn,
        dueDate: due,
        submissions: kids.map((k) => {
          const r = rng.next();
          const status = isPast
            ? r < 0.7 ? 'Checked' : r < 0.85 ? 'Submitted' : r < 0.93 ? 'Late' : 'Pending'
            : r < 0.5 ? 'Submitted' : 'Pending';
          return {
            studentId: k.id,
            status,
            submittedOn: status === 'Pending' ? undefined : addDays(assignedOn, rng.int(1, 3)),
          };
        }),
        ...ts(),
      });
    }
  }
  return out;
}

export function seedLessonPlans(mappings: SubjectMapping[]): LessonPlan[] {
  const rng = createSeedRng(23);
  const picks = rng.shuffle(mappings.filter((m) => m.teacherId && ['sub_eng', 'sub_mat', 'sub_sci', 'sub_hin', 'sub_evs'].includes(m.subjectId))).slice(0, 14);
  return picks.map((m, i) => ({
    id: `lp_${i + 1}`,
    teacherId: m.teacherId!,
    sectionId: m.sectionId,
    subjectId: m.subjectId,
    weekStart: '2026-11-30',
    topic: ['Chapter 8 revision', 'New chapter introduction', 'Practice and assessment', 'Activity-based learning'][i % 4]!,
    objectives: 'Students will be able to explain the key ideas and apply them to examples.',
    status: (['Submitted', 'Approved', 'Submitted', 'Draft', 'Returned'] as const)[i % 5]!,
    ...ts(),
  }));
}

export function seedOnlineClasses(mappings: SubjectMapping[]): OnlineClass[] {
  const rng = createSeedRng(29);
  const picks = rng.shuffle(mappings.filter((m) => m.teacherId)).slice(0, 8);
  return picks.map((m, i) => ({
    id: `oc_${i + 1}`,
    sectionId: m.sectionId,
    subjectId: m.subjectId,
    teacherId: m.teacherId!,
    date: addDays(DEMO_TODAY_ISO, i - 3),
    time: ['09:00', '10:00', '11:30', '15:00'][i % 4]!,
    platform: (['Google Meet', 'Zoom', 'Microsoft Teams'] as const)[i % 3]!,
    link: 'https://meet.example.com/demo-' + (i + 1),
    status: i < 3 ? 'Completed' : i === 3 ? 'Live' : 'Scheduled',
    ...ts(),
  }));
}

export function seedStudyMaterials(): StudyMaterial[] {
  const rows: [string, string, string, StudyMaterial['type'], string, number][] = [
    ['cls_9', 'sub_mat', 'Mensuration notes', 'PDF', 'Rahul Verma', 142],
    ['cls_11', 'sub_sci', 'Photosynthesis explained', 'Video', 'Amit Mishra', 98],
    ['cls_4', 'sub_eng', 'Phonics worksheet', 'Worksheet', 'Priya Singh', 67],
    ['cls_9', 'sub_com', 'Scratch starter project', 'Link', 'Vikas Srivastava', 54],
    ['cls_12', 'sub_sst', 'Map practice set', 'PDF', 'Pooja Tiwari', 71],
    ['cls_6', 'sub_hin', 'कविता संग्रह', 'PDF', 'Sunil Yadav', 39],
  ];
  return rows.map(([classId, subjectId, title, type, uploadedBy, downloads], i) => ({
    id: `sm_${i + 1}`,
    classId,
    subjectId,
    title,
    type,
    uploadedBy,
    uploadedOn: addDays(DEMO_TODAY_ISO, -(i * 4 + 2)),
    downloads,
    ...ts(),
  }));
}
