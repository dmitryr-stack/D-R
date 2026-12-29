'use strict';
// Brand and published course names stay in their original wording. The inquiry
// is drafted in German for the local studio; it is never sent by this site.
const DanceI18n=(()=>{
 const entries=[
 ['Zum Kursplan','Skip to timetable','К расписанию'],
 ['Hauptnavigation','Main navigation','Главная навигация'],
 ['App-Navigation','App navigation','Навигация приложения'],
 ['Wochentag filtern','Filter by weekday','Фильтр по дням недели'],
 ['Zur D | R Startseite','Back to D | R','На главную D | R'],
 ['Sprache','Language','Язык'],
 ['Start','Home','Главная'],
 ['Kurse','Classes','Занятия'],
 ['Preise','Prices','Цены'],
 ['Besuch','Visit','Контакты'],
 ['Probetraining','Trial class','Пробное занятие'],
 ['Probe','Trial','Пробное'],
 ['Tanzstudio · Petershausen','Dance studio · Petershausen','Танцевальная студия · Петерсхаузен'],
 ['Dein Takt.','Your rhythm.','Твой ритм.'],
 ['Dein Tanz.','Your dance.','Твой танец.'],
 ['Hip Hop, Contemporary und Kindertanz in Konstanz. Finde einen Kurs, der in deine Woche passt.','Hip Hop, Contemporary and children’s dance in Konstanz. Find a class that fits your week.','Хип-хоп, контемпорари и детские танцы в Констанце. Найди занятие, которое впишется в твой график.'],
 ['Kurs finden','Find a class','Найти занятие'],
 ['Vormerken','Select for enquiry','Выбрать для запроса'],
 ['Vorgemerkt','Selected','Выбрано'],
 ['Kurs für die Anfrage vorgemerkt.','Course selected for the enquiry.','Курс выбран для запроса.'],
 ['Zum Inhalt','Skip to content','К содержанию'],
 ['Probetraining anfragen','Request a trial class','Запросить пробное занятие'],
 ['Unabhängiges D | R Designkonzept · keine offizielle Buchungsseite','Independent D | R design concept · not an official booking site','Независимый дизайн-концепт D | R · неофициальная страница без бронирования'],
 ['Unterrichtspause','Holiday break','Каникулы'],
 ['Vom 23. Dezember 2026 bis zum Wiederbeginn am Montag, 11. Januar 2027, findet kein regulärer Unterricht statt.','Regular classes are paused from 23 December 2026 until Monday, 11 January 2027.','Регулярные занятия приостановлены с 23 декабря 2026 года до понедельника, 11 января 2027 года.'],
 ['Meldung der Schule','Studio announcement','Объявление студии'],
 ['01 · Wochenprogramm','01 · Weekly timetable','01 · Расписание на неделю'],
 ['Deine Tanzwoche.','Your week of dance.','Твоя танцевальная неделя.'],
 ['Auswahl aus dem veröffentlichten Wochenplan. Uhrzeiten und freie Plätze bitte vor dem Besuch bestätigen lassen.','A selection from the published weekly timetable. Confirm times and availability before visiting.','Выборка из опубликованного расписания. Уточни время и наличие мест перед посещением.'],
 ['Regulärer Wochenplan. Während der Unterrichtspause fallen diese Termine aus. Probetraining ab dem 11. Januar möglich, nach Rückmeldung der Schule.','Regular weekly timetable. These classes do not run during the break. Trial classes from 11 January, subject to studio confirmation.','Обычное расписание. На каникулах эти занятия не проводятся. Пробные занятия с 11 января по подтверждению студии.'],
 ['Stil','Style','Стиль'],
 ['Alle Stile','All styles','Все стили'],
 ['Hip Hop & Street','Hip Hop & Street','Хип-хоп и стрит'],
 ['Modern & Contemporary','Modern & Contemporary','Модерн и контемпорари'],
 ['Kindertanz','Children’s dance','Детские танцы'],
 ['Gruppe','Group','Группа'],
 ['Alle Gruppen','All groups','Все группы'],
 ['Kinder','Children','Дети'],
 ['Teens','Teens','Подростки'],
 ['Weitere Kurse','Other classes','Другие занятия'],
 ['Filter zurücksetzen','Reset filters','Сбросить фильтры'],
 ['Der Kursfilter braucht JavaScript. Der Stundenplan der Schule ist direkt erreichbar.','The class filter needs JavaScript. You can still open the studio timetable.','Для фильтра нужен JavaScript. Расписание студии можно открыть напрямую.'],
 ['Vollständiger Stundenplan der Schule','Full studio timetable','Полное расписание студии'],
 ['02 · Erster Besuch','02 · First visit','02 · Первое посещение'],
 ['anfragen.','request.','запросить.'],
 ['Wähle einen Kurs und erstelle eine Anfrage. Die Schule bestätigt Termin, Platz und Preis. Hier wird nichts gebucht oder automatisch versendet.','Choose a class and prepare a request. The studio confirms the date, availability and price. Nothing is booked or sent automatically.','Выбери занятие и подготовь запрос. Студия подтверждает дату, наличие места и стоимость. Здесь ничего не бронируется и не отправляется автоматически.'],
 ['Wunschkurs','Preferred class','Желаемое занятие'],
 ['Bitte um eine Empfehlung','Request a recommendation','Получить рекомендацию'],
 ['Name','Name','Имя'],
 ['optional','optional','необязательно'],
 ['Erfahrung','Experience','Опыт'],
 ['Neu dabei','New to dancing','Начинающий'],
 ['Schon getanzt','Some dance experience','Есть опыт'],
 ['Trainiere regelmäßig','Regularly training','Регулярно занимаюсь'],
 ['Entwurf erstellen','Prepare request','Создать черновик'],
 ['E-Mail-Entwurf','Email draft','Черновик письма'],
 ['Der Entwurf ist auf Deutsch für die Tanzschule.','The draft is in German for the local studio.','Черновик на немецком языке для студии.'],
 ['In Mail-App öffnen','Open in email app','Открыть в почте'],
 ['Text kopieren','Copy text','Копировать текст'],
 ['03 · Tarife','03 · Prices','03 · Тарифы'],
 ['Einmal tanzen','Dance once','Разовое занятие'],
 ['oder dranbleiben.','or keep going.','или абонемент.'],
 ['Veröffentlichte Preise der Schule; Konditionen vor Abschluss dort prüfen. Preis fürs Probetraining bitte erfragen.','Published studio prices; check the conditions before signing up. Ask about the trial class price.','Опубликованные цены студии; уточни условия перед заключением договора. Стоимость пробного занятия уточни в студии.'],
 ['Einzelstunde für Gäste · 60 Min.','Single class for visitors · 60 min','Разовое занятие для гостей · 60 мин.'],
 ['60 Minuten im Plan inklusive 5 Minuten Lüftungspause. Stand: 22.12.2026.','60-minute timetable slots include a 5-minute ventilation break. Checked 22 Dec 2026.','60 минут по расписанию включают 5 минут проветривания. Проверено 22.12.2026.'],
 ['60 Min. pro Woche · Vertrag','60 min/week · membership','60 мин. в неделю · договор'],
 ['Showgruppe · 90 Min. pro Woche','Show group · 90 min/week','Шоу-группа · 90 мин. в неделю'],
 ['Alle Kurse · Vertrag','All classes · membership','Все занятия · договор'],
 ['Einzelstunden für Gäste','Guest single classes','Разовые занятия для гостей'],
 ['Nur Rechenbeispiel · kein Vertrag oder Rabatt','Estimate only · no membership or discount','Пример расчёта · без договора или скидки'],
 ['/ Monat','/ month','/ месяц'],
 ['Originalpreise und Vertragsinformationen','Official prices and contract details','Официальные цены и условия договора'],
 ['04 · Das Studio','04 · The studio','04 · Студия'],
 ['Wir sehen uns','See you','До встречи'],
 ['auf der Tanzfläche.','on the dance floor.','на танцполе.'],
 ['Route planen','Get directions','Построить маршрут'],
 ['Direkt zur Schule','Contact the studio','Связаться со студией'],
 ['Team','Team','Команда'],
 ['Events & Archiv','Events & archive','События и архив'],
 ['Original und Designkonzept im Vergleich','Original website and design concept compared','Оригинальный сайт и дизайн-концепт: сравнение'],
 ['Stundenplan','Timetable','Расписание'],
 ['Original: vollständiger Plan und Kursbeschreibungen. Hier: ausgewählte Kurse nach Tag, Stil und Gruppe filterbar; widersprüchliche Zeiten und geschlossene Gruppen ausgelassen.','Original: full timetable and class descriptions. Here: selected classes filterable by day, style and group; conflicting times and closed groups excluded.','Оригинал: полное расписание и описания. Здесь: выбранные занятия с фильтрами по дню, стилю и группе; противоречивые данные и закрытые группы исключены.'],
 ['Original: Einladung und Kontakt. Hier: Kurs übernimmt Tag und Uhrzeit in einen Entwurf; kein Versand und keine Buchung durch diese Seite.','Original: invitation and contact. Here: the selected class carries its day and time into a draft; no sending or booking by this site.','Оригинал: приглашение и контакты. Здесь: дата и время выбранного занятия добавляются в черновик; отправки и бронирования нет.'],
 ['Preise und Vertrag','Prices and contract','Цены и договор'],
 ['Original: Preisübersicht und Vertragsunterlagen. Hier: vier Tarife auf einen Blick; rechtlich maßgebliche Angaben verbleiben bei der Schule.','Original: prices and contract documents. Here: four rates at a glance; the studio retains the legally binding information.','Оригинал: цены и документы договора. Здесь: четыре тарифа; юридически значимые условия предоставляет студия.'],
 ['Ferien, Events und Team','Holidays, events and team','Каникулы, события и команда'],
 ['Eine datumsabhängige Feriennotiz statt falscher Terminangebote. Aktuelle Events und Trainerprofile bleiben auf den offiziellen Kanälen.','A dated holiday notice instead of misleading appointment offers. Current events and instructors are on official channels.','Уведомление о каникулах с учётом даты вместо ложных предложений. События и информация о тренерах на официальных ресурсах.'],
 ['Mobil und Datenschutz','Mobile and privacy','Мобильная версия и конфиденциальность'],
 ['Vier Hauptaktionen im App-Menü, offline lesbare Auswahl nach dem ersten Aufruf, kein Konto, keine Analyse-Tracker und kein Speichern von Namen.','Four main app actions, selected timetable readable offline after the first visit, no account, analytics trackers or stored names.','Четыре основных раздела, расписание доступно офлайн после первого посещения, без аккаунта, аналитических трекеров и хранения имён.'],
 ['Offizielle Website der Tanzschule','Official dance school website','Официальный сайт танцевальной школы'],
 ['Mobile Web-App öffnen','Open mobile web app','Открыть мобильное приложение'],
 ['Webseite öffnen','Open website','Открыть веб-сайт'],
 ['Alle','All','Все'],
 ['Alle Tage','All days','Все дни'],
 ['Montag','Monday','Понедельник'],
 ['Dienstag','Tuesday','Вторник'],
 ['Mittwoch','Wednesday','Среда'],
 ['Donnerstag','Thursday','Четверг'],
 ['Freitag','Friday','Пятница'],
 ['Samstag','Saturday','Суббота'],
 ['Sonntag','Sunday','Воскресенье'],
 ['Keine passenden Kurse. Wähle einen anderen Tag oder ändere die Filter.','No matching classes. Choose another day or change the filters.','Нет подходящих занятий. Выбери другой день или измени фильтры.'],
 ['Fällt aus','Cancelled','Отменено'],
 ['Ausgebucht','Full','Нет мест'],
 ['Pilotkurs','Demo class','Демо-занятие'],
 ['Demo – nicht versenden','Demo – do not send','Демо — не отправлять'],
 ['Nächster regulärer Termin (unverbindlich):','Next regular class (unconfirmed):','Следующее занятие по расписанию (без подтверждения):'],
 ['Bitte die Teilnahme mit der Schule bestätigen.','Confirm attendance with the studio.','Подтверди участие в студии.'],
 ['Entwurf bereit. Es wurde nichts versendet.','Draft ready. Nothing has been sent.','Черновик готов. Ничего не отправлено.'],
 ['Entwurf kopiert.','Draft copied.','Черновик скопирован.'],
 ['Text markiert. Du kannst ihn jetzt kopieren.','Text selected. You can copy it now.','Текст выделен. Теперь его можно скопировать.'],
 ['Der Demokurs ist nicht mehr verfügbar. Bitte wähle einen anderen Kurs.','The demo class is no longer available. Choose another class.','Демо-занятие больше недоступно. Выбери другое.'],
 ['Demo ·','Demo ·','Демо ·'],
 ];
 const map=new Map(entries.map(row=>[row[0],row]));
 const supported=['de','en','ru'];
 const normalize=lang=>supported.includes(lang)?lang:'de';
 const tr=(lang,key)=>map.get(key)?.[supported.indexOf(normalize(lang))]||key;
 const count=(lang,n)=>{
  if(lang==='ru'){const x=n%100,k=n%10;return n+' '+(x>=11&&x<=14?'занятий':k===1?'занятие':k>=2&&k<=4?'занятия':'занятий')}
  return n+' '+(lang==='en'?(n===1?'class':'classes'):(n===1?'Kurs':'Kurse'));
 };
 const date=(lang,iso)=>new Intl.DateTimeFormat({de:'de-DE',en:'en-GB',ru:'ru-RU'}[normalize(lang)],{dateStyle:'medium',timeZone:'UTC'}).format(new Date(iso+'T12:00Z'));
 function bind(doc){
  const nodes=[],attrs=[];
  const walker=doc.createTreeWalker(doc.body,NodeFilter.SHOW_TEXT);
  for(let n=walker.nextNode();n;n=walker.nextNode()){
   if(n.parentElement.closest('script,style,noscript'))continue;
   const source=n.nodeValue.trim();
   if(map.has(source)){const [lead]=n.nodeValue.match(/^\s*/),[tail]=n.nodeValue.match(/\s*$/);nodes.push([n,source,lead,tail]);}
  }
  for(const n of doc.querySelectorAll('[aria-label]')){const source=n.getAttribute('aria-label');if(map.has(source))attrs.push([n,source]);}
  return lang=>{
   doc.documentElement.lang=lang;
   for(const [n,source,lead,tail] of nodes)n.nodeValue=lead+tr(lang,source)+tail;
   for(const [n,source] of attrs)n.setAttribute('aria-label',tr(lang,source));
  };
 }
 return {tr,count,date,normalize,bind};
})();
if(typeof module!=='undefined')module.exports=DanceI18n;
