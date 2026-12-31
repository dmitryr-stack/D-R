// Dance4You: the week as a poster. One evening at a time, class names as large as they fit.
import { useState } from 'react';
import { Platform, ScrollView, Share, View } from 'react-native';
import * as Calendar from 'expo-calendar/legacy';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { About, Choice, Contact, Tap, Txt, type Skin } from '@/core/ui';
import { Home, go } from '@/core/home';
import { Field } from '@/core/field';
import { useLang, type Lang, type T } from '@/core/i18n';
import { isInt, isStrings, oneOf, useStored } from '@/core/store';
import { success } from '@/core/haptics';
import { useNow } from '@/core/time';
import { mix, shade, tint, wada } from '@/core/wada';
import { fmtDay, long } from '@/logic/dates';
import { contact, courses, instants, nextCourse, nextDate, onPause, pause, tariffs, type Audience, type Course } from '@/logic/dance';

const { redViolet: VIOLET, rosolancPurple: ROSE, orangeYellow: AMBER } = wada.dance;
export const C = { violet: VIOLET, rose: ROSE, amber: AMBER, deep: shade(VIOLET, 0.45), ink: shade(VIOLET, 0.6), mist: tint(VIOLET, 0.88), paper: tint(VIOLET, 0.96), white: '#ffffff' };
export const F = { text: 'Golos', bold: 'GolosBold', big: 'Sofia' };
export const skin: Skin = { ink: C.ink, on: C.violet, onInk: C.white, off: C.mist, font: F.text, bold: F.bold, radius: 999 };
const night: Skin = { ...skin, ink: C.white, on: C.amber, onInk: C.ink, off: 'rgba(255,255,255,.14)' };

export const useSaved = () => {
  const [ids, set] = useStored<string[]>('dance.saved', [], (v) => isStrings(v) && (v as string[]).every((id) => courses.some((c) => c.id === id)));
  return { ids, toggle: (id: string) => { set(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]); success(); } };
};
const age = (c: Course, lang: Lang) => (lang === 'de' ? c.age : c.age.replace('ab ', lang === 'en' ? 'from ' : 'от ').replace(/Jahren?/, lang === 'en' ? 'years' : 'лет'));
const audience = (t: T): Record<Audience, string> => ({ kids: t('Kinder', 'Kids', 'Дети'), teens: 'Teens', open: t('Offen', 'Open', 'Общие') });

export function Week() {
  const { t, lang, locale } = useLang();
  const now = useNow(), safe = useSafeAreaInsets(), saved = useSaved(), next = nextCourse(now);
  const [day, setDay] = useStored('dance.day', next?.course.day ?? 1, isInt(1, 5));
  const [who, setWho] = useStored<Audience | 'all'>('dance.who', 'all', oneOf('all', 'kids', 'teens', 'open'));
  const [openId, setOpen] = useState<string | null>(null);
  const names = [1, 2, 3, 4, 5].map((d) => fmtDay(`2027-01-${10 + d}`, locale, { weekday: 'long' })).map((n) => n[0]!.toUpperCase() + n.slice(1));
  const list = courses.filter((c) => c.day === day && (who === 'all' || c.audience === who));
  const tone = (i: number) => mix(VIOLET, ROSE, i / 7);
  return (
    <ScrollView style={{ backgroundColor: C.deep }} contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingBottom: 130, flexGrow: 1 }}>
      <Home color={C.white} />
      <Field colors={[mix(VIOLET, ROSE, 0.55), VIOLET, C.deep]} style={{ paddingTop: safe.top + 14, paddingBottom: 14 }}>
        <View style={{ paddingHorizontal: 18 }}>
          <Txt font={F.text} size={17} color={C.white}>Dance4You Konstanz</Txt>
          <Txt accessibilityRole="header" font={F.big} size={78} lh={0.98} color={C.white} style={{ letterSpacing: -1 }}>{names[day - 1]}</Txt>
          <Txt font={F.bold} size={17} color={C.amber}>{onPause(now.date) ? t(`Pause, weiter am ${long(pause.back, locale)}`, `Break until ${long(pause.back, locale)}`, `Перерыв, снова с: ${long(pause.back, locale)}`)
            : next ? t(`Als Nächstes: ${next.course.name}, ${next.course.hour}:00`, `Up next: ${next.course.name}, ${next.course.hour}:00`, `Дальше: ${next.course.name}, ${next.course.hour}:00`) : ''}</Txt>
        </View>
        <View accessibilityRole="radiogroup" accessibilityLabel={t('Tag', 'Day', 'День')} style={{ flexDirection: 'row', paddingHorizontal: 12, paddingTop: 12, gap: 6 }}>
          {names.map((n, i) => {
            const on = i + 1 === day, k = courses.filter((c) => c.day === i + 1);
            return (
              <Tap key={n} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${n}, ${t(`${k.length} Kurse`, `${k.length} classes`, `занятий: ${k.length}`)}`} onPress={() => { setDay(i + 1); setOpen(null); }}
                style={{ flex: 1, height: 82, borderRadius: 18, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 8, gap: 6, backgroundColor: on ? 'rgba(255,255,255,.18)' : 'transparent' }}>
                <View style={{ gap: 3, alignItems: 'center' }}>{k.map((c) => <View key={c.id} style={{ width: 26, height: 3.5, borderRadius: 2, backgroundColor: saved.ids.includes(c.id) ? C.amber : on ? C.white : 'rgba(255,255,255,.45)' }} />)}</View>
                <Txt font={F.bold} size={16} color={C.white}>{fmtDay(`2027-01-${11 + i}`, locale, { weekday: 'short' }).replace('.', '')}</Txt>
              </Tap>
            );
          })}
        </View>
        <View style={{ paddingHorizontal: 18, paddingTop: 12 }}><Choice skin={night} label={t('Für wen', 'For whom', 'Для кого')} value={who} onChange={(v) => { setWho(v); setOpen(null); }} options={[{ value: 'all', title: t('Alle', 'All', 'Всё') }, ...(['kids', 'teens', 'open'] as const).map((v) => ({ value: v, title: audience(t)[v] }))]} /></View>
      </Field>
      {list.map((c) => {
        const on = openId === c.id, keep = saved.ids.includes(c.id), bg = tone(c.hour - 15), date = nextDate(c, now);
        return (
          <LinearGradient key={c.id} colors={[bg, mix(bg, C.deep, 0.35)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
            <Tap dim={0.85} accessibilityState={{ expanded: on }} accessibilityLabel={`${c.hour}:00, ${c.name}, ${c.teacher}${c.age ? ', ' + age(c, lang) : ''}`} onPress={() => setOpen(on ? null : c.id)} style={{ paddingHorizontal: 18, paddingVertical: 12 }}>
              <View style={{ flexDirection: 'row', gap: 14 }}>
                <Txt font={F.big} size={40} lh={1.05} color={C.amber} style={{ width: 44 }}>{c.hour}</Txt>
                <View style={{ flex: 1 }}>
                  <Txt font={F.big} size={40} lh={1.05} color={C.white}>{c.name}</Txt>
                  <Txt font={F.text} size={16} color={C.white}>{c.teacher}{c.age ? `, ${age(c, lang)}` : ''}</Txt>
                </View>
                {keep ? <View accessible={false} style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: C.amber, marginTop: 16 }} /> : null}
              </View>
            </Tap>
            {on ? (
              <View style={{ paddingLeft: 76, paddingRight: 18, paddingBottom: 18, gap: 10 }}>
                {date ? <Txt font={F.bold} size={17} color={C.white}>{t('Nächster Termin', 'Next class', 'Ближайшее занятие')}: {long(date, locale)}, {c.hour}:00–{c.hour + 1}:00</Txt> : null}
                <Tap accessibilityState={{ selected: keep }} onPress={() => saved.toggle(c.id)} style={{ minHeight: 54, borderRadius: 27, alignItems: 'center', backgroundColor: C.amber }}><Txt font={F.bold} size={18} color={C.ink}>{keep ? t('Vorgemerkt, wieder entfernen', 'Saved, tap to remove', 'Отмечено, убрать') : t('Vormerken', 'Save class', 'Отметить')}</Txt></Tap>
                {date && Platform.OS !== 'web' ? <Tap onPress={() => { const { start, end } = instants(c, date); void Calendar.createEventInCalendarAsync({ title: `Dance4You: ${c.name}`, startDate: start, endDate: end, timeZone: 'Europe/Berlin', location: contact.address }).catch(() => {}); }} style={{ minHeight: 54, borderRadius: 27, alignItems: 'center', backgroundColor: 'rgba(255,255,255,.18)' }}><Txt font={F.bold} size={18} color={C.white}>{t('In den Kalender', 'Add to calendar', 'В календарь')}</Txt></Tap> : null}
              </View>
            ) : null}
          </LinearGradient>
        );
      })}
      {list.length ? null : <Txt font={F.text} size={18} color={C.white} style={{ padding: 18 }}>{t('An diesem Tag gibt es dafür keinen Kurs. Wähl einen anderen Tag.', 'No such class on this day. Pick another day.', 'В этот день таких занятий нет. Выбери другой день.')}</Txt>}
    </ScrollView>
  );
}

export function Saved() {
  const { t, locale } = useLang();
  const now = useNow(), safe = useSafeAreaInsets(), saved = useSaved();
  const list = saved.ids.map((id) => courses.find((c) => c.id === id)!).map((c) => ({ c, date: nextDate(c, now) })).sort((a, b) => (a.date ?? '9').localeCompare(b.date ?? '9') || a.c.hour - b.c.hour);
  const best = saved.ids.length * tariffs.weekly60 > tariffs.all;
  const text = [t('Hallo Dance4You, ich möchte gern zur Probe kommen:', 'Hello Dance4You, I would like a trial class:', 'Здравствуйте, Dance4You! Хочу на пробное занятие:'), ...list.map(({ c, date }) => `${c.name}, ${date ? long(date, locale) + ', ' : ''}${c.hour}:00`)].join('\n');
  return (
    <ScrollView style={{ backgroundColor: C.paper }} contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingBottom: 130 }}>
      <Home color={C.white} />
      <Field colors={[mix(VIOLET, ROSE, 0.75), mix(VIOLET, ROSE, 0.3), VIOLET]} style={{ paddingTop: safe.top + 40, paddingHorizontal: 18, paddingBottom: 26 }}>
        <Txt accessibilityRole="header" font={F.big} size={64} lh={1} color={C.white}>{list.length ? t(`${list.length} vorgemerkt`, `${list.length} saved`, `Отмечено: ${list.length}`) : t('Noch nichts vorgemerkt', 'Nothing saved yet', 'Пока ничего')}</Txt>
        {list.length ? <Txt font={F.bold} size={18} color={C.white}>{best ? t(`Alle Kurse für ${tariffs.all} € statt ${list.length} × ${tariffs.weekly60} €`, `All classes for ${tariffs.all} € instead of ${list.length} × ${tariffs.weekly60} €`, `Все занятия за ${tariffs.all} € вместо ${list.length} × ${tariffs.weekly60} €`) : t(`${list.length} × ${tariffs.weekly60} € = ${list.length * tariffs.weekly60} € im Monat`, `${list.length} × ${tariffs.weekly60} € = ${list.length * tariffs.weekly60} € a month`, `${list.length} × ${tariffs.weekly60} € = ${list.length * tariffs.weekly60} € в месяц`)}</Txt> : null}
      </Field>
      <View style={{ padding: 18, gap: 14 }}>
        {list.map(({ c, date }) => (
          <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: C.mist, paddingBottom: 12 }}>
            <View style={{ flex: 1 }}><Txt font={F.big} size={36} lh={1.05} color={C.violet}>{c.name}</Txt><Txt font={F.text} size={17} color={C.ink}>{date ? `${long(date, locale)}, ` : ''}{c.hour}:00, {c.teacher}</Txt></View>
            <Tap accessibilityLabel={`${c.name}: ${t('entfernen', 'remove', 'убрать')}`} onPress={() => saved.toggle(c.id)} style={{ width: 48, alignItems: 'center' }}><Txt font={F.text} size={28} lh={1.1} color={C.violet}>×</Txt></Tap>
          </View>
        ))}
        {list.length ? <>
          <Tap onPress={() => void Share.share({ message: text }).catch(() => {})} style={{ minHeight: 58, borderRadius: 29, alignItems: 'center', backgroundColor: C.amber }}><Txt font={F.bold} size={18} color={C.ink}>{t('Probeanfrage teilen', 'Share trial request', 'Поделиться запросом')}</Txt></Tap>
          <Txt font={F.text} size={15} color={C.ink}>{t('Vormerken ist keine Anmeldung. Die Schule bestätigt deine Anfrage.', 'Saving is not a booking. The school confirms your request.', 'Отметка не запись. Школа подтверждает запрос.')}</Txt>
        </> : <Tap onPress={() => go('dance', '/')} style={{ minHeight: 58, borderRadius: 29, alignItems: 'center', backgroundColor: C.amber }}><Txt font={F.bold} size={18} color={C.ink}>{t('Kurse ansehen', 'See classes', 'Посмотреть занятия')}</Txt></Tap>}
      </View>
    </ScrollView>
  );
}

export function Studio() {
  const { t } = useLang();
  const rows: [string, string][] = [[t('Ein Kurs pro Woche, 60 Minuten', 'One class a week, 60 minutes', 'Одно занятие в неделю, 60 минут'), `${tariffs.weekly60} €`], [t('Show-Gruppe, 90 Minuten', 'Show group, 90 minutes', 'Шоу-группа, 90 минут'), `${tariffs.show90} €`], [t('Alle Kurse', 'All classes', 'Все занятия'), `${tariffs.all} €`], [t('Einzelstunde für Gäste', 'Single class for guests', 'Разовое занятие для гостей'), `${tariffs.guest} €`]];
  return (
    <ScrollView style={{ backgroundColor: C.paper }} contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingBottom: 130 }}>
      <Home color={C.white} />
      <View style={{ height: 340 }}>
        <Image source={require('#/dance/studio.webp')} contentFit="cover" accessibilityLabel={t('Tanzstudio', 'Dance studio', 'Танцевальная студия')} style={{ flex: 1 }} />
        <LinearGradient colors={[C.deep + '88', VIOLET + '33', C.deep]} locations={[0, 0.45, 1]} style={{ position: 'absolute', inset: 0 }} />
        <Txt accessibilityRole="header" font={F.big} size={64} lh={1} color={C.white} style={{ position: 'absolute', left: 18, bottom: 16 }}>{t('Das Studio', 'The studio', 'Студия')}</Txt>
      </View>
      <View style={{ padding: 18, gap: 20 }}>
        <View>{rows.map(([a, b]) => <View key={a} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: C.mist, minHeight: 64 }}><Txt font={F.text} size={18} color={C.ink} style={{ flex: 1 }}>{a}</Txt><Txt font={F.big} size={40} lh={1.05} color={C.violet}>{b}</Txt></View>)}</View>
        <Contact skin={{ ...skin, radius: 22 }} {...contact} />
        <About skin={skin} checked="22.12.2026" />
      </View>
    </ScrollView>
  );
}
