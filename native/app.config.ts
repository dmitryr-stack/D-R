import type { ExpoConfig } from 'expo/config';

// One codebase: six case apps and the D | R portfolio that holds all of them. CASE picks the app: CASE=dance npx expo start
const cases = {
  schwaketenbad: { name: 'Schwaketenbad', color: '#064f6e' },
  therme: { name: 'Bodensee-Therme', color: '#112f2c' },
  plan: { name: 'Belegungsplan', color: '#6450a1' },
  salon: { name: 'The Salon', color: '#7d133a' },
  fresh: { name: 'Freshbites', color: '#004f46' },
  dance: { name: 'Dance4You', color: '#59256a' },
  portfolio: { name: 'D | R', color: '#064f6e' },
} as const;

type CaseId = keyof typeof cases;
const requested = process.env.CASE ?? 'schwaketenbad';
if (!(requested in cases)) throw new Error(`Unknown CASE "${requested}". Use: ${Object.keys(cases).join(', ')}`);
const id = requested as CaseId;
const { name, color } = cases[id];
const appId = `com.dryzhkov.dr.${id}`;

const config: ExpoConfig = {
  name,
  slug: `dr-${id}`,
  scheme: `dr-${id}`,
  version: '1.0.0',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  icon: `./assets/${id}/icon.png`,
  backgroundColor: color,
  ios: {
    bundleIdentifier: appId,
    supportsTablet: true,
    infoPlist: { ITSAppUsesNonExemptEncryption: false, CFBundleLocalizations: ['de', 'en', 'ru'] },
  },
  android: {
    package: appId,
    adaptiveIcon: { foregroundImage: `./assets/${id}/icon-foreground.png`, backgroundColor: color },
    blockedPermissions: ['android.permission.READ_CALENDAR', 'android.permission.WRITE_CALENDAR'],
  },
  web: { bundler: 'metro', output: 'single' },
  plugins: [
    ['expo-router', { root: `./src/routes/${id}` }],
    ['expo-splash-screen', { backgroundColor: color, image: `./assets/${id}/icon-foreground.png`, imageWidth: 180 }],
    'expo-font', 'expo-image', 'expo-localization', 'expo-sqlite', 'expo-status-bar',
  ],
  extra: { caseId: id },
};
export default config;
