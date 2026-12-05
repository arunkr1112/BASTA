import { createRng, type Rng } from '@/mocks/rng';

export const FIRST_NAMES_F = [
  'Aadhya', 'Ananya', 'Diya', 'Ishita', 'Kiara', 'Myra', 'Navya', 'Pari', 'Riya', 'Saanvi',
  'Sara', 'Tara', 'Zara', 'Anika', 'Avni', 'Charvi', 'Ira', 'Jiya', 'Kavya', 'Mahi',
  'Nitya', 'Prisha', 'Shanaya', 'Trisha', 'Vanya', 'Amaira', 'Aarohi', 'Siya', 'Meera', 'Nisha',
];
export const FIRST_NAMES_M = [
  'Aarav', 'Advik', 'Arjun', 'Ayaan', 'Dhruv', 'Ishaan', 'Kabir', 'Krishna', 'Reyansh', 'Rudra',
  'Shaurya', 'Vihaan', 'Vivaan', 'Yash', 'Aditya', 'Arnav', 'Atharv', 'Devansh', 'Kian', 'Laksh',
  'Mohit', 'Nirvaan', 'Om', 'Parth', 'Ranveer', 'Samar', 'Tanish', 'Veer', 'Zayan', 'Rohan',
];
export const SURNAMES = [
  'Sharma', 'Verma', 'Gupta', 'Singh', 'Yadav', 'Mishra', 'Tiwari', 'Kapoor', 'Joshi', 'Pandey',
  'Agarwal', 'Srivastava', 'Chauhan', 'Rathore', 'Saxena', 'Dubey', 'Tripathi', 'Khan', 'Ali', 'Mehta',
  'Nair', 'Reddy', 'Iyer', 'Das', 'Bose', 'Banerjee', 'Kulkarni', 'Patil', 'Shah', 'Jain',
];
export const LOCALITIES = [
  'Aliganj', 'Gomti Nagar', 'Indira Nagar', 'Hazratganj', 'Mahanagar', 'Jankipuram', 'Vikas Nagar',
  'Alambagh', 'Rajajipuram', 'Chinhat', 'Nirala Nagar', 'Ashiyana',
];
export const OCCUPATIONS = [
  'Business', 'Government service', 'Private service', 'Doctor', 'Engineer', 'Teacher', 'Lawyer',
  'Homemaker', 'Banker', 'Shop owner', 'Farmer', 'Armed forces',
];

export function fullName(rng: Rng, gender: 'Female' | 'Male', surname?: string) {
  const first = rng.pick(gender === 'Female' ? FIRST_NAMES_F : FIRST_NAMES_M);
  return `${first} ${surname ?? rng.pick(SURNAMES)}`;
}

export function mobile(rng: Rng) {
  return `${rng.pick(['98', '97', '96', '91', '93', '94', '99', '88', '89', '70'])}${rng.int(10000000, 99999999)}`;
}

export function dateBetween(rng: Rng, from: string, to: string) {
  const a = new Date(from).getTime();
  const b = new Date(to).getTime();
  return new Date(a + rng.next() * (b - a)).toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number) {
  const d = new Date(iso + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function dayOfWeek(iso: string) {
  return new Date(iso + 'T00:00:00').getDay();
}

export function monthKey(iso: string) {
  return iso.slice(0, 7);
}

export function pad(n: number, w = 3) {
  return String(n).padStart(w, '0');
}

export function createSeedRng(salt: number) {
  return createRng(20260405 + salt);
}

export const SEED_TS = '2026-04-01T09:00:00.000Z';
export const ts = () => ({ createdAt: SEED_TS, updatedAt: SEED_TS });
