'use strict';

// BäderGuide v81 demo. All amounts are in cents. Reduced fares apply
// only to eligible guests. Rheinstrandbad always uses an online day pass.
const Fares = (() => {
  const tariffs = {
    home:   { short: [900, 750],   day: [1100, 950],  surcharge: 100 },
    therme: { short: [1650, 1400], day: [1950, 1600], surcharge: 250 },
    rhein:  { short: [400, 310],   day: [400, 310],   surcharge: 0 },
  };
  // Rows for one and two parents, columns for one and two or more children.
  const familyRates = {
    short: [[1320, 1920], [2040, 2640]],
    day:   [[1640, 2400], [2520, 3280]]
  };

  function canUseFamily({ adults, reduced }) {
    return (adults === 1 || adults === 2) && reduced > 0;
  }

  function quote(venue, group) {
    const { adults, reduced, weekend, duration, family } = group;
    const tariff = tariffs[venue];
    const fee = weekend ? tariff.surcharge : 0;
    const [regular, discounted] = tariff[duration];
    const base = (regular + fee) * adults + (discounted + fee) * reduced;
    if (venue !== 'home' || !family || !canUseFamily(group)) {
      return { total: base, saving: 0 };
    }
    const children = Math.min(reduced, 2);
    const total = familyRates[duration][adults - 1][children - 1] + fee * (adults + children);
    return { total, saving: base - total };
  }
  return { quote, canUseFamily };
})();

if (typeof module !== 'undefined') module.exports = Fares;
