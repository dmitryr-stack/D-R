import { getLocales } from 'expo-localization';
import { oneOf, useStored } from './store';

export const langs = ['de', 'en', 'ru'] as const;
export type Lang = (typeof langs)[number];
export type Text3 = readonly [de: string, en: string, ru: string];
export type T = (de: string, en: string, ru: string) => string;

const device = getLocales()[0]?.languageCode as Lang | undefined;
const initial: Lang = device && langs.includes(device) ? device : 'de';

export const pick = (lang: Lang, x: Text3) => x[langs.indexOf(lang)] ?? x[0];

export function useLang() {
  const [lang, setLang] = useStored<Lang>('lang', initial, oneOf(...langs));
  const t: T = (de, en, ru) => (lang === 'de' ? de : lang === 'en' ? en : ru);
  const locale = lang === 'de' ? 'de-DE' : lang === 'en' ? 'en-GB' : 'ru-RU';
  return { lang, setLang, t, locale };
}
