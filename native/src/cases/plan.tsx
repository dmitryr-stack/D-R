// Belegungsplan: a departure board for the pool. One line per lesson, one swipe per decision.
import { useRef, useState } from 'react';
import { ScrollView, Share, View } from 'react-native';
import Swipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { About, Tap, Txt, type Skin } from '@/core/ui';
import { Home, go } from '@/core/home';
import { pick, useLang, type T } from '@/core/i18n';
import { isInt, oneOf, useStored } from '@/core/store';
import { success } from '@/core/haptics';
import { Field } from '@/core/field';
import { shade, tint, wada } from '@/core/wada';
import { useNow } from '@/core/time';
import { clock, fmtDay, long, monday, plus, short, weekday } from '@/logic/dates';
import { bounds, bySchool, gaps, isoWeek, lessons, range, reasons, tally, upNext, validMarks, week, type Lesson, type Marks, type PoolId, type Status } from '@/logic/plan';

const { blueViolet: VIOLET, veniceGreen: GREEN, haysRusset: RUSSET, nileBlue: NILE } = wada.plan;
export const C = { violet: VIOLET, ink: shade(VIOLET, 0.68), deep: shade(VIOLET, 0.3), mist: tint(VIOLET, 0.88), paper: tint(VIOLET, 0.97), white: '#ffffff', arrived: GREEN, noshow: RUSSET, cancelled: NILE, planned: tint(VIOLET, 0.88) };
const GRAD = [tint(VIOLET, 0.08), VIOLET, C.deep] as const;
export const F = { text: 'Golos', bold: 'GolosBold', big: 'GolosBlack' };
export const skin: Skin = { ink: C.ink, on: C.violet, onInk: C.white, off: C.mist, font: F.text, bold: F.bold, radius: 14 };
const inkOn: Record<Status, string> = { planned: C.ink, arrived: C.ink, noshow: C.white, cancelled: C.ink };
const words = (t: T): Record<Status, string> => ({ planned: t('Offen', 'Open', 'Открыто'), arrived: t('War da', 'Attended', 'Были'), noshow: t('Fehlt', 'No-show', 'Не пришли'), cancelled: t('Abgesagt', 'Cancelled', 'Отменено') });

function usePlan() {
  const now = useNow();
  const [pool, setPool] = useStored<PoolId>('plan.pool', 'demo', oneOf('demo', 'kurs', 'club'));
  const [marks, setMarks] = useStored<Marks>('plan.marks', {}, validMarks);
  const [shift, setShift] = useStored('plan.shift', 0, isInt(-52, 52));
  const [dayIndex, setDayIndex] = useStored('plan.day', Math.min(4, weekday(now.date)), isInt(0, 4));
  const first = plus(monday(now.date), shift * 7);
  const mark = (x: Lesson, status: Status, reason?: string) => { setMarks({ ...marks, [x.id]: { status, ...(reason ? { reason } : {}) } }); if (status !== 'planned') success(); };
  return { now, pool, setPool, marks, mark, shift, setShift, dayIndex, setDayIndex, first, day: plus(first, dayIndex) };
}

function Pools({ value, onChange }: { value: PoolId; onChange: (p: PoolId) => void }) {
  const { t } = useLang();
  const all: [PoolId, string][] = [['demo', 'Sportbecken 2'], ['kurs', t('Kursbecken', 'Course pool', 'Учебный')], ['club', t('Vereine', 'Clubs', 'Клубы')]];
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t('Becken', 'Pool', 'Бассейн')} style={{ flexDirection: 'row' }}>
      {all.map(([id, title]) => {
        const on = id === value;
        return <Tap key={id} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => onChange(id)} style={{ flex: 1, alignItems: 'center', borderBottomWidth: 3, borderBottomColor: on ? C.cancelled : 'transparent' }}><Txt font={on ? F.bold : F.text} size={16} color={C.white}>{title}</Txt></Tap>;
      })}
    </View>
  );
}

export function Board() {
  const { t, locale } = useLang();
  const p = usePlan(), safe = useSafeAreaInsets();
  const [openId, setOpen] = useState<string | null>(null);
  const rows = lessons(p.day, p.pool, p.marks), n = tally(rows), isToday = p.day === p.now.date;
  const { active, next } = isToday ? upNext(rows, p.now.minute) : { active: null, next: null };
  const free = gaps(rows, bounds(p.pool));
  const headline = active ? t(`${active.name} ist im Wasser`, `${active.name} is in the water`, `${active.name} в воде`)
    : next ? t(`${next.name} kommt um ${clock(next.start)}`, `${next.name} at ${clock(next.start)}`, `${next.name} в ${clock(next.start)}`)
    : n.planned ? t(`${n.planned} noch offen`, `${n.planned} still open`, `Открыто: ${n.planned}`) : t('Alles erfasst', 'All recorded', 'Всё отмечено');
  const sub = active ? t(`Noch ${active.end - p.now.minute} Minuten, Klasse ${active.group}`, `${active.end - p.now.minute} minutes left, class ${active.group}`, `Ещё ${active.end - p.now.minute} мин, класс ${active.group}`)
    : next && next.start - p.now.minute <= 90 ? t(`In ${next.start - p.now.minute} Minuten, Klasse ${next.group}`, `In ${next.start - p.now.minute} minutes, class ${next.group}`, `Через ${next.start - p.now.minute} мин, класс ${next.group}`)
    : long(p.day, locale);
  return (
    <ScrollView style={{ backgroundColor: C.paper }} contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingBottom: 120, flexGrow: 1 }}>
      <Home color={C.white} />
      <Field colors={GRAD} style={{ paddingTop: safe.top + 16 }}>
        <View style={{ paddingHorizontal: 18, paddingBottom: 12, gap: 2 }}>
          <Txt font={F.text} size={16} color={C.mist}>{t('Belegungsplan', 'Pool schedule', 'План бассейна')}, {t('KW', 'week', 'неделя')} {isoWeek(p.day)}</Txt>
          <Txt accessibilityRole="header" accessibilityLiveRegion="polite" font={F.big} size={32} lh={1.15} color={C.white} style={{ letterSpacing: -0.8 }}>{headline}</Txt>
          <Txt font={F.text} size={18} color={C.white}>{sub}</Txt>
        </View>
        <Pools value={p.pool} onChange={(v) => { p.setPool(v); setOpen(null); }} />
      </Field>
      <View accessibilityRole="radiogroup" accessibilityLabel={t('Tag', 'Day', 'День')} style={{ flexDirection: 'row', backgroundColor: C.white }}>
        {[0, 1, 2, 3, 4].map((i) => {
          const d = plus(p.first, i), on = i === p.dayIndex, left = tally(lessons(d, p.pool, p.marks)).planned;
          return (
            <Tap key={d} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${long(d, locale)}, ${t(`${left} offen`, `${left} open`, `открыто ${left}`)}`} onPress={() => { p.setDayIndex(i); setOpen(null); }} style={{ flex: 1, alignItems: 'center', paddingVertical: 8, backgroundColor: on ? C.mist : C.white }}>
              <Txt font={on ? F.big : F.bold} size={17} color={on ? C.violet : C.ink}>{short(d, locale)}</Txt>
              <Txt font={F.text} size={14} color={C.ink}>{fmtDay(d, locale, { day: 'numeric', month: 'numeric' })}</Txt>
              <View style={{ flexDirection: 'row', gap: 3, height: 8, marginTop: 3 }}>{lessons(d, p.pool, p.marks).map((x) => <View key={x.id} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: x.status === 'planned' ? tint(VIOLET, 0.6) : C[x.status] }} />)}</View>
            </Tap>
          );
        })}
      </View>
      {rows.map((x) => <Line key={x.id} x={x} live={active?.id === x.id} expanded={openId === x.id} onToggle={() => setOpen(openId === x.id ? null : x.id)} onMark={(st, r) => { p.mark(x, st, r); if (st !== 'cancelled') setOpen(null); }} />)}
      <View style={{ padding: 18, gap: 10 }}>
        <Txt font={F.bold} size={17} color={C.ink}>{t('Freie Zeiten', 'Free times', 'Свободное время')}: {free.length ? free.map(range).join(', ') : t('keine', 'none', 'нет')}</Txt>
        <Txt font={F.text} size={15} color={C.ink}>{t('Nach rechts wischen: war da. Nach links: fehlt. Antippen: alle Möglichkeiten. Beispieldaten, gespeichert auf diesem Gerät.', 'Swipe right: attended. Swipe left: no-show. Tap for all options. Sample data, saved on this device.', 'Свайп вправо: были. Влево: не пришли. Нажатие: все варианты. Учебные данные, хранятся на устройстве.')}</Txt>
      </View>
    </ScrollView>
  );
}

/** What a swipe will record. Only the side being uncovered is visible. */
function Side({ status, label, x }: { status: 'arrived' | 'noshow'; label: string; x: SharedValue<number> }) {
  const left = status === 'arrived';
  const shown = useAnimatedStyle(() => ({ opacity: (left ? x.value > 0 : x.value < 0) ? 1 : 0 }));
  return <Animated.View aria-hidden style={[{ flex: 1, backgroundColor: C[status], justifyContent: 'center', alignItems: left ? 'flex-start' : 'flex-end', paddingHorizontal: 22 }, shown]}><Txt font={F.big} size={22} color={inkOn[status]}>{label}</Txt></Animated.View>;
}

function Line({ x, live, expanded, onToggle, onMark }: { x: Lesson; live: boolean; expanded: boolean; onToggle: () => void; onMark: (s: Status, reason?: string) => void }) {
  const { t, lang } = useLang();
  const ref = useRef<SwipeableMethods>(null), w = words(t), ink = C.ink;
  const dragged = useRef(0);
  const side = (status: 'arrived' | 'noshow') => (_: SharedValue<number>, x: SharedValue<number>) => <Side status={status} label={w[status]} x={x} />;
  const reason = reasons.find((r) => r[0] === x.reason);
  return (
    <View style={{ borderBottomWidth: 1, borderBottomColor: C.mist }}>
      <Swipeable ref={ref} friction={1.4} leftThreshold={90} rightThreshold={90} overshootFriction={8} renderLeftActions={side('arrived')} renderRightActions={side('noshow')} onSwipeableOpenStartDrag={() => { dragged.current = Date.now(); }}
        onSwipeableWillOpen={(dir) => { dragged.current = Date.now(); onMark(dir === 'right' ? 'arrived' : 'noshow'); ref.current?.close(); }}>
        <Tap dim={1} onPress={() => { if (Date.now() - dragged.current > 600) onToggle(); }} accessibilityState={{ expanded }} accessibilityLabel={`${range(x)}, ${x.name}, ${x.group}, ${w[x.status]}`} style={{ backgroundColor: live ? C.mist : C.white, minHeight: 76, paddingHorizontal: 18 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Txt font={F.big} size={27} color={ink} style={{ width: 84, letterSpacing: -0.8 }}>{clock(x.start)}</Txt>
            <View style={{ flex: 1 }}>
              <Txt font={F.bold} size={20} color={ink}>{x.name}</Txt>
              <Txt font={F.text} size={15} color={ink}>{x.group}, {t('bis', 'until', 'до')} {clock(x.end)}{reason ? `, ${pick(lang, reason)}` : ''}</Txt>
            </View>
            <View style={{ backgroundColor: live && x.status === 'planned' ? C.white : C[x.status], borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 }}><Txt font={F.bold} size={15} color={inkOn[x.status]}>{w[x.status]}</Txt></View>
          </View>
        </Tap>
      </Swipeable>
      {expanded ? (
        <View style={{ backgroundColor: C.mist, padding: 14, gap: 10 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['arrived', 'noshow', 'planned'] as const).map((k) => <Tap key={k} onPress={() => onMark(k)} style={{ flex: 1, minHeight: 60, alignItems: 'center', borderRadius: 14, backgroundColor: k === 'planned' ? C.white : C[k] }}><Txt font={F.bold} size={17} color={inkOn[k]}>{w[k]}</Txt></Tap>)}
          </View>
          <Txt font={F.bold} size={16} color={C.ink}>{t('Abgesagt wegen', 'Cancelled because of', 'Отменено, причина')}</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {reasons.map((r) => { const on = x.status === 'cancelled' && x.reason === r[0]; return <Tap key={r[0]} accessibilityState={{ selected: on }} onPress={() => onMark('cancelled', r[0])} style={{ paddingHorizontal: 14, borderRadius: 14, backgroundColor: on ? C.cancelled : C.white }}><Txt font={F.text} size={16} color={C.ink}>{pick(lang, r)}</Txt></Tap>; })}
          </View>
        </View>
      ) : null}
    </View>
  );
}

export function Week() {
  const { t, locale } = useLang();
  const p = usePlan(), safe = useSafeAreaInsets();
  const days = week(p.first, p.pool, p.marks), [min, max] = bounds(p.pool), H = 440, y = (m: number) => ((m - min) / (max - min)) * H;
  return (
    <ScrollView style={{ backgroundColor: C.white }} contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingBottom: 120 }}>
      <Field colors={GRAD} style={{ paddingTop: safe.top + 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingBottom: 12, gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Txt accessibilityRole="header" font={F.big} size={34} color={C.white}>{t('KW', 'Week', 'Неделя')} {isoWeek(p.first)}</Txt>
            <Txt font={F.bold} color={C.white}>{fmtDay(p.first, locale, { day: 'numeric', month: 'short' })} – {fmtDay(plus(p.first, 4), locale, { day: 'numeric', month: 'short' })}</Txt>
          </View>
          {([[-1, '‹', t('Vorige Woche', 'Previous week', 'Предыдущая неделя')], [1, '›', t('Nächste Woche', 'Next week', 'Следующая неделя')]] as const).map(([d, sign, label]) => <Tap key={d} accessibilityLabel={label} disabled={Math.abs(p.shift + d) > 52} onPress={() => p.setShift(p.shift + d)} style={{ width: 56, height: 56, borderRadius: 28, alignItems: 'center', backgroundColor: 'rgba(255,255,255,.18)' }}><Txt font={F.bold} size={30} lh={1.1} color={C.white}>{sign}</Txt></Tap>)}
        </View>
        <Pools value={p.pool} onChange={p.setPool} />
      </Field>
      <View style={{ flexDirection: 'row', paddingRight: 10, paddingTop: 12 }}>
        <View style={{ width: 34, height: H + 34, paddingTop: 34 }}>{Array.from({ length: (max - min) / 60 + 1 }, (_, i) => <Txt key={i} font={F.bold} size={14} color={C.ink} style={{ position: 'absolute', top: 24 + y(min + i * 60), width: 30, textAlign: 'right' }}>{(min + i * 60) / 60}</Txt>)}</View>
        {days.map((d, i) => (
          <View key={d.date} style={{ flex: 1, marginLeft: 4 }}>
            <Txt font={d.date === p.now.date ? F.big : F.bold} size={16} color={d.date === p.now.date ? C.violet : C.ink} style={{ textAlign: 'center', height: 34 }}>{short(d.date, locale)}</Txt>
            <View style={{ height: H, backgroundColor: C.paper, borderRadius: 12 }}>
              {d.rows.map((x) => (
                <Tap key={x.id} onPress={() => { p.setDayIndex(i); go('plan', '/'); }} accessibilityLabel={`${long(d.date, locale)}, ${range(x)}, ${x.name}, ${words(t)[x.status]}`}
                  style={{ position: 'absolute', left: 0, right: 0, top: y(x.start) + 1, height: y(x.end) - y(x.start) - 2, minHeight: 0, borderRadius: 12, backgroundColor: x.status === 'planned' ? tint(VIOLET, 0.8) : C[x.status], paddingHorizontal: 6, justifyContent: 'flex-start', paddingTop: 5 }}>
                  <Txt maxFontSizeMultiplier={1.1} numberOfLines={1} font={F.bold} size={14} color={inkOn[x.status]}>{x.name}</Txt>
                  <Txt maxFontSizeMultiplier={1.1} numberOfLines={1} font={F.text} size={14} color={inkOn[x.status]}>{x.group}</Txt>
                </Tap>
              ))}
              {d.date === p.now.date && p.now.minute > min && p.now.minute < max ? <View pointerEvents="none" style={{ position: 'absolute', left: -4, right: 0, top: y(p.now.minute), height: 3, borderRadius: 2, backgroundColor: C.violet }} /> : null}
            </View>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, padding: 18 }}>{(['planned', 'arrived', 'noshow', 'cancelled'] as const).map((k) => <View key={k} style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: k === 'planned' ? tint(VIOLET, 0.8) : C[k] }} /><Txt font={F.text} size={15} color={C.ink}>{words(t)[k]}</Txt></View>)}</View>
    </ScrollView>
  );
}

export function Report() {
  const { t, lang, locale } = useLang();
  const p = usePlan(), safe = useSafeAreaInsets(), w = words(t);
  const rows = week(p.first, p.pool, p.marks).flatMap((d) => d.rows), n = tally(rows), done = n.arrived + n.noshow + n.cancelled, schools = bySchool(rows);
  const because = reasons.map((r) => ({ r, n: rows.filter((x) => x.status === 'cancelled' && x.reason === r[0]).length })).filter((x) => x.n);
  const text = [`${t('Belegungsplan', 'Pool schedule', 'План бассейна')} ${t('KW', 'week', 'неделя')} ${isoWeek(p.first)}`, ...schools.map((s) => `${s.name}: ${w.arrived} ${s.arrived}, ${w.noshow} ${s.noshow}, ${w.cancelled} ${s.cancelled}, ${w.planned} ${s.planned}`)].join('\n');
  return (
    <ScrollView style={{ backgroundColor: C.white }} contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingBottom: 120 }}>
      <Field colors={GRAD} style={{ paddingTop: safe.top + 16, paddingHorizontal: 18, paddingBottom: 22, gap: 18 }}>
        <View>
          <Txt font={F.text} size={17} color={C.white}>{t('KW', 'Week', 'Неделя')} {isoWeek(p.first)}, {fmtDay(p.first, locale, { day: 'numeric', month: 'long' })}</Txt>
          <Txt accessibilityRole="header" font={F.big} size={36} lh={1.15} color={C.white} style={{ letterSpacing: -1 }}>{t(`${done} von ${rows.length} erfasst`, `${done} of ${rows.length} recorded`, `Отмечено ${done} из ${rows.length}`)}</Txt>
        </View>
        <View style={{ flexDirection: 'row', gap: 18 }}>{(['arrived', 'noshow', 'cancelled'] as const).map((k) => <View key={k} style={{ flex: 1, borderTopWidth: 5, borderTopColor: C[k], paddingTop: 8 }}><Txt font={F.big} size={36} color={C.white}>{n[k]}</Txt><Txt font={F.text} size={16} color={C.white}>{w[k]}</Txt></View>)}</View>
      </Field>
      <View style={{ padding: 18, gap: 18 }}>
        {schools.map((s) => (
          <View key={s.name} accessible accessibilityLabel={`${s.name}: ${w.arrived} ${s.arrived}, ${w.noshow} ${s.noshow}, ${w.cancelled} ${s.cancelled}, ${w.planned} ${s.planned}`} style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt font={F.bold} size={19} color={C.ink}>{s.name}</Txt><Txt font={F.text} size={16} color={C.ink}>{t(`${s.total - s.planned} von ${s.total}`, `${s.total - s.planned} of ${s.total}`, `${s.total - s.planned} из ${s.total}`)}</Txt></View>
            <View style={{ flexDirection: 'row', gap: 4, height: 18 }}>{(['arrived', 'noshow', 'cancelled', 'planned'] as const).flatMap((k) => Array.from({ length: s[k] }, (_, i) => <View key={k + i} style={{ flex: 1, borderRadius: 9, backgroundColor: k === 'planned' ? C.mist : C[k] }} />))}</View>
          </View>
        ))}
        {because.length ? <View style={{ gap: 6 }}><Txt font={F.big} size={24} color={C.ink}>{t('Gründe', 'Reasons', 'Причины')}</Txt>{because.map((x) => <Txt key={x.r[0]} font={F.text} color={C.ink}>{x.n} × {pick(lang, x.r)}</Txt>)}</View> : null}
        <Tap onPress={() => void Share.share({ message: text }).catch(() => {})} style={{ backgroundColor: C.violet, minHeight: 58, borderRadius: 14, alignItems: 'center' }}><Txt font={F.bold} size={18} color={C.white}>{t('Wochenbericht teilen', 'Share weekly report', 'Поделиться отчётом')}</Txt></Tap>
        <About skin={skin} checked="25.12.2026" />
      </View>
    </ScrollView>
  );
}
