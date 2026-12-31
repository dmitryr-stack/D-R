// How each case looks on its poster and card. The website uses the same values in dist/assets/universal.css.
import { mix, shade, tint, wada } from './wada.ts';

/** `label` colours the small headings, `key` the button, `stage` the shelf behind the phone. */
type Look = { ground: [string, string]; title: string; label: string; key: string; on: string; stage: [string, string] };
const { schwaketenbad: s, therme: e, plan: p, salon: a, fresh: f, dance: d } = wada;
export const looks: Record<'plan' | 'schwaketenbad' | 'therme' | 'salon' | 'fresh' | 'dance', Look> = {
  plan: { ground: [tint(p.blueViolet, 0.08), shade(p.blueViolet, 0.37)], title: '#ffffff', label: tint(p.nileBlue, 0.8), key: p.veniceGreen, on: shade(p.blueViolet, 0.72), stage: [tint(p.nileBlue, 0.5), p.nileBlue] },
  schwaketenbad: { ground: [tint(s.vandarPoelsBlue, 0.1), shade(s.vandarPoelsBlue, 0.28)], title: s.sulpherYellow, label: s.sulpherYellow, key: s.yellowOrange, on: shade(s.vandarPoelsBlue, 0.45), stage: [tint(s.sulpherYellow, 0.5), s.sulpherYellow] },
  therme: { ground: [e.deepSlateGreen, tint(e.deepSlateGreen, 0.18)], title: e.naplesYellow, label: e.naplesYellow, key: e.grenadinePink, on: shade(e.deepSlateGreen, 0.3), stage: [e.naplesYellow, e.grenadinePink] },
  salon: { ground: [tint(a.pansyPurple, 0.08), shade(a.pansyPurple, 0.42)], title: a.hermosaPink, label: a.hermosaPink, key: a.hermosaPink, on: shade(a.pansyPurple, 0.42), stage: [tint(a.hermosaPink, 0.6), a.hermosaPink] },
  fresh: { ground: [tint(f.duskyGreen, 0.07), shade(f.duskyGreen, 0.4)], title: f.creamYellow, label: f.creamYellow, key: f.creamYellow, on: shade(f.duskyGreen, 0.4), stage: [tint(f.creamYellow, 0.75), tint(f.creamYellow, 0.35)] },
  dance: { ground: [d.redViolet, mix(d.redViolet, d.rosolancPurple, 0.42)], title: d.orangeYellow, label: d.orangeYellow, key: d.orangeYellow, on: shade(d.redViolet, 0.6), stage: [tint(d.rosolancPurple, 0.65), d.rosolancPurple] },
};
