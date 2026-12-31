// Opening hours and prices of both pools, as published by the operator (checked 25 Dec 2026).
import { plus } from './dates.ts';

export type Pool = 'schwaketenbad' | 'therme';
export type Term = 0 | 1 | 2; // 90 minutes, 3 hours, whole day
export type Visit = { pool: Pool; day: string; term: Term; adults: number; reduced: number; family?: boolean; sauna?: boolean };

export const poolData = {
  schwaketenbad: { address: 'Schwaketenstraße 35, 78467 Konstanz', tel: '+49 7531 803 2600', email: 'kontakt@konstanzer-baeder.de', site: 'https://www.schwaketenbad.de/' },
  therme: { address: 'Zur Therme 2, 78464 Konstanz', tel: '+49 7531 803 2700', email: 'kontakt@konstanzer-baeder.de', site: 'https://www.therme-konstanz.de/' },
} as const;

const special: Record<string, readonly [number, number]> = { '2026-12-14': [9, 17], '2026-12-24': [9, 14], '2026-12-25': [0, 0], '2026-12-26': [10, 18], '2026-12-31': [9, 14], '2027-01-01': [10, 18] };
const thermeSpecial = ['2026-12-14', '2026-12-24', '2026-12-31', '2027-01-01'];

export function holiday(day: string) {
  const y = Number(day.slice(0, 4)), a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), easter = plus(y + '-03-01', 21 + h + l - 7 * m);
  return ['01-01', '01-06', '05-01', '10-03', '11-01', '12-25', '12-26'].includes(day.slice(5)) || [-2, 1, 39, 50, 60].some((n) => plus(easter, n) === day);
}

/** Opening and closing minute, and whether the weekend price applies. */
export function hours(pool: Pool, day: string, sauna = false): { open: number; close: number; weekend: boolean } {
  const wd = new Date(day + 'T12:00Z').getUTCDay(), weekend = holiday(day) || wd === 0 || wd === 6;
  const r = (open: number, close: number) => ({ open, close, weekend });
  if (pool === 'schwaketenbad') {
    const [a, b] = special[day] ?? (holiday(day) || !wd ? [9, 20] : [wd >= 2 && wd <= 4 ? 7 : 9, 21]);
    return r(a * 60, b * 60);
  }
  const from = sauna ? 600 : 540;
  if (day === '2026-12-14') return r(from, 1020);
  if (day === '2026-12-24' || day === '2026-12-31') return r(from, 840);
  if (day === '2027-01-01') return r(720, 1320);
  if (!sauna && day >= '2027-01-11' && day <= '2027-01-17') return r(540, day === '2027-01-13' ? 1290 : 1140);
  return r(from, 1320);
}

export function isSpecial(pool: Pool, day: string, sauna = false) {
  if (pool === 'schwaketenbad') return Object.hasOwn(special, day) || (holiday(day) && new Date(day + 'T12:00Z').getUTCDay() !== 0);
  return thermeSpecial.includes(day) || (!sauna && day >= '2027-01-11' && day <= '2027-01-17');
}

/** Published guide price in euros, or null when the ticket is not sold for this day. */
export function price({ pool, day, term, adults, reduced, family = false, sauna = false }: Visit): number | null {
  if (adults + reduced < 1) return null;
  const weekend = hours(pool, day).weekend;
  if (pool === 'therme') {
    if (sauna) return term === 0 ? null : (adults + reduced) * ([0, 27.5, 36][term]! + (weekend ? 3 : 0));
    if (weekend && term === 0) return null;
    const [full, less] = ([[13.5, 11.5], [16.5, 14], [19.5, 16]] as const)[term].map((v) => v + (weekend ? 2.5 : 0)) as [number, number];
    return adults * full + reduced * less;
  }
  if (family && familyFits(adults, reduced, term)) {
    const n = (adults - 1) * 2 + Math.min(reduced, 2) - 1;
    return [[13.2, 19.2, 20.4, 26.4], [16.4, 24, 25.2, 32.8]][term - 1]![n]! + (weekend ? adults + Math.min(reduced, 2) : 0);
  }
  const add = weekend ? 1 : 0;
  return adults * ([6.5, 9, 11][term]! + add) + reduced * ([5, 7.5, 9.5][term]! + add);
}
export const familyFits = (adults: number, reduced: number, term: Term) => adults >= 1 && adults <= 2 && reduced >= 1 && term > 0;

export const LAST_ENTRY = 60; // minutes before closing
export const LEAVE_BY = 20;
export const arrivals = (h: { open: number; close: number }) => ({ first: h.open, last: Math.max(h.open, h.close - LAST_ENTRY) });
export function leave(h: { open: number; close: number }, arrive: number, term: Term) {
  const end = h.close - LEAVE_BY;
  return term === 2 ? end : Math.min(end, arrive + (term === 0 ? 90 : 180));
}

/** Evening ticket at the thermal baths: Sunday to Thursday from 18:00. */
export function evening(day: string, sauna: boolean) {
  const wd = new Date(day + 'T12:00Z').getUTCDay();
  if (wd > 4) return null;
  const weekend = hours('therme', day).weekend;
  return sauna ? (weekend ? 30.5 : 27.5) : weekend ? 19 : 16.5;
}

export const courses = ([
  [1, ['Babyschwimmkurs', 'Baby swimming', 'Плавание с малышом'], 100, 'baby-kleinkinderkurs-mit-eltern-teil', '0115-1600 0116-1000 0423-1600 0424-1000'],
  [1, ['Wassergewöhnung', 'Water confidence', 'Знакомство с водой'], 100, 'wassergew%C3%B6hnung-mit-eltern-teil', '0115-1700 0116-1100 0423-1700 0424-1100'],
  [1, ['Schwimmen ab 5', 'Swimming from age 5', 'Плавание с 5 лет'], 100, 'anf%C3%A4ngerschwimmkurs-schwaketenbad', '0112-1430 0112-1530 0112-1630 0302-1430 0302-1530 0302-1630 0420-1430 0420-1530 0420-1630 0615-1430 0615-1530 0615-1630'],
  [2, ['Anfängerkurs', 'Beginner swimming', 'Плавание с нуля'], 100, 'anf%C3%A4ngerkurs-erwachsene', '0115-1800 0116-0900 0423-1800 0424-0900'],
  [2, ['Kraultechnik', 'Front crawl', 'Кроль'], 100, 'aufbauschwimmkurs-f%C3%BCr-erwachsene', '0115-1900 0116-1200 0423-1900 0424-1200'],
  [3, ['Aqua-Fitness', 'Aqua fitness', 'Аква-фитнес'], 90, 'aqua-fitness-5-std', '0112-1000 0112-1730 0114-1730 0115-1000 0420-1000 0420-1730 0422-1730'],
  [3, ['Aqua-Jogging', 'Aqua jogging', 'Аква-джоггинг'], 90, 'aqua-jogging-5-std', '0111-1830 0111-1930 0113-1830 0113-1930 0419-1830 0419-1930 0421-1830 0421-1930'],
  [3, ['Aqua-Cycling', 'Aqua cycling', 'Аква-сайклинг'], 100, 'aqua-cycling-5-std', '0111-0900 0112-1830 0112-1930 0114-1830 0419-0900 0420-1830 0420-1930 0422-1830'],
  [3, ['Aqua-Mix', 'Aqua mix', 'Аква-микс'], 100, 'aqua-mix', '0114-1930 0422-1930'],
] as const).map(([group, name, fee, path, slots]) => ({
  group, name, fee, id: path, url: 'https://shop.konstanzer-baeder.de/de/' + path,
  slots: slots.split(' ').map((s) => ({ key: s, day: `2027-${s.slice(0, 2)}-${s.slice(2, 4)}`, time: `${s.slice(5, 7)}:${s.slice(7)}` })),
}));
