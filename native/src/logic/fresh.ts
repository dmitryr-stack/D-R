// Published menu of the café, checked 26 Dec 2026. Prices in cents.
import type { Text3 } from '../core/i18n.ts';

export type Dish = { id: string; group: string; name: string; cents: number };
export const groups: Record<string, Text3> = {
  bowls: ["Bowls", "Bowls", "Боулы"],
  hotDrinks: ["Kaffee & Heißes", "Coffee & hot drinks", "Кофе и горячее"],
  drinks: ["Kalte Getränke", "Cold drinks", "Холодные напитки"],
  smoothies: ["Smoothies & Frozen Bowls", "Smoothies & frozen bowls", "Смузи и замороженные боулы"],
  brunch: ["Brunch", "Brunch", "Бранч"],
  quickbites: ["Quickbites", "Quick bites", "Перекусы"],
  recup: ["Recup & Rebowl", "Recup & Rebowl", "Recup и Rebowl"],
};
export const dishes: Dish[] = [
  { id: "veggy", group: "bowls", name: "Veggy", cents: 1290 },
  { id: "chicken", group: "bowls", name: "Chicken", cents: 1590 },
  { id: "pulled-beef", group: "bowls", name: "Pulled Beef", cents: 1690 },
  { id: "mix-your-bowl", group: "bowls", name: "Mix Your Bowl", cents: 1390 },
  { id: "small-salad", group: "bowls", name: "Kleine Salatbowl", cents: 490 },
  { id: "large-salad", group: "bowls", name: "Große Salatbowl", cents: 690 },
  { id: "espresso", group: "hotDrinks", name: "Espresso einfach", cents: 250 },
  { id: "espresso-double", group: "hotDrinks", name: "Espresso Doppel", cents: 350 },
  { id: "milk-coffee", group: "hotDrinks", name: "Milchkaffee", cents: 450 },
  { id: "latte", group: "hotDrinks", name: "Latte Macchiato", cents: 390 },
  { id: "chai", group: "hotDrinks", name: "Chai Latte", cents: 390 },
  { id: "moccachino", group: "hotDrinks", name: "Moccachino", cents: 490 },
  { id: "water-naturelle", group: "drinks", name: "Mineralwasser Naturelle 0,5l", cents: 420 },
  { id: "water-classic", group: "drinks", name: "Mineralwasser Classic 0,5l", cents: 420 },
  { id: "iced-peach", group: "drinks", name: "Eistee Wild Peach 0,4l", cents: 450 },
  { id: "grape-spritz", group: "drinks", name: "Fritz-Spritz Traubenschorle", cents: 390 },
  { id: "mischmasch", group: "drinks", name: "Mischmasch Kola-Orange", cents: 390 },
  { id: "fritz-kola", group: "drinks", name: "Fritz-Kola", cents: 390 },
  { id: "fritz-orange", group: "drinks", name: "Fritz-Limo Orange", cents: 390 },
  { id: "pink-punch", group: "smoothies", name: "Pink Punch Smoothie 0,3l", cents: 590 },
  { id: "green-cleanse", group: "smoothies", name: "Green Cleanse Smoothie 0,3l", cents: 590 },
  { id: "yellow-dream", group: "smoothies", name: "Yellow Dream Smoothie 0,3l", cents: 590 },
  { id: "tripple-berry", group: "smoothies", name: "Tripple Berry Bowl", cents: 990 },
  { id: "tropical-mango", group: "smoothies", name: "Tropical Mango Bowl", cents: 990 },
  { id: "croissant-cheese", group: "brunch", name: "Croissant Käse", cents: 430 },
  { id: "croissant-poultry", group: "brunch", name: "Croissant Geflügel", cents: 450 },
  { id: "fruit-vegetarian", group: "quickbites", name: "Früchtebecher Vegetarisch", cents: 520 },
  { id: "fruit-vegan", group: "quickbites", name: "Früchtebecher Vegan", cents: 550 },
  { id: "banana-muffin", group: "quickbites", name: "Bananabread-Muffin", cents: 290 },
  { id: "apple-muffin", group: "quickbites", name: "Apfel-Streusel Muffin", cents: 290 },
  { id: "croissant", group: "quickbites", name: "Croissant", cents: 220 },
  { id: "rebowl", group: "recup", name: "Rebowl", cents: 500 },
  { id: "recup-lid", group: "recup", name: "Recup Deckel", cents: 150 },
  { id: "recup", group: "recup", name: "Recup", cents: 100 },
];

export type Style = 'veggy' | 'chicken' | 'pulled-beef' | 'mix-your-bowl';
export type Base = 'rice' | 'quinoa' | 'sweetPotato';
export type Extra = 'cucumber' | 'chickpeas' | 'carrot' | 'avocado';
export type Dressing = 'lemon' | 'balsamic' | 'none';
export type Bowl = { style: Style; base: Base; extras: Extra[]; dressing: Dressing; addOns: Record<string, number> };

export const styles: Record<Style, Text3> = { veggy: ['Veggy', 'Veggie', 'Вегги'], chicken: ['Chicken', 'Chicken', 'Курица'], 'pulled-beef': ['Pulled Beef', 'Pulled beef', 'Говядина'], 'mix-your-bowl': ['Mix Your Bowl', 'Mix your bowl', 'Собери сам'] };
export const bases: Record<Base, Text3> = { rice: ['Basmatireis', 'Basmati rice', 'Рис басмати'], quinoa: ['Quinoa', 'Quinoa', 'Киноа'], sweetPotato: ['Süßkartoffel', 'Sweet potato', 'Батат'] };
export const extras: Record<Extra, Text3> = { cucumber: ['Gurke', 'Cucumber', 'Огурец'], chickpeas: ['Kichererbsen', 'Chickpeas', 'Нут'], carrot: ['Karotte', 'Carrot', 'Морковь'], avocado: ['Avocado', 'Avocado', 'Авокадо'] };
export const dressings: Record<Dressing, Text3> = { lemon: ['Zitronen-Tahini', 'Lemon tahini', 'Лимонный тахини'], balsamic: ['Balsamico', 'Balsamic', 'Бальзамик'], none: ['Ohne', 'None', 'Без соуса'] };
export const MAX_EXTRAS = 3;
export const start: Bowl = { style: 'veggy', base: 'rice', extras: ['cucumber', 'chickpeas'], dressing: 'lemon', addOns: {} };

const priceOf = new Map(dishes.map((d) => [d.id, d.cents]));
export const cents = (b: Bowl) => priceOf.get(b.style)! + Object.entries(b.addOns).reduce((sum, [id, n]) => sum + (priceOf.get(id) ?? 0) * n, 0);
export const toggleExtra = (b: Bowl, x: Extra): Bowl =>
  b.extras.includes(x) ? { ...b, extras: b.extras.filter((e) => e !== x) } : b.extras.length < MAX_EXTRAS ? { ...b, extras: [...b.extras, x] } : b;
export const addOn = (b: Bowl, id: string, step: 1 | -1): Bowl => {
  const n = Math.min(9, Math.max(0, (b.addOns[id] ?? 0) + step)), { [id]: _, ...rest } = b.addOns;
  return { ...b, addOns: n ? { ...rest, [id]: n } : rest };
};
export function validBowl(v: unknown): v is Bowl {
  const b = v as Bowl;
  return !!b && b.style in styles && b.base in bases && b.dressing in dressings && Array.isArray(b.extras) && b.extras.length <= MAX_EXTRAS && b.extras.every((e) => e in extras)
    && typeof b.addOns === 'object' && b.addOns !== null && Object.entries(b.addOns).every(([id, n]) => priceOf.has(id) && Number.isInteger(n) && n > 0 && n < 10);
}
export const cafe = { address: 'Bruder-Klaus-Straße 10a, 78467 Konstanz', tel: '+49 7531 9559011', email: 'kontakt@bites-coffee.de' };
/** Opening hours: Monday to Saturday 12:00 to 20:00, Sunday 9:00 to 14:30. */
export const cafeHours = (weekday: number): [number, number] => (weekday === 6 ? [540, 870] : [720, 1200]);
