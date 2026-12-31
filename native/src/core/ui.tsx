import type { ReactNode } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View, type PressableProps, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { langs, useLang } from './i18n';
import { tick } from './haptics';

/** Text with a family, size and colour. Large display text stops growing earlier than body text. */
export function Txt({ font, size = 17, color, lh, style, ...rest }: TextProps & { font?: string; size?: number; color?: string; lh?: number }) {
  return <Text maxFontSizeMultiplier={size >= 28 ? 1.3 : 1.8} {...rest} style={[{ fontFamily: font, fontSize: size, color, lineHeight: Math.round(size * (lh ?? (size >= 28 ? 1.08 : 1.35))) }, style]} />;
}

/** The browser reads ARIA attributes, phones read accessibilityState. This hands the same state to both. */
const aria = (x: PressableProps['accessibilityState']) => (Platform.OS !== 'web' || !x ? {} : { 'aria-checked': x.checked ?? undefined, 'aria-selected': x.selected, 'aria-expanded': x.expanded ?? undefined, 'aria-disabled': x.disabled ?? undefined });
/** Name and value of a draggable time control, again for both. */
export const slider = (label: string, text: string, now: number, min: number, max: number) => ({
  accessible: true, accessibilityRole: 'adjustable' as const, accessibilityLabel: label,
  ...(Platform.OS === 'web' ? { 'aria-valuetext': text, 'aria-valuenow': now, 'aria-valuemin': min, 'aria-valuemax': max } : { accessibilityValue: { text } }),
});

export function Tap({ onPress, style, children, dim = 0.7, ...rest }: Omit<PressableProps, 'style' | 'children'> & { style?: StyleProp<ViewStyle>; children: ReactNode; dim?: number }) {
  return (
    <Pressable accessibilityRole="button" {...rest} {...aria(rest.accessibilityState)} onPress={(e) => { tick(); onPress?.(e); }}
      style={({ pressed }) => [s.tap, style, pressed && { opacity: dim }, rest.disabled && { opacity: 0.4 }]}>
      {children}
    </Pressable>
  );
}

export type Skin = { ink: string; on: string; onInk: string; off: string; font: string; bold: string; radius: number };

export function Choice<V extends string | number>({ options, value, onChange, skin, label }: {
  options: { value: V; title: string; note?: string; disabled?: boolean }[]; value: V; onChange: (v: V) => void; skin: Skin; label: string;
}) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={s.row}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Tap key={o.value} disabled={o.disabled} accessibilityRole="radio" accessibilityState={{ checked: on, disabled: o.disabled }} accessibilityLabel={o.note ? `${o.title}, ${o.note}` : o.title}
            onPress={() => onChange(o.value)} style={[s.choice, { borderRadius: skin.radius, backgroundColor: on ? skin.on : skin.off }]}>
            <Txt font={skin.bold} size={16} color={on ? skin.onInk : skin.ink} style={s.center}>{o.title}</Txt>
            {o.note ? <Txt font={skin.font} size={14} color={on ? skin.onInk : skin.ink} style={s.center}>{o.note}</Txt> : null}
          </Tap>
        );
      })}
    </View>
  );
}

export function Stepper({ title, note, value, min = 0, max, onChange, skin }: { title: string; note?: string; value: number; min?: number; max: number; onChange: (n: number) => void; skin: Skin }) {
  const { t } = useLang();
  const button = (d: 1 | -1) => (
    <Tap disabled={d < 0 ? value <= min : value >= max} onPress={() => onChange(value + d)} accessibilityLabel={`${title}: ${d < 0 ? t('weniger', 'less', 'меньше') : t('mehr', 'more', 'больше')}`}
      style={[s.round, { backgroundColor: d > 0 ? skin.on : skin.off }]}>
      <Txt font={skin.bold} size={26} lh={1.1} color={d > 0 ? skin.onInk : skin.ink}>{d < 0 ? '−' : '+'}</Txt>
    </Tap>
  );
  return (
    <View style={[s.row, { alignItems: 'center' }]}>
      <View style={{ flex: 1 }}>
        <Txt font={skin.bold} size={18} color={skin.ink}>{title}</Txt>
        {note ? <Txt font={skin.font} size={14} color={skin.ink}>{note}</Txt> : null}
      </View>
      {button(-1)}
      <Txt accessibilityLiveRegion="polite" font={skin.bold} size={26} lh={1.1} color={skin.ink} style={{ minWidth: 30, textAlign: 'center' }}>{value}</Txt>
      {button(1)}
    </View>
  );
}

export const open = (url: string) => { void Linking.openURL(url).catch(() => {}); };
export const mapUrl = (address: string) => (Platform.OS === 'ios' ? 'https://maps.apple.com/?daddr=' : 'https://www.google.com/maps/dir/?api=1&destination=') + encodeURIComponent(address);
export const telUrl = (tel: string) => 'tel:' + tel.replace(/\s/g, '');

/** Address and the ways to reach the place, as large rows. */
export function Contact({ address, tel, email, site, skin }: { address: string; tel: string; email: string; site?: string; skin: Skin }) {
  const { t } = useLang();
  const rows = [
    [t('Route öffnen', 'Get directions', 'Проложить маршрут'), address, mapUrl(address)],
    [t('Anrufen', 'Call', 'Позвонить'), tel, telUrl(tel)],
    [t('E-Mail schreiben', 'Write an email', 'Написать письмо'), email, 'mailto:' + email],
    ...(site ? [[t('Website öffnen', 'Open website', 'Открыть сайт'), site.replace(/^https:\/\/(www\.)?|\/$/g, ''), site]] : []),
  ] as [string, string, string][];
  return (
    <View style={{ gap: 2, borderRadius: skin.radius, overflow: 'hidden' }}>
      {rows.map(([title, detail, url]) => (
        <Tap key={title} accessibilityRole="link" onPress={() => open(url)} style={[s.link, { backgroundColor: skin.off }]}>
          <Txt font={skin.bold} size={18} color={skin.ink}>{title}</Txt>
          <Txt font={skin.font} size={16} color={skin.ink}>{detail}</Txt>
        </Tap>
      ))}
    </View>
  );
}

/** Language choice and the honest note about what this app is. */
export function About({ skin, checked }: { skin: Skin; checked: string }) {
  const { lang, setLang, t } = useLang();
  return (
    <View style={{ gap: 12 }}>
      <Choice skin={skin} label={t('Sprache', 'Language', 'Язык')} value={lang} onChange={setLang}
        options={langs.map((l) => ({ value: l, title: { de: 'Deutsch', en: 'English', ru: 'Русский' }[l] }))} />
      <Txt font={skin.font} size={14} color={skin.ink}>
        {t(`Unabhängiges Designkonzept von D | R, keine offizielle App. Angaben geprüft am ${checked}, ohne Gewähr. Alles bleibt auf diesem Gerät.`,
          `Independent design concept by D | R, not an official app. Details checked on ${checked}, no guarantee. Everything stays on this device.`,
          `Независимый дизайн-концепт D | R, не официальное приложение. Данные проверены ${checked}, без гарантии. Всё хранится только на этом устройстве.`)}
      </Txt>
    </View>
  );
}

export const s = StyleSheet.create({
  tap: { minHeight: 48, justifyContent: 'center' },
  row: { flexDirection: 'row', gap: 8 },
  center: { textAlign: 'center' } as TextStyle,
  choice: { flex: 1, minHeight: 52, paddingHorizontal: 6, paddingVertical: 8 },
  round: { width: 52, height: 52, minHeight: 52, borderRadius: 26, alignItems: 'center' },
  link: { paddingHorizontal: 18, paddingVertical: 12, minHeight: 64 },
});
