const text=(name,label,value)=>({name,label,value,type:'text',maxLength:48});
const num=(name,label,value,min,max,step=1)=>({name,label,value,type:'number',min,max,step});
const field=(name,label,value,type)=>({name,label,value,type});
const pick=(name,label,value,options)=>({name,label,value,options});
const euros=new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'});
const money=n=>euros.format(n);
const total=(...pairs)=>pairs.reduce((sum,[amount,unit])=>sum+Math.round(unit*100)*amount,0)/100;
const clock=s=>{const [h,m]=s.split(':').map(Number);return h*60+m;};
function model(fields, render, valid=()=>null){return {fields,render,valid};}
const days=['Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag','Sonntag'];
export const cases={
 guide:model([
  field('open','Öffnet um','09:00','time'),field('close','Schließt um','20:00','time'),
  num('adultPrice','Preis pro Erwachsenem (€)',6,0,100,.01),num('childPrice','Preis pro Kind (€)',3,0,100,.01),
  num('adults','Erwachsene',1,0,12),num('children','Kinder',2,0,12)
 ],v=>({head:money(total([v.adults,v.adultPrice],[v.children,v.childPrice])),detail:'Für '+(v.adults===1?'1 erwachsene Person':v.adults+' Erwachsene')+' und '+(v.children===1?'1 Kind':v.children+' Kinder')+' · '+v.open+'–'+v.close+' Uhr'}),v=>clock(v.close)>clock(v.open)?null:'Die Schließzeit muss nach der Öffnungszeit liegen.'),
 plan:model([
  text('group','Gruppe (frei erfunden)','Beispielgruppe 2A'),pick('day','Tag','Montag',days.slice(0,5)),
  field('start','Beginn','09:10','time'),field('end','Ende','10:10','time'),
  pick('pool','Becken','Sportbecken 2',['Sportbecken 2','Kursbecken']),
  pick('state','Anwesenheit','Geplant',['Geplant','Anwesend','Nicht gekommen','Abgesagt'])
 ],v=>({head:v.group+' · '+v.state,detail:v.day+' · '+v.start+'–'+v.end+' Uhr · '+v.pool+' · '+(clock(v.end)-clock(v.start))+' Min.'}),v=>clock(v.end)>clock(v.start)?null:'Das Ende muss nach dem Beginn liegen.'),
 salon:model([
  text('service','Leistung','Schnitt & Styling'),num('price','Preis ab (€)',45,0,999,.01),
  num('minutes','Dauer (Min.)',45,5,480,5),pick('visible','Auf der Website','Sichtbar',['Sichtbar','Ausgeblendet'])
 ],v=>v.visible==='Sichtbar'?{head:v.service,detail:'Ab '+money(v.price)+' · '+v.minutes+' Min. · Terminwunsch möglich'}:{head:'Leistung ausgeblendet',detail:v.service+' erscheint nicht im Angebot.'}),
 fresh:model([
  text('bowl','Bowl','Market Bowl'),text('extra','Extra','Avocado'),num('base','Grundpreis (€)',10.90,0,100,.01),
  num('extraPrice','Aufpreis (€)',1.50,0,100,.01),
  pick('available','Extra','Verfügbar',['Verfügbar','Ausverkauft']),
  pick('chosen','Auswahl','Mit Extra',['Mit Extra','Ohne Extra'])
 ],v=>{const included=v.available==='Verfügbar'&&v.chosen==='Mit Extra';return {head:v.bowl+' · '+money(total([1,v.base],[included?1:0,v.extraPrice])),detail:included?'Mit '+v.extra:v.available==='Ausverkauft'?v.extra+' ist ausverkauft und wird nicht berechnet.':'Ohne Extra'};}),
 dance:model([
  text('course','Kurs','Hip Hop Junior'),pick('day','Tag','Donnerstag',days),field('time','Beginn','16:00','time'),
  num('slots','Freie Plätze im Beispiel',4,0,40),pick('running','Termin','Findet statt',['Findet statt','Fällt aus'])
 ],v=>({head:v.course+' · '+v.day+' '+v.time+' Uhr',detail:v.running==='Fällt aus'?'Fällt aus · Probetraining nicht verfügbar.':v.slots===0?'Ausgebucht · Warteliste statt Anmeldung':(v.slots===1?'1 freier Platz':v.slots+' freie Plätze')+' · Probetraining anfragen möglich'}))
};
export function defaults(c){return Object.fromEntries(c.fields.map(f=>[f.name,f.value]));}
export function normalize(c,input){
 const v={};
 for(const f of c.fields){
  if(typeof input[f.name]!=='string'&&typeof input[f.name]!=='number')return null;
  const raw=String(input[f.name]).trim();
  if(!raw||(f.maxLength&&raw.length>f.maxLength)||(f.options&&!f.options.includes(raw)))return null;
  if(f.type==='time'&&!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(raw))return null;
  if(f.type==='number'){
   const n=Number(raw),steps=(n-f.min)/f.step;
   if(!Number.isFinite(n)||n<f.min||n>f.max||Math.abs(steps-Math.round(steps))>1e-7)return null;
   v[f.name]=n;
  }else v[f.name]=raw;
 }
 return v;
}
const el=(tag,value,cls)=>{const n=document.createElement(tag);if(value)n.textContent=value;if(cls)n.className=cls;return n;};
function mount(host,key,c){
 const previewOnly=key==='guide'?['adults','children']:key==='fresh'?['chosen']:[];
 const sample=Object.fromEntries(c.fields.filter(f=>previewOnly.includes(f.name)).map(f=>[f.name,f.value]));
 const savedKey='dr-pilot-example-v1:'+key;
 let last=defaults(c);
 try{const candidate=normalize(c,{...(JSON.parse(localStorage.getItem(savedKey)||'{}')||{}),...sample});if(candidate&&!c.valid(candidate))last=candidate;}catch{}
 const start=el('section',null,'workbench editor-card');
 const content=el('div',null,'work-grid');const form=el('form');form.autocomplete='off';form.noValidate=true;
 const grid=el('div',null,'work-fields');const fields={};
 for(const f of c.fields){
  if(previewOnly.includes(f.name))continue;
  const label=el('label',f.label),i=el(f.options?'select':'input');i.name=f.name;
  if(f.options){for(const x of f.options){const o=el('option',x);o.value=x;i.add(o);}}
  else {i.type=f.type;i.required=true;for(const k of ['maxLength','min','max','step'])if(f[k]!==undefined)i[k]=f[k];}
  i.value=last[f.name];fields[f.name]=i;label.append(i);grid.append(label);
 }
 const reset=el('button','Zurücksetzen','work-reset');reset.type='button';
 const note=el('p',null,'work-note');note.setAttribute('role','status');
 const card=el('div',null,'work-result'), label=el('p','Vorschau','overline'), head=el('strong'), detail=el('p');
 card.append(label,head,detail);form.append(grid,reset,note);content.append(form,card);
 start.append(content);host.append(start);
 function paint(v){const view=c.render(v);head.textContent=view.head;detail.textContent=view.detail;}
 function update(){
  const raw={...Object.fromEntries(new FormData(form)),...sample};const v=normalize(c,raw);const issue=v?c.valid(v):'Bitte alle Felder im angegebenen Format ausfüllen.';
  if(issue){note.textContent=issue+' Die Vorschau zeigt den letzten gültigen Stand.';return;}
  paint(v);try{localStorage.setItem(savedKey,JSON.stringify(v));note.textContent='';}catch{note.textContent='Vorschau aktualisiert. Der Browser speichert diese Änderung nicht.';}
 }
 form.addEventListener('submit',e=>{e.preventDefault();update();});form.addEventListener('input',update);
 reset.addEventListener('click',()=>{last=defaults(c);for(const [k,i] of Object.entries(fields))i.value=last[k];try{localStorage.removeItem(savedKey);}catch{}paint(last);note.textContent='Beispiel zurückgesetzt.';});
 paint(last);
}
if(typeof document!=='undefined')for(const host of document.querySelectorAll('[data-workbench]')){const key=host.dataset.workbench;if(cases[key])mount(host,key,cases[key]);}
