// Price list of the salon, checked 26 Dec 2026. Prices in cents; "from" means a starting price for short hair.
import type { Text3 } from '../core/i18n.ts';

export type Item = { id: string; name: Text3; stylist: number | null; master: number | null; from: boolean };
export type Level = 'stylist' | 'master';
const two = (id: string, name: Text3, s: number, m: number): Item => ({ id, name, stylist: s * 100, master: m * 100, from: true });
const one = (id: string, name: Text3, p: number | null, from = false): Item => ({ id, name, stylist: p === null ? null : Math.round(p * 100), master: p === null ? null : Math.round(p * 100), from });

export const menu: { id: string; title: Text3; items: Item[] }[] = [
  { id: 'cut', title: ['Schnitt', 'Cut', 'Стрижка'], items: [
    two('w-cut', ['Waschen, Schneiden, Styling', 'Wash, cut and style', 'Мытьё, стрижка, укладка'], 48, 51),
    two('w-style', ['Waschen und Styling', 'Wash and style', 'Мытьё и укладка'], 34, 36),
    one('long', ['Langhaarzuschlag', 'Long hair supplement', 'Доплата за длинные волосы'], 8, true),
  ] },
  { id: 'color', title: ['Farbe', 'Colour', 'Цвет'], items: [
    two('balayage', ['Balayage', 'Balayage', 'Балаяж'], 150, 165),
    two('root', ['Ansatzfarbe', 'Root colour', 'Окрашивание корней'], 56, 64),
    two('full', ['Farbe komplett', 'Full colour', 'Полное окрашивание'], 74, 78),
    two('tint-root', ['Tönung Ansatz', 'Root tint', 'Тонирование корней'], 48, 51),
    two('tint-full', ['Tönung komplett', 'Full tint', 'Полное тонирование'], 59, 62),
    two('hl-top', ['Strähnen Oberkopf', 'Top highlights', 'Мелирование верха'], 76, 82),
    two('hl-full', ['Strähnen komplett', 'Full highlights', 'Полное мелирование'], 96, 100),
    two('gloss', ['Veredeln / Abmattierung', 'Gloss / toning', 'Глянец / матирование'], 31, 34),
  ] },
  { id: 'men', title: ['Herren', 'Men', 'Мужчинам'], items: [
    one('m-full', ['Waschen, Schneiden, Styling', 'Wash, cut and style', 'Мытьё, стрижка, укладка'], 36),
    one('m-classic', ['Herrenschnitt klassisch', 'Classic cut', 'Классическая стрижка'], 33),
    one('m-dry', ['Herrenschnitt trocken', 'Dry cut', 'Стрижка на сухие волосы'], 31),
    one('m-machine', ['Maschinenschnitt', 'Clipper cut', 'Стрижка машинкой'], 20),
    one('m-head', ['Kopfrasur', 'Head shave', 'Бритьё головы'], 22),
    one('m-beard', ['Bart kürzen und formen', 'Beard trim', 'Оформление бороды'], 24),
    one('m-wet', ['Nassrasur', 'Wet shave', 'Влажное бритьё'], 18),
    one('m-both', ['Herrenschnitt und Bart', 'Cut and beard', 'Стрижка и борода'], 43),
    one('m-special', ['Salon Special', 'Salon special', 'Комплекс Salon Special'], 51),
  ] },
  { id: 'care', title: ['Pflege', 'Care', 'Уход'], items: [
    one('c-quick', ['Schnellkur', 'Express treatment', 'Экспресс-уход'], 7.5),
    one('c-deep', ['Intensive Haarkur', 'Intensive treatment', 'Интенсивный уход'], 10.5),
    one('c-lash', ['Wimpern färben', 'Lash tint', 'Окрашивание ресниц'], 16),
    one('c-brow', ['Augenbrauen färben', 'Brow tint', 'Окрашивание бровей'], 10),
    one('c-thread', ['Fadentechnik', 'Threading', 'Коррекция нитью'], 14),
    one('c-pluck', ['Augenbrauen zupfen', 'Brow shaping', 'Коррекция бровей'], 10),
  ] },
  { id: 'special', title: ['Specials', 'Specials', 'Особое'], items: [
    one('s-newsha', ['NEWSHA Straightening', 'NEWSHA straightening', 'Выпрямление NEWSHA'], 290, true),
    one('s-rescue', ['Rescue', 'Rescue', 'Rescue'], 30, true),
    one('s-ext', ['Extensions / Verdichtung', 'Extensions', 'Наращивание'], null),
  ] },
  { id: 'kids', title: ['Kinder', 'Kids', 'Детям'], items: [
    one('k-girl', ['Mädchen bis zwölf', 'Girls up to twelve', 'Девочки до 12 лет'], 28),
    one('k-boy', ['Jungs bis zwölf', 'Boys up to twelve', 'Мальчики до 12 лет'], 23),
  ] },
];
export const items = menu.flatMap((g) => g.items);
export const contact = { address: 'Bruder-Klaus-Straße 10a, 78467 Konstanz', tel: '+49 7531 9559010', email: 'kontakt@thesalon-kn.de', instagram: 'https://www.instagram.com/the_salon_konstanz/' };

export function total(ids: readonly string[], level: Level) {
  const chosen = items.filter((x) => ids.includes(x.id));
  return {
    chosen, cents: chosen.reduce((sum, x) => sum + (x[level] ?? 0), 0),
    from: chosen.some((x) => x.from), onRequest: chosen.filter((x) => x[level] === null).length,
  };
}
