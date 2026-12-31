import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { contrast, mix, shade, tint, wada } from '../src/core/wada.ts';
import { looks } from '../src/core/looks.ts';
import { skyAt } from '../src/logic/sky.ts';
import { sun } from '../src/logic/sun.ts';

const book = JSON.parse(readFileSync(new URL('../node_modules/dictionary-of-colour-combinations/colors.json', import.meta.url), 'utf8'));
test('every palette is one real combination from the dictionary', () => {
  for (const [id, { no, ...colours }] of Object.entries(wada)) {
    const real = book.filter((c) => c.combinations.includes(no)).map((c) => c.hex.toLowerCase()).sort();
    assert.deepEqual(Object.values(colours).sort(), real, `${id}: combination ${no}`);
  }
});
test('white text stays readable on the sky at every minute, summer and winter', () => {
  for (const day of ['2026-06-21', '2026-12-21', '2027-03-20']) {
    const { rise, set } = sun(day);
    for (let m = 540; m <= 1320; m += 5) {
      const [top, middle] = skyAt(m, rise, set);
      // The text covers the upper half of the gradient; the middle colour sits at 60 %.
      for (const k of [0, 0.4, 0.8]) assert.ok(contrast('#ffffff', mix(top, middle, k)) >= 4.5, `${day} ${m} ${k}: ${contrast('#ffffff', mix(top, middle, k)).toFixed(2)}`);
    }
  }
});
test('text colours reach 4.5:1 on the lightest part of every header', () => {
  const { schwaketenbad: s, plan: p, salon: a, fresh: f, dance: d } = wada;
  for (const [ink, ground] of [['#ffffff', tint(s.vandarPoelsBlue, 0.14)], [s.sulpherYellow, tint(s.vandarPoelsBlue, 0.14)], [shade(s.vandarPoelsBlue, 0.22), s.yellowOrange],
    ['#ffffff', tint(p.blueViolet, 0.08)], [shade(p.blueViolet, 0.68), p.veniceGreen], ['#ffffff', p.haysRusset], ['#ffffff', tint(a.pansyPurple, 0.08)], [a.hermosaPink, tint(a.pansyPurple, 0.08)],
    ['#ffffff', tint(f.duskyGreen, 0.07)], [f.creamYellow, tint(f.duskyGreen, 0.07)], ['#ffffff', f.cossackGreen], ['#ffffff', mix(d.redViolet, d.rosolancPurple, 0.86)], [shade(d.redViolet, 0.6), d.orangeYellow]])
    assert.ok(contrast(ink, ground) >= 4.5, `${ink} on ${ground}: ${contrast(ink, ground).toFixed(2)}`);
});
test('posters and cards: title, white text and button stay readable from the first to the last colour', () => {
  for (const [id, x] of Object.entries(looks)) {
    for (const ground of x.ground) for (const ink of ['#ffffff', x.title, x.label]) assert.ok(contrast(ink, ground) >= 4.5, `${id} ${ink} on ${ground}: ${contrast(ink, ground).toFixed(2)}`);
    assert.ok(contrast(x.on, x.key) >= 4.5, `${id} button: ${contrast(x.on, x.key).toFixed(2)}`);
  }
});
