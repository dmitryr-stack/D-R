const test = require('node:test');
const assert = require('node:assert/strict');
const { quote, canUseFamily } = require('../dist/fares.js');
const group = { adults: 2, reduced: 2, duration: 'short', weekend: false, family: true };
const calc = (key, changes) => quote(key, {...group, ...changes});

test('Schwaketenbad family tickets, extra children and surcharges', () => {
  assert.deepEqual(calc('home'), { total: 2640, saving: 660 });
  assert.equal(calc('home', { reduced: 4, weekend: true }).total, 3040);
  assert.equal(calc('home', { duration: 'day' }).total, 3280);
  assert.equal(calc('home', { adults: 1, reduced: 1, duration: 'day', weekend: true }).total, 1840);
  assert.equal(calc('home', { family: false }).total, 3300);
  assert.equal(calc('home', { adults: 3 }).total, 4200);
  assert.equal(calc('home', { adults: 0, reduced: 1 }).total, 750);
});
test('Therme, online day tickets', () => {
  assert.equal(calc('therme', { reduced: 3 }).total, 7500);
  assert.equal(calc('therme', { reduced: 3, duration: 'day' }).total, 8700);
  assert.equal(calc('therme', { duration: 'day', weekend: true }).total, 8100);
  assert.equal(calc('rhein', { weekend: true }).total, 1420);
});
test('All valid groups return nonnegative cents and only eligible families save', () => {
  for (let adults=0; adults<=8; adults++) for (let reduced=0; reduced<=8; reduced++) {
    if (!adults && !reduced) continue;
    for (const weekend of [true,false]) for (const duration of ['short','day']) {
      const options = {adults,reduced,weekend,duration,family:true};
      for (const key of ['home','therme','rhein']) {
        const {total,saving} = quote(key,options);
        assert.ok(Number.isInteger(total) && total >= 0);
        assert.equal(saving > 0, key === 'home' && canUseFamily(options));
        assert.equal(total + saving, calc(key,{...options,family:false}).total);
      }
    }
  }
});
