(() => {
 "use strict";
 // Stable German service IDs are kept in form values; only their captions change.
 const entries=[
 ["THE SALON Konstanz | Friseur, Balayage & Barber","THE SALON Konstanz | Hair, Balayage & Barber","THE SALON Konstanz | Стрижки, балаяж и барбер"],
 ["Schnitt, Farbe, Balayage & Barber in Konstanz-Petershausen. Leistungen entdecken und einen Termin anfragen.","Cuts, colour, balayage and barber services in Konstanz-Petershausen. Explore services and request an appointment.","Стрижки, окрашивание, балаяж и барбер-услуги в Констанце. Услуги и запрос записи."],
 ["Leistungen, Kontakt und lokaler Termin-Entwurf für THE SALON Konstanz.","Services, contact and a local appointment draft for THE SALON Konstanz.","Услуги, контакты и локальный черновик записи в THE SALON Konstanz."],
 ["Zum Inhalt","Skip to content","К содержанию"],
 ["Hauptnavigation","Main navigation","Главная навигация"],
 ["Start","Home","Главная"],
 ["Weitere Angaben (optional)","More details (optional)","Дополнительно (необязательно)"],
 ["Leistungen","Services","Услуги"],
 ["LEISTUNGEN","SERVICES","УСЛУГИ"],
 ["Team","Team","Команда"],
 ["Kontakt","Contact","Контакты"],
 ["Termin anfragen","Request an appointment","Запросить запись"],
 ["Termin","Appointment","Запись"],
 ["anfragen","request","в салон"],
 ["Friseur & Barber in Konstanz","Hair salon & barber in Konstanz","Парикмахерская и барбер в Констанце"],
 ["FRISEUR & BARBER","HAIR & BARBER","СТРИЖКИ И БАРБЕР"],
 ["Form &","Shape &","Форма и"],
 ["Farbe.","Colour.","цвет."],
 ["Präzise Schnitte, weiche Balayage-Verläufe und klassische Barber-Services in Konstanz-Petershausen.","Precision cuts, soft balayage blends and classic barber services in Konstanz-Petershausen.","Точные стрижки, мягкие переходы балаяжа и классические барбер-услуги в Констанце, Петерсхаузен."],
 ["Leistungen entdecken","Explore services","Посмотреть услуги"],
 ["Weiche Übergänge, natürliche Nuancen","Soft transitions, natural shades","Мягкие переходы, естественные оттенки"],
 ["Schnitt, Farbe & Barber","Cuts, colour & barber","Стрижки, окрашивание и барбер"],
 ["Wähle deine Leistung und frage Preis und Verfügbarkeit direkt beim Salon an.","Choose your service and ask the salon directly about pricing and availability.","Выбери услугу и уточни цену и наличие свободного времени непосредственно в салоне."],
 ["Haarschnitt","Haircut","Стрижка"],
 ["Schnitt & Styling","Cut & styling","Стрижка и укладка"],
 ["Beratung, Haarschnitt und Styling für deinen Alltag oder einen besonderen Anlass.","Consultation, cut and styling for everyday life or a special occasion.","Консультация, стрижка и укладка на каждый день или для особого случая."],
 ["Preis anfragen","Request price","Уточнить цену"],
 [": Schnitt & Styling",": Cut & styling",": Стрижка и укладка"],
 ["Farbtechnik","Colour techniques","Техники окрашивания"],
 ["Farbe & Balayage","Colour & balayage","Окрашивание и балаяж"],
 ["Strähnen, natürliche Übergänge und Glanz. Welcher Farbton passt, klären wir bei der Beratung.","Highlights, natural transitions and shine. We discuss the right shade during your consultation.","Мелирование, естественные переходы и блеск. Подходящий оттенок определим на консультации."],
 [": Farbe & Balayage",": Colour & balayage",": Окрашивание и балаяж"],
 ["Herren","Men","Мужские услуги"],
 ["Barber & Bart","Barber & beard","Барбер и борода"],
 ["Klassische Herrenschnitte, saubere Konturen und Bartpflege.","Classic men's cuts, clean lines and beard care.","Классические мужские стрижки, чёткие контуры и уход за бородой."],
 [": Barber & Bart",": Barber & beard",": Барбер и борода"],
 ["Unser Team","Our team","Наша команда"],
 ["Die Menschen hinter Schnitt, Farbe und Barber.","Meet the people behind cuts, colour and barber services.","Люди, которые создают стрижки и цвет и оказывают барбер-услуги."],
 ["Vier Teammitglieder von THE SALON Konstanz im Salon","Four THE SALON Konstanz team members in the salon","Четыре сотрудника THE SALON Konstanz в салоне"],
 ["Dein Besuch","Your visit","Твой визит"],
 ["DEIN BESUCH","YOUR VISIT","ТВОЙ ВИЗИТ"],
 ["D | R · Unabhängige Demo. Bitte nur Beispieldaten verwenden. Es wird kein Termin gebucht und nichts versendet.","D | R · Independent demo. Use sample data only. No appointment is booked and nothing is sent.","D | R · Независимое демо. Используй только вымышленные данные. Запись не создаётся, ничего не отправляется."],
 ["Name","Name","Имя"],
 ["Telefon","Phone","Телефон"],
 ["Telefonnummer","Phone number","Номер телефона"],
 ["Leistung","Service","Услуга"],
 ["Leistung auswählen","Choose a service","Выбрать услугу"],
 ["Beratung","Consultation","Консультация"],
 ["Die Anfrage enthält auch eine Frage zum Preis.","The request also asks for the price.","Запрос также включает вопрос о цене."],
 ["Wunschzeit","Preferred time","Желаемое время"],
 ["(optional)","(optional)","(необязательно)"],
 ["optional","optional","необязательно"],
 ["z. B. Fr. ab 15 Uhr","e.g. Fri after 3 pm","например, Пт с 15:00"],
 ["Nachricht","Message","Сообщение"],
 ["Beispieldaten einsetzen","Use sample data","Пример данных"],
 ["Neu beginnen","Start again","Начать заново"],
 ["Entwurf anzeigen","Preview draft","Показать черновик"],
 ["Ein Entwurf wird nur hier im Browser angezeigt.","A draft is displayed only in this browser.","Черновик отображается только в этом браузере."],
 ["Ohne JavaScript erreichst du den Salon per","Without JavaScript, contact the salon by","Без JavaScript с салоном можно связаться по"],
 ["E-Mail","email","эл. почте"],
 ["oder telefonisch.","or phone.","или телефону."],
 ["E-Mail-Entwurf","Email draft","Черновик письма"],
 ["Text kopieren","Copy text","Копировать текст"],
 ["Kontakt & Anfahrt","Contact & directions","Контакты и маршрут"],
 ["Adresse","Address","Адрес"],
 ["Route planen","Get directions","Построить маршрут"],
 ["Öffnungszeiten prüfen","Check opening hours","Проверить часы работы"],
 ["Erreichbar","Get in touch","Связаться"],
 ["Mobile App öffnen","Open mobile app","Открыть приложение"],
 ["Zur D | R Startseite","Back to D | R","На главную D | R"],
 ["THE SALON, Start","THE SALON, Home","THE SALON, главная"],
 ["Präzise Schnitte, weiche Farbübergänge und Barber-Service in Petershausen.","Precision cuts, soft colour blends and barber services in Petershausen.","Точные стрижки, мягкие переходы цвета и барбер-услуги в Петерсхаузене."],
 ["Den aktuellen Preis erfährst du direkt beim Salon.","Ask the salon directly about the current price.","Актуальную цену уточняй непосредственно в салоне."],
 ["Damen- und Herrenschnitte, Beratung und Styling für einen Look, der zu dir passt.","Women's and men's cuts, consultation and styling for a look that suits you.","Женские и мужские стрижки, консультация и укладка для подходящего тебе образа."],
 ["Preis anfragen: Schnitt & Styling","Request price: Cut & styling","Уточнить цену: стрижка и укладка"],
 ["Farbe, Strähnen und weiche Übergänge. Das passende Ergebnis stimmen wir gemeinsam ab.","Colour, highlights and soft blends. We choose the right result together.","Окрашивание, мелирование и мягкие переходы. Подходящий результат обсудим вместе."],
 ["Preis anfragen: Farbe & Balayage","Request price: Colour & balayage","Уточнить цену: окрашивание и балаяж"],
 ["Klassische Herrenschnitte, Bartpflege und Rasur.","Classic men's cuts, beard care and shaving.","Классические мужские стрижки, уход за бородой и бритьё."],
 ["Preis anfragen: Barber & Bart","Request price: Barber & beard","Уточнить цену: барбер и борода"],
 ["Vor- und Nachname","First and last name","Имя и фамилия"],
 ["z. B. Dienstagvormittag","e.g. Tuesday morning","например, вторник утром"],
 ["Für den lokalen Entwurf musst du JavaScript aktivieren.","Enable JavaScript to create a local draft.","Включи JavaScript для создания локального черновика."],
 ["Dein E-Mail-Entwurf","Your email draft","Твой черновик письма"],
 ["Anrufen","Call","Позвонить"],
 ["E-Mail schreiben","Write an email","Написать письмо"],
 ["Bitte frage die aktuellen Öffnungszeiten direkt beim Salon an.","Ask the salon directly for current opening hours.","Уточни актуальные часы работы непосредственно в салоне."],
 ["Zur Webseite","Open website","Открыть сайт"],
 ["App-Navigation","App navigation","Навигация приложения"],
 ["Sprache","Language","Язык"],
 ["Preisfrage vormerken","Select price enquiry","Выбрать запрос цены"],
 ["Preisfrage vormerken: Schnitt & Styling","Select price enquiry: cut & styling","Выбрать запрос цены: стрижка и укладка"],
 ["Preisfrage vormerken: Farbe & Balayage","Select price enquiry: colour & balayage","Выбрать запрос цены: окрашивание и балаяж"],
 ["Preisfrage vormerken: Barber & Bart","Select price enquiry: barber & beard","Выбрать запрос цены: барбер и борода"],
 ["Leistung ausgewählt. Der Entwurf fragt auch nach dem Preis.","Service selected. The draft also asks for the price.","Услуга выбрана. Черновик также содержит вопрос о цене."],
 ["Demo zurückgesetzt.","Demo reset.","Демо сброшено."],
 ["Beispieldaten eingesetzt.","Sample data added.","Данные для примера заполнены."],
 ["Demo Beispiel","Demo Example","Демо Пример"],
 ["Freitag ab 15 Uhr","Friday after 3 pm","Пятница с 15:00"],
 ["Bitte gib eine gültige Telefonnummer ein.","Enter a valid phone number.","Укажи корректный номер телефона."],
 ["Bitte gib deinen Namen ein.","Enter your name.","Укажи своё имя."],
 ["DEMO · Nicht versenden","DEMO · Do not send","ДЕМО · Не отправлять"],
 ["Hallo THE SALON Konstanz,","Hello THE SALON Konstanz,","Здравствуйте, THE SALON Konstanz!"],
 ["ich möchte einen Termin anfragen.","I would like to request an appointment.","Я хочу запросить запись."],
 ["flexibel","flexible","любое"],
 ["Könnt ihr mir bitte auch den aktuellen Preis nennen?","Could you also tell me the current price?","Подскажите, пожалуйста, актуальную цену."],
 ["Hinweis","Note","Комментарий"],
 ["Vielen Dank!","Thank you!","Спасибо!"],
 ["Entwurf bereit. Deine Anfrage ist noch nicht versendet.","Draft ready. Your request has not been sent.","Черновик готов. Запрос не отправлен."],
 ["Entwurf bereit. Es wurde noch nichts versendet.","Draft ready. Nothing has been sent.","Черновик готов. Ничего не отправлено."],
 ["Entwurf kopiert. Es wurde nichts versendet.","Draft copied. Nothing has been sent.","Черновик скопирован. Ничего не отправлено."],
 ["Text markiert. Du kannst ihn jetzt kopieren.","Text selected. You can copy it now.","Текст выделен. Теперь его можно скопировать."]
 ];
 const dict=new Map(entries.map(row=>[row[0],{de:row[0],en:row[1],ru:row[2]}]));
 const allowed=['de','en','ru'];
 const selected=new URLSearchParams(location.search).get('lang');
 let saved='';
 try{saved=sessionStorage.getItem('dr.gallery.language')||localStorage.getItem('dr.salon.lang')}catch{}
 let lang=allowed.includes(selected)?selected:allowed.includes(saved)?saved:'de';
 const tr=value=>dict.get(value)?.[lang]??value;
 window.salonTranslate=tr;
 // Managed service snapshots may have been captured in a different locale.
 // This helper is for known original UI strings only, never client-entered content.
 window.salonTranslateOriginal=value=>tr(entries.find(row=>row.includes(value))?.[0]??value);
 const records=[];
 // Record translatable text and attributes once, avoiding input and textarea content.
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 for(let node=walker.nextNode();node;node=walker.nextNode()){
  if(node.parentElement?.closest('script,style,svg,textarea,noscript'))continue;
  const raw=node.nodeValue, key=raw.trim();
  if(!dict.has(key))continue;
  const before=raw.slice(0,raw.indexOf(key)),after=raw.slice(raw.indexOf(key)+key.length);
  records.push({key,read:()=>node.nodeValue,write:v=>{node.nodeValue=before+v+after},last:raw,render:v=>before+v+after});
 }
 for(const element of document.querySelectorAll('[aria-label],[placeholder],[alt],[title],meta[name=description]')){
  for(const name of ['aria-label','placeholder','alt','title','content']){
   const key=element.getAttribute(name);
   if(!dict.has(key))continue;
   records.push({key,read:()=>element.getAttribute(name),write:v=>element.setAttribute(name,v),last:key,render:v=>v});
  }
 }
 const title=document.title;
 const picker=document.querySelector('#salon-lang');
 const localLinks=[...document.querySelectorAll('a[href="/the-salon/"],a[href="/the-salon/app/"]')];
 function apply(next,{initial=false}={}){
  lang=next;
  document.documentElement.lang=lang;
  document.title=tr(title);
  picker.value=lang;
  picker.hidden=false;
  picker.setAttribute('aria-label',tr('Sprache'));
  for(const record of records){
   // Do not overwrite text specifically supplied by the administrator.
   if(record.read()!==record.last)continue;
   const value=tr(record.key);record.write(value);record.last=record.render(value);
  }
  for(const a of localLinks){
   const u=new URL(a.href,location.href);u.searchParams.set('lang',lang);a.href=u.pathname+u.search+u.hash;
  }
  try{
   sessionStorage.setItem('dr.gallery.language',lang);
   localStorage.setItem('dr.salon.lang',lang);
  }catch{}
  if(!initial){
   const u=new URL(location.href);u.searchParams.set('lang',lang);
   history.replaceState(history.state,'',u.href);
   document.dispatchEvent(new Event('dr:language'));
  }
 }
 picker.addEventListener('change',()=>{if(allowed.includes(picker.value))apply(picker.value)});
 apply(lang,{initial:true});
})();
