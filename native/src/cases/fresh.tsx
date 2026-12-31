// Freshbites: one bowl on the table. Every choice below changes the drawing and the price above.
import { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { About, Choice, Contact, Tap, Txt, type Skin } from '@/core/ui';
import { Home, go } from '@/core/home';
import { Field } from '@/core/field';
import { pick, useLang, type T } from '@/core/i18n';
import { useStored } from '@/core/store';
import { success } from '@/core/haptics';
import { useNow } from '@/core/time';
import { mix, shade, tint, wada } from '@/core/wada';
import { clock, euro, weekday } from '@/logic/dates';
import { MAX_EXTRAS, addOn, bases, cafe, cafeHours, cents, dishes, dressings, extras, groups, start, styles, toggleExtra, validBowl, type Base, type Bowl, type Dressing, type Extra, type Style } from '@/logic/fresh';

const { duskyGreen: DUSK, cossackGreen: LEAF, creamYellow: CREAM, oliveOcher: OCHER } = wada.fresh;
export const C = { green: DUSK, deep: shade(DUSK, 0.38), ink: shade(DUSK, 0.45), leaf: LEAF, cream: CREAM, ocher: OCHER, butter: tint(CREAM, 0.78), paper: tint(CREAM, 0.93), white: '#ffffff' };
export const F = { text: 'Golos', bold: 'GolosBold', big: 'Unbounded' };
export const skin: Skin = { ink: C.ink, on: C.green, onInk: C.white, off: C.butter, font: F.text, bold: F.bold, radius: 24 };
const GRAD = [tint(DUSK, 0.07), DUSK, C.deep] as const;

export const useBowl = () => useStored<Bowl>('fresh.bowl', start, validBowl);
const allSaved = (v: unknown) => Array.isArray(v) && v.length <= 6 && v.every(validBowl);
export const openNow = (t: T, now: { date: string; minute: number }) => {
  const [a, b] = cafeHours(weekday(now.date));
  return now.minute < a ? t(`Café öffnet um ${clock(a)}`, `Café opens at ${clock(a)}`, `Кафе откроется в ${clock(a)}`) : now.minute < b ? t(`Café offen bis ${clock(b)}`, `Café open until ${clock(b)}`, `Кафе открыто до ${clock(b)}`) : t('Café hat für heute zu', 'Café is closed for today', 'Кафе сегодня закрыто');
};

export function Drawing({ bowl, size }: { bowl: Bowl; size: number }) {
  const { base, extras: ex, style, dressing } = bowl;
  const dots = (n: number, x: number, y: number, r: number, f: (px: number, py: number, i: number) => React.ReactNode) =>
    Array.from({ length: n }, (_, i) => { const a = i * 2.4, d = r * Math.sqrt((i + 0.4) / n); return f(x + Math.cos(a) * d, y + Math.sin(a) * d, i); });
  const grain = { rice: tint(CREAM, 0.88), quinoa: mix(OCHER, '#ffffff', 0.45), sweetPotato: CREAM }[base];
  const spots: [number, number][] = [[62, 78], [140, 64], [146, 138]];
  const topping: Record<Extra, (x: number, y: number) => React.ReactNode> = {
    cucumber: (x, y) => dots(6, x, y, 25, (a, b, i) => <G key={i}><Circle cx={a} cy={b} r={12} fill={LEAF} /><Circle cx={a} cy={b} r={9.5} fill={tint(LEAF, 0.72)} /><Circle cx={a} cy={b} r={4} fill={tint(LEAF, 0.5)} /></G>),
    chickpeas: (x, y) => dots(13, x, y, 29, (a, b, i) => <G key={i}><Circle cx={a} cy={b} r={6.5} fill={OCHER} /><Circle cx={a - 1.6} cy={b - 1.8} r={2.6} fill={tint(OCHER, 0.5)} /></G>),
    carrot: (x, y) => dots(12, x, y, 25, (a, b, i) => <Rect key={i} x={a - 15} y={b - 3} width={30} height={6} rx={3} fill={i % 2 ? CREAM : shade(CREAM, 0.12)} transform={`rotate(${i * 47} ${a} ${b})`} />),
    avocado: (x, y) => [0, 1, 2, 3].map((i) => <G key={i} transform={`translate(${x - 26 + i * 15} ${y}) rotate(${-16 + i * 9})`}><Path d="M0-27C15-20 16 18 0 27C7 13 7-13 0-27Z" fill={LEAF} /><Path d="M1.5-23C12-16 12.500 15 1.500 23C7 11 7-11 1.500-23Z" fill={tint(LEAF, 0.62)} /></G>),
  };
  const main: Record<Style, React.ReactNode> = {
    veggy: dots(9, 70, 146, 28, (a, b, i) => <Path key={i} d={`M${a} ${b - 13}q12 5 7 17q-11 5-14-4q0-10 7-13Z`} fill={i % 2 ? LEAF : shade(LEAF, 0.2)} />),
    chicken: [0, 1, 2, 3, 4].map((i) => <G key={i} transform={`translate(${46 + i * 12} ${136 + i * 5}) rotate(24)`}><Rect x={-6} y={-24} width={13} height={48} rx={6} fill={shade(CREAM, 0.14)} /><Rect x={-4} y={-21} width={9} height={42} rx={4} fill={tint(CREAM, 0.5)} /></G>),
    'pulled-beef': dots(20, 70, 146, 28, (a, b, i) => <Rect key={i} x={a - 13} y={b - 2.500} width={26} height={5} rx={2.500} fill={i % 3 ? shade(OCHER, 0.5) : shade(CREAM, 0.42)} transform={`rotate(${i * 31} ${a} ${b})`} />),
    'mix-your-bowl': dots(10, 70, 146, 28, (a, b, i) => <Circle key={i} cx={a} cy={b} r={8} fill={[LEAF, OCHER, CREAM][i % 3]} />),
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 210 210">
      <Defs><ClipPath id="in"><Circle cx={105} cy={105} r={86} /></ClipPath><RadialGradient id="rim" cx="38%" cy="30%" r="80%"><Stop offset="0" stopColor={tint(CREAM, 0.95)} /><Stop offset="1" stopColor={tint(CREAM, 0.55)} /></RadialGradient></Defs>
      <Ellipse cx={108} cy={116} rx={96} ry={92} fill={shade(DUSK, 0.6)} opacity={0.35} />
      <Circle cx={105} cy={105} r={98} fill="url(#rim)" /><Circle cx={105} cy={105} r={86} fill={shade(DUSK, 0.15)} />
      <G clipPath="url(#in)">
        <Circle cx={105} cy={105} r={78} fill={grain} />
        {dots(90, 105, 105, 78, (a, b, i) => base === 'sweetPotato' ? (i % 3 ? null : <Rect key={i} x={a - 7} y={b - 7} width={14} height={14} rx={3} fill={shade(CREAM, i % 2 ? 0.1 : 0.02)} transform={`rotate(${i * 23} ${a} ${b})`} />) : <Ellipse key={i} cx={a} cy={b} rx={base === 'rice' ? 5 : 2.600} ry={2} fill={base === 'rice' ? '#ffffff' : shade(OCHER, 0.12)} transform={`rotate(${i * 37} ${a} ${b})`} />)}
        {main[style]}
        {ex.map((e, i) => <G key={e}>{topping[e](...spots[i]!)}</G>)}
        {dressing !== 'none' ? <Path d="M34 92C62 70 70 122 96 100S130 82 144 108S170 128 184 104" fill="none" stroke={dressing === 'lemon' ? tint(CREAM, 0.72) : shade(DUSK, 0.62)} strokeWidth={6} strokeLinecap="round" opacity={0.92} /> : null}
      </G>
    </Svg>
  );
}

export function Builder() {
  const { t, lang, locale } = useLang();
  const safe = useSafeAreaInsets(), now = useNow();
  const [bowl, set] = useBowl();
  const [saved, setSaved] = useStored<Bowl[]>('fresh.saved', [], allSaved);
  const extra = Object.values(bowl.addOns).reduce((a, b) => a + b, 0), key = JSON.stringify(bowl), isSaved = saved.some((b) => JSON.stringify(b) === key);
  const words = (b: Bowl) => [pick(lang, bases[b.base]), ...b.extras.map((e) => pick(lang, extras[e])), ...(b.dressing === 'none' ? [] : [pick(lang, dressings[b.dressing])])].join(', ');
  const H = ({ children }: { children: string }) => <Txt accessibilityRole="header" font={F.big} size={21} color={C.ink}>{children}</Txt>;
  return (
    <ScrollView style={{ backgroundColor: C.paper }} contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingBottom: 60 }}>
      <Home color={C.white} />
      <Field colors={GRAD} style={{ paddingTop: safe.top + 14, paddingBottom: 46, overflow: 'hidden' }}>
        <View style={{ paddingHorizontal: 20 }}>
          <Txt font={F.text} size={17} color={C.cream}>Freshbites</Txt>
          <Txt font={F.text} size={17} color={C.white}>{openNow(t, now)}</Txt>
        </View>
        <View accessible accessibilityRole="image" accessibilityLabel={`${pick(lang, styles[bowl.style])}: ${words(bowl)}`} style={{ alignItems: 'center', marginVertical: 6 }}><Drawing bowl={bowl} size={268} /></View>
        <View style={{ paddingHorizontal: 20 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
            <Txt font={F.big} size={22} lh={1.2} color={C.white} style={{ flex: 1 }}>{pick(lang, styles[bowl.style])}</Txt>
            <Txt accessibilityLiveRegion="polite" font={F.big} size={34} color={C.cream}>{euro(cents(bowl) / 100, locale)}</Txt>
          </View>
          <Txt font={F.text} size={17} color={C.white}>{words(bowl)}{extra ? t(`, dazu ${extra} von der Karte`, `, plus ${extra} from the menu`, `, ещё из меню: ${extra}`) : ''}</Txt>
        </View>
      </Field>
      <View style={{ backgroundColor: C.paper, borderTopLeftRadius: 28, borderTopRightRadius: 28, marginTop: -26, padding: 18, paddingTop: 24, gap: 14 }}>
        <H>{t('Deine Bowl', 'Your bowl', 'Твой боул')}</H>
        {([['veggy', 'chicken'], ['pulled-beef', 'mix-your-bowl']] as Style[][]).map((row) => (
          <Choice key={row[0]} skin={skin} label={t('Bowl', 'Bowl', 'Боул')} value={bowl.style} onChange={(style) => set({ ...bowl, style })} options={row.map((v) => ({ value: v, title: pick(lang, styles[v]), note: euro(dishes.find((d) => d.id === v)!.cents / 100, locale) }))} />
        ))}
        <H>{t('Darunter', 'Underneath', 'Основа')}</H>
        <Choice skin={skin} label={t('Basis', 'Base', 'Основа')} value={bowl.base} onChange={(base) => set({ ...bowl, base })} options={(Object.keys(bases) as Base[]).map((v) => ({ value: v, title: pick(lang, bases[v]) }))} />
        <H>{t(`Darauf, ${bowl.extras.length} von ${MAX_EXTRAS}`, `On top, ${bowl.extras.length} of ${MAX_EXTRAS}`, `Сверху, ${bowl.extras.length} из ${MAX_EXTRAS}`)}</H>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {(Object.keys(extras) as Extra[]).map((e) => {
            const on = bowl.extras.includes(e);
            return <Tap key={e} accessibilityRole="checkbox" accessibilityState={{ checked: on }} disabled={!on && bowl.extras.length >= MAX_EXTRAS} onPress={() => set(toggleExtra(bowl, e))} style={{ width: '48.5%', flexGrow: 1, minHeight: 54, borderRadius: 24, alignItems: 'center', backgroundColor: on ? C.leaf : C.butter }}><Txt font={F.bold} size={17} color={on ? C.white : C.ink}>{pick(lang, extras[e])}</Txt></Tap>;
          })}
        </View>
        <H>{t('Dressing', 'Dressing', 'Соус')}</H>
        <Choice skin={skin} label="Dressing" value={bowl.dressing} onChange={(dressing) => set({ ...bowl, dressing })} options={(Object.keys(dressings) as Dressing[]).map((v) => ({ value: v, title: pick(lang, dressings[v]) }))} />
        <Tap disabled={isSaved || saved.length >= 6} onPress={() => { setSaved([...saved, bowl]); success(); }} style={{ minHeight: 60, borderRadius: 30, backgroundColor: C.cream, alignItems: 'center', marginTop: 6 }}><Txt font={F.big} size={17} color={C.ink}>{isSaved ? t('Gemerkt', 'Saved', 'Сохранено') : t('Bowl merken', 'Save bowl', 'Сохранить боул')}</Txt></Tap>
        {saved.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18 }} contentContainerStyle={{ paddingHorizontal: 18, gap: 10 }}>
            {saved.map((b, i) => (
              <View key={i} style={{ width: 124, alignItems: 'center' }}>
                <Tap onPress={() => set(b)} accessibilityLabel={`${pick(lang, styles[b.style])}: ${words(b)}, ${euro(cents(b) / 100, locale)}`} style={{ alignItems: 'center' }}><Drawing bowl={b} size={104} /><Txt font={F.bold} size={15} color={C.ink}>{euro(cents(b) / 100, locale)}</Txt></Tap>
                <Tap onPress={() => setSaved(saved.filter((_, j) => j !== i))}><Txt font={F.text} size={15} color={C.ink}>{t('Entfernen', 'Remove', 'Убрать')}</Txt></Tap>
              </View>
            ))}
          </ScrollView>
        ) : null}
        {([[t('Karte mit allen Preisen', 'Menu with all prices', 'Меню со всеми ценами'), '/karte'], [t('Café und Anfahrt', 'Café and directions', 'Кафе и как добраться'), '/cafe']] as const).map(([title, path]) => <Tap key={path} onPress={() => go('fresh', path)} style={{ minHeight: 64, borderRadius: 24, backgroundColor: C.butter, paddingHorizontal: 20 }}><Txt font={F.bold} size={19} color={C.ink}>{title}</Txt></Tap>)}
        <Txt font={F.text} size={15} color={C.ink}>{t('Hier wird nichts bestellt. Zeig die Bowl einfach an der Theke.', 'Nothing is ordered here. Just show the bowl at the counter.', 'Здесь ничего не заказывается. Покажи боул на кассе.')}</Txt>
      </View>
    </ScrollView>
  );
}

export function Menu() {
  const { t, lang, locale } = useLang();
  const [bowl, set] = useBowl();
  const [q, setQ] = useState('');
  const hit = dishes.filter((d) => d.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <ScrollView style={{ backgroundColor: C.paper }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 30, paddingBottom: 60, gap: 8 }}>
      <Txt accessibilityRole="header" font={F.big} size={30} color={C.ink}>{t('Karte', 'Menu', 'Меню')}</Txt>
      <TextInput value={q} onChangeText={setQ} placeholder={t('Suchen', 'Search', 'Поиск')} accessibilityLabel={t('Karte durchsuchen', 'Search the menu', 'Поиск по меню')} placeholderTextColor={mix(C.ink, '#ffffff', 0.25)} style={{ fontFamily: F.text, fontSize: 18, color: C.ink, backgroundColor: C.butter, borderRadius: 24, paddingHorizontal: 20, minHeight: 54 }} />
      {Object.entries(groups).map(([id, title]) => {
        const rows = hit.filter((d) => d.group === id);
        return rows.length ? (
          <View key={id} style={{ marginTop: 14 }}>
            <Txt accessibilityRole="header" font={F.big} size={20} color={C.leaf}>{pick(lang, title)}</Txt>
            {rows.map((d) => {
              const n = bowl.addOns[d.id] ?? 0, add = d.group !== 'bowls' || d.id.includes('salad');
              return (
                <View key={d.id} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 58, borderBottomWidth: 1, borderBottomColor: C.butter, gap: 4 }}>
                  <View style={{ flex: 1 }}><Txt font={n ? F.bold : F.text} size={18} color={C.ink}>{d.name}</Txt><Txt font={F.bold} size={16} color={C.ink}>{euro(d.cents / 100, locale)}</Txt></View>
                  {add ? <>
                    {n ? <><Tap accessibilityLabel={`${d.name}: ${t('weniger', 'less', 'меньше')}`} onPress={() => set(addOn(bowl, d.id, -1))} style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', backgroundColor: C.butter }}><Txt font={F.bold} size={24} lh={1.1} color={C.ink}>−</Txt></Tap><Txt font={F.bold} size={20} color={C.ink} style={{ width: 30, textAlign: 'center' }}>{n}</Txt></> : null}
                    <Tap disabled={n >= 9} accessibilityLabel={`${d.name}: ${t('dazu', 'add', 'добавить')}`} onPress={() => set(addOn(bowl, d.id, 1))} style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', backgroundColor: C.green }}><Txt font={F.bold} size={24} lh={1.1} color={C.white}>+</Txt></Tap>
                  </> : null}
                </View>
              );
            })}
          </View>
        ) : null;
      })}
      {hit.length ? null : <Txt font={F.text} size={18} color={C.ink}>{t('Nichts gefunden. Versuch ein kürzeres Wort.', 'Nothing found. Try a shorter word.', 'Ничего не найдено. Попробуй слово короче.')}</Txt>}
    </ScrollView>
  );
}

export function Cafe() {
  const { t } = useLang();
  const now = useNow();
  return (
    <ScrollView style={{ backgroundColor: C.paper }} contentContainerStyle={{ padding: 20, paddingTop: 30, paddingBottom: 60, gap: 20 }}>
      <Txt accessibilityRole="header" font={F.big} size={28} lh={1.2} color={C.ink}>{openNow(t, now)}</Txt>
      {[[t('Montag bis Samstag', 'Monday to Saturday', 'Понедельник – суббота'), 720, 1200], [t('Sonntag', 'Sunday', 'Воскресенье'), 540, 870]].map(([a, b, c]) => <View key={a} style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt font={F.text} size={18} color={C.ink}>{a}</Txt><Txt font={F.bold} size={18} color={C.ink}>{clock(b as number)}–{clock(c as number)}</Txt></View>)}
      <Contact skin={skin} {...cafe} />
      <About skin={skin} checked="26.12.2026" />
    </ScrollView>
  );
}
