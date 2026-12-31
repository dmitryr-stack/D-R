// The Salon: the price list is the app. Tap what you want and the header adds it up; the note tab turns it into a message.
import { useState } from 'react';
import { ScrollView, Share, TextInput, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { About, Choice, Contact, Tap, Txt, open, type Skin } from '@/core/ui';
import { Home, go } from '@/core/home';
import { Field } from '@/core/field';
import { pick, useLang } from '@/core/i18n';
import { isStrings, oneOf, useStored } from '@/core/store';
import { shade, tint, wada } from '@/core/wada';
import { euro } from '@/logic/dates';
import { contact, items, menu, total, type Item, type Level } from '@/logic/salon';

const { pansyPurple: PANSY, hermosaPink: ROSE, sudanBrown: BROWN } = wada.salon;
export const C = { wine: PANSY, deep: shade(PANSY, 0.42), ink: shade(PANSY, 0.55), rose: ROSE, blush: tint(ROSE, 0.62), paper: tint(ROSE, 0.88), brown: BROWN, white: '#ffffff' };
export const F = { text: 'Golos', bold: 'GolosBold', big: 'Oranienbaum' };
export const skin: Skin = { ink: C.ink, on: C.wine, onInk: C.white, off: C.blush, font: F.text, bold: F.bold, radius: 4 };
const GRAD = [tint(PANSY, 0.08), PANSY, C.deep] as const;
const lift = { backgroundColor: C.paper, borderTopLeftRadius: 28, borderTopRightRadius: 28, marginTop: -26, paddingTop: 22 } as const;

export function useNote() {
  const [ids, setIds] = useStored<string[]>('salon.ids', [], (v) => isStrings(v) && (v as string[]).every((id) => items.some((x) => x.id === id)));
  const [level, setLevel] = useStored<Level>('salon.level', 'stylist', oneOf('stylist', 'master'));
  return { ids, level, setLevel, toggle: (id: string) => setIds(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]), clear: () => setIds([]), sum: total(ids, level) };
}
const usePrice = () => {
  const { t, locale } = useLang();
  const ask = t('auf Anfrage', 'on request', 'по запросу');
  return { price: (x: Item, level: Level) => (x[level] === null ? ask : (x.from ? t('ab ', 'from ', 'от ') : '') + euro(x[level]! / 100, locale)),
    sumText: (s: ReturnType<typeof total>) => (s.cents ? (s.from ? t('ab ', 'from ', 'от ') : '') + euro(s.cents / 100, locale) : s.onRequest ? ask : euro(0, locale)) };
};

export function Prices() {
  const { t, lang } = useLang();
  const safe = useSafeAreaInsets(), note = useNote(), { price, sumText } = usePrice();
  const [group, setGroup] = useState('cut');
  const list = menu.find((g) => g.id === group)!, n = note.ids.length;
  return (
    <ScrollView style={{ backgroundColor: C.paper }} contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingBottom: 120 }}>
      <Home color={C.white} />
      <View style={{ height: 356 + safe.top, backgroundColor: C.deep }}>
        <Image source={require('#/salon/hair.webp')} contentFit="cover" contentPosition="top" accessibilityLabel="" accessible={false} style={{ position: 'absolute', top: 0, bottom: 0, right: 0, width: '78%' }} />
        <LinearGradient colors={[C.deep, PANSY + 'e6', PANSY + '00']} locations={[0.16, 0.5, 1]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ position: 'absolute', inset: 0 }} />
        <LinearGradient colors={[C.deep + '00', C.deep]} locations={[0.35, 1]} style={{ position: 'absolute', inset: 0 }} />
        <View style={{ flex: 1, paddingTop: safe.top + 16, paddingHorizontal: 20, paddingBottom: 46, justifyContent: 'space-between' }}>
          <Txt accessibilityRole="header" font={F.big} size={58} lh={0.96} color={C.white}>The{'\n'}Salon</Txt>
          <View accessible accessibilityLiveRegion="polite">
            <Txt font={F.big} size={52} lh={1.1} color={C.white}>{n ? sumText(note.sum) : t('Such dir was aus', 'Pick what you like', 'Выбери услуги')}</Txt>
            <Txt font={F.text} size={17} color={C.rose}>{n ? t(`${n} ${n === 1 ? 'Leistung' : 'Leistungen'} auf deinem Zettel`, `${n} on your note`, `Выбрано услуг: ${n}`) : t('Antippen, die Summe steht dann hier.', 'Tap a service and the total appears here.', 'Нажми на услугу, сумма появится здесь.')}</Txt>
          </View>
        </View>
      </View>
      <View style={lift}>
        <View style={{ paddingHorizontal: 20, paddingBottom: 12 }}>
          <Choice skin={skin} label={t('Wer schneidet', 'Who cuts', 'Кто стрижёт')} value={note.level} onChange={note.setLevel} options={[{ value: 'stylist', title: 'Stylist' }, { value: 'master', title: 'Master' }]} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" contentContainerStyle={{ paddingHorizontal: 20, gap: 22 }}>
          {menu.map((g) => {
            const on = g.id === group, k = g.items.filter((x) => note.ids.includes(x.id)).length;
            return <Tap key={g.id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => setGroup(g.id)} style={{ borderBottomWidth: 3, borderBottomColor: on ? C.wine : 'transparent' }}><Txt font={F.big} size={27} lh={1.2} color={on ? C.wine : C.ink}>{pick(lang, g.title)}{k ? ` ${k}` : ''}</Txt></Tap>;
          })}
        </ScrollView>
        {list.items.map((x) => {
          const on = note.ids.includes(x.id);
          return (
            <Tap key={x.id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${pick(lang, x.name)}, ${price(x, note.level)}`} onPress={() => note.toggle(x.id)}
              style={{ minHeight: 68, paddingHorizontal: 20, backgroundColor: on ? C.rose : 'transparent', borderBottomWidth: 1, borderBottomColor: C.blush }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Txt font={on ? F.bold : F.text} size={18} color={C.ink} style={{ flex: 1 }}>{pick(lang, x.name)}</Txt>
                <Txt font={F.big} size={27} lh={1.2} color={C.wine}>{price(x, note.level)}</Txt>
              </View>
            </Tap>
          );
        })}
        <Txt font={F.text} size={15} color={C.ink} style={{ padding: 20 }}>{t('Ab-Preise gelten für kurzes Haar. Der Salon nennt den genauen Preis.', '“From” prices are for short hair. The salon confirms the exact price.', 'Цена «от» для коротких волос. Точную цену назовёт салон.')}</Txt>
      </View>
    </ScrollView>
  );
}

export function Note() {
  const { t, lang } = useLang();
  const safe = useSafeAreaInsets(), note = useNote(), { price, sumText } = usePrice();
  const [name, setName] = useStored('salon.name', '', (v) => typeof v === 'string' && v.length <= 60);
  const [when, setWhen] = useStored('salon.when', '', (v) => typeof v === 'string' && v.length <= 80);
  const [copied, setCopied] = useState(false);
  const { chosen } = note.sum;
  const text = [t('Hallo The Salon, ich möchte gern einen Termin:', 'Hello The Salon, I would like an appointment:', 'Здравствуйте, The Salon! Хочу записаться:'),
    ...chosen.map((x) => `${pick(lang, x.name)} (${note.level === 'master' ? 'Master' : 'Stylist'}, ${price(x, note.level)})`),
    `${t('Zusammen', 'Total', 'Всего')}: ${sumText(note.sum)}`, when && `${t('Wunschzeit', 'Preferred time', 'Удобное время')}: ${when}`, name].filter(Boolean).join('\n');
  const input = { fontFamily: F.text, fontSize: 18, color: C.ink, backgroundColor: C.blush, borderRadius: 4, paddingHorizontal: 16, minHeight: 56 } as const;
  return (
    <ScrollView style={{ backgroundColor: C.paper }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingBottom: 140 }}>
      <Home color={C.white} />
      <Field colors={GRAD} style={{ paddingTop: safe.top + 40, paddingHorizontal: 20, paddingBottom: 48 }}>
        <Txt font={F.text} size={17} color={C.rose}>{t('Dein Zettel', 'Your note', 'Твой список')}</Txt>
        <Txt accessibilityRole="header" font={F.big} size={56} lh={1.1} color={C.white}>{chosen.length ? sumText(note.sum) : t('Noch leer', 'Still empty', 'Пока пусто')}</Txt>
      </Field>
      <View style={[lift, { paddingHorizontal: 20, gap: 16 }]}>
        {chosen.length ? (
          <>
            <View>{chosen.map((x) => (
              <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: C.blush }}>
                <Txt font={F.text} size={18} color={C.ink} style={{ flex: 1 }}>{pick(lang, x.name)}</Txt>
                <Txt font={F.big} size={24} lh={1.2} color={C.wine}>{price(x, note.level)}</Txt>
                <Tap accessibilityLabel={`${pick(lang, x.name)}: ${t('entfernen', 'remove', 'убрать')}`} onPress={() => note.toggle(x.id)} style={{ width: 48, alignItems: 'center' }}><Txt font={F.text} size={26} lh={1.1} color={C.wine}>×</Txt></Tap>
              </View>
            ))}</View>
            <TextInput value={name} onChangeText={setName} maxLength={60} placeholder={t('Dein Name', 'Your name', 'Твоё имя')} accessibilityLabel={t('Dein Name', 'Your name', 'Твоё имя')} placeholderTextColor={BROWN} style={input} />
            <TextInput value={when} onChangeText={setWhen} maxLength={80} placeholder={t('Wunschzeit, z. B. Freitag ab 15 Uhr', 'Preferred time, e.g. Friday after 3 pm', 'Время, например пятница после 15:00')} accessibilityLabel={t('Wunschzeit', 'Preferred time', 'Удобное время')} placeholderTextColor={BROWN} style={input} />
            <View style={{ borderLeftWidth: 3, borderLeftColor: C.wine, paddingLeft: 14 }}><Txt font={F.text} size={16} color={C.ink}>{text}</Txt></View>
            <Tap onPress={() => void Share.share({ message: text }).catch(() => {})} style={{ minHeight: 58, borderRadius: 4, backgroundColor: C.wine, alignItems: 'center' }}><Txt font={F.bold} size={18} color={C.white}>{t('Nachricht teilen', 'Share message', 'Поделиться сообщением')}</Txt></Tap>
            <Tap onPress={() => void Clipboard.setStringAsync(text).then(() => setCopied(true)).catch(() => {})} style={{ minHeight: 58, borderRadius: 4, backgroundColor: C.blush, alignItems: 'center' }}><Txt accessibilityLiveRegion="polite" font={F.bold} size={18} color={C.ink}>{copied ? t('Kopiert', 'Copied', 'Скопировано') : t('Text kopieren', 'Copy text', 'Скопировать текст')}</Txt></Tap>
            <Txt font={F.text} size={15} color={C.ink}>{t('Die App bucht und sendet nichts selbst. Den Termin bestätigt der Salon.', 'The app books and sends nothing by itself. The salon confirms the appointment.', 'Приложение само ничего не отправляет и не бронирует. Запись подтверждает салон.')}</Txt>
          </>
        ) : <Tap onPress={() => go('salon', '/')} style={{ minHeight: 58, borderRadius: 4, backgroundColor: C.wine, alignItems: 'center' }}><Txt font={F.bold} size={18} color={C.white}>{t('Leistungen aussuchen', 'Choose services', 'Выбрать услуги')}</Txt></Tap>}
      </View>
    </ScrollView>
  );
}

export function Place() {
  const { t } = useLang();
  return (
    <ScrollView style={{ backgroundColor: C.paper }} contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingBottom: 130 }}>
      <Home color={C.white} />
      <View style={{ height: 380 }}>
        <Image source={require('#/salon/team.webp')} contentFit="cover" accessibilityLabel={t('Das Team von The Salon', 'The team of The Salon', 'Команда The Salon')} style={{ flex: 1 }} />
        <LinearGradient colors={[C.deep + '66', C.deep + '00', C.deep]} locations={[0, 0.4, 1]} style={{ position: 'absolute', inset: 0 }} />
        <Txt accessibilityRole="header" font={F.big} size={46} lh={1.1} color={C.white} style={{ position: 'absolute', left: 20, right: 20, bottom: 44 }}>{t('Komm vorbei', 'Come by', 'Приходи')}</Txt>
      </View>
      <View style={[lift, { paddingHorizontal: 20, gap: 18 }]}>
        <Contact skin={skin} {...contact} />
        <Tap accessibilityRole="link" onPress={() => open(contact.instagram)} style={{ minHeight: 58, borderRadius: 4, backgroundColor: C.wine, alignItems: 'center' }}><Txt font={F.bold} size={18} color={C.white}>{t('Instagram öffnen', 'Open Instagram', 'Открыть Instagram')}</Txt></Tap>
        <About skin={skin} checked="26.12.2026" />
      </View>
    </ScrollView>
  );
}
