/* D | R: local deterministic project brief. No network, no persistent data, no model claims. */
(function(root){
'use strict';
const categories=['web','app','workflow','research','document','design','media'];
const routes={
 web:{role:'Codex · UX · QA',evidence:['responsive','navigation','accessibility','test'],example:'#projekt'},
 app:{role:'Codex · Mobile UX · QA',evidence:['responsive','navigation','offline','test'],example:'#schwakProject'},
 workflow:{role:'Architecture · Codex · QA',evidence:['scope','data','recovery','test'],example:'#planProject'},
 research:{role:'Research · Facts · Review',evidence:['sources','evidence','limitations'],example:null},
 document:{role:'Research · Editing · QA',evidence:['sources','readback','limitations'],example:null},
 design:{role:'Design · UX · QA',evidence:['responsive','accessibility','preview'],example:'#salonProject'},
 media:{role:'Production · Editing · QA',evidence:['storyboard','preview','rights'],example:null}
};
const copy={
 de:{kicker:'D | R · DIGITAL STUDIO',headline:'Eine Idee. Alle Möglichkeiten.',subhead:'Vom ersten Gedanken zum geprüften digitalen Produkt.',start:'Idee starten',explore:'6 Projekte entdecken',stage1:'01 Idee',stage2:'02 Entwurf',stage3:'03 Prüfung',stage4:'04 Übergabe',close:'Schließen',disclaimer:'Lokaler Projektentwurf. Es wird nichts gesendet, gespeichert oder veröffentlicht.',idea:'Deine Idee',ideaPlaceholder:'Was möchtest du bauen?',purpose:'Ziel oder Nutzer',purposePlaceholder:'Für wen und wofür?',kind:'Welche Art von Ergebnis?',choose:'Bitte wählen',web:'Website / Portfolio',app:'Web-App / Mobile App',workflow:'Workflow / Automatisierung',research:'Recherche / Strategie',document:'Dokument / Wissen',design:'Design / Visualisierung',media:'Video / Content',scope:'Wichtige Funktionen (optional)',scopePlaceholder:'Was muss enthalten sein?',generate:'Klaren Projektplan erstellen',result:'Dein Projektbrief',brief:'Prüfbarer Entwurf',copy:'Brief kopieren',download:'Text speichern',example:'Passende Live-Demos ansehen',suggested:'Empfohlener Arbeitsweg',draft:'ENTWURF · Nicht gesendet · Nicht geprüft',required:'Bitte Idee, Ziel und Art des Ergebnisses ergänzen.',ready:'Dein lokaler Entwurf ist bereit.',copied:'Brief kopiert.',selected:'Text markiert. Du kannst ihn kopieren.',downloaded:'Textdatei erstellt.',none:'Noch zu klären',approval:'Freigaben: Veröffentlichung, Kosten, Datenzugriff und externe Nachrichten separat bestätigen.',checks:'Abnahmekriterien (noch zu prüfen)',responsive:'Mobil und Desktop',navigation:'Navigation und Fehlerzustände',accessibility:'Zugängliche Bedienung',test:'Funktionstests und Regressionen',offline:'Offline-Verhalten und lokale Daten',data:'Datenfluss und Zugriffsrechte',recovery:'Wiederaufnahme und Rückfall',sources:'Primärquellen',evidence:'Belege für Aussagen',limitations:'Bekannte Grenzen',readback:'Inhalt und Format prüfen',preview:'Vorschau am tatsächlichen Ergebnis prüfen',storyboard:'Szenen und Ablauf',rights:'Rechte, Kosten und Freigabe'},
 en:{kicker:'D | R · DIGITAL STUDIO',headline:'One idea. Every possibility.',subhead:'From the first thought to a tested digital product.',start:'Start an idea',explore:'Explore 6 projects',stage1:'01 Idea',stage2:'02 Draft',stage3:'03 Verify',stage4:'04 Deliver',close:'Close',disclaimer:'Local project draft. Nothing is sent, stored or published.',idea:'Your idea',ideaPlaceholder:'What would you like to build?',purpose:'Goal or users',purposePlaceholder:'For whom and why?',kind:'What kind of result?',choose:'Choose an option',web:'Website / Portfolio',app:'Web app / Mobile app',workflow:'Workflow / Automation',research:'Research / Strategy',document:'Document / Knowledge',design:'Design / Visuals',media:'Video / Content',scope:'Key features (optional)',scopePlaceholder:'What needs to be included?',generate:'Create a clear project plan',result:'Your project brief',brief:'Verifiable draft',copy:'Copy brief',download:'Save text',example:'Explore relevant live demos',suggested:'Suggested work path',draft:'DRAFT · Not sent · Not tested',required:'Please enter an idea, goal and category.',ready:'Your local draft is ready.',copied:'Brief copied.',selected:'Text selected. You can copy it.',downloaded:'Text file created.',none:'To be clarified',approval:'Approvals: confirm publication, costs, data access and external messages separately.',checks:'Acceptance criteria (not tested yet)',responsive:'Mobile and desktop',navigation:'Navigation and error states',accessibility:'Accessible controls',test:'Functional and regression tests',offline:'Offline behavior and local data',data:'Data flow and permissions',recovery:'Resume and rollback',sources:'Primary sources',evidence:'Evidence for statements',limitations:'Known limitations',readback:'Check content and format',preview:'Review the actual result',storyboard:'Scenes and sequence',rights:'Rights, cost and approval'},
 ru:{kicker:'D | R · DIGITAL STUDIO',headline:'Одна идея. Все возможности.',subhead:'От первой мысли до проверенного цифрового продукта.',start:'Начать проект',explore:'Смотреть 6 проектов',stage1:'01 Идея',stage2:'02 Макет',stage3:'03 Проверка',stage4:'04 Сдача',close:'Закрыть',disclaimer:'Локальный черновик проекта. Ничего не отправляется, не сохраняется и не публикуется.',idea:'Твоя идея',ideaPlaceholder:'Что хочешь создать?',purpose:'Цель или пользователи',purposePlaceholder:'Для кого и зачем?',kind:'Тип результата',choose:'Выбрать',web:'Сайт / Портфолио',app:'Веб-приложение / Мобильное',workflow:'Процесс / Автоматизация',research:'Исследование / Стратегия',document:'Документ / База знаний',design:'Дизайн / Визуализация',media:'Видео / Контент',scope:'Важные функции (необязательно)',scopePlaceholder:'Что должно быть внутри?',generate:'Составить план проекта',result:'Твоё техническое задание',brief:'Проверяемый черновик',copy:'Копировать ТЗ',download:'Сохранить текст',example:'Подходящие живые демо',suggested:'Рекомендуемый порядок работ',draft:'ЧЕРНОВИК · Не отправлен · Не проверен',required:'Введи идею, цель и тип результата.',ready:'Локальный черновик готов.',copied:'ТЗ скопировано.',selected:'Текст выделен. Можно скопировать.',downloaded:'Текстовый файл создан.',none:'Уточнить',approval:'Согласования: публикация, расходы, доступ к данным и отправка сообщений отдельно.',checks:'Критерии приёмки (ещё не проверены)',responsive:'Телефон и компьютер',navigation:'Навигация и ошибки',accessibility:'Доступное управление',test:'Функциональные и регрессионные тесты',offline:'Офлайн и локальные данные',data:'Данные и права доступа',recovery:'Возобновление и откат',sources:'Первичные источники',evidence:'Доказательства утверждений',limitations:'Известные ограничения',readback:'Проверка содержания и формата',preview:'Проверка реального результата',storyboard:'Сцены и последовательность',rights:'Права, расходы и разрешение'}
};
const limits={idea:500,purpose:240,scope:1000};
function invalidField(raw){
 if(!raw||typeof raw!=='object')return 'idea';
 for(const [key,max] of Object.entries(limits)){
  if(typeof raw[key]!=='string'||raw[key].length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(raw[key])||(key!=='scope'&&!raw[key].trim()))return key;
 }
 return categories.includes(raw.kind)?null:'kind';
}
function normalize(raw){
 if(invalidField(raw))return null;
 const out={kind:raw.kind};for(const key of Object.keys(limits))out[key]=raw[key].trim();
 return out;
}
function makeBrief(raw,language='de'){
 const data=normalize(raw);if(!data)return null;const t=copy[language]||copy.de,route=routes[data.kind];
 return {role:route.role,example:route.example,text:['D | R — '+t.draft,'',t.idea+': '+data.idea,t.purpose+': '+data.purpose,t.kind+': '+t[data.kind],t.scope+': '+(data.scope||t.none),'',t.suggested+': '+route.role,t.checks+':',...route.evidence.map(key=>'- [ ] '+t[key]),'',t.approval].join('\n')};
}
if(typeof module!=='undefined'&&module.exports)module.exports={normalize,makeBrief,categories,routes};
if(!root.document)return;
const doc=root.document,$=id=>doc.getElementById(id),dialog=$('dr-intake'),trigger=$('dr-intake-open'),form=$('dr-intake-form');if(!dialog||!trigger||!form)return;
const result=$('dr-intake-result'),status=$('dr-intake-status'),brief=$('dr-brief'),example=$('dr-intake-example'),route=$('dr-intake-route');let last=null,revision=0;
const language=()=>copy[doc.documentElement.lang]?doc.documentElement.lang:'de',t=()=>copy[language()];
const values=()=>({idea:$('dr-idea').value,purpose:$('dr-purpose').value,kind:$('dr-kind').value,scope:$('dr-scope').value});
function present(){
 const data=makeBrief(last,language());if(!data){result.hidden=true;return}
 brief.value=data.text;route.textContent=t().suggested+': '+data.role;example.hidden=!data.example;if(data.example)example.href=data.example;result.hidden=false;status.textContent=t().ready;
}
function localize(){for(const el of doc.querySelectorAll('[data-u]'))el.textContent=t()[el.dataset.u]||el.textContent;
 for(const el of doc.querySelectorAll('[data-u-placeholder]'))el.placeholder=t()[el.dataset.uPlaceholder];
 for(const el of doc.querySelectorAll('[data-u-label]'))el.setAttribute('aria-label',t()[el.dataset.uLabel]);if(last)present();else status.textContent='';}
trigger.addEventListener('click',()=>{if(typeof dialog.showModal==='function'){dialog.showModal();$('dr-idea').focus()}});
dialog.addEventListener('close',()=>trigger.focus({preventScroll:true}));
const clearInvalid=()=>{for(const key of [...Object.keys(limits),'kind']){const field=$('dr-'+key);field.removeAttribute('aria-invalid');field.removeAttribute('aria-describedby')}};
form.addEventListener('input',()=>{clearInvalid();last=null;revision++;result.hidden=true;brief.value='';status.textContent=''});
form.addEventListener('submit',e=>{e.preventDefault();const raw=values(),invalid=invalidField(raw);clearInvalid();if(invalid){last=null;revision++;result.hidden=true;brief.value='';status.textContent=t().required;const field=$('dr-'+invalid);field.setAttribute('aria-invalid','true');field.setAttribute('aria-describedby','dr-intake-status');field.focus();return}const valid=normalize(raw);last=valid;revision++;present();$('dr-result-title').scrollIntoView({block:'nearest'});$('dr-copy').focus({preventScroll:true})});
$('dr-copy').addEventListener('click',async()=>{if(!last)return;const turn=revision;try{await root.navigator.clipboard.writeText(brief.value);if(turn===revision)status.textContent=t().copied}catch{if(turn!==revision)return;brief.focus();brief.select();status.textContent=t().selected}});
$('dr-download').addEventListener('click',()=>{if(!last)return;const url=URL.createObjectURL(new Blob([brief.value],{type:'text/plain;charset=utf-8'}));const a=doc.createElement('a');a.href=url;a.download='DR-project-brief.txt';doc.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);status.textContent=t().downloaded});
example.addEventListener('click',()=>{if(dialog.open)dialog.close()});
new MutationObserver(localize).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});localize();
})(typeof globalThis!=='undefined'?globalThis:this);
