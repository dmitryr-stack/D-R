// Weekly timetable of the dance school, checked 22 Dec 2026.
import { berlin, plus, weekday } from './dates.ts';

export type Audience = 'kids' | 'teens' | 'open';
export type Course = { id: string; day: number; hour: number; name: string; style: string; audience: Audience; age: string; teacher: string };
const rows: [string, number, number, string, string, Audience, string, string][] = [
['modernkids',1,15,'Move in Modern','modern','kids','7–9 Jahre','Ingrid'],
['contemporaryteens',1,16,'Contemporary Teens','modern','teens','ab 13 Jahren','Ingrid & Emilia'],
['contemporary',1,17,'Contemporary','modern','open','','Maik'],
['afro',1,18,'Afro','street','open','','Paula'],
['choreo',1,19,'Choreography','street','open','','Vivi'],
['heels',1,20,'Heels Foundation','street','open','','Vivi'],
['heels2',1,21,'Heels 2 Choreography','street','open','','Vivi'],
['tanzmini',2,15,'Kindertanz','kids','kids','ab 3½ Jahren','Ingrid'],
['modernjazz',2,16,'Modern Jazz','modern','teens','ab 14 Jahren','Vivi'],
['choreoteens',2,17,'Choreography Teens','street','teens','ab 12 Jahren','Vivi'],
['afrofusion',2,18,'Afro Fusion','street','open','','Paula & Vicky'],
['tanzkinder',3,15,'Kindertanz','kids','kids','4½–6 Jahre','Ingrid'],
['contemporarykids',3,16,'Contemporary Kids','modern','kids','ab 10 Jahren','Ingrid'],
['jazzfunk',3,17,'Jazz Funk','street','open','','Vivi'],
['commercial2',3,18,'Commercial 2','street','open','','Vivi'],
['hiphopbasic',3,19,'Hip Hop Basic','street','open','','Maren'],
['hiphop8',4,15,'Hip Hop Kids','street','kids','8–11 Jahre','Maren'],
['hiphop12',4,16,'Hip Hop Kids','street','teens','12–14 Jahre','Maren'],
['hiphopthu',4,17,'Hip Hop','street','open','','Maren'],
['fusiontech',4,19,'Contemporary Fusion Technique','modern','open','','Lock'],
['fusionchoreo',4,20,'Contemporary Fusion Choreography','modern','open','','Lock'],
['hiphopminis',5,15,'Hip Hop Minis','street','kids','6–8 Jahre','Giselle'],
['hiphop1',5,16,'Hip Hop 1','street','teens','ab 12 Jahren','Giselle'],
['commercialteens',5,17,'Commercial Teens','street','teens','ab 13 Jahren','Vivi'],
['commercial1',5,18,'Commercial 1','street','open','','Vivi'],
['choreoafro',5,19,'Choreography (Afrostyle)','street','open','','Michi'],
['hiphopfri',5,20,'Hip Hop','street','open','','Michi']
];
export const courses: Course[] = rows.map(([id, day, hour, name, style, audience, age, teacher]) => ({ id, day, hour, name, style, audience, age, teacher }));

/** No regular lessons from 23 Dec 2026 until the restart on Monday, 11 Jan 2027. */
export const pause = { from: '2026-12-23', back: '2027-01-11' };
export const onPause = (day: string) => day >= pause.from && day < pause.back;

export function nextDate(c: Course, now = berlin()): string | null {
  for (let i = 0; i < 40; i++) {
    const day = plus(now.date, i);
    if (weekday(day) + 1 === c.day && !onPause(day) && (i > 0 || now.minute < c.hour * 60)) return day;
  }
  return null;
}
export const nextCourse = (now = berlin(), list = courses) =>
  list.map((course) => ({ course, date: nextDate(course, now) })).filter((x): x is { course: Course; date: string } => !!x.date)
    .sort((a, b) => a.date.localeCompare(b.date) || a.course.hour - b.course.hour)[0] ?? null;

export const tariffs = { weekly60: 43, show90: 53, all: 110, guest: 15 };
export const contact = { address: 'Bruder-Klaus-Straße 8, 78467 Konstanz', tel: '+49 176 830 787 27', email: 'D4Y-konstanz@yogaforall.eu' };

/** Start and end of a course on a date, as real instants (Konstanz time, summer time included). */
export function instants(c: Course, day: string) {
  const guess = new Date(`${day}T${String(c.hour).padStart(2, '0')}:00:00Z`);
  const shift = berlin(guess).minute - c.hour * 60;
  const start = new Date(guess.getTime() - shift * 60_000);
  return { start, end: new Date(start.getTime() + 3_600_000) };
}
