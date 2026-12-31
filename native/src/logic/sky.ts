// The colours of the sky above the lake for every minute of the day, relative to sunrise and sunset.
import { mix, shade, tint, wada } from '../core/wada.ts';

const { deepSlateGreen: SLATE, grenadinePink: PINK, naplesYellow: NAPLES } = wada.therme;
export type Sky = [top: string, middle: string, horizon: string, lake: string];
export function skyAt(m: number, rise: number, set: number): Sky {
  // Every hour is mixed from the same three colours of the combination: slate green, pink and Naples yellow.
  const night: Sky = [shade(SLATE, 0.35), SLATE, tint(SLATE, 0.16), shade(SLATE, 0.45)];
  const noon: Sky = [tint(SLATE, 0.14), mix(tint(SLATE, 0.3), NAPLES, 0.14), mix(NAPLES, '#ffffff', 0.35), tint(SLATE, 0.14)];
  const keys: [number, Sky][] = [
    [rise - 70, night],
    [rise, [SLATE, mix(SLATE, PINK, 0.55), mix(PINK, NAPLES, 0.6), mix(SLATE, PINK, 0.22)]],
    [rise + 90, noon],
    [set - 110, noon],
    [set - 30, [tint(SLATE, 0.08), mix(SLATE, PINK, 0.6), mix(PINK, NAPLES, 0.7), mix(SLATE, PINK, 0.2)]],
    [set + 5, [SLATE, mix(SLATE, PINK, 0.68), mix(PINK, NAPLES, 0.35), mix(SLATE, PINK, 0.26)]],
    [set + 45, [shade(SLATE, 0.2), mix(SLATE, PINK, 0.2), mix(SLATE, PINK, 0.62), shade(SLATE, 0.15)]],
    [set + 90, night],
  ];
  const i = keys.findIndex(([k]) => m < k);
  if (i <= 0) return (i === 0 ? keys[0]! : keys.at(-1)!)[1];
  const [a, from] = keys[i - 1]!, [b, to] = keys[i]!;
  return from.map((x, j) => mix(x, to[j]!, (m - a) / (b - a))) as Sky;
}
