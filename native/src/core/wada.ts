// Colours from "A Dictionary of Color Combinations" by Sanzo Wada. One numbered combination per app, no colour from outside it.
// How it is used: one hue carries the gradient (about 60 %), tints of it are the surfaces (30 %), one other colour is the accent (10 %).
export const wada = {
  schwaketenbad: { no: 151, vandarPoelsBlue: '#064f6e', yellowOrange: '#f99d1b', sulpherYellow: '#f5ecc2' },
  therme: { no: 166, deepSlateGreen: '#112f2c', grenadinePink: '#f48067', naplesYellow: '#fbe6a0' },
  plan: { no: 345, blueViolet: '#6450a1', veniceGreen: '#62c6bf', haysRusset: '#793327', nileBlue: '#bce4e5' },
  salon: { no: 273, pansyPurple: '#7d133a', hermosaPink: '#f9c1ce', sudanBrown: '#a36752', neutralGray: '#b6bfc1' },
  fresh: { no: 278, duskyGreen: '#004f46', cossackGreen: '#437742', creamYellow: '#fdbf68', oliveOcher: '#d6b43e' },
  dance: { no: 170, redViolet: '#59256a', rosolancPurple: '#b73f74', orangeYellow: '#fcb315' },
  portfolio: { no: 343, vandarPoelsBlue: '#064f6e', burntSienna: '#ae5224', ivoryBuff: '#ebd3a2', deepGrayishOlive: '#635a3a' },
} as const;

const part = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
/** Mixes two colours. k = 0 is the first, k = 1 the second. */
export const mix = (a: string, b: string, k: number) =>
  '#' + [1, 3, 5].map((i) => Math.round(part(a, i) * (1 - k) + part(b, i) * k).toString(16).padStart(2, '0')).join('');
export const tint = (hex: string, k: number) => mix(hex, '#ffffff', k);
export const shade = (hex: string, k: number) => mix(hex, '#000000', k);

const lum = (hex: string) => [1, 3, 5].map((i) => part(hex, i) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i]!, 0);
export const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number]; return (x + 0.05) / (y + 0.05); };
