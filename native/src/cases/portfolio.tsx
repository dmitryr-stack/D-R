// D | R: a poster wall that holds the six apps, and a live view of what each of them says right now.
import { useRef, useState } from 'react';
import { Animated, ScrollView, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Line } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Choice, Tap, Txt, open, type Skin } from '@/core/ui';
import { langs, useLang, type Lang, type T } from '@/core/i18n';
import { isRecord, useStored } from '@/core/store';
import { useNow } from '@/core/time';
import { looks } from '@/core/looks';
import { wada } from '@/core/wada';
import { clock, euro, plus, short, weekday } from '@/logic/dates';
import { hours } from '@/logic/pools';
import { sun } from '@/logic/sun';
import { lessons, tally, upNext, validMarks, type Marks } from '@/logic/plan';
import { items } from '@/logic/salon';
import { nextCourse } from '@/logic/dance';
import { cents, validBowl, start, type Bowl } from '@/logic/fresh';
import { openNow } from './fresh';
import { useNote } from './salon';

export const C = { night: '#00152c', navy: '#142a4a', slate: '#8c9ab3', cream: '#fdebd3', copper: '#f0b48c', white: '#ffffff' };
export const F = { text: 'Golos', bold: 'GolosBold', logo: 'Tinos', italic: 'TinosItalic' };
export const skin: Skin = { ink: C.white, on: C.cream, onInk: C.night, off: 'rgba(255,255,255,.14)', font: F.text, bold: F.bold, radius: 16 };

export const ids = ['plan', 'schwaketenbad', 'therme', 'salon', 'fresh', 'dance'] as const;
export type Id = (typeof ids)[number];
const shots: Record<Lang, Record<Id, number>> = {
  de: { plan: require('#/portfolio/plan-de.webp'), schwaketenbad: require('#/portfolio/schwaketenbad-de.webp'), therme: require('#/portfolio/therme-de.webp'), salon: require('#/portfolio/salon-de.webp'), fresh: require('#/portfolio/fresh-de.webp'), dance: require('#/portfolio/dance-de.webp') },
  en: { plan: require('#/portfolio/plan-en.webp'), schwaketenbad: require('#/portfolio/schwaketenbad-en.webp'), therme: require('#/portfolio/therme-en.webp'), salon: require('#/portfolio/salon-en.webp'), fresh: require('#/portfolio/fresh-en.webp'), dance: require('#/portfolio/dance-en.webp') },
  ru: { plan: require('#/portfolio/plan-ru.webp'), schwaketenbad: require('#/portfolio/schwaketenbad-ru.webp'), therme: require('#/portfolio/therme-ru.webp'), salon: require('#/portfolio/salon-ru.webp'), fresh: require('#/portfolio/fresh-ru.webp'), dance: require('#/portfolio/dance-ru.webp') },
};

type Info = { name: string; font: string; size: number; line: string; idea: string; model: [string, string]; limits: string; swatches: string[]; no: number };
const colours = (x: Record<string, string | number>) => Object.values(x).filter((v): v is string => typeof v === 'string');
export const cases = (t: T): Record<Id, Info> => {
  const concept = t('Unabhängiges Designkonzept, keine offizielle App. Angaben stammen aus veröffentlichten Quellen und werden nicht automatisch aktualisiert.', 'Independent design concept, not an official app. Details come from published sources and do not update by themselves.', 'Независимый дизайн-концепт, не официальное приложение. Данные взяты из открытых источников и сами не обновляются.');
  return {
    plan: { name: 'Belegungsplan', font: 'GolosBlack', size: 44, line: t('Ein Wisch. Erfasst.', 'One swipe. Recorded.', 'Один свайп. Готово.'), idea: t('Die Anzeigetafel für den Beckenrand. Jede Stunde ist eine Zeile, jede Entscheidung ein Wisch: war da oder fehlt.', 'A departure board for the poolside. Every lesson is a line, every decision a swipe: attended or no-show.', 'Табло у бортика. Каждый урок одна строка, каждое решение один свайп: были или не пришли.'), model: ['Flighty', 'https://developer.apple.com/news/?id=970ncww4'], limits: t('Eigenes Projekt mit Beispieldaten. Einträge bleiben auf diesem Gerät.', 'Own project with sample data. Entries stay on this device.', 'Собственный проект с учебными данными. Записи остаются на устройстве.'), swatches: colours(wada.plan), no: wada.plan.no },
    schwaketenbad: { name: 'Schwaketenbad', font: 'FiraBlack', size: 58, line: t('Zieh deine Bahn.', 'Pull your lane.', 'Выбери дорожку.'), idea: t('Die Schwimmbahn ist die Zeitachse. Wer am Block zieht, sieht Zeit und Preis zugleich.', 'The swimming lane is the timeline. Pull the block and see time and price together.', 'Дорожка стала шкалой времени. Потяни блок и увидишь время и цену сразу.'), model: ['Flighty', 'https://developer.apple.com/news/?id=970ncww4'], limits: concept, swatches: colours(wada.schwaketenbad), no: wada.schwaketenbad.no },
    therme: { name: 'Bodensee-Therme', font: 'JostMedium', size: 46, line: t('Bade in den Abend.', 'Bathe into dusk.', 'Встреть закат в воде.'), idea: t('Zieh die Sonne auf deine Ankunft. Der Himmel zeigt das berechnete Licht dieser Stunde über dem See.', 'Pull the sun to your arrival. The sky shows the calculated light of that hour above the lake.', 'Поставь солнце на время прихода. Небо покажет рассчитанный свет этого часа над озером.'), model: ['Tide Guide', 'https://www.apple.com/newsroom/2026/06/apple-reveals-winners-of-the-2026-apple-design-awards/'], limits: concept, swatches: colours(wada.therme), no: wada.therme.no },
    salon: { name: 'The Salon', font: 'Oranienbaum', size: 56, line: t('Erst der Preis. Dann der Schnitt.', 'Price first. Then the cut.', 'Сначала цена. Потом стрижка.'), idea: t('Die Preisliste ist die App. Antippen, zusammenrechnen, als fertige Nachricht teilen.', 'The price list is the app. Tap, add up, share as a finished message.', 'Прайс и есть приложение. Нажми, посчитай, отправь готовым сообщением.'), model: [t('Leistung zuerst, Preis sichtbar', 'Service first, price visible', 'Сначала услуга, цена на виду'), 'https://weareaffective.com/learning-centre/how-should-i-design-apps-for-beauty-and-salon-businesses'], limits: concept, swatches: colours(wada.salon), no: wada.salon.no },
    fresh: { name: 'Freshbites', font: 'Unbounded', size: 34, line: t('Bau sie, wie du sie magst.', 'Build it the way you like it.', 'Собери так, как любишь.'), idea: t('Eine Schüssel auf dem Tisch. Jede Zutat landet sofort im Bild und im Preis.', 'One bowl on the table. Every ingredient lands in the picture and in the price at once.', 'Одна миска на столе. Каждый ингредиент сразу виден на рисунке и в цене.'), model: ['Sweetgreen', 'https://desirabilitylab.com/backfill/backfill-2025-379-sweetgreen-bowl-customization'], limits: concept, swatches: colours(wada.fresh), no: wada.fresh.no },
    dance: { name: 'Dance4You', font: 'Sofia', size: 78, line: t('Welcher Abend gehört dir?', 'Which night is yours?', 'Какой вечер твой?'), idea: t('Der Stundenplan als Plakat. Ein Abend füllt den Bildschirm, die Säulen zeigen die ganze Woche.', 'The timetable as a poster. One evening fills the screen, the columns show the whole week.', 'Расписание как афиша. Один вечер на весь экран, столбики показывают неделю.'), model: ['STEEZY', 'https://steezy.co/posts/say-hello-to-our-brand-new-look'], limits: concept, swatches: colours(wada.dance), no: wada.dance.no },
  };
};

/** What each app says at this minute, from its own rules and the entries on this device. */
function useLines(): Record<Id, { text: string; on: boolean }> {
  const { t, locale } = useLang();
  const now = useNow(), note = useNote();
  const [marks] = useStored<Marks>('plan.marks', {}, validMarks);
  const [bowl] = useStored<Bowl>('fresh.bowl', start, validBowl);
  const pool = (id: 'schwaketenbad' | 'therme') => {
    const today = hours(id, now.date), day = now.minute < today.close ? now.date : plus(now.date, 1), h = hours(id, day), from = clock(h.open);
    if (day === now.date && now.minute >= h.open) return { text: t(`Offen bis ${clock(h.close)}`, `Open until ${clock(h.close)}`, `Открыто до ${clock(h.close)}`), on: true };
    return { text: day === now.date ? t(`Öffnet um ${from}`, `Opens at ${from}`, `Откроется в ${from}`) : t(`Öffnet morgen um ${from}`, `Opens tomorrow at ${from}`, `Откроется завтра в ${from}`), on: false };
  };
  const rows = weekday(now.date) < 5 ? lessons(now.date, 'demo', marks) : [], { active, next } = upNext(rows, now.minute), left = tally(rows).planned;
  const bad = pool('therme'), course = nextCourse(now), set = sun(now.date).set;
  return {
    plan: active ? { text: t(`${active.name} ist im Wasser`, `${active.name} is in the water`, `${active.name} в воде`), on: true } : { text: next ? t(`${next.name} um ${clock(next.start)}`, `${next.name} at ${clock(next.start)}`, `${next.name} в ${clock(next.start)}`) : left ? t(`${left} noch offen`, `${left} still open`, `Не отмечено: ${left}`) : t('Heute kein Unterricht', 'No lessons today', 'Сегодня уроков нет'), on: false },
    schwaketenbad: pool('schwaketenbad'),
    therme: { ...bad, text: now.minute < set ? `${bad.text}, ${t('Sonnenuntergang', 'sunset', 'закат')} ${clock(set)}` : bad.text },
    salon: note.ids.length ? { text: t(`${note.ids.length} auf deinem Zettel`, `${note.ids.length} on your note`, `В списке: ${note.ids.length}`), on: true } : { text: t(`${items.length} Leistungen mit Preis`, `${items.length} services with prices`, `Услуг с ценами: ${items.length}`), on: false },
    fresh: { text: `${openNow(t, now)}, ${t('deine Bowl', 'your bowl', 'твой боул')} ${euro(cents(bowl) / 100, locale)}`, on: weekday(now.date) === 6 ? now.minute >= 540 && now.minute < 870 : now.minute >= 720 && now.minute < 1200 },
    dance: { text: course ? `${course.course.name}, ${short(course.date, locale)} ${course.course.hour}:00` : '', on: false },
  };
}

const useSeen = () => {
  const [seen, set] = useStored<Record<string, number>>('dr.seen', {}, (v) => isRecord(v) && Object.values(v as object).every((x) => typeof x === 'number'));
  return { seen, start: (id: Id) => { set({ ...seen, [id]: Date.now() }); router.push(`/${id}` as never); } };
};
const Sky = ({ shift }: { shift?: Animated.AnimatedInterpolation<number> }) => (
  <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '116%', ...(shift ? { transform: [{ translateY: shift }] } : {}) }}>
    <Image source={require('#/portfolio/sky.webp')} contentFit="fill" accessibilityLabel="" accessible={false} style={{ flex: 1 }} />
  </Animated.View>
);
const Phone = ({ id, width, lang, label }: { id: Id; width: number; lang: Lang; label?: string }) => (
  <View style={{ width, borderRadius: width * 0.135, padding: width * 0.026, backgroundColor: C.night, boxShadow: '0 24px 60px rgba(0,12,28,.45)' }}>
    <Image source={shots[lang][id]} contentFit="cover" contentPosition="top" accessibilityLabel={label ?? ''} accessible={!!label} style={{ width: '100%', aspectRatio: id === 'therme' || id === 'fresh' ? 390 / 844 : 390 / 780, borderRadius: width * 0.112 }} />
  </View>
);

export function Posters() {
  const { t, lang } = useLang();
  const safe = useSafeAreaInsets(), { width } = useWindowDimensions(), w = Math.min(width, 560);
  const lines = useLines(), info = cases(t), seen = useSeen();
  const [h, setH] = useState(0);
  const y = useRef(new Animated.Value(0)).current;
  const shift = y.interpolate({ inputRange: [0, Math.max(1, h * ids.length)], outputRange: [0, -h * 0.14], extrapolate: 'clamp' });
  const phone = Math.min(w * 0.68, 330);
  return (
    <View style={{ flex: 1, backgroundColor: C.night, overflow: 'hidden' }} onLayout={(e) => setH(e.nativeEvent.layout.height)}>
      <Sky shift={shift} />
      {h ? (
        <Animated.ScrollView pagingEnabled showsVerticalScrollIndicator={false} contentInsetAdjustmentBehavior="never" scrollEventThrottle={16} onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: true })}>
          <View style={{ height: h, overflow: 'hidden', alignItems: 'center' }}>
            <View style={{ width: w, paddingHorizontal: 22, paddingTop: safe.top + 18 }}>
              <Txt font={F.bold} size={19} color={C.cream}>{t('Websites und mobile Apps', 'Websites & Mobile Apps', 'Сайты и мобильные приложения')}</Txt>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
                <View accessible accessibilityRole="header" accessibilityLabel="D | R" style={{ flexDirection: 'row', alignItems: 'center', gap: w * 0.035 }}>
                  <Txt allowFontScaling={false} font={F.logo} size={w * 0.27} lh={1.05} color={C.white}>D</Txt>
                  <View style={{ width: 2.5, height: w * 0.3, backgroundColor: C.white }} />
                  <Txt allowFontScaling={false} font={F.logo} size={w * 0.27} lh={1.05} color={C.white}>R</Txt>
                </View>
                <View accessible accessibilityLabel="Built around you" style={{ alignItems: 'flex-end' }}>
                  <Txt allowFontScaling={false} font={F.italic} size={w * 0.052} color={C.white}>Built around</Txt>
                  <Txt allowFontScaling={false} font={F.italic} size={w * 0.17} lh={1.1} color={C.copper}>you</Txt>
                </View>
              </View>
              <Txt font={F.text} size={18} color={C.white} style={{ marginTop: 8, maxWidth: 340 }}>{t('Sechs Apps aus Konstanz, alle zum Ausprobieren.', 'Six apps from Konstanz, all ready to try.', 'Шесть приложений из Констанца, все можно попробовать.')}</Txt>
            </View>
            <View style={{ width: w, flex: 1, marginTop: 26 }}>
              {([['schwaketenbad', -0.1, 74, -7], ['dance', 0.62, 74, 7], ['fresh', 0.24, 0, 0]] as const).map(([id, x, top, turn]) => (
                <View key={id} style={{ position: 'absolute', top, left: w * x, transform: [{ rotate: `${turn}deg` }] }}><Phone id={id} width={w * (id === 'fresh' ? 0.52 : 0.48)} lang={lang} /></View>
              ))}
            </View>
          </View>
          {ids.map((id) => {
            const x = info[id];
            const look = looks[id];
            return (
              <View key={id} style={{ height: h, alignItems: 'center', paddingTop: safe.top + 10, paddingHorizontal: 10 }}>
                <Tap dim={0.94} onPress={() => seen.start(id)} accessibilityLabel={`${x.name}. ${x.line} ${lines[id].text}. ${t('App öffnen', 'Open app', 'Открыть приложение')}`} style={{ width: w - 20, flex: 1, borderTopLeftRadius: 34, borderTopRightRadius: 34, overflow: 'hidden', justifyContent: 'flex-start' }}>
                  <LinearGradient colors={look.ground} start={{ x: 0.1, y: 0 }} end={{ x: 0.7, y: 1 }} style={{ flex: 1, paddingTop: 20, paddingHorizontal: 20 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                      <Txt font={F.bold} size={19} color={C.white} style={{ flex: 1 }}>{x.name}</Txt>
                      <View style={{ backgroundColor: look.key, borderRadius: 24, paddingHorizontal: 17, paddingVertical: 11 }}><Txt font={F.bold} size={17} color={look.on}>{t('Öffnen', 'Open', 'Открыть')}</Txt></View>
                    </View>
                    <Txt font={x.font} size={Math.min(x.size, x.size * (w / 410))} lh={1.08} color={look.title} style={{ marginTop: 12, letterSpacing: -0.6 }}>{x.line}</Txt>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 10 }}>
                      <Dot on={lines[id].on} color={look.label} />
                      <Txt font={F.text} size={17} color={C.white} style={{ flex: 1 }}>{lines[id].text}</Txt>
                    </View>
                    <View style={{ alignItems: 'center', marginTop: 24 }}><Phone id={id} width={phone} lang={lang} /></View>
                  </LinearGradient>
                </Tap>
              </View>
            );
          })}
        </Animated.ScrollView>
      ) : null}
    </View>
  );
}
const Dot = ({ on, color = C.copper }: { on: boolean; color?: string }) => <View style={{ width: 11, height: 11, borderRadius: 6, borderWidth: 2.5, borderColor: on ? color : color === C.copper ? C.slate : C.white, backgroundColor: on ? color : 'transparent' }} />;

export function Live() {
  const { t, lang, setLang, locale } = useLang();
  const safe = useSafeAreaInsets(), { width } = useWindowDimensions(), now = useNow(), lines = useLines(), info = cases(t), { seen } = useSeen();
  const w = Math.min(width, 560) - 20, H = w * 1.12, cx = w / 2, cy = H / 2 - 12, r = w * 0.36;
  const at = ids.map((id, i) => { const a = (-90 + i * 60) * Math.PI / 180; return { id, x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r }; });
  const running = ids.filter((id) => lines[id].on).length;
  const ago = (ms: number) => { const m = Math.max(0, Math.round((Date.now() - ms) / 60000)); return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(m < 60 ? -m : m < 1440 ? -Math.round(m / 60) : -Math.round(m / 1440), m < 60 ? 'minute' : m < 1440 ? 'hour' : 'day'); };
  const card = (id: Id) => router.push(`/fall?id=${id}` as never);
  return (
    <View style={{ flex: 1, backgroundColor: C.night, overflow: 'hidden' }}>
      <Sky />
      <ScrollView contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingTop: safe.top + 18, paddingBottom: 130, paddingHorizontal: 10, alignItems: 'center' }}>
        <View style={{ width: w, paddingHorizontal: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <View><Txt accessibilityRole="header" font={F.logo} size={52} lh={1.1} color={C.white}>{t('Jetzt', 'Now', 'Сейчас')}</Txt><Txt font={F.text} size={17} color={C.white}>{t(`${running} von 6 in Betrieb`, `${running} of 6 active`, `Активно ${running} из 6`)}</Txt></View>
          <Txt font={F.logo} size={52} lh={1.1} color={C.copper}>{clock(now.minute)}</Txt>
        </View>
        <View style={{ width: w, height: H }}>
          <Svg width={w} height={H} style={{ position: 'absolute' }}>
            <Circle cx={cx} cy={cy} r={r} fill="none" stroke={C.slate} strokeOpacity={0.45} strokeWidth={1.5} />
            {at.map((p) => <Line key={p.id} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke={lines[p.id].on ? C.copper : C.slate} strokeOpacity={lines[p.id].on ? 1 : 0.45} strokeWidth={lines[p.id].on ? 2.5 : 1.5} />)}
          </Svg>
          <View accessible={false} style={{ position: 'absolute', left: cx - 48, top: cy - 48, width: 96, height: 96, borderRadius: 48, backgroundColor: C.cream, alignItems: 'center', justifyContent: 'center' }}><Txt allowFontScaling={false} font={F.logo} size={34} color={C.night}>D|R</Txt></View>
          {at.map((p) => {
            const col = looks[p.id].ground[0], d = 78;
            return (
              <Tap key={p.id} onPress={() => card(p.id)} accessibilityLabel={`${info[p.id].name}: ${lines[p.id].text}`} style={{ position: 'absolute', left: p.x - 64, top: p.y - d / 2, width: 128, alignItems: 'center' }}>
                <View style={{ width: d, height: d, borderRadius: d / 2, overflow: 'hidden', borderWidth: 3.5, borderColor: lines[p.id].on ? C.copper : C.slate, backgroundColor: col }}><Image source={shots[lang][p.id]} contentFit="cover" contentPosition="top" accessibilityLabel="" accessible={false} style={{ width: '100%', height: '215%' }} /></View>
                <Txt allowFontScaling={false} numberOfLines={1} font={F.bold} size={14} color={C.white} style={{ textAlign: 'center', marginTop: 4, paddingHorizontal: 6, borderRadius: 8, overflow: 'hidden', backgroundColor: 'rgba(10,29,56,.9)' }}>{info[p.id].name.replace('Bodensee-', '')}</Txt>
              </Tap>
            );
          })}
        </View>
        <View style={{ width: w, borderRadius: 26, overflow: 'hidden', backgroundColor: 'rgba(0,21,44,.84)' }}>
          {ids.map((id, i) => (
            <Tap key={id} onPress={() => card(id)} accessibilityLabel={`${info[id].name}: ${lines[id].text}`} style={{ paddingHorizontal: 18, paddingVertical: 12, minHeight: 72, borderTopWidth: i ? 1 : 0, borderTopColor: 'rgba(255,255,255,.14)' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 13 }}>
                <Dot on={lines[id].on} />
                <View style={{ flex: 1 }}><Txt font={F.bold} size={18} color={C.white}>{info[id].name}</Txt><Txt font={F.text} size={16} color={C.white}>{lines[id].text}</Txt></View>
                <Txt font={seen[id] ? F.text : F.bold} size={15} color={seen[id] ? C.white : C.copper}>{seen[id] ? ago(seen[id]!) : t('neu', 'new', 'новое')}</Txt>
              </View>
            </Tap>
          ))}
        </View>
        <View style={{ width: w, padding: 12, paddingTop: 20, gap: 14 }}>
          <Txt font={F.text} size={15} color={C.white} style={{ backgroundColor: 'rgba(0,21,44,.84)', borderRadius: 16, overflow: 'hidden', padding: 14 }}>{t('Berechnet aus gespeicherten Zeiten und deinen Einträgen. Keine Verbindung zu den Betreibern.', 'Calculated from saved times and your entries. No connection to the operators.', 'Рассчитано по сохранённому расписанию и твоим записям. Связи с операторами нет.')}</Txt>
          <Choice skin={{ ...skin, off: 'rgba(0,21,44,.84)' }} label={t('Sprache', 'Language', 'Язык')} value={lang} onChange={setLang} options={langs.map((l) => ({ value: l, title: { de: 'Deutsch', en: 'English', ru: 'Русский' }[l] }))} />
        </View>
      </ScrollView>
    </View>
  );
}

export function Card() {
  const { t, lang } = useLang();
  const q = useLocalSearchParams<{ id?: string }>(), id: Id = ids.find((x) => x === q.id) ?? 'plan';
  const x = cases(t)[id], line = useLines()[id], seen = useSeen();
  const look = looks[id], { width } = useWindowDimensions(), phone = Math.min(width * 0.56, 250);
  const H = ({ children }: { children: string }) => <Txt accessibilityRole="header" font={F.bold} size={17} color={look.label}>{children}</Txt>;
  return (
    <ScrollView style={{ backgroundColor: look.ground[1] }}>
      <LinearGradient colors={look.ground} style={{ padding: 22, paddingTop: 34, paddingBottom: 120, gap: 22 }}>
        <View style={{ gap: 8 }}>
          <Txt accessibilityRole="header" font={F.bold} size={19} color={C.white}>{x.name}</Txt>
          <Txt font={x.font} size={x.size * 0.86} lh={1.08} color={look.title} style={{ letterSpacing: -0.6 }}>{x.line}</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}><Dot on={line.on} color={look.label} /><Txt font={F.text} size={17} color={C.white} style={{ flex: 1 }}>{line.text}</Txt></View>
        </View>
        <View style={{ height: phone * 1.36, borderRadius: 26, overflow: 'hidden', alignItems: 'center', paddingTop: 26 }}>
          <LinearGradient colors={look.stage} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
          <Phone id={id} width={phone} lang={lang} />
        </View>
        <Tap onPress={() => { if (router.canGoBack()) router.back(); seen.start(id); }} style={{ minHeight: 60, borderRadius: 30, alignItems: 'center', backgroundColor: look.key }}><Txt font={F.bold} size={19} color={look.on}>{t('App öffnen', 'Open app', 'Открыть приложение')}</Txt></Tap>
        <View style={{ gap: 4 }}><H>{t('Idee', 'Idea', 'Идея')}</H><Txt font={F.text} size={18} color={C.white}>{x.idea}</Txt></View>
        <View style={{ gap: 8 }}>
          <H>{t(`Farben, Kombination ${x.no}`, `Colours, combination ${x.no}`, `Цвета, сочетание ${x.no}`)}</H>
          <View style={{ flexDirection: 'row', height: 64, borderRadius: 16, overflow: 'hidden' }}>{x.swatches.map((c, i) => <View key={c} style={{ flex: i ? 1 : 2.4, backgroundColor: c }} />)}</View>
          <Txt font={F.text} size={16} color={C.white}>{t('Aus dem Farblexikon von Sanzo Wada: eine Farbe trägt, eine setzt den Akzent.', 'From Sanzo Wada’s dictionary of colour combinations: one colour carries, one sets the accent.', 'Из словаря сочетаний Сандзо Вады: один цвет ведущий, один акцентный.')}</Txt>
        </View>
        <View style={{ gap: 2 }}><H>{t('Vorbild', 'Reference', 'Референс')}</H><Tap accessibilityRole="link" onPress={() => open(x.model[1])}><Txt font={F.text} size={18} color={C.white} style={{ textDecorationLine: 'underline' }}>{x.model[0]}</Txt></Tap></View>
        <View style={{ gap: 4 }}><H>{t('Technik', 'Technology', 'Технологии')}</H><Txt font={F.text} size={18} color={C.white}>{t('Expo und React Native, ein Code für iOS und Android. Funktioniert offline.', 'Expo and React Native, one codebase for iOS and Android. Works offline.', 'Expo и React Native, один код для iOS и Android. Работает без сети.')}</Txt></View>
        <View style={{ gap: 4 }}><H>{t('Grenzen', 'Limits', 'Ограничения')}</H><Txt font={F.text} size={18} color={C.white}>{x.limits}</Txt></View>
      </LinearGradient>
    </ScrollView>
  );
}
