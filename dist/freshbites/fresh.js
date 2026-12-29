'use strict';
const freshMessages={
 "lookup":["Gericht oder Kategorie suchen","Search dishes or categories","Поиск по меню и категориям"],
 "clearQuery":["Suche löschen","Clear search","Очистить поиск"],
 "results":["Treffer","Results","Найдено"],
 "noResults":["Keine Treffer. Versuche eine andere Suche.","No matches. Try another search.","Ничего не найдено. Измени запрос."],
 "skip":["Zum Inhalt","Skip to content","К содержанию"],
 "mainNav":["Hauptmenü","Main menu","Главное меню"],
 "appNav":["App-Navigation","App navigation","Навигация приложения"],
 "homeLabel":["Freshbites & Coffee — Start","Freshbites & Coffee — Home","Freshbites & Coffee — Главная"],
 "returnLabel":["Zur D | R Startseite","Back to D | R","На главную D | R"],
 "home":["Start","Home","Главная"],
 "menu":["Karte","Menu","Меню"],
 "bowl":["Bowl","Bowl","Боул"],
 "visit":["Besuch","Visit","Как найти"],
 "mobileApp":["Mobile App ansehen","View mobile app","Мобильное приложение"],
 "appShort":["App","App","Приложение"],
 "website":["Zur Website","Website","На сайт"],
 "independent":["D | R · Unabhängiger Designentwurf","D | R · Independent design demo","D | R · Независимый дизайн-демо"],
 "language":["Sprache","Language","Язык"],
 "heroFirst":["Dein Tag.","Your day.","Твой день."],
 "heroSecond":["Deine Bowl.","Your bowl.","Твой боул."],
 "heroLead":["Individuelle Bowls, Kaffee und Brunch in der Bruder-Klaus-Straße.","Custom bowls, coffee and brunch on Bruder-Klaus-Straße.","Боулы на твой вкус, кофе и бранч на Брудер-Клаус-штрассе."],
 "build":["Bowl zusammenstellen","Build your bowl","Собрать боул"],
 "discover":["Karte entdecken","Explore the menu","Посмотреть меню"],
 "caption":["Symbolbild · Designentwurf","Illustrative image · Design demo","Иллюстрация · Дизайн-демо"],
 "discoverStep":["01 · Entdecken","01 · Discover","01 · Выбрать"],
 "menuTitle":["Speisekarte","Menu","Меню"],
 "menuSnapshot":["Veröffentlichte Preise · geprüft am 26.12.2026. Aktuelle Preise und Verfügbarkeit beim Café bestätigen.","Published prices · checked 26 Dec 2026. Confirm current prices and availability with the café.","Опубликованные цены · проверено 26.12.2026. Актуальные цены и наличие уточняйте в кафе."],
 "hotDrinks":["Hot Drinks","Hot Drinks","Горячие напитки"],
 "smoothies":["Smoothies / Frozen Bowls","Smoothies / Frozen Bowls","Смузи / замороженные боулы"],
 "quickbites":["Quickbites","Quickbites","Перекусы"],
 "recup":["Recup / Deckel","Recup / lids","Recup / крышки"],
 "menuAddons":["Weitere Menüpositionen (optional)","Additional menu items (optional)","Дополнительные позиции меню (необязательно)"],
 "quantity":["Menge","Quantity","Количество"],
 "quantityNote":["Planungswert (ohne unbekannte Zutaten). Gespeichert wird nur eine Bowl.","Planning estimate (excludes unpriced ingredients). Only one bowl is saved.","Расчёт без неоценённых ингредиентов. Сохраняется лишь один боул."],
 "publishedTotal":["Richtsumme laut Menüstand (ohne Demo-Zutaten)","Published menu estimate (excludes demo ingredients)","Сумма по опубликованному меню (без демо-ингредиентов)"],
 "officialMenu":["Offizielle Speisekarte ↗","Official menu ↗","Официальное меню ↗"],
 "mixYourBowl":["Mix Your Bowl","Mix Your Bowl","Mix Your Bowl"],
 "menuLead":["Eine kurze Übersicht. Preise, Zutaten, Allergene und Verfügbarkeit bitte direkt beim Café prüfen.","A quick overview. Confirm prices, ingredients, allergens and availability directly with the café.","Краткий обзор. Цены, состав, аллергены и наличие уточняйте в кафе."],
 "categories":["Kategorien","Categories","Категории"],
 "all":["Alles","All","Все"],
 "bowls":["Bowls","Bowls","Боулы"],
 "salatBowl":["Salat Bowl","Salad Bowl","Салат-боул"],
 "brunch":["Brunch","Brunch","Бранч"],
 "drinks":["Getränke","Drinks","Напитки"],
 "plant":["Pflanzlich","Plant-based","Растительное"],
 "hearty":["Herzhaft","Savoury","Сытное"],
 "kids":["Für Kinder","For children","Для детей"],
 "breakfast":["Frühstück","Breakfast","Завтрак"],
 "warmCold":["Warm & kalt","Hot & cold","Горячее и холодное"],
 "veggyTitle":["Veggy Bowl","Veggy Bowl","Вегетарианский боул"],
 "chickenTitle":["Chicken Bowl","Chicken Bowl","Боул с курицей"],
 "beefTitle":["Pulled Beef Bowl","Pulled Beef Bowl","Боул с говядиной"],
 "happyTitle":["Happy Bowl","Happy Bowl","Детский боул"],
 "brunchTitle":["Frühstück & Brunch","Breakfast & brunch","Завтрак и бранч"],
 "coffeeTitle":["Coffee, Smoothies & mehr","Coffee, smoothies & more","Кофе, смузи и другое"],
 "veggyBody":["Eine Bowl mit vegetarischen oder veganen Optionen.","A bowl with vegetarian or vegan options.","Боул с вегетарианскими или веганскими вариантами."],
 "chickenBody":["Für alle, die sich ihre Bowl mit Hähnchen zusammenstellen möchten.","Build your own bowl with chicken.","Собери боул с курицей по своему вкусу."],
 "beefBody":["Eine Bowl mit Pulled Beef, individuell zusammengestellt.","A custom bowl with pulled beef.","Боул с томлёной говядиной на твой вкус."],
 "happyBody":["Kleinere Bowl für Kinder bis zwölf Jahre, laut Café.","A smaller bowl for children up to 12, according to the café.","По данным кафе, небольшая порция для детей до 12 лет."],
 "brunchBody":["Frühstücks- und Brunchangebote: aktuelle Verfügbarkeit bitte beim Café erfragen.","Check current breakfast and brunch availability with the café.","Наличие завтраков и бранчей уточняйте в кафе."],
 "coffeeBody":["Kaffee und kalte Getränke ergänzen die Bowls.","Coffee and cold drinks complement the bowls.","К боулам можно выбрать кофе или прохладительные напитки."],
 "pdf":["Speisekarte des Cafés (PDF · Stand 2023)","Café menu (PDF · 2023 edition)","Меню кафе (PDF · 2023)"],
 "buildStep":["02 · Zusammenstellen","02 · Build","02 · Собрать"],
 "bowlTitle":["Deine Bowl","Your bowl","Твой боул"],
 "buildLead":["Probiere den Konfigurator aus. Basis, Extras und Dressing sind Demo-Optionen und keine verbindliche Speisekarte.","Try the builder. Bases, extras and dressings are demo options, not a confirmed menu.","Попробуй конструктор. Основа, добавки и соусы демонстрационные и не являются подтверждённым меню."],
 "base":["Basis","Base","Основа"],
 "style":["Stil","Style","Вариант"],
 "bowlStyle":["Bowl-Stil","Bowl style","Вариант боула"],
 "extras":["Extras","Extras","Добавки"],
 "dress":["Dressing","Dressing","Заправка"],
 "upTo3":["bis 3","up to 3","до 3"],
 "count":["{n} von 3","{n} of 3","{n} из 3"],
 "duplicate":["Das Spezial-Extra ersetzt die gleichnamige Demo-Zutat.","The special extra replaces the demo ingredient with the same name.","Специальная добавка заменяет одноимённый демонстрационный ингредиент."],
 "rice":["Basmatireis","Basmati rice","Рис басмати"],
 "quinoa":["Quinoa","Quinoa","Киноа"],
 "sweetPotato":["Süßkartoffel","Sweet potato","Батат"],
 "veggy":["Veggy","Veggie","Вегетарианский"],
 "chicken":["Chicken","Chicken","Курица"],
 "pulledBeef":["Pulled Beef","Pulled beef","Томлёная говядина"],
 "cucumber":["Gurke","Cucumber","Огурец"],
 "chickpeas":["Kichererbsen","Chickpeas","Нут"],
 "carrot":["Karotte","Carrot","Морковь"],
 "avocado":["Avocado","Avocado","Авокадо"],
 "lemon":["Zitronen-Tahini","Lemon tahini","Лимонный тахини"],
 "balsamic":["Balsamico","Balsamic","Бальзамический"],
 "noDress":["Ohne Dressing","No dressing","Без заправки"],
 "save":["Entwurf speichern","Save draft","Сохранить черновик"],
 "reset":["Zurücksetzen","Reset","Сбросить"],
 "device":["Nur auf diesem Gerät","Only on this device","Только на этом устройстве"],
 "draft":["Dein Entwurf","Your draft","Твой черновик"],
 "priceNote":["Preis nur für das Demo-Angebot und dessen Spezial-Extra. Die übrigen Demo-Zutaten werden nicht berechnet.","Price covers only the demo special and its optional special extra. Other demo ingredients are not priced.","Цена только за демо-предложение и его специальную добавку. Остальные демо-ингредиенты не оценены."],
 "draftNote":["Keine Bestellung, keine Zahlung. Deine Auswahl wird nicht an den Bestellservice übertragen. Kopiere sie bei Bedarf.","No order or payment. Your selection is not sent to the ordering service. Copy it if needed.","Без заказа и оплаты. Выбор не передаётся в сервис заказа. При необходимости скопируй его."],
 "copy":["Auswahl kopieren","Copy selection","Скопировать выбор"],
 "copyField":["Auswahl zum Kopieren","Selection to copy","Выбор для копирования"],
 "order":["Offiziell bestellen ↗","Order on official service ↗","Заказать через официальный сервис ↗"],
 "visitStep":["03 · Vorbeikommen","03 · Visit","03 · Посетить"],
 "visitTitle":["Bis gleich","See you soon","До встречи"],
 "address":["Adresse","Address","Адрес"],
 "route":["Route in Google Maps ↗","Directions in Google Maps ↗","Маршрут в Google Maps ↗"],
 "hoursSource":["Reguläre Zeiten laut Café","Regular hours according to the café","Обычные часы работы по данным кафе"],
 "demoHours":["Öffnungszeiten · Demo-Einstellungen","Opening hours · demo settings","Часы работы · демо-настройки"],
 "hours":["Öffnungszeiten","Opening hours","Часы работы"],
 "weekdays":["Mo–Sa","Mon–Sat","Пн–Сб"],
 "sun":["So","Sun","Вс"],
 "mon":["Mo","Mon","Пн"],
 "tue":["Di","Tue","Вт"],
 "wed":["Mi","Wed","Ср"],
 "thu":["Do","Thu","Чт"],
 "fri":["Fr","Fri","Пт"],
 "sat":["Sa","Sat","Сб"],
 "closed":["Geschlossen","Closed","Закрыто"],
 "phoneBooking":["Feiertags sind Abweichungen möglich. Tischreservierungen laut Café nur telefonisch.","Holiday hours may vary. According to the café, table reservations are by phone only.","В праздники график может меняться. По данным кафе, бронирование столиков только по телефону."],
 "official":["Offizielle Website des Cafés ↗","Official café website ↗","Официальный сайт кафе ↗"],
 "credit":["Designentwurf von D | R.","Design demo by D | R.","Дизайн-демо от D | R."],
 "pleaseChoose":["Bitte wählen","Please select","Выбери вариант"],
 "myBowl":["Meine Freshbites-Bowl","My Freshbites bowl","Мой боул Freshbites"],
 "offerPrice":["Preis des Demo-Angebots","Demo offer price","Цена демо-предложения"],
 "unpriced":["weitere Demo-Extras ohne Preis","other demo extras not priced","другие демо-добавки без цены"],
 "copied":["Auswahl kopiert. Es wurde nichts bestellt.","Selection copied. No order was placed.","Выбор скопирован. Заказ не оформлен."],
 "copyFallback":["Text markiert. Du kannst ihn jetzt kopieren.","Text selected. You can now copy it.","Текст выделен. Теперь его можно скопировать."],
 "pending":["Gespeichertes Tagesangebot wird online geprüft. Du kannst auch einen anderen Stil wählen.","Your saved special will be checked online. You may choose another style.","Сохранённое спецпредложение будет проверено онлайн. Можно выбрать другой вариант."],
 "loaded":["Gespeicherter Entwurf geladen.","Saved draft loaded.","Сохранённый черновик загружен."],
 "quickPriceNote":["Menüstand · Auswahl als Entwurf, keine Bestellung.","Menu snapshot · draft only, no order.","Цены из меню · только черновик, не заказ."],
 "chooseStyle":["Bitte wähle einen Bowl-Stil.","Please choose a bowl style.","Выбери вариант боула."],
 "saved":["Entwurf gespeichert.","Draft saved.","Черновик сохранён."],
 "unsaved":["Änderungen noch nicht gespeichert.","Changes not saved yet.","Изменения пока не сохранены."],
 "savedDevice":["Entwurf auf diesem Gerät gespeichert. Es wurde nichts bestellt.","Draft saved on this device. No order was placed.","Черновик сохранён на устройстве. Заказ не оформлен."],
 "draftConflict":["Der Entwurf wurde in einem anderen Tab geändert. Kopiere bei Bedarf deine Auswahl und lade die Seite neu.","The draft changed in another tab. Copy your selection if needed and reload the page.","Черновик изменён в другой вкладке. При необходимости скопируй выбор и обнови страницу."],
 "saveFailed":["Nicht gespeichert. Die Auswahl bleibt auf dieser Seite sichtbar.","Not saved. Your selection remains visible on this page.","Не сохранено. Выбор остаётся на странице."],
 "confirmReset":["Gespeicherten Entwurf auf diesem Gerät löschen?","Delete the draft saved on this device?","Удалить черновик с этого устройства?"],
 "resetFailed":["Der gespeicherte Entwurf konnte nicht gelöscht werden.","The saved draft could not be deleted.","Не удалось удалить сохранённый черновик."],
 "resetDone":["Entwurf zurückgesetzt.","Draft reset.","Черновик сброшен."],
 "unavailable":["Dieses Angebot ist nicht mehr verfügbar. Bitte wähle einen Bowl-Stil.","This offer is no longer available. Please choose a bowl style.","Предложение уже недоступно. Выбери вариант боула."],
 "soldOut":["Dieses Angebot ist ausverkauft. Bitte wähle einen Bowl-Stil.","This offer is sold out. Please choose a bowl style.","Предложение распродано. Выбери вариант боула."],
 "checked":["Tagesangebot geprüft. Bitte prüfe die aktuellen Zutaten und Preise vor dem Speichern.","Special checked. Review current ingredients and prices before saving.","Предложение проверено. Перед сохранением проверь состав и цены."],
 "changed":["Das gespeicherte Tagesangebot hat sich geändert. Bitte wähle einen Bowl-Stil erneut.","The saved special has changed. Please select a bowl style again.","Сохранённое предложение изменилось. Выбери вариант боула заново."],
 "demoOffer":["Demo-Angebot","Demo offer","Демо-предложение"],
 "inStock":["Verfügbar","Available","В наличии"],
 "outOfStock":["Ausverkauft","Sold out","Распродано"],
 "notice":["Hinweis","Notice","Примечание"]
};
// Published ordering menu checked on 26.12.2026; no availability or live-price guarantee.
const menuItems=[["bowls","veggy","Veggy",1290,"Veggy"],["bowls","chicken","Chicken",1590,"Chicken"],["bowls","pulled-beef","Pulled Beef",1690,"Pulled Beef"],["bowls","mix-your-bowl","Mix Your Bowl",1390,"Mix Your Bowl"],["bowls","small-salad","Kleine Salatbowl",490],["bowls","large-salad","Große Salatbowl",690],["hotDrinks","espresso","Espresso einfach",250],["hotDrinks","espresso-double","Espresso Doppel",350],["hotDrinks","milk-coffee","Milchkaffee",450],["hotDrinks","latte","Latte Macchiato",390],["hotDrinks","chai","Chai Latte",390],["hotDrinks","moccachino","Moccachino",490],["drinks","water-naturelle","Mineralwasser Naturelle 0.5l",420],["drinks","water-classic","Mineralwasser Classic 0.5l",420],["drinks","iced-peach","Eistee Wild Peach 0.4l",450],["drinks","grape-spritz","fritz-spritz bio-traubenschorle",390],["drinks","mischmasch","mischmasch fritz-kola mit orange",390],["drinks","fritz-kola","fritz-kola",390],["drinks","fritz-orange","fritz-limo orange",390],["smoothies","pink-punch","Pink Punch Smoothie 0.3l",590],["smoothies","green-cleanse","Green Cleanse Smoothie 0.3l",590],["smoothies","yellow-dream","Yellow Dream Smoothie 0.3l",590],["smoothies","tripple-berry","Tripple Berry Bowl",990],["smoothies","tropical-mango","Tropical Mango Bowl",990],["brunch","croissant-cheese","Croissant Käse",430],["brunch","croissant-poultry","Croissant Geflügel",450],["quickbites","fruit-vegetarian","Früchtebecher Vegetarisch",520],["quickbites","fruit-vegan","Früchtebecher Vegan",550],["quickbites","banana-muffin","Bananabread-Muffin",290],["quickbites","apple-muffin","Apfel-Streusel Muffin",290],["quickbites","croissant","Croissant",220],["recup","rebowl","Rebowl",500],["recup","recup-lid","Recup Deckel",150],["recup","recup","Recup",100]].map(([group,id,name,cents,protein])=>({group,id,name,cents,protein}));
const menuAddOns=menuItems.filter(item=>!item.protein);
const menuIndex=new Map(menuItems.map(item=>[item.id,item]));
const validAddOns=ids=>Array.isArray(ids)?[...new Set(ids.filter(id=>menuAddOns.some(item=>item.id===id)))]:[];
const publishedSubtotal=(protein,ids)=> (menuItems.find(item=>item.protein===protein)?.cents||0)+validAddOns(ids).reduce((sum,id)=>sum+menuIndex.get(id).cents,0);
const freshLanguages=['de','en','ru'];
const freshText=(lang,key,params={})=>(freshMessages[key]?.[Math.max(0,freshLanguages.indexOf(lang))]||key).replace(/\{(\w+)\}/g,(m,k)=>Object.hasOwn(params,k)?params[k]:m);
const freshOptionKeys={Basmatireis:'rice',Quinoa:'quinoa',Süßkartoffel:'sweetPotato',Veggy:'veggy',Chicken:'chicken','Pulled Beef':'pulledBeef',Gurke:'cucumber',Kichererbsen:'chickpeas',Karotte:'carrot',Avocado:'avocado','Zitronen-Tahini':'lemon',Balsamico:'balsamic','Ohne Dressing':'noDress'};
const freshOption=(lang,value)=>freshOptionKeys[value]?freshText(lang,freshOptionKeys[value]):value;
// Keep drafts portable between the website and installed PWA. A live offer must
// match its saved identity before selection is restored.
const freshDrafts=(()=>{
 const specialKey='__dr_special_bowl',extraKey='__dr_special_extra';
 const bases=['Basmatireis','Quinoa','Süßkartoffel'], proteins=['Veggy','Chicken','Pulled Beef','Mix Your Bowl',specialKey];
 const extras=['Gurke','Kichererbsen','Karotte','Avocado',extraKey],dressings=['Zitronen-Tahini','Balsamico','Ohne Dressing'];
 const snapshot=d=>d&&typeof d.bowl==='string'&&d.bowl.trim()&&typeof d.extra==='string'&&d.extra.trim()&&Number.isFinite(d.base)&&d.base>=0&&Number.isFinite(d.extraPrice)&&d.extraPrice>=0?{bowl:d.bowl,extra:d.extra,base:d.base,extraPrice:d.extraPrice}:null;
 const sameOffer=(a,b)=>Boolean(a&&b&&a.bowl===b.bowl);
 const sameExtra=(a,b)=>Boolean(sameOffer(a,b)&&a.extra===b.extra);
 const makeDraft=(v,offer)=>({base:v.base,protein:v.protein,extras:[...v.extras],dressing:v.dressing,...(validAddOns(v.addOns).length?{addOns:validAddOns(v.addOns)}:{}),...(v.protein===specialKey?{offer:snapshot(offer)}:{})});
 function parse(raw){
  try{
   const v=JSON.parse(raw);
   if(!v||!bases.includes(v.base)||!proteins.includes(v.protein)||!Array.isArray(v.extras)||!dressings.includes(v.dressing))return null;
   const picks=[...new Set(v.extras.filter(x=>extras.includes(x)&&(v.protein===specialKey||x!==extraKey)))].slice(0,3);
   return makeDraft({...v,extras:picks},v.offer);
  }catch{return null;}
 }
 return {menuItems,menuAddOns,publishedSubtotal,validAddOns,specialKey,extraKey,snapshot,sameOffer,sameExtra,makeDraft,parse,messages:freshMessages,text:freshText,option:freshOption};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=freshDrafts;
if(typeof document!=='undefined')(()=>{
 const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
 const form=$('#bowl-form'),summary=$('#bowl-summary'),status=$('#bowl-status'),storage='freshbites-demo-bowl-v1';
 const languageSelect=$('#fresh-language');
 const galleryLanguage='dr.gallery.language',ownLanguage='freshbites.language';
 let lang='de';
 try{
  const candidates=[new URLSearchParams(location.search).get('lang')];
  try{candidates.push(sessionStorage.getItem(galleryLanguage));}catch{}
  try{candidates.push(localStorage.getItem(ownLanguage));}catch{}
  lang=candidates.find(x=>freshLanguages.includes(x))||'de';
 }catch{}
 const t=(key,params)=>freshText(lang,key,params),opt=value=>freshOption(lang,value);
 let statusKey='';
 const say=key=>{statusKey=key;status.textContent=key?t(key):'';};
 const applyStatic=()=>{
  document.documentElement.lang=lang;
  if(languageSelect)languageSelect.value=lang;
  all('[data-i18n]').forEach(n=>{if(n.id!=='extra-count')n.textContent=t(n.dataset.i18n);});
  all('[data-i18n-aria]').forEach(n=>n.setAttribute('aria-label',t(n.dataset.i18nAria)));
  all('[data-i18n-title]').forEach(n=>n.setAttribute('title',t(n.dataset.i18nTitle)));
 };
 applyStatic();
 try{sessionStorage.setItem(galleryLanguage,lang)}catch{}

 const extras=all('[name=extras]'),addOns=[];
 let restoring=false,savedDraft=null,savedRaw,special=null,specialExtra=null,pendingSpecial=null,copyTurn=0;
 const {specialKey,extraKey,snapshot,sameOffer,sameExtra,makeDraft,parse}=freshDrafts;
 const saveButton=form.querySelector('button[type=submit]');
 const formats=new Map();
 const euro={format:value=>{if(!formats.has(lang))formats.set(lang,new Intl.NumberFormat(({de:'de-DE',en:'en-GB',ru:'ru-RU'})[lang],{style:'currency',currency:'EUR'}));return formats.get(lang).format(value)}};
 const specialAmount=v=>special&&v.protein===specialKey?special.base+(v.extras.includes(extraKey)?special.extraPrice:0):null;
 const price=v=>specialAmount(v)===null?null:euro.format(specialAmount(v));
 const bowlName=v=>v.protein===specialKey?special?.bowl:v.protein?opt(v.protein):t('pleaseChoose');
 const extraNames=v=>v.extras.map(x=>x===extraKey?special?.extra:opt(x)).filter(Boolean).join(', ')||'—';
 const selected=()=>({base:form.elements.base.value||null,protein:form.elements.protein.value||null,extras:extras.filter(x=>x.checked).map(x=>x.value),dressing:form.elements.dressing.value,addOns:addOns.filter(x=>x.checked).map(x=>x.value)});
 for(const item of menuItems){
  if(item.protein){const option=all('input[name=protein]').find(input=>input.value===item.protein),row=option?.closest('label');if(row){const amount=document.createElement('strong');amount.dataset.menuCents=item.cents;amount.textContent=euro.format(item.cents/100);row.append(amount);}}
  const host=$('[data-menu-group="'+item.group+'"]');if(!host)continue;
  const card=document.createElement('article');card.className='menu-card';card.dataset.category=item.group;card.dataset.menuId=item.id;
  const title=document.createElement('h3'),amount=document.createElement('strong');title.textContent=item.name;amount.className='menu-price';amount.dataset.menuCents=item.cents;amount.textContent=euro.format(item.cents/100);card.append(title,amount);host.append(card);
 }
 // The app home selects the same underlying bowl radio; no separate order state.
 const quick=$('#fresh-quick-bowls');
 if(quick)for(const item of menuItems.filter(x=>x.protein)){
  const choice=document.createElement('button'),name=document.createElement('span'),amount=document.createElement('strong');
  choice.type='button';name.dataset.i18n=freshOptionKeys[item.protein]||'mixYourBowl';name.textContent=t(name.dataset.i18n);
  amount.dataset.menuCents=item.cents;amount.textContent=euro.format(item.cents/100);choice.append(name,amount);quick.append(choice);
  choice.addEventListener('click',()=>{
   const inputs=all('input[name=protein]'),input=inputs.find(x=>x.value===item.protein&&!x.disabled);
   if(!input)return;inputs.forEach(x=>x.checked=x===input);
   input.dispatchEvent(new Event('input',{bubbles:true}));
   if(document.dispatchEvent(new CustomEvent('dr:navigate',{cancelable:true,detail:{hash:'#mix',focus:true}})))location.hash='#mix';
  });
 }
 // Read-only search. Match labels in any supported language and preserve the bowl draft.
 const query=document.getElementById?.('menu-query');
 if(query){
  const clear=$('#menu-clear'),counter=query.parentElement.querySelector('output'),groups=all('.menu-group');
  const fold=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').replace(/ё/g,'е');
  function filterMenu(){
   query.placeholder=t('lookup');query.setAttribute('aria-label',t('lookup'));
   clear.setAttribute('aria-label',t('clearQuery'));clear.hidden=!query.value;
   const words=fold(query.value).split(/\s+/).filter(Boolean);
   let count=0;
   for(const group of groups){
    const labels=freshMessages[group.querySelector('.menu-category').dataset.i18n]||[];
    let any=false;
    for(const row of group.querySelectorAll('.menu-card')){
     const item=menuIndex.get(row.dataset.menuId),aliases=item?.protein?freshMessages[freshOptionKeys[item.protein]]||[]:[];
     const title=freshMessages[({veggy:'veggyTitle',chicken:'chickenTitle','pulled-beef':'beefTitle'})[item?.id]]||[];
     const hay=fold([...labels,...aliases,...title,row.querySelector('h3')?.textContent||''].join(' '));
     row.hidden=!words.every(word=>hay.includes(word));
     if(!row.hidden){any=true;count++}
    }
    group.hidden=!any;
   }
   counter.textContent=words.length?(count?t('results')+' · '+count:t('noResults')):'';
  }
  query.parentElement.hidden=false;
  query.addEventListener('input',filterMenu);
  clear.onclick=()=>{query.value='';filterMenu();query.focus()};
  document.addEventListener('dr:language',filterMenu);
  new MutationObserver(filterMenu).observe($('.menu-grid'),{childList:true});
  filterMenu();
 }
 const addonHost=$('#menu-addons');if(addonHost)for(const group of [...new Set(menuAddOns.map(item=>item.group))]){
  const details=document.createElement('details'),heading=document.createElement('summary');heading.dataset.i18n=group==='bowls'?'salatBowl':group;heading.textContent=t(heading.dataset.i18n);details.append(heading);
  for(const item of menuAddOns.filter(x=>x.group===group)){
   const label=document.createElement('label'),input=document.createElement('input'),name=document.createElement('span'),amount=document.createElement('strong');input.type='checkbox';input.name='menu-addon';input.value=item.id;name.textContent=item.name;amount.dataset.menuCents=item.cents;amount.textContent=euro.format(item.cents/100);label.append(input,name,amount);details.append(label);addOns.push(input);
  }addonHost.append(details);
 }
 const addOnText=v=>validAddOns(v.addOns).map(id=>menuIndex.get(id).name+' '+euro.format(menuIndex.get(id).cents/100)).join(', ')||'—';
 const officialTotal=v=>euro.format(publishedSubtotal(v.protein,v.addOns)/100);
 const quantity=$('#bowl-quantity'),quantityTotal=$('#bowl-quantity-total');
 const plan=v=>{if(!quantity)return;const amount=specialAmount(v);const valid=v.protein===specialKey?amount!==null&&special.available==='Verfügbar':menuItems.some(item=>item.protein&&item.protein===v.protein);quantity.disabled=!valid;$('#bowl-quantity-count').textContent=quantity.value;quantityTotal.textContent=valid?euro.format((publishedSubtotal(v.protein,v.addOns)/100+(amount??0))*Number(quantity.value)):'—';};

 const copyButton=$('#copy-bowl'),copyText=$('#copy-bowl-text'),copyStatus=$('#copy-bowl-status');
 const sayCopy=key=>{copyStatus.textContent=key?t(key):'';};
 const clearCopy=()=>{copyTurn++;copyText.hidden=true;copyText.value='';sayCopy('')};
 copyButton.hidden=false;
 copyButton.addEventListener('click',async()=>{
  const v=selected();if(!v.protein)return;
  const turn=++copyTurn,text=[t('myBowl'),t('base')+': '+opt(v.base),t('style')+': '+bowlName(v),t('extras')+': '+extraNames(v),t('dress')+': '+opt(v.dressing),t('menuAddons')+': '+addOnText(v),t('publishedTotal')+': '+officialTotal(v),...(price(v)?[t('offerPrice')+': '+price(v)+' ('+t('unpriced')+')']:[])].join('\n');
  try{await navigator.clipboard.writeText(text);if(turn!==copyTurn)return;clearCopy();sayCopy('copied')}
  catch{if(turn!==copyTurn)return;copyText.value=text;copyText.hidden=false;copyText.focus();copyText.select();sayCopy('copyFallback')}
 });
 function render(){
  const active=form.elements.protein.value===specialKey;
  const duplicates=active&&special?extras.filter(x=>x!==specialExtra&&x.value.trim().toLocaleLowerCase('de-DE')===special.extra.trim().toLocaleLowerCase('de-DE')):[];
  for(const x of duplicates)x.checked=false;
  if(specialExtra&&!active)specialExtra.checked=false;
  // A restored special can arrive after the visitor has edited the local draft.
  for(const x of extras.filter(x=>x.checked).slice(3))x.checked=false;
  const v=selected();
  const counter=$('#extra-count');
  counter.textContent=t('count',{n:v.extras.length});
  counter.classList.toggle('at-limit',v.extras.length>=3);
  extras.forEach(x=>x.disabled=duplicates.includes(x)||(x===specialExtra&&!active)||(v.extras.length>=3&&!x.checked));
  saveButton.disabled=copyButton.disabled=!v.protein;
  const priceNote=$('#bowl-price-note');priceNote.hidden=!price(v);
  $('#extra-duplicate-note').hidden=!duplicates.length;
  const liveTotal=$('#bowl-live-total'),estimate=officialTotal(v);
  if(liveTotal&&liveTotal.textContent!==estimate)liveTotal.textContent=estimate;
  plan(v);
  const items=[[t('base'),opt(v.base)],[t('style'),bowlName(v)],[t('extras'),extraNames(v)],[t('dress'),opt(v.dressing)],[t('menuAddons'),addOnText(v)],[t('publishedTotal'),estimate],...(price(v)?[[t('offerPrice'),price(v)]]:[])];
  summary.replaceChildren(...items.map(([a,b])=>{let div=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=a;dd.textContent=b;div.append(dt,dd);return div;}));
  return v;
 }
 const matchesSaved=v=>savedDraft!==null&&JSON.stringify(makeDraft(v,special))===JSON.stringify(savedDraft);
 try{
  savedRaw=localStorage.getItem(storage);
  savedDraft=parse(savedRaw);
  if(savedDraft){
   const v=savedDraft;
   ['base','protein'].forEach(key=>all('input[name="'+key+'"]').forEach(x=>{x.checked=x.value===v[key];}));
   extras.forEach(x=>x.checked=v.extras.includes(x.value));addOns.forEach(x=>x.checked=(v.addOns||[]).includes(x.value));
   form.elements.dressing.value=v.dressing;
   if(v.protein===specialKey){
    pendingSpecial=v;
    say('pending');
   }else say('loaded');
  }
 }catch{savedDraft=null;}
 form.addEventListener('input',e=>{
  if(restoring)return;
  if(e.target===quantity){plan(selected());return;}
  if(e.target.name==='protein')pendingSpecial=null;
  clearCopy();
  const v=render();
  say(!v.protein?'chooseStyle':matchesSaved(v)?'saved':'unsaved');
 });
 form.addEventListener('submit',e=>{
  e.preventDefault();
  const v=render();if(!v.protein){say('chooseStyle');return;}
  const draft=makeDraft(v,special);
  try{
   const next=JSON.stringify(draft),current=localStorage.getItem(storage);
   if(current!==next&&current!==savedRaw){say('draftConflict');return;}
   if(current!==next)localStorage.setItem(storage,next);
   savedRaw=next;savedDraft=draft;pendingSpecial=null;
   say('savedDevice');
  }catch{say('saveFailed');}
 });
 form.addEventListener('reset',e=>{
  try{
   const stored=localStorage.getItem(storage);
   if(stored!==null&&stored!==savedRaw){e.preventDefault();say('draftConflict');return;}
   if(stored!==null&&!window.confirm(t('confirmReset'))){
    e.preventDefault();
    return;
   }
   if(localStorage.getItem(storage)!==stored){e.preventDefault();say('draftConflict');return;}
   if(stored!==null)localStorage.removeItem(storage);
   savedRaw=null;savedDraft=null;
  }catch{
   if(savedDraft!==null){
    e.preventDefault();
    say('resetFailed');
    return;
   }
  }
  pendingSpecial=null;
  restoring=true;
  queueMicrotask(()=>{
   restoring=false;
   clearCopy();
   render();
   say('resetDone');
  });
 });
 if(document.documentElement.dataset.layout==='app'){
  if('serviceWorker' in navigator)navigator.serviceWorker.register('/freshbites/app/sw.js').catch(()=>{});
 }
 const element=(tag,cls,label)=>{
  const el=document.createElement(tag);el.className=cls;
  if(label!==undefined)el.textContent=label;
  return el;
 };
 function loadSpecial(data){
  try{
   window.drDisplayOpening?.(data?.opening);applyStatic();
   const demoHours=$('[data-demo-opening]');if(demoHours)demoHours.hidden=!data?.opening;
   localizeShared();
   const wasSpecial=form.elements.protein.value===specialKey,wasExtra=specialExtra?.checked;
   const next=snapshot(data),previous=snapshot(special);
   if(next&&previous&&JSON.stringify(next)===JSON.stringify(previous)&&data.available===special.available)return;
   $('[data-dr-pilot-bowl]')?.remove();
   form.querySelector('input[value="'+specialKey+'"]')?.closest('label')?.remove();
   if(specialExtra){extras.splice(extras.indexOf(specialExtra),1);specialExtra.closest('label').remove();}
   specialExtra=null;special=null;
   const pending=pendingSpecial;pendingSpecial=null;
   if(!next||!['Verfügbar','Ausverkauft'].includes(data.available)){
    if(wasSpecial||pending){clearCopy();say('unavailable');}
    render();return;
   }
   special=data;
   const card=element('article','menu-card');
   card.dataset.category='bowls';card.dataset.drPilotBowl='';
   const availability=element('p','kicker');availability.dataset.offerAvailability='';
   const cost=element('p','');cost.dataset.offerCost='';
   card.append(availability,element('h3','',data.bowl),cost);
   $('.menu-grid').prepend(card);localizeOffer();
   if(data.available==='Ausverkauft'){if(wasSpecial||pending){clearCopy();say('soldOut');}render();return;}
   const choice=(type,name,value,label,host)=>{
    const wrapper=document.createElement('label');
    const input=document.createElement('input');
    Object.assign(input,{type,name,value});
    wrapper.append(input,element('span','',label));
    host.append(wrapper);
    return input;
   };
   const protein=choice('radio','protein',specialKey,data.bowl,$('[name=protein]').closest('.choices'));
   specialExtra=choice('checkbox','extras',extraKey,data.extra+' (+'+euro.format(data.extraPrice)+')',$('#extras'));
   extras.push(specialExtra);localizeOffer();
   if(wasSpecial||pending){
    const old=wasSpecial?previous:pending.offer;
    if(sameOffer(old,next)){
     protein.checked=true;
     specialExtra.checked=sameExtra(old,next)&&(wasSpecial?!!wasExtra:pending.extras.includes(extraKey));
     clearCopy();
     const v=render();
     say(matchesSaved(v)?'loaded':'checked');
    }else{
     clearCopy();say('changed');
    }
   }
   if(!(wasSpecial||pending)||!sameOffer(wasSpecial?previous:pending?.offer,next))render();
  }catch{/* Original menu and local draft remain usable offline. */}
 }
 function localizeOffer(){
  if(!special)return;
  const availability=$('[data-offer-availability]'),cost=$('[data-offer-cost]');
  if(availability)availability.textContent=t('demoOffer')+' · '+t(special.available==='Ausverkauft'?'outOfStock':'inStock');
  if(cost)cost.textContent=euro.format(special.base)+' · '+special.extra+' + '+euro.format(special.extraPrice);
  const extraLabel=specialExtra?.closest('label')?.querySelector('span');
  if(extraLabel)extraLabel.textContent=special.extra+' (+'+euro.format(special.extraPrice)+')';
 }
 function localizeShared(){
  const days={Mo:'mon',Di:'tue',Mi:'wed',Do:'thu',Fr:'fri',Sa:'sat',So:'sun'};
  for(const n of all('[data-managed-hours] dt')){
   if(n.querySelector('span[data-i18n]'))continue;
   const key=n.dataset.freshDay||days[n.textContent];if(key){n.dataset.freshDay=key;n.textContent=t(key);}
  }
  for(const n of all('[data-managed-hours] dd'))if(n.textContent==='Geschlossen'||n.dataset.freshClosed){n.dataset.freshClosed='1';n.textContent=t('closed');}
  const notice=$('[data-dated-notice] strong');if(notice){const raw=notice.dataset.freshOriginal||notice.textContent;notice.dataset.freshOriginal=raw;notice.textContent=raw.replace(/^Hinweis(?= · )/,t('notice'));}
  const noticeSummary=$('[data-dated-notice] small');if(noticeSummary){const raw=noticeSummary.dataset.freshOriginal||noticeSummary.textContent;noticeSummary.dataset.freshOriginal=raw;noticeSummary.textContent=raw.replace(/(Verfügbar|Ausverkauft)$/,v=>t(v==='Ausverkauft'?'outOfStock':'inStock'));}
 }
 function updateLanguage(next){
  if(!freshLanguages.includes(next))return;
  lang=next;
  try{localStorage.setItem(ownLanguage,lang)}catch{}
  try{sessionStorage.setItem(galleryLanguage,lang)}catch{}
  try{const u=new URL(location.href);u.searchParams.set('lang',lang);history.replaceState(history.state,'',u.href);}catch{}
  applyStatic();localizeShared();localizeOffer();for(const n of all('[data-menu-cents]'))n.textContent=euro.format(Number(n.dataset.menuCents)/100);
  if(statusKey)say(statusKey);
  clearCopy();render();
  if(typeof CustomEvent!=='undefined')document.dispatchEvent(new CustomEvent('dr:language',{detail:{language:lang}}));
 }
 languageSelect?.addEventListener('change',()=>updateLanguage(languageSelect.value));
 all('[data-js-disabled]').forEach(n=>n.disabled=false);
 render();
 document.addEventListener('DOMContentLoaded',()=>window.drWatchProject?.(loadSpecial),{once:true});
})();
