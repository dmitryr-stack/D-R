// Pool occupancy: sample week, local changes and summaries. Same storage model as the web case.
import { clock, plus, weekday } from './dates.ts';

export type PoolId = 'demo' | 'kurs' | 'club';
export type Status = 'planned' | 'arrived' | 'noshow' | 'cancelled';
export type Lesson = { id: string; date: string; name: string; group: string; start: number; end: number; status: Status; reason?: string };
export type Marks = Record<string, { status: Status; reason?: string }>;

const schools = ['Seeschule', 'Wellenberg', 'Uferwald', 'Sonnental', 'Wiesengrund'];
const groups = ['3a', '4b', '2a', '4a', '3b'];
const starts = [480, 540, 600, 720, 840];
export const reasons = [
  ['Krankheit / Personalausfall', 'Illness / no staff', 'Болезнь / нет персонала'],
  ['Schulveranstaltung', 'School event', 'Школьное мероприятие'],
  ['Unterrichtsausfall / Ferien', 'No lessons / holidays', 'Нет уроков / каникулы'],
  ['Organisatorische Gründe', 'Organisational', 'Организационные причины'],
  ['Anreise / Wetter', 'Travel / weather', 'Дорога / погода'],
  ['Grund nicht mitgeteilt', 'Not stated', 'Причина не указана'],
] as const;

export const bounds = (pool: PoolId): [number, number] => (pool === 'club' ? [840, 1200] : [480, 900]);

function seed(date: string, pool: PoolId): Lesson[] {
  const w = weekday(date);
  if (w > 4) return [];
  if (pool === 'club') {
    const item = (name: string, start: number, end: number, group: string): Lesson => ({ id: `club:${date}:${name}`, date, name, group, start, end, status: 'planned' });
    return w % 2 === 0 ? [item('SV Wellenflug', 840, 1080, 'Verein')] : [item('SSV', 960, 1080, 'Studierende'), item('Team Salto', 1080, 1200, 'Training')];
  }
  const offset = pool === 'kurs' ? 2 : 0;
  const first: Status[] = ['arrived', 'noshow', 'cancelled', 'planned', 'planned'];
  return starts.map((start, i) => ({
    id: `${pool === 'kurs' ? 'kurs:' : ''}${date}:${i}`, date, start, end: start + 60,
    name: schools[(i + w + offset) % 5]!, group: groups[(i + w + offset) % 5]!,
    status: pool === 'demo' && w === 0 ? first[i]! : 'planned',
    ...(pool === 'demo' && w === 0 && i === 2 ? { reason: 'Schulveranstaltung' } : {}),
  }));
}

export const lessons = (date: string, pool: PoolId, marks: Marks): Lesson[] =>
  seed(date, pool).map((x) => { const m = marks[x.id]; return m ? { ...x, status: m.status, reason: m.reason } : x; });

export const week = (monday: string, pool: PoolId, marks: Marks) => [0, 1, 2, 3, 4].map((i) => ({ date: plus(monday, i), rows: lessons(plus(monday, i), pool, marks) }));

export function tally(rows: Lesson[]) {
  const n = { planned: 0, arrived: 0, noshow: 0, cancelled: 0 };
  for (const x of rows) n[x.status]++;
  return n;
}

export function bySchool(rows: Lesson[]) {
  const all = new Map<string, Lesson[]>();
  for (const x of rows) all.set(x.name, [...(all.get(x.name) ?? []), x]);
  return [...all].map(([name, list]) => ({ name, total: list.length, ...tally(list) }));
}

export function upNext(rows: Lesson[], minute: number) {
  const open = rows.filter((x) => x.status !== 'cancelled' && x.status !== 'noshow' && minute < x.end);
  return { active: open.find((x) => minute >= x.start) ?? null, next: open.find((x) => minute < x.start) ?? null };
}

export function gaps(rows: Lesson[], [min, max]: [number, number]) {
  const out: { start: number; end: number }[] = [];
  let cursor = min;
  for (const x of rows.filter((r) => r.status !== 'cancelled').sort((a, b) => a.start - b.start)) {
    if (x.start > cursor) out.push({ start: cursor, end: x.start });
    cursor = Math.max(cursor, x.end);
  }
  if (cursor < max) out.push({ start: cursor, end: max });
  return out;
}

export const range = (x: { start: number; end: number }) => `${clock(x.start)}–${clock(x.end)}`;

const all: string[] = ['planned', 'arrived', 'noshow', 'cancelled'];
export const validMarks = (v: unknown): boolean =>
  typeof v === 'object' && v !== null && !Array.isArray(v) && Object.values(v).every((x) => typeof x === 'object' && x !== null && all.includes((x as { status?: string }).status ?? ''));

export function isoWeek(day: string) {
  const d = new Date(plus(day, 3 - weekday(day)) + 'T12:00Z'), first = new Date(Date.UTC(d.getUTCFullYear(), 0, 4, 12));
  return 1 + Math.round(((d.getTime() - first.getTime()) / 86_400_000 - 3 + ((first.getUTCDay() + 6) % 7)) / 7);
}
