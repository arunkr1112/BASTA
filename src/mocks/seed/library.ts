import type { Book, DigitalResource, LibraryMember, LibraryState, Loan } from '@/features/library/types';
import type { Staff } from '@/features/staff/types';
import type { Student } from '@/features/students/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { addDays, createSeedRng, ts } from '@/mocks/seed/context';

const TITLES: [string, string, Book['category'], string, number][] = [
  ['The Adventures of Tom Sawyer', 'Mark Twain', 'Fiction', 'A-1', 250],
  ['A Brief History of Time', 'Stephen Hawking', 'Science', 'B-3', 450],
  ['Oxford English Dictionary', 'Oxford', 'Reference', 'R-1', 1200],
  ['Discovery of India', 'Jawaharlal Nehru', 'Social Studies', 'C-2', 380],
  ['Panchatantra', 'Vishnu Sharma', 'Fiction', 'A-2', 180],
  ['NCERT Mathematics Class 6', 'NCERT', 'Textbook', 'R-2', 65],
  ['Wings of Fire', 'A.P.J. Abdul Kalam', 'Biography', 'A-3', 300],
  ['The Jungle Book', 'Rudyard Kipling', 'Fiction', 'A-1', 220],
  ['Malgudi Days', 'R.K. Narayan', 'Fiction', 'A-2', 260],
  ['Tenali Raman Stories', 'Various', 'Comics', 'D-1', 150],
  ['Amar Chitra Katha: Mahabharata', 'Anant Pai', 'Comics', 'D-1', 320],
  ['Harry Potter and the Philosopher\'s Stone', 'J.K. Rowling', 'Fiction', 'A-4', 499],
  ['Matilda', 'Roald Dahl', 'Fiction', 'A-4', 299],
  ['Science Encyclopedia', 'DK', 'Science', 'B-1', 1500],
  ['Atlas of India', 'Survey of India', 'Reference', 'R-1', 650],
  ['Hindi Vyakaran', 'Hardev Bahri', 'Language', 'E-1', 180],
  ['English Grammar in Use', 'Raymond Murphy', 'Language', 'E-2', 540],
  ['Vedic Mathematics', 'Bharati Krishna Tirtha', 'Mathematics', 'B-2', 220],
  ['Charlotte\'s Web', 'E.B. White', 'Fiction', 'A-3', 280],
  ['The Story of My Experiments with Truth', 'M.K. Gandhi', 'Biography', 'A-3', 240],
  ['Geronimo Stilton: Lost Treasure', 'Elisabetta Dami', 'Comics', 'D-2', 350],
  ['NCERT Science Class 8', 'NCERT', 'Textbook', 'R-2', 70],
  ['Famous Five: Five on a Treasure Island', 'Enid Blyton', 'Fiction', 'A-4', 250],
  ['Our Environment', 'NCERT', 'Textbook', 'R-3', 60],
  ['Indian Freedom Struggle', 'Bipan Chandra', 'Social Studies', 'C-1', 420],
  ['Mathematics Puzzles', 'Shakuntala Devi', 'Mathematics', 'B-2', 199],
  ['Space Atlas', 'National Geographic', 'Science', 'B-1', 899],
  ['Akbar Birbal Tales', 'Various', 'Comics', 'D-1', 140],
  ['Ruskin Bond: The Blue Umbrella', 'Ruskin Bond', 'Fiction', 'A-2', 160],
  ['Computer Basics for Kids', 'Dreamtech', 'Science', 'B-4', 320],
];

export function seedLibrary(students: Student[], staff: Staff[]): LibraryState {
  const rng = createSeedRng(61);
  const books: Book[] = TITLES.map(([title, author, category, shelf, price], i) => {
    const copies = category === 'Textbook' ? 12 : category === 'Reference' ? 5 : rng.int(2, 4);
    return { id: `bk_${i + 1}`, accNo: `B-${String(i + 1).padStart(4, '0')}`, title, author, category, publisher: undefined, copies, available: copies, shelf, price, addedOn: '2024-06-01', ...ts() };
  });

  const members: LibraryMember[] = [
    ...students.filter((s) => s.classId !== 'cls_1' && s.classId !== 'cls_2').map((s, i) => ({
      id: `lm_s${i + 1}`,
      personId: s.id,
      type: 'Student' as const,
      name: s.name,
      classLabel: s.sectionId.replace('sec_', '').toUpperCase(),
      maxBooks: 2,
      blocked: false,
      ...ts(),
    })),
    ...staff.filter((s) => s.isTeaching || s.designation === 'Librarian').map((s, i) => ({ id: `lm_t${i + 1}`, personId: s.id, type: 'Staff' as const, name: s.name, maxBooks: 5, blocked: false, ...ts() })),
  ];
  members[7]!.blocked = true;
  members[7]!.blockedReason = 'Lost book charge pending';

  const loans: Loan[] = [];
  let n = 1;
  const issueLoan = (book: Book, member: LibraryMember, back: number, status: Loan['status'], retBack?: number) => {
    const issuedOn = addDays(DEMO_TODAY_ISO, -back);
    const dueOn = addDays(issuedOn, 14);
    const returnedOn = status === 'Returned' ? addDays(DEMO_TODAY_ISO, -(retBack ?? 0)) : undefined;
    const lateDays = status === 'Issued' ? Math.max(0, Math.round((new Date(DEMO_TODAY_ISO).getTime() - new Date(dueOn).getTime()) / 86400000)) : returnedOn ? Math.max(0, Math.round((new Date(returnedOn).getTime() - new Date(dueOn).getTime()) / 86400000)) : 0;
    const fine = status === 'Lost' ? book.price : Math.min(500, lateDays * 2);
    loans.push({ id: `ln_${n++}`, bookId: book.id, memberId: member.id, issuedOn, dueOn, returnedOn, renewals: 0, fine, finePaid: status === 'Returned' && fine > 0 ? rng.chance(0.7) : false, fineWaived: false, status, issuedBy: 'stf_013', ...ts() });
    if (status !== 'Returned') book.available = Math.max(0, book.available - 1);
  };
  // History over ~4 months
  for (let i = 0; i < 160; i++) {
    const book = rng.pick(books);
    const member = rng.pick(members.filter((m) => !m.blocked));
    const back = rng.int(15, 120);
    issueLoan(book, member, back, 'Returned', rng.int(0, Math.max(1, back - 1)));
  }
  // Current loans: ~60 issued, ~12 overdue, 3 lost
  for (let i = 0; i < 48; i++) issueLoan(rng.pick(books.filter((b) => b.available > 0)), rng.pick(members), rng.int(0, 12), 'Issued');
  for (let i = 0; i < 12; i++) issueLoan(rng.pick(books.filter((b) => b.available > 0)), rng.pick(members), rng.int(16, 40), 'Issued');
  for (let i = 0; i < 3; i++) issueLoan(rng.pick(books.filter((b) => b.available > 0)), members[7 + i]!, rng.int(40, 90), 'Lost');
  // Today's activity
  for (let i = 0; i < 6; i++) issueLoan(rng.pick(books.filter((b) => b.available > 0)), rng.pick(members), 0, 'Issued');
  for (let i = 0; i < 4; i++) issueLoan(rng.pick(books), rng.pick(members), rng.int(3, 13), 'Returned', 0);

  const digital: DigitalResource[] = [
    { id: 'dr_1', title: 'NCERT Mathematics 6', subject: 'Mathematics', classRange: 'Class 6–8', type: 'PDF', downloads: 142, licences: 999, licencesUsed: 0, uploadedOn: '2026-06-10', ...ts() },
    { id: 'dr_2', title: 'English Grammar Workbook', subject: 'English', classRange: 'All', type: 'PDF', downloads: 98, licences: 999, licencesUsed: 0, uploadedOn: '2026-07-02', ...ts() },
    { id: 'dr_3', title: 'Science Lab Manual', subject: 'Science', classRange: 'Class 6–10', type: 'PDF', downloads: 67, licences: 999, licencesUsed: 0, uploadedOn: '2026-08-15', ...ts() },
    { id: 'dr_4', title: 'Hindi Sahitya Sangrah', subject: 'Hindi', classRange: 'Class 9–10', type: 'E-book', downloads: 34, licences: 50, licencesUsed: 31, uploadedOn: '2026-09-01', ...ts() },
    { id: 'dr_5', title: 'GK Encyclopedia 2026', subject: 'General', classRange: 'All', type: 'E-book', downloads: 212, licences: 100, licencesUsed: 88, uploadedOn: '2026-05-20', ...ts() },
    { id: 'dr_6', title: 'Photosynthesis explained', subject: 'Science', classRange: 'Class 7–8', type: 'Video', downloads: 156, licences: 999, licencesUsed: 0, uploadedOn: '2026-10-11', ...ts() },
  ];

  return {
    books,
    members,
    loans,
    digital,
    rules: { loanDays: 14, maxRenewals: 1, maxBooksStudent: 2, maxBooksStaff: 5, finePerDay: 2, maxFine: 500, lostBookCharge: 'Book price', lostBookFixed: 500 },
    accCounter: books.length + 1,
  };
}
