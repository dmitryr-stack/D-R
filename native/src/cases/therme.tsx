// Bodensee-Therme: one scene instead of six tabs. Pull the sun to choose when you come; the sky shows the real light of that hour.
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { About, Choice, Contact, Stepper, Tap, Txt, open, slider, type Skin } from '@/core/ui';
import { Home, go } from '@/core/home';
import { useLang, type T } from '@/core/i18n';
import { isInt, useStored } from '@/core/store';
import { mix, shade, tint, wada } from '@/core/wada';
import { tick } from '@/core/haptics';
import { useNow } from '@/core/time';
import { clock, euro, fmtDay, long, plus, short } from '@/logic/dates';
import { arrivals, evening, hours, isSpecial, leave, poolData, price, type Term } from '@/logic/pools';
import { sun } from '@/logic/sun';
import { skyAt } from '@/logic/sky';

const { deepSlateGreen: SLATE, grenadinePink: PINK, naplesYellow: NAPLES } = wada.therme;
export const C = { forest: SLATE, lift: tint(SLATE, 0.18), pale: tint(SLATE, 0.92), paper: tint(SLATE, 0.975), sun: NAPLES, pink: PINK, white: '#ffffff' };
export const F = { text: 'Jost', bold: 'JostBold', big: 'JostMedium' };
export const skin: Skin = { ink: C.forest, on: C.forest, onInk: C.white, off: C.pale, font: F.text, bold: F.bold, radius: 22 };

const light = (t: T, arrive: number, out: number, rise: number, set: number) =>
  set > arrive && set < out ? t(`Um ${clock(set)} geht die Sonne unter. Du bist im Wasser.`, `The sun sets at ${clock(set)}. You are in the water.`, `В ${clock(set)} закат. Ты в воде.`)
    : arrive >= set ? t(`Die Sonne ist seit ${clock(set)} weg. Du badest unter Sternen.`, `The sun set at ${clock(set)}. You bathe under the stars.`, `Солнце село в ${clock(set)}. Ты купаешься под звёздами.`)
    : arrive <= rise + 90 ? t(`Sonnenaufgang um ${clock(rise)}. Du kommst im Morgenlicht.`, `Sunrise at ${clock(rise)}. You arrive in morning light.`, `Рассвет в ${clock(rise)}. Ты приходишь утром.`)
    : t(`Tageslicht bis ${clock(set)}. Komm später für den Sonnenuntergang.`, `Daylight until ${clock(set)}. Come later for the sunset.`, `Светло до ${clock(set)}. Приходи позже, чтобы увидеть закат.`);

export function Scene() {
  const { t, locale } = useLang();
  const now = useNow(), safe = useSafeAreaInsets();
  const [sauna, setSauna] = useStored('therme.sauna', 0, isInt(0, 1));
  const [term, setTerm] = useStored<Term>('therme.term', 1, isInt(0, 2));
  const [adults, setAdults] = useStored('therme.adults', 2, isInt(0, 9));
  const [reduced, setReduced] = useStored('therme.reduced', 0, isInt(0, 9));
  const [picked, setDay] = useState<string | null>(null);
  const day = picked && picked >= now.date ? picked : now.minute >= hours('therme', now.date).close - 60 ? plus(now.date, 1) : now.date;
  const h = hours('therme', day, sauna === 1), light1 = sun(day), limit = arrivals(h);
  const from = day === now.date ? Math.max(limit.first, Math.min(limit.last, Math.ceil(now.minute / 15) * 15)) : limit.first;
  const sellable = (x: Term) => price({ pool: 'therme', day, term: x, adults: 1, reduced: 0, sauna: sauna === 1 }) !== null;
  const usable: Term = sellable(term) ? term : 1;
  // Suggest an arrival that has the sunset in the middle of the visit.
  const best = Math.round((light1.set - 90) / 15) * 15;
  const [wanted, setWanted] = useState<number | null>(null);
  const arrive = Math.min(limit.last, Math.max(from, wanted ?? best)), out = leave(h, arrive, usable);
  const total = price({ pool: 'therme', day, term: usable, adults, reduced, sauna: sauna === 1 })!;
  const late = arrive >= 1080 ? evening(day, sauna === 1) : null;
  const [w, setW] = useState(0);
  const sky = skyAt(arrive, light1.rise, light1.set);
  const H = 430, horizon = 292, pad = 46;
  const x = (m: number) => pad + ((m - h.open) / (h.close - h.open)) * (w - pad * 2);
  const up = Math.sin((Math.PI * (arrive - light1.rise)) / (light1.set - light1.rise));
  const cy = horizon - up * 92 + 6, night = arrive > light1.set + 30 || arrive < light1.rise - 30;
  const pan = useMemo(() => {
    let begin = arrive;
    return Gesture.Pan().runOnJS(true).activeOffsetX([-6, 6]).failOffsetY([-14, 14]).onStart(() => { begin = arrive; })
      .onUpdate((e) => setWanted(Math.min(limit.last, Math.max(from, Math.round((begin + (e.translationX / Math.max(1, w - pad * 2)) * (h.close - h.open)) / 15) * 15)))).onEnd(() => tick());
  }, [arrive, from, h.close, h.open, limit.last, w]);
  const nudge = (d: number) => setWanted(Math.min(limit.last, Math.max(from, arrive + d)));

  return (
    <ScrollView style={{ backgroundColor: C.paper }} contentInsetAdjustmentBehavior="never" contentContainerStyle={{ flexGrow: 1, paddingBottom: 60 }}>
      <Home color={C.white} />
      <GestureDetector gesture={pan}>
        <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: H + safe.top, overflow: 'hidden', backgroundColor: sky[3] }}
          {...slider(t('Ankunft', 'Arrival', 'Приход'), `${clock(arrive)}. ${light(t, arrive, out, light1.rise, light1.set)}`, arrive, from, limit.last)}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => nudge(e.nativeEvent.actionName === 'increment' ? 30 : -30)}>
          <LinearGradient colors={[sky[0], sky[1], sky[2]]} locations={[0, 0.6, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: horizon + safe.top }} />
          {w ? (
            <Svg width={w} height={H} style={{ position: 'absolute', top: safe.top, left: 0 }}>
              {night ? stars.map(([a, b, r], i) => <Circle key={i} cx={a * w} cy={b} r={r} fill="#fff" opacity={0.85} />) : null}
              {cy < horizon + 30 ? <Circle cx={x(arrive)} cy={cy} r={32} fill={up < 0.35 ? NAPLES : tint(NAPLES, 0.5)} /> : null}
              <Path d={alps(w, horizon)} fill={mix(sky[1], SLATE, 0.6)} />
              <Rect x={0} y={horizon} width={w} height={H - horizon} fill={sky[3]} />
              {up > -0.1 ? [0, 1, 2, 3, 4, 5].map((i) => <Rect key={i} x={x(arrive) - (46 - i * 5)} y={horizon + 10 + i * 13} width={(46 - i * 5) * 2} height={5} rx={2.5} fill={sky[2]} opacity={0.9 - i * 0.12} />) : null}
            </Svg>
          ) : null}
          <View style={{ paddingTop: safe.top + 14, paddingHorizontal: 22 }}>
            <Txt font={F.text} size={18} color={C.white}>Bodensee-Therme</Txt>
            <Txt accessibilityLiveRegion="polite" font={F.big} size={50} lh={1.12} color={C.white} style={{ letterSpacing: -1.4 }}>{clock(arrive)} – {clock(out)}</Txt>
            <Txt font={F.text} size={19} color={C.white} style={{ maxWidth: 330 }}>{light(t, arrive, out, light1.rise, light1.set)}</Txt>
          </View>
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 14 }}>
            {w ? (
              <>
                <View style={{ height: 8, marginHorizontal: pad, borderRadius: 4, backgroundColor: 'rgba(255,255,255,.35)' }}>
                  <View style={{ position: 'absolute', top: 0, bottom: 0, left: x(arrive) - pad, width: x(out) - x(arrive), borderRadius: 4, backgroundColor: C.sun }} />
                  <View style={{ position: 'absolute', top: -13, left: x(arrive) - pad - 17, width: 34, height: 34, borderRadius: 17, backgroundColor: C.white, borderWidth: 9, borderColor: C.sun }} />
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: pad - 20, marginTop: 14 }}>
                  <Txt font={F.bold} size={16} color={C.white}>{clock(h.open)}</Txt>
                  <Txt font={F.text} size={16} color={C.white}>{t('Zieh die Sonne', 'Pull the sun', 'Потяни солнце')}</Txt>
                  <Txt font={F.bold} size={16} color={C.white}>{clock(h.close)}</Txt>
                </View>
              </>
            ) : null}
          </View>
        </View>
      </GestureDetector>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="radiogroup" style={{ flexGrow: 0, backgroundColor: C.forest }} contentContainerStyle={{ gap: 6, padding: 12 }}>
        {Array.from({ length: 14 }, (_, i) => plus(now.date, i)).map((d) => {
          const on = d === day, x1 = hours('therme', d, sauna === 1), extra = isSpecial('therme', d, sauna === 1);
          return (
            <Tap key={d} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${long(d, locale)}, ${clock(x1.open)}–${clock(x1.close)}, ${t('Sonnenuntergang', 'sunset', 'закат')} ${clock(sun(d).set)}`} onPress={() => { setDay(d); setWanted(null); }}
              style={{ width: 74, borderRadius: 20, alignItems: 'center', paddingVertical: 8, backgroundColor: on ? C.sun : 'transparent' }}>
              <Txt font={F.text} size={15} color={on ? C.forest : C.white}>{short(d, locale)}</Txt>
              <Txt font={F.big} size={25} color={on ? C.forest : C.white}>{fmtDay(d, locale, { day: 'numeric' }).replace('.', '')}</Txt>
              <Txt font={extra ? F.bold : F.text} size={14} color={on ? C.forest : extra ? C.sun : C.white}>{x1.open / 60}–{Math.floor(x1.close / 60)}{x1.close % 60 ? ':30' : ''}</Txt>
            </Tap>
          );
        })}
      </ScrollView>
      <View style={st.panel}>
        <Choice skin={skin} label={t('Bereich', 'Area', 'Зона')} value={sauna} onChange={setSauna} options={[{ value: 0, title: t('Thermalbad', 'Thermal baths', 'Термы') }, { value: 1, title: t('Mit Sauna', 'With sauna', 'С сауной') }]} />
        <Choice skin={skin} label={t('Dauer', 'Duration', 'Длительность')} value={usable} onChange={setTerm}
          options={([0, 1, 2] as Term[]).map((v) => { const p = price({ pool: 'therme', day, term: v, adults: 1, reduced: 0, sauna: sauna === 1 }); return { value: v, title: [t('90 Min.', '90 min', '90 мин'), t('3 Std.', '3 h', '3 ч'), t('Tag', 'Day', 'День')][v]!, note: p === null ? t('nicht heute', 'not sold', 'нет') : euro(p, locale), disabled: p === null }; })} />
        <Stepper skin={skin} title={t('Erwachsene', 'Adults', 'Взрослые')} value={adults} min={reduced ? 0 : 1} max={9} onChange={setAdults} />
        <Stepper skin={skin} title={t('Ermäßigt', 'Reduced', 'Льготные')} value={reduced} min={adults ? 0 : 1} max={9} onChange={setReduced} />
        <View style={st.total}>
          <View style={{ flex: 1 }}>
            <Txt font={F.text} color={C.white}>{long(day, locale)}</Txt>
            <Txt font={F.text} size={15} color={C.white}>{t(`Einlass bis ${clock(limit.last)}`, `Last entry ${clock(limit.last)}`, `Вход до ${clock(limit.last)}`)}</Txt>
          </View>
          <Txt accessibilityLiveRegion="polite" font={F.big} size={42} color={C.white}>{euro(total, locale)}</Txt>
        </View>
        {late ? <Txt font={F.bold} color={C.forest}>{t(`Ab 18 Uhr gibt es die Abendkarte: ${euro(late, locale)} pro Person.`, `From 18:00 there is an evening ticket: ${euro(late, locale)} per person.`, `С 18:00 есть вечерний билет: ${euro(late, locale)} с человека.`)}</Txt> : null}
        <Txt font={F.text} size={15} color={C.forest}>{t('Richtwert, kein Ticketkauf.', 'Guide price, no ticket sale.', 'Ориентировочно, без покупки билета.')}</Txt>
      </View>
      <View style={{ backgroundColor: C.paper, paddingHorizontal: 18, gap: 10 }}>
        {([[t('Becken, Sauna, Salzraum', 'Pools, sauna, salt room', 'Бассейны, сауна, соляная комната'), '/angebote'], [t('Anfahrt und Kontakt', 'Directions and contact', 'Проезд и контакты'), '/anfahrt']] as const).map(([title, path]) => (
          <Tap key={path} onPress={() => go('therme', path)} style={st.more}><Txt font={F.big} size={24} color={C.forest}>{title}</Txt></Tap>
        ))}
      </View>
    </ScrollView>
  );
}
const stars: [number, number, number][] = [[0.08, 170, 1.6], [0.2, 222, 1.2], [0.31, 188, 2], [0.44, 236, 1.3], [0.52, 178, 1.5], [0.63, 214, 2.1], [0.74, 172, 1.2], [0.83, 230, 1.7], [0.93, 190, 1.4], [0.15, 250, 1.1], [0.9, 140, 1.3], [0.7, 250, 1.2]];
const ridge = [0, 22, 0.08, 34, 0.15, 26, 0.24, 48, 0.31, 36, 0.4, 62, 0.45, 50, 0.52, 40, 0.61, 56, 0.68, 34, 0.78, 44, 0.86, 28, 0.94, 36, 1, 20];
const alps = (w: number, y: number) => `M0 ${y + 1}` + Array.from({ length: ridge.length / 2 }, (_, i) => `L${ridge[i * 2]! * w} ${y - ridge[i * 2 + 1]! * 0.8}`).join('') + `L${w} ${y + 1}Z`;

export function Offers() {
  const { t, locale } = useLang();
  const all = [
    [t('Therme', 'Thermal baths', 'Термы'), t('Außenbecken mit 34 °C und Panoramabecken', 'Outdoor pool at 34 °C and panoramic pool', 'Открытый бассейн 34 °C и панорамный бассейн'), t(`3 Stunden ab ${euro(16.5, locale)}`, `3 hours from ${euro(16.5, locale)}`, `3 часа от ${euro(16.5, locale)}`)],
    ['Sauna', t('Saunabereich mit Ruhe- und Abkühlzonen am Bodensee, ab 6 Jahren', 'Sauna area with rest and cooling zones by the lake, from age 6', 'Сауна с зонами отдыха и охлаждения у озера, с 6 лет'), t(`3 Stunden ab ${euro(27.5, locale)}`, `3 hours from ${euro(27.5, locale)}`, `3 часа от ${euro(27.5, locale)}`)],
    [t('Salzraum', 'Salt room', 'Соляная комната'), t('45 Minuten zusätzlich zum Ticket', '45 minutes on top of your ticket', '45 минут дополнительно к билету'), euro(9.5, locale)],
    ['Wellness', t('Termine direkt beim Betreiber', 'Appointments directly with the operator', 'Запись напрямую у оператора'), poolData.therme.tel],
  ];
  return (
    <ScrollView style={{ backgroundColor: C.forest }}>
      <LinearGradient colors={[C.forest, mix(SLATE, PINK, 0.1), mix(SLATE, PINK, 0.3)]} style={{ padding: 24, paddingTop: 34, paddingBottom: 220, gap: 30 }}>
        {all.map(([title, body, fact]) => (
          <View key={title} style={{ gap: 4 }}>
            <Txt accessibilityRole="header" font={F.big} size={36} color={C.white}>{title}</Txt>
            <Txt font={F.text} size={19} color={C.white}>{body}</Txt>
            <Txt font={F.bold} size={20} color={C.sun}>{fact}</Txt>
          </View>
        ))}
      </LinearGradient>
    </ScrollView>
  );
}

export function Way() {
  const { t } = useLang();
  const rows = [[t('Bus', 'Bus', 'Автобус'), t('Linie 5 bis zum Eingang. Aus der Schweiz: Linie 908 bis Sternenplatz, dann Linie 5.', 'Line 5 to the entrance. From Switzerland: line 908 to Sternenplatz, then line 5.', 'Линия 5 до входа. Из Швейцарии: 908 до Sternenplatz, затем линия 5.')], [t('Auto', 'Car', 'Авто'), t('Parkdeck gegenüber, kostenpflichtig', 'Paid parking deck opposite', 'Платная парковка напротив')], [t('Rad', 'Bike', 'Велосипед'), t('Stellplätze auch für E-Bikes', 'Stands, also for e-bikes', 'Парковка, в том числе для электровелосипедов')]];
  return (
    <ScrollView style={{ backgroundColor: C.paper }} contentContainerStyle={{ padding: 22, gap: 22, paddingBottom: 60 }}>
      <Txt accessibilityRole="header" font={F.big} size={40} color={C.forest}>{t('Zur Therme 2', 'Zur Therme 2', 'Zur Therme 2')}</Txt>
      {rows.map(([a, b]) => <View key={a} style={{ flexDirection: 'row', gap: 12 }}><Txt font={F.bold} size={19} color={C.forest} style={{ width: 96 }}>{a}</Txt><Txt font={F.text} size={18} color={C.forest} style={{ flex: 1 }}>{b}</Txt></View>)}
      <Contact skin={skin} {...poolData.therme} />
      <Tap accessibilityRole="link" onPress={() => open('https://www.stadtwerke-konstanz.de/bus/fahrplan/')} style={[st.more, { backgroundColor: C.forest }]}><Txt font={F.big} size={20} color={C.white}>{t('Busfahrplan öffnen', 'Open bus timetable', 'Открыть расписание автобусов')}</Txt></Tap>
      <About skin={skin} checked="25.12.2026" />
    </ScrollView>
  );
}
const st = StyleSheet.create({
  panel: { backgroundColor: C.paper, padding: 18, gap: 16 },
  total: { backgroundColor: C.forest, borderRadius: 22, paddingHorizontal: 20, paddingVertical: 14, flexDirection: 'row', alignItems: 'center' },
  more: { backgroundColor: C.pale, borderRadius: 22, paddingHorizontal: 20, minHeight: 68 },
});
