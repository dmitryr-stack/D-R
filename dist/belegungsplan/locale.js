'use strict';
const param=new URLSearchParams(location.search).get('lang');
let locale=param;
if(!['ru','de','en'].includes(locale)){
 try{locale=localStorage.getItem('dr.lang')}catch{}
 if(!['ru','de','en'].includes(locale))locale=(navigator.language||'de').slice(0,2);
 if(!['ru','en'].includes(locale))locale='de';
}
const translations={
 "Status prüfen":["Review attendance","Проверить статус"],
 "Tagesliste öffnen":["Open day","Открыть день"],
 "offen":["pending","ожидают отметки"],
 "überfällig":["overdue","просрочено"],
 "Keine offenen Status":["No pending attendance","Все статусы отмечены"],
 "Ansicht wählen":["Choose view","Выбрать вид"],
 "Arbeitsansicht":["Work view","Рабочий вид"],
 "Ganze Woche":["Whole week","Вся неделя"],
 "Tag fokussieren":["Focus a day","Выбрать день"],
 "Wochenplan":["Week schedule","План недели"],
 "Tagesfokus":["Day focus","План дня"],
 "Termine":["Sessions","Занятия"],
 "Keine Termine. Tag öffnen zum Eintragen.":["No sessions. Open the day to add one.","Нет занятий. Откройте день, чтобы добавить."],
 "Keine freie Zeit im Plan. Bitte Zeit für eine mögliche Parallelbelegung prüfen.":["No free time in the schedule. Please check the time for possible parallel use.","Нет свободного времени в расписании. Проверьте время для возможного параллельного использования."],
 "Mögliche Zeitüberschneidung im selben Becken oder Vereinsplan. Parallelbelegung kann möglich sein. Trotzdem speichern?":["Possible time overlap in the same pool or club schedule. Parallel use may be possible. Save anyway?","Возможное пересечение времени в одном бассейне или расписании клуба. Параллельное использование может быть допустимо. Всё равно сохранить?"],
 "Demo":["Demo","Демо"],
 "DEMO · LOKAL":["LOCAL DEMO","Локальное демо"],
 " · Lokal":[" · Local"," · Локально"],
 "Belegungsplan":["Schedule","Расписание"],
 "Beispieldaten · Änderungen bleiben in diesem Browser":["Sample data · Changes stay in this browser","Тестовые данные · Изменения остаются в браузере"],
 "Heute":["Today","Сегодня"],
 "Rückgängig": ["Undo", "Отменить"],
 "Der Termin wurde inzwischen geändert.": ["The session has changed since your last edit.", "Занятие уже изменилось."],
 "Der Tagesplan wurde inzwischen geändert. Bitte Eingaben sichern und den Tageseditor neu öffnen.": ["The day plan has changed. Please copy your entries and reopen the day editor.", "План дня изменился. Скопируйте введённые данные и откройте редактор дня заново."],
 "Schulschwimmen: 08:00–15:00 Uhr.": ["School swimming: 08:00–15:00.", "Школьное плавание: 08:00–15:00."],
 "Sportvereine: 14:00–20:00 Uhr.": ["Sports clubs: 14:00–20:00.", "Спортклубы: 14:00–20:00."],
 "Nur über Administration änderbar": ["Editable in administration only", "Изменяется только в админке"],
 "Pilot": ["Pilot", "Пилот"],
 "Bitte nur erfundene Gruppen und Angaben verwenden.": ["Use fictional groups and details only.", "Используй только вымышленные группы и данные."],
 "Vorheriger Status wiederhergestellt.": ["Previous status restored.", "Прежний статус восстановлен."],
"Montag": ["Monday", "Понедельник"],
 "Dienstag": ["Tuesday", "Вторник"],
 "Mittwoch": ["Wednesday", "Среда"],
 "Donnerstag": ["Thursday", "Четверг"],
 "Freitag": ["Friday", "Пятница"],
 "Schulschwimmen": ["Schools", "Школы"],
 "Sportvereine": ["Sports clubs", "Спортклубы"],
 "Sportbecken 2": ["Sports pool 2", "Спортбассейн 2"],
 "Kursbecken": ["Teaching pool", "Учебная чаша"],
 "Geplant": ["Scheduled", "По плану"],
 "Offen": ["Open", "Открыто"],
 "War da": ["Present", "Пришли"],
 "Nicht erschienen": ["Absent", "Не пришли"],
 "Mit Grund": ["Excused", "С причиной"],
 "Freier Termin": ["Free session", "Свободное время"],
 "Grund erfassen": ["Record reason", "Указать причину"],
 "Grund nicht mitgeteilt": ["No reason given", "Причина неизвестна"],
 "Mit Grund – Grund erfassen": ["Excused – record reason", "Указать причину отсутствия"],
 "Gruppe": ["Group", "Группа"],
 "Schule": ["School", "Школа"],
 "Klasse": ["Class", "Класс"],
 "Klasse ": ["Class ", "Класс "],
 "KW ": ["Week ", "Нед. "],
 "Krankheit / Personalausfall": ["Illness / staff shortage", "Болезнь или нехватка персонала"],
 "Anreise / Wetter": ["Travel / weather", "Транспорт или погода"],
 "Schulveranstaltung": ["School event", "Школьное мероприятие"],
 "Unterrichtsausfall / Ferien": ["Class cancelled / holidays", "Отмена уроков или каникулы"],
 "Organisatorische Gründe": ["Scheduling issues", "Организационные причины"],
 "Sonstiges": ["Other", "Другое"],
 "Sonstiges – ": ["Other – ", "Другое – "],
 "Schule / Einrichtung": ["School / organisation", "Школа или организация"],
 "Schule hinzufügen": ["Add school", "Добавить школу"],
 "Verein hinzufügen": ["Add club", "Добавить клуб"],
 "Tagesplan ": ["Daily schedule ", "Расписание · "],
 "Tagesplan bearbeiten": ["Edit schedule", "Изменить расписание"],
 "Tagesplan speichern": ["Save schedule", "Сохранить расписание"],
 "Verein": ["Club", "Клуб"],
 "Verein / Gruppe": ["Club / group", "Клуб или группа"],
 "Verein / Gruppe eingeben.": ["Enter a club or group.", "Укажи клуб или группу."],
 "Bearbeiten": ["Edit", "Изменить"],
 "Termin bearbeiten": ["Edit session", "Изменить занятие"],
 "Termin leeren": ["Remove session", "Удалить занятие"],
 "Einrichtung eintragen": ["Add session", "Добавить занятие"],
 "Termin ": ["Session ", "Занятие "],
 "Termin angelegt": ["Session created", "Занятие добавлено"],
 "Termin bearbeitet": ["Session updated", "Занятие изменено"],
 "Termin verschoben": ["Session moved", "Занятие перенесено"],
 "Termin entfernt": ["Session removed", "Занятие удалено"],
 "Becken gewechselt": ["Pool changed", "Бассейн изменён"],
 "Status korrigiert": ["Status updated", "Статус изменён"],
 "Status auf geplant zurücksetzen": ["Reset to scheduled", "Вернуть статус «По плану»"],
 "Abwesenheit mit Grund": ["Excused absence", "Пропуск с причиной"],
 "Grund: ": ["Reason: ", "Причина: "],
 "Status: ": ["Status: ", "Статус: "],
 "Noch nicht dokumentiert": ["Not recorded yet", "Пока не указана"],
 "Parallelbelegung mit Schulschwimmen vor Einsatz prüfen.": ["Check for overlap with school swimming before confirming.", "Проверь, нет ли пересечений со школьными занятиями."],
 "Kalenderwoche": ["Week", "Неделя"],
 "KALENDER": ["CALENDAR", "КАЛЕНДАРЬ"],
 "Woche auswählen": ["Choose a week", "Выбор недели"],
 "Aktuelle Woche": ["Current week", "Текущая неделя"],
 "Vorherige Woche": ["Previous week", "Предыдущая неделя"],
 "Nächste Woche": ["Next week", "Следующая неделя"],
 "Kalenderwoche auswählen": ["Choose a week", "Выбрать неделю"],
 "Kalenderjahr": ["Year", "Год"],
 "Vorheriges Jahr": ["Previous year", "Предыдущий год"],
 "Nächstes Jahr": ["Next year", "Следующий год"],
 "Wochenauswahl schließen": ["Close week picker", "Закрыть выбор недели"],
 "Tagesplan schließen": ["Close day", "Закрыть расписание"],
 "Bearbeiten schließen": ["Close editor", "Закрыть редактор"],
 "Tageseditor schließen": ["Close day editor", "Закрыть редактор"],
 "Statusauswahl schließen": ["Close status selector", "Закрыть выбор статуса"],
 "Absage abbrechen": ["Cancel", "Отмена"],
 "Datum": ["Date", "Дата"],
 "Becken": ["Pool", "Бассейн"],
 "Beginn": ["Start", "Начало"],
 "Ende": ["End", "Конец"],
 "Speichern": ["Save", "Сохранить"],
 "Warum nicht erschienen?": ["Why was the session missed?", "Почему группа не пришла?"],
 "Grund eingeben": ["Enter reason", "Укажи причину"],
 "Grund speichern": ["Save reason", "Сохранить причину"],
 "Bitte kurz beschreiben": ["Brief description", "Краткое пояснение"],
 "ABWESENHEIT DOKUMENTIEREN": ["RECORD ABSENCE", "ОТМЕТИТЬ ПРОПУСК"],
 "Leere Felder erscheinen nicht im Wochenplan.": ["Empty slots are hidden in the weekly schedule.", "Пустые строки не видны в расписании недели."],
 "Schwimmbecken": ["Swimming pools", "Бассейны"],
 "Bereich": ["Group type", "Категория"],
 "Optional": ["Optional", "Необязательно"],
 "z. B. 3a": ["e.g. 3A", "Например, 3А"],
 "Bitte einen Grund angeben.": ["Please provide a reason.", "Укажи причину."],
 "Bitte einen Werktag von Montag bis Freitag wählen.": ["Choose a day from Monday to Friday.", "Выбери день с понедельника по пятницу."],
 "Bitte Montag bis Freitag wählen.": ["Choose a weekday.", "Выбери будний день."],
 "Schule und Klasse sind erforderlich.": ["Enter a school and class.", "Укажи школу и класс."],
 "Bitte eine gültige Beginn- und Endzeit am selben Tag wählen.": ["Choose a start and a later end time on the same day.", "Укажи начало и конец занятия в пределах одного дня."],
 "Maximal sechs Termine pro Tag.": ["Up to six sessions per day.", "Не более шести занятий в день."],
 "Bitte Beginn und Ende für ": ["Enter start and end times for ", "Укажи начало и конец занятия для "],
 " wählen.": [".", "."],
 "Ungültige Zeit: ": ["Invalid time: ", "Неверное время: "],
 "Tagesplan gespeichert.": ["Day plan saved.", "План на день сохранён."],
 "Speicherung im Browser nicht verfügbar.": ["Browser storage unavailable.", "Не удалось сохранить в браузере."],
 " gespeichert.": [" · Saved", " · Сохранено"],
 "Beginn Termin ": ["Start of session ", "Начало занятия "],
 "Ende Termin ": ["End of session ", "Конец занятия "],
 " bearbeiten": [" · Edit", " · Изменить"],
 " hinzufügen": [" · Add", " · Добавить"],
 " Termin ": [" session ", " · Занятие "],
 " von Montag bis Freitag": [" Monday to Friday", " с понедельника по пятницу"],
 " · TAGESPLAN": [" · DAY", " · ДЕНЬ"],
 " · 08–15 UHR": [" · 08–15", " · 08–15"],
 "VEREINSPLAN · 14–20 UHR": ["CLUBS · 14–20", "КЛУБЫ · 14–20"],
 "Training": ["Training", "Тренировка"],
 "Studierende · Vorschlag": ["Students · Proposed", "Студенты · Предложение"],
 "Vorschlag": ["Proposed", "Предложение"]};
// Read historical reasons saved in any supported language and write stable German keys.
function parseReason(value,keys){
 const text=typeof value==='string'?value:'';
 if(!text)return {key:'',note:''};
 for(const key of keys){
  const labels=[key,...(translations[key]||[])];
  for(const label of labels){
   if(text===label)return {key,note:''};
   if(text.startsWith(label+' – '))return {key,note:text.slice(label.length+3)};
  }
 }
 return {key:'Sonstiges',note:text};
}
function displayReason(value,keys){
 const {key,note}=parseReason(value,keys);
 return key?(note?tr(key)+' – '+note:tr(key)):'';
}
function tr(text){
 return locale==='de'?text:translations[text]?.[locale==='ru'?1:0]??text;
}
document.documentElement.lang=locale;
const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
while(walker.nextNode()){
 const n=walker.currentNode;
 if(n.parentElement.tagName!=='SCRIPT')n.nodeValue=tr(n.nodeValue);
}
for(const attr of ['aria-label','placeholder','title']){
 for(const node of document.querySelectorAll('['+attr+']'))node.setAttribute(attr,tr(node.getAttribute(attr)));
}
