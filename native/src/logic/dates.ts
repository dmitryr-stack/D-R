export const plus = (day: string, n: number) => new Date(Date.parse(day + 'T12:00:00Z') + 86_400_000 * n).toISOString().slice(0, 10);
export const weekday = (day: string) => (new Date(day + 'T12:00:00Z').getUTCDay() + 6) % 7; // Monday = 0
export const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const monday = (day: string) => plus(day, -weekday(day));

export function berlin(now = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(now).map((x) => [x.type, x.value]),
  );
  return { date: `${p.year}-${p.month}-${p.day}`, minute: Number(p.hour) * 60 + Number(p.minute) };
}

const at = (day: string) => new Date(day + 'T12:00:00Z');
export const fmtDay = (day: string, locale: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...o }).format(at(day));
export const short = (day: string, locale: string) => fmtDay(day, locale, { weekday: 'short' }).replace('.', '');
export const long = (day: string, locale: string) => fmtDay(day, locale, { weekday: 'long', day: 'numeric', month: 'long' });
export const euro = (n: number, locale: string, whole = false) =>
  new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR', minimumFractionDigits: whole && Number.isInteger(n) ? 0 : 2 }).format(n);
