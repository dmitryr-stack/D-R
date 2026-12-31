// The native apps must show the same data as the web cases. These tests run the shipped web code next to the native logic.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as pools from '../src/logic/pools.ts';
import * as plan from '../src/logic/plan.ts';
import * as fresh from '../src/logic/fresh.ts';
import * as dance from '../src/logic/dance.ts';
import * as salon from '../src/logic/salon.ts';
import { sun } from '../src/logic/sun.ts';
import { plus, clock } from '../src/logic/dates.ts';

const dist = new URL('../../dist/', import.meta.url);
const read = (f) => readFileSync(new URL(f, dist), 'utf8');
const days = Array.from({ length: 400 }, (_, i) => plus('2026-12-10', i));

// Runs the pricing part of the web engine for one visit.
function webPool(isTherme) {
  const lines = read('pools/engine.js').split('\n');
  const from = lines.findIndex((l) => l.startsWith('const special=')), to = lines.findIndex((l) => l.startsWith('function planClock'));
  const p = lines.findIndex((l) => l.startsWith('function price(')), pEnd = lines.findIndex((l, i) => i > p && l.startsWith('function '));
  const src = lines.slice(from, to).filter((l) => !/document|localStorage/.test(l)).join('\n') + '\n' + lines.slice(p, pEnd).join('\n');
  const ctx = vm.createContext({ isTherme, t: (x) => x, plus, dateNow: () => '2026-12-31' });
  vm.runInContext('var day,adults,reduced,duration=1,family=false,tariff="bath";\n' + src + '\nvar run=(v)=>{({day,adults,reduced,family,tariff}=v);return price(v.term)};var H=(d,s)=>hours(d,s);var K=(d,s)=>scheduleKind(d,s)', ctx);
  return ctx;
}

test('pools: opening hours, special days and every price match the web engine', () => {
  let compared = 0;
  for (const pool of ['schwaketenbad', 'therme']) {
    const web = webPool(pool === 'therme');
    for (const day of days) {
      for (const sauna of pool === 'therme' ? [false, true] : [false]) {
        const h = pools.hours(pool, day, sauna);
        assert.deepEqual([h.open, h.close, h.weekend], [...web.H(day, sauna)], `${pool} ${day}`);
        assert.equal(pools.isSpecial(pool, day, sauna), web.K(day, sauna) !== 'regular', `${pool} ${day} special`);
        for (const term of [0, 1, 2]) for (const adults of [0, 1, 2, 3]) for (const reduced of [0, 1, 2, 3]) for (const family of pool === 'therme' ? [false] : [false, true]) {
          const a = pools.price({ pool, day, term, adults, reduced, family, sauna }), b = web.run({ day, term, adults, reduced, family, tariff: sauna ? 'sauna' : 'bath' });
          assert.ok(a === b || Math.abs(a - b) < 1e-9, `${pool} ${day} ${term} ${adults}/${reduced} ${family}: ${a} vs ${b}`);
          compared++;
        }
      }
    }
  }
  assert.ok(compared > 50_000, String(compared));
});

test('pools: a visit never ends after the pool has to be left', () => {
  for (const day of days) for (const term of [0, 1, 2]) {
    const h = pools.hours('schwaketenbad', day);
    if (h.close <= h.open) continue;
    const a = pools.arrivals(h);
    assert.ok(a.first <= a.last);
    assert.ok(pools.leave(h, a.last, term) <= h.close - 20 && pools.leave(h, a.last, term) > a.last);
  }
});

test('pools: course names, fees and dates match the web case', () => {
  const src = read('pools/engine.js');
  for (const c of pools.courses) {
    assert.ok(src.includes(`'${c.id}'`), c.id);
    assert.ok(src.includes(`${c.fee},'${c.id}','${c.slots.map((s) => s.key).join(' ')}'`), c.id);
  }
});

test('plan: the sample weeks match the web logic for all three areas', () => {
  const require = createRequire(import.meta.url);
  const web = require('../../dist/belegungsplan/logic.js');
  for (const day of days.slice(0, 60)) {
    for (const pool of ['demo', 'kurs']) {
      const a = plan.lessons(day, pool, {}).map((x) => [x.id, x.name, x.group, x.start, x.end, x.status, x.reason]);
      assert.deepEqual(a, web.lessons(day, {}, pool).map((x) => [x.id, x.name, x.className, x.start, x.end, x.status, x.reason]));
    }
    assert.deepEqual(plan.lessons(day, 'club', {}).map((x) => [x.id, x.start, x.end]), web.clubLessons(day, {}).map((x) => [x.id, x.start, x.end]));
  }
});

test('plan: a mark changes only its lesson, sums stay complete', () => {
  const rows = plan.week('2027-01-11', 'demo', { '2027-01-12:0': { status: 'cancelled', reason: 'Anreise / Wetter' } }).flatMap((d) => d.rows);
  const n = plan.tally(rows);
  assert.equal(n.planned + n.arrived + n.noshow + n.cancelled, 25);
  assert.equal(n.cancelled, 2);
  assert.equal(plan.validMarks({ a: { status: 'nonsense' } }), false);
  assert.equal(plan.isoWeek('2026-12-31'), 53);
  assert.equal(plan.isoWeek('2027-01-04'), 1);
});

test('fresh: every dish and price matches the web menu', () => {
  const web = JSON.parse(read('freshbites/fresh.js').match(/const menuItems=(\[\[.*?\]\])\.map/)[1]);
  assert.deepEqual(fresh.dishes.map((d) => [d.group, d.id, d.cents]), web.map((d) => [d[0], d[1], d[3]]));
  assert.equal(fresh.cents(fresh.start), 1290);
  assert.equal(fresh.cents(fresh.addOn(fresh.addOn(fresh.start, 'espresso', 1), 'espresso', 1)), 1790);
  const full = { ...fresh.start, extras: ['cucumber', 'chickpeas', 'carrot'] };
  assert.equal(fresh.toggleExtra(full, 'avocado').extras.length, 3);
  assert.equal(fresh.validBowl({ ...fresh.start, addOns: { unknown: 2 } }), false);
});

test('dance: timetable, pause and next dates match the web case', () => {
  const require = createRequire(import.meta.url);
  const web = require('../../dist/dance4you/dance-data.js');
  assert.equal(dance.courses.length, 27);
  assert.deepEqual(dance.courses.map((c) => ({ ...c })), web.courses.map((c) => ({ ...c })));
  for (const iso of ['2026-12-22T17:30:00Z', '2026-12-31T08:00:00Z', '2027-01-11T14:30:00Z', '2027-03-29T10:00:00Z', '2027-07-02T19:30:00Z']) {
    const now = new Date(iso), parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now).split(':').map(Number);
    for (const c of dance.courses) assert.equal(dance.nextDate(c, { date: web.berlinDay(now), minute: parts[0] * 60 + parts[1] }), web.nextRegular(c, now), c.id + iso);
  }
  const c = dance.courses[0];
  assert.equal(dance.instants(c, '2027-01-11').start.toISOString(), '2027-01-11T14:00:00.000Z');
  assert.equal(dance.instants(c, '2027-07-05').start.toISOString(), '2027-07-05T13:00:00.000Z');
});

test('salon: every price appears in the web price list', () => {
  const text = read('the-salon/app/index.html').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
  const eur = (c) => (c % 100 ? (c / 100).toFixed(2).replace('.', ',') : String(c / 100)) + ' €';
  for (const x of salon.items) for (const p of new Set([x.stylist, x.master])) if (p !== null) assert.ok(text.includes((x.from ? 'ab ' : '') + eur(p)), `${x.name[0]} ${eur(p)}`);
  assert.deepEqual(((r) => [r.cents, r.from, r.onRequest])(salon.total(['w-cut', 'balayage', 's-ext'], 'master')), [21600, true, 1]);
});

test('sun: Konstanz sunrise and sunset stay within four minutes of expected values', () => {
  // Reference: 21 June about 05:24 / 21:26, 21 December about 08:09 / 16:34 (local time).
  const near = (a, b) => assert.ok(Math.abs(a - b) <= 4, `${clock(a)} vs ${clock(b)}`);
  const june = sun('2027-06-21'), dec = sun('2026-12-21');
  near(june.rise, 5 * 60 + 24); near(june.set, 21 * 60 + 26); near(dec.rise, 8 * 60 + 9); near(dec.set, 16 * 60 + 34);
});
