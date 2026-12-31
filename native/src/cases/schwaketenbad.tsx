// Schwaketenbad: one day, one lane. The visit is a swimmer you pull along the lane; price and times follow.
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Home } from '@/core/home';
import { About, Choice, Contact, Stepper, Tap, Txt, open, slider, type Skin } from '@/core/ui';
import { pick, useLang } from '@/core/i18n';
import { isInt, isRecord, useStored } from '@/core/store';
import { success, tick } from '@/core/haptics';
import { useNow } from '@/core/time';
import { Field } from '@/core/field';
import { shade, tint, wada } from '@/core/wada';
import { clock, euro, fmtDay, long, plus, short } from '@/logic/dates';
import { arrivals, courses, familyFits, hours, isSpecial, leave, poolData, price, type Term } from '@/logic/pools';

const { vandarPoelsBlue: BLUE, yellowOrange: ORANGE, sulpherYellow: SULPHUR } = wada.schwaketenbad;
export const C = { deep: shade(BLUE, 0.22), blue: BLUE, lift: tint(BLUE, 0.14), pale: tint(BLUE, 0.9), paper: tint(BLUE, 0.97), white: '#ffffff', accent: ORANGE, soft: SULPHUR };
const GRAD = [C.lift, C.blue, C.deep] as const;
export const F = { text: 'Fira', bold: 'FiraBold', big: 'FiraBlack' };
export const skin: Skin = { ink: C.deep, on: C.blue, onInk: C.white, off: C.pale, font: F.text, bold: F.bold, radius: 14 };
const POOL = 'schwaketenbad';
const FIRST = 420, LAST = 1260; // the chart covers 7:00 to 21:00

export function Today() {
  const { t, locale } = useLang();
  const now = useNow();
  const safe = useSafeAreaInsets();
  const today = hours(POOL, now.date);
  const [picked, setDay] = useState<string | null>(null);
  const over = now.minute >= today.close - 60 || today.close <= today.open;
  const day = picked && picked >= now.date ? picked : over ? plus(now.date, 1) : now.date;
  const h = hours(POOL, day), closed = h.close <= h.open;
  const [term, setTerm] = useStored<Term>('pool.term', 1, isInt(0, 2));
  const [adults, setAdults] = useStored('pool.adults', 1, isInt(0, 9));
  const [reduced, setReduced] = useStored('pool.reduced', 0, isInt(0, 9));
  const [wanted, setWanted] = useState(day === now.date ? Math.ceil(now.minute / 30) * 30 : 600);
  const limit = arrivals(h), from = day === now.date ? Math.max(limit.first, Math.min(limit.last, Math.ceil(now.minute / 15) * 15)) : limit.first;
  const arrive = Math.min(limit.last, Math.max(from, wanted));
  const out = leave(h, arrive, term);
  const visit = { pool: POOL, day, adults, reduced } as const;
  const single = price({ ...visit, term }), withFamily = familyFits(adults, reduced, term) ? price({ ...visit, term, family: true }) : null;
  const saves = single !== null && withFamily !== null && withFamily < single ? single - withFamily : 0;
  const total = saves ? withFamily : single;

  const isOpen = now.minute >= today.open && now.minute < today.close;
  const wait = today.open - now.minute;
  const headline = today.close <= today.open ? t('Heute geschlossen', 'Closed today', 'Сегодня закрыто')
    : isOpen ? t(`Offen bis ${clock(today.close)}`, `Open until ${clock(today.close)}`, `Открыто до ${clock(today.close)}`)
    : wait > 0 ? t(`Öffnet um ${clock(today.open)}`, `Opens at ${clock(today.open)}`, `Откроется в ${clock(today.open)}`)
    : t('Für heute zu', 'Closed for today', 'На сегодня закрыто');
  const detail = isOpen ? t(`Einlass bis ${clock(today.close - 60)}, raus bis ${clock(today.close - 20)}`, `Last entry ${clock(today.close - 60)}, out by ${clock(today.close - 20)}`, `Вход до ${clock(today.close - 60)}, выход до ${clock(today.close - 20)}`)
    : wait > 0 && today.close > today.open ? t(`Noch ${span(wait, t)}`, `${span(wait, t)} to go`, `Осталось ${span(wait, t)}`)
    : t(`Morgen ab ${clock(hours(POOL, plus(now.date, 1)).open)}`, `Tomorrow from ${clock(hours(POOL, plus(now.date, 1)).open)}`, `Завтра с ${clock(hours(POOL, plus(now.date, 1)).open)}`);

  return (
    <ScrollView style={{ backgroundColor: C.paper }} contentInsetAdjustmentBehavior="never" contentContainerStyle={{ flexGrow: 1 }}>
      <Home color={C.white} />
      <Field colors={GRAD} style={{ paddingTop: safe.top + 16, paddingBottom: 44 }}>
      <View style={st.pad}>
        <Txt font={F.text} size={17} color={C.soft}>Schwaketenbad Konstanz</Txt>
        <Txt accessibilityRole="header" font={F.big} size={46} lh={1.14} color={C.white} style={{ letterSpacing: -0.8 }}>{headline}</Txt>
        <Txt font={F.text} size={19} color={C.white}>{detail}</Txt>
      </View>
      <Week day={day} today={now.date} onPick={setDay} />
      <View style={{ paddingTop: 10, gap: 14 }}>
        <View style={[st.pad, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }]}>
          <View style={{ flex: 1 }}>
            <Txt font={F.text} size={17} color={C.soft}>{long(day, locale)}</Txt>
            <Txt font={F.big} size={30} color={C.white}>{closed ? t('Geschlossen', 'Closed', 'Закрыто') : `${clock(arrive)} – ${clock(out)}`}</Txt>
          </View>
          <Txt accessibilityLiveRegion="polite" font={F.big} size={42} lh={1.1} color={C.white}>{closed || total === null ? '–' : euro(total, locale)}</Txt>
        </View>
        {closed ? null : <Lane open={h.open} close={h.close} from={from} last={limit.last} arrive={arrive} out={out} onMove={setWanted} />}
      </View>
      </Field>
      <View style={st.sheet}>
        <Choice skin={skin} label={t('Dauer', 'Duration', 'Длительность')} value={term} onChange={setTerm}
          options={([0, 1, 2] as Term[]).map((v) => ({ value: v, title: [t('90 Minuten', '90 minutes', '90 минут'), t('3 Stunden', '3 hours', '3 часа'), t('Ganzer Tag', 'All day', 'Весь день')][v]!, note: euro(price({ pool: POOL, day, term: v, adults: 1, reduced: 0 })!, locale) }))} />
        <Stepper skin={skin} title={t('Erwachsene', 'Adults', 'Взрослые')} note={euro(price({ pool: POOL, day, term, adults: 1, reduced: 0 })!, locale)} value={adults} min={reduced ? 0 : 1} max={9} onChange={setAdults} />
        <Stepper skin={skin} title={t('Ermäßigt', 'Reduced', 'Льготные')} note={euro(price({ pool: POOL, day, term, adults: 0, reduced: 1 })!, locale)} value={reduced} min={adults ? 0 : 1} max={9} onChange={setReduced} />
        {saves ? (
          <View style={st.save}><Txt font={F.bold} size={17} color={C.deep}>
            {t(`Familientarif eingerechnet: ${euro(saves, locale)} gespart. Gilt für eigene berechtigte Kinder.`, `Family rate applied: you save ${euro(saves, locale)}. For your own eligible children.`, `Учтён семейный тариф: экономия ${euro(saves, locale)}. Для своих детей с правом на льготу.`)}
          </Txt></View>
        ) : null}
        <Txt font={F.text} size={15} color={C.deep}>{t('Richtwert, kein Ticketkauf. Kinder unter 6 frei. Verlängerung: 1 € je angefangene 30 Minuten.', 'Guide price, no ticket sale. Under 6 free. Extra time: €1 per started 30 minutes.', 'Ориентировочно, без покупки билета. До 6 лет бесплатно. Продление: 1 € за каждые начатые 30 минут.')}</Txt>
      </View>
    </ScrollView>
  );
}

const span = (m: number, t: (a: string, b: string, c: string) => string) => (m < 60 ? t(`${m} Minuten`, `${m} minutes`, `${m} мин`) : t(`${Math.floor(m / 60)} Std. ${m % 60} Min.`, `${Math.floor(m / 60)} h ${m % 60} min`, `${Math.floor(m / 60)} ч ${m % 60} мин`));

/** Seven days as open-water columns: height and position are the opening hours. */
function Week({ day, today, onPick }: { day: string; today: string; onPick: (d: string) => void }) {
  const { t, locale } = useLang();
  const H = 118, y = (m: number) => ((m - FIRST) / (LAST - FIRST)) * H;
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t('Tag wählen', 'Choose a day', 'Выбор дня')} style={st.week}>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => {
        const d = plus(today, i), h = hours(POOL, d), on = d === day, extra = isSpecial(POOL, d), shut = h.close <= h.open;
        const says = shut ? t('geschlossen', 'closed', 'закрыто') : `${clock(h.open)}–${clock(h.close)}`;
        return (
          <Tap key={d} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${long(d, locale)}, ${says}${extra ? ', ' + t('Sonderzeit', 'special hours', 'особые часы') : ''}`} onPress={() => onPick(d)} style={{ flex: 1, gap: 4 }}>
            <Txt font={on ? F.big : F.bold} size={17} color={C.white} style={{ textAlign: 'center' }}>{short(d, locale)}</Txt>
            <View style={{ height: H, backgroundColor: 'rgba(255,255,255,.12)', borderRadius: 12, overflow: 'hidden' }}>
              {shut ? null : (
                <View style={{ position: 'absolute', left: 0, right: 0, top: y(h.open), height: y(h.close) - y(h.open), backgroundColor: on ? C.accent : C.soft, borderRadius: 12, justifyContent: 'space-between', paddingVertical: 4 }}>
                  <Txt font={F.bold} size={15} lh={1.1} color={C.deep} style={{ textAlign: 'center' }}>{h.open / 60}</Txt>
                  <Txt font={F.bold} size={15} lh={1.1} color={C.deep} style={{ textAlign: 'center' }}>{h.close / 60}</Txt>
                </View>
              )}
            </View>
            <Txt font={F.text} size={15} color={C.white} style={{ textAlign: 'center' }}>{fmtDay(d, locale, { day: 'numeric' }).replace('.', '')}</Txt>
            <View style={{ alignSelf: 'center', width: 6, height: 6, borderRadius: 3, backgroundColor: extra ? C.accent : 'transparent' }} />
          </Tap>
        );
      })}
    </View>
  );
}

function Lane({ open: a, close: b, from, last, arrive, out, onMove }: { open: number; close: number; from: number; last: number; arrive: number; out: number; onMove: (m: number) => void }) {
  const { t } = useLang();
  const [w, setW] = useState(0);
  const x = (m: number) => ((m - a) / (b - a)) * w;
  const pan = useMemo(() => {
    let begin = arrive;
    return Gesture.Pan().runOnJS(true).activeOffsetX([-6, 6]).failOffsetY([-14, 14]).onStart(() => { begin = arrive; }).onUpdate((e) => {
      const m = Math.round((begin + (e.translationX / Math.max(1, w)) * (b - a)) / 15) * 15, next = Math.min(last, Math.max(from, m));
      onMove(next);
    }).onEnd(() => tick());
    // The gesture restarts only when the lane itself changes, so a running drag is never cut off.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a, b, from, last, w, onMove, arrive]);
  const ticks = Array.from({ length: Math.floor((b - a) / 60) + 1 }, (_, i) => a + i * 60).filter((_, i, all) => all.length <= 8 || i % 2 === 0);
  const rope = (
    <View style={{ flexDirection: 'row', height: 5, gap: 4 }}>
      {Array.from({ length: 34 }, (_, i) => <View key={i} style={{ flex: 1, borderRadius: 3, backgroundColor: i % 6 === 0 ? C.accent : 'rgba(255,255,255,.38)' }} />)}
    </View>
  );
  return (
    <View style={{ gap: 6 }}>
      <GestureDetector gesture={pan}>
        <View {...slider(t('Ankunft', 'Arrival', 'Приход'), `${clock(arrive)}, ${t('raus um', 'out at', 'выход в')} ${clock(out)}`, arrive, from, last)}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => onMove(Math.min(last, Math.max(from, arrive + (e.nativeEvent.actionName === 'increment' ? 15 : -15))))}>
          {rope}
          <View onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)} style={{ height: 72, justifyContent: 'center' }}>
            <View style={{ height: 2, backgroundColor: 'rgba(255,255,255,.22)' }} />
            {w ? (
              <View style={{ position: 'absolute', top: 9, bottom: 9, left: x(arrive), width: Math.max(64, x(out) - x(arrive)), borderRadius: 27, overflow: 'hidden' }}>
                <LinearGradient colors={[C.accent, tint(C.accent, 0.35)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1, justifyContent: 'center', paddingLeft: 8 }}>
                <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: C.deep, alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ flexDirection: 'row', gap: 4 }}>{[0, 1, 2].map((i) => <View key={i} style={{ width: 3, height: 16, borderRadius: 2, backgroundColor: C.soft }} />)}</View>
                </View>
                </LinearGradient>
              </View>
            ) : null}
          </View>
          {rope}
        </View>
      </GestureDetector>
      <View style={{ height: 22 }}>
        {w ? ticks.map((m, i) => <Txt key={m} font={F.text} size={15} color={C.white} style={{ position: 'absolute', width: 44, left: Math.min(w - 48, Math.max(4, x(m) - 22)), textAlign: i === 0 ? 'left' : m >= b - 30 ? 'right' : 'center' }}>{Math.floor(m / 60)}</Txt>) : null}
      </View>
    </View>
  );
}

export function Courses() {
  const { t, lang, locale } = useLang();
  const now = useNow(), safe = useSafeAreaInsets();
  const [group, setGroup] = useStored('pool.group', 1, isInt(1, 3));
  const [saved, setSaved] = useStored<Record<string, string>>('pool.courses', {}, isRecord);
  const list = courses.filter((c) => c.group === group);
  return (
    <ScrollView style={{ backgroundColor: C.paper }} contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingBottom: 120 }}>
      <Home color={C.white} />
      <Field colors={GRAD} style={[st.pad, { gap: 16, paddingTop: safe.top + 40, paddingBottom: 44 }]}>
        <Txt accessibilityRole="header" font={F.big} size={42} lh={1.12} color={C.white} style={{ letterSpacing: -0.8 }}>{t('Schwimmen lernen', 'Learn to swim', 'Научиться плавать')}</Txt>
        <Choice skin={{ ...skin, on: C.accent, onInk: C.deep, off: C.soft }} label={t('Für wen', 'For whom', 'Для кого')} value={group} onChange={setGroup}
          options={[{ value: 1, title: t('Kinder', 'Children', 'Дети') }, { value: 2, title: t('Erwachsene', 'Adults', 'Взрослые') }, { value: 3, title: 'Aqua' }]} />
      </Field>
      <View style={st.lift}>
      {list.map((c) => {
        const dates = c.slots.filter((x) => x.day >= now.date);
        return (
          <View key={c.id} style={{ paddingVertical: 18, gap: 12, borderBottomWidth: 1, borderBottomColor: C.pale }}>
            <View style={[st.pad, { flexDirection: 'row', justifyContent: 'space-between', gap: 12 }]}>
              <Txt font={F.big} size={24} color={C.deep} style={{ flex: 1 }}>{pick(lang, c.name)}</Txt>
              <Txt font={F.big} size={24} color={C.deep}>{euro(c.fee, locale, true)}</Txt>
            </View>
            {dates.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, gap: 8 }}>
                {dates.map((x) => {
                  const on = saved[c.id] === x.key;
                  return (
                    <Tap key={x.key} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${pick(lang, c.name)}, ${long(x.day, locale)}, ${x.time}`}
                      onPress={() => { const { [c.id]: _, ...rest } = saved; setSaved(on ? rest : { ...rest, [c.id]: x.key }); if (!on) success(); }}
                      style={{ backgroundColor: on ? C.blue : C.pale, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 8 }}>
                      <Txt font={F.text} size={15} color={on ? C.white : C.deep}>{fmtDay(x.day, locale, { weekday: 'short', day: 'numeric', month: 'short' })}</Txt>
                      <Txt font={F.big} size={22} color={on ? C.white : C.deep}>{x.time}</Txt>
                    </Tap>
                  );
                })}
              </ScrollView>
            ) : <Txt font={F.text} color={C.deep} style={st.pad}>{t('Zurzeit keine veröffentlichten Termine.', 'No published dates right now.', 'Сейчас нет опубликованных дат.')}</Txt>}
            {saved[c.id] ? (
              <View style={st.pad}><Tap accessibilityRole="link" onPress={() => open(c.url)} style={{ backgroundColor: C.accent, borderRadius: 14, alignItems: 'center' }}><Txt font={F.bold} size={18} color={C.deep}>{t('Platz im Bäder-Shop prüfen', 'Check places in the pool shop', 'Проверить места в магазине бассейна')}</Txt></Tap></View>
            ) : null}
          </View>
        );
      })}
      <Txt font={F.text} size={15} color={C.deep} style={[st.pad, { paddingTop: 18 }]}>{t('Dein gewählter Termin wird hier gemerkt, aber nicht gebucht.', 'Your chosen date is saved here, not booked.', 'Выбранная дата сохраняется здесь, но не бронируется.')}</Txt>
      </View>
    </ScrollView>
  );
}

export function Place() {
  const { t, locale } = useLang();
  const safe = useSafeAreaInsets();
  const d = poolData[POOL], cell = (day: string, term: Term, a: number) => euro(price({ pool: POOL, day, term, adults: a, reduced: 1 - a })!, locale);
  const ways = [[t('Bus', 'Bus', 'Автобус'), t('Linie 12, Haltestelle Schwaketenbad vor dem Eingang', 'Line 12, Schwaketenbad stop at the entrance', 'Линия 12, остановка Schwaketenbad у входа')], [t('Auto', 'Car', 'Авто'), t('Kostenlose Parkplätze am Eingang', 'Free parking at the entrance', 'Бесплатная парковка у входа')], [t('Rad', 'Bike', 'Велосипед'), t('Stellplätze, teilweise überdacht', 'Bike stands, partly covered', 'Велопарковка, частично крытая')]];
  return (
    <ScrollView style={{ backgroundColor: C.paper }} contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingBottom: 120 }}>
      <Home color={C.white} />
      <Field colors={GRAD} style={{ paddingTop: safe.top + 40, paddingBottom: 46, paddingHorizontal: 18, gap: 12 }}>
        <Txt accessibilityRole="header" font={F.big} size={42} lh={1.12} color={C.white} style={{ letterSpacing: -0.8 }}>{t('So kommst du hin', 'Getting there', 'Как добраться')}</Txt>
        {ways.map(([a, b]) => <View key={a} style={{ flexDirection: 'row', gap: 12 }}><Txt font={F.bold} size={18} color={C.soft} style={{ width: 92 }}>{a}</Txt><Txt font={F.text} size={18} color={C.white} style={{ flex: 1 }}>{b}</Txt></View>)}
      </Field>
      <View style={[st.lift, st.pad, { gap: 26, paddingTop: 24 }]}>
        <Contact skin={skin} {...d} />
        <View style={{ gap: 8 }}>
          <Txt accessibilityRole="header" font={F.big} size={30} color={C.deep}>{t('Alle Preise', 'All prices', 'Все цены')}</Txt>
          {([[t('Montag bis Freitag', 'Monday to Friday', 'Понедельник – пятница'), '2027-01-12'], [t('Wochenende und Feiertag', 'Weekends and holidays', 'Выходные и праздники'), '2027-01-16']] as const).map(([title, day]) => (
            <View key={day} style={{ backgroundColor: C.pale, borderRadius: 14, padding: 14, gap: 8 }}>
              <Txt font={F.big} size={19} color={C.deep}>{title}</Txt>
              {([0, 1, 2] as Term[]).map((x) => (
                <View key={x} style={{ flexDirection: 'row' }}>
                  <Txt font={F.text} color={C.deep} style={{ flex: 1.2 }}>{[t('90 Minuten', '90 minutes', '90 минут'), t('3 Stunden', '3 hours', '3 часа'), t('Tag', 'Day', 'День')][x]}</Txt>
                  <Txt font={F.bold} color={C.deep} style={{ flex: 1, textAlign: 'right' }}>{cell(day, x, 1)}</Txt>
                  <Txt font={F.text} color={C.deep} style={{ flex: 1, textAlign: 'right' }}>{cell(day, x, 0)}</Txt>
                </View>
              ))}
            </View>
          ))}
          <Txt font={F.text} size={15} color={C.deep}>{t('Links Erwachsene, rechts ermäßigt.', 'Adults left, reduced right.', 'Слева взрослые, справа льготные.')}</Txt>
        </View>
        <About skin={skin} checked="25.12.2026" />
      </View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  pad: { paddingHorizontal: 18 },
  week: { flexDirection: 'row', gap: 6, paddingHorizontal: 18, paddingTop: 14, paddingBottom: 14 },
  lift: { backgroundColor: C.paper, borderTopLeftRadius: 28, borderTopRightRadius: 28, marginTop: -26 },
  sheet: { backgroundColor: C.paper, borderTopLeftRadius: 28, borderTopRightRadius: 28, marginTop: -26, padding: 18, paddingTop: 22, gap: 16, paddingBottom: 130, flexGrow: 1 },
  save: { backgroundColor: C.soft, borderRadius: 14, padding: 12 },
});
