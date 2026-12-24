export const pools={schwak:'Schwaketenbad',therme:'Bodensee-Therme',rhein:'Rheinstrandbad'};
const time=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
const mins=s=>Number(s.slice(0,2))*60+Number(s.slice(3,5));
export const dateOK=s=>typeof s==='string'&&/^20\d\d-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s+'T12:00Z'))&&new Date(s+'T12:00Z').toISOString().slice(0,10)===s;
export const poolOK=s=>Object.hasOwn(pools,s);
export const regular={
 schwak:{adultPrice:9,childPrice:7.5,weekendAdult:10,weekendChild:8.5},
 therme:{adultPrice:16.5,childPrice:14,weekendAdult:19,weekendChild:16.5},
 rhein:{adultPrice:4.5,childPrice:3.5,onlineAdult:4,onlineChild:3.1}
};
export function unpack(data){
 if(!data)return {};
 if(data.pools)return data.pools;
 if(poolOK(data.venue)&&dateOK(data.date))return {[data.venue]:{hours:{[data.date]:{open:data.open,close:data.close,adultPrice:data.adultPrice,childPrice:data.childPrice}}}};
 return {};
}
export function changeGuide(data,body){
 const key=body.venue;
 if(!poolOK(key))return null;
 const all={...unpack(data)}, entry={...all[key]}, hours={...entry.hours};
 if(body.mode==='guide-day'){
  if(!dateOK(body.date)||!['original','open','closed'].includes(body.status))return null;
  const note=typeof body.note==='string'?body.note.trim():null;
  if(note===null||note.length>350)return null;
  const prices={},keys=key==='rhein'?['adultPrice','childPrice','onlineAdult','onlineChild']:['adultPrice','childPrice'];
  for(const name of keys){
   const value=body[name];
   if(value==='')continue;
   if(typeof value!=='string'||!/^\d{1,3}(?:\.\d{1,2})?$/.test(value)||Number(value)>500)return null;
   prices[name]=Number(value);
  }
  const slot={};
  if(body.status==='closed')slot.closed=true;
  if(body.status==='open'){
   if(!time.test(body.open)||!time.test(body.close)||mins(body.close)-mins(body.open)<=(key==='rhein'?0:60))return null;
   Object.assign(slot,{open:body.open,close:body.close});
  }
  if(note)slot.note=note;
  if(Object.keys(prices).length)slot.prices=prices;
  if(Object.keys(slot).length){
   if(!Object.hasOwn(hours,body.date)&&Object.keys(hours).length>=200)return null;
   hours[body.date]=slot;
  }else delete hours[body.date];
  all[key]={...entry,hours};
 }else if(body.mode==='guide-hours'||body.mode==='guide-remove'){
  if(!dateOK(body.date))return null;
  if(body.mode==='guide-remove')delete hours[body.date];
  else{
   if(!Object.hasOwn(hours,body.date)&&Object.keys(hours).length>=200)return null;
   // The legacy hours-only form must never erase the independently managed
   // public note or day prices. Clear just the former hours fields.
   const {open:_open,close:_close,closed:_closed,...rest}=hours[body.date]??{};
   if(body.status==='closed')hours[body.date]={...rest,closed:true};
   else{
    if(body.status!=='open'||!time.test(body.open)||!time.test(body.close)||mins(body.close)-mins(body.open)<=(key==='rhein'?0:60))return null;
    hours[body.date]={...rest,open:body.open,close:body.close};
   }
  }
  all[key]={...entry,hours};
 }else if(body.mode==='guide-prices'){
  const prices={};
  for(const name of Object.keys(regular[key])){
   const value=body[name];
   if(typeof value!=='string'||!/^\d{1,3}(?:\.\d{1,2})?$/.test(value)||Number(value)>500)return null;
   prices[name]=Number(value);
  }
  all[key]={...entry,prices};
 }else if(body.mode==='guide-price-reset'){
  delete entry.prices;all[key]=entry;
 }else return null;
 return {pools:all};
}
export function guideEditor(state,key,date,esc,message='',error=false,input=null){
 const entry=unpack(state.data)[key]??{}, hours=entry.hours?.[date], prices=entry.prices??regular[key];
 const nav=Object.entries(pools).map(([v,n])=>`<a href="?venue=${v}&amp;date=${date}" aria-label="${n}" ${v===key?'aria-current="page"':''}>${v==='therme'?'Thermalbad':n}</a>`).join('');
 const hidden=`<input type="hidden" name="venue" value="${key}"><input type="hidden" name="revision" value="${state.revision}"><input type="hidden" name="date" value="${date}">`;
 const dateLinks=Object.keys(entry.hours??{}).sort().slice(-14).map(d=>`<a href="?venue=${key}&amp;date=${d}" ${date===d?'aria-current="page"':''}>${d.split('-').reverse().join('.')}</a>`).join('');
 const moneyLabels={adultPrice:key==='rhein'?'Erwachsene · Kasse':'Erwachsene · Mo–Fr',childPrice:key==='rhein'?'Ermäßigt · Kasse':'Ermäßigt · Mo–Fr',weekendAdult:'Erwachsene · Wochenende / Feiertag',weekendChild:'Ermäßigt · Wochenende / Feiertag',onlineAdult:'Erwachsene · Online',onlineChild:'Ermäßigt · Online'};
 const renderPrice=([name,value],daily=false)=>`<label>${daily&&key!=='rhein'?(name==='adultPrice'?'Erwachsene':'Ermäßigt'):moneyLabels[name]} (€)<input type="number" name="${name}" value="${esc(value)}" min="0" max="500" step=".01"${daily?'':' required'}></label>`;
 const rates=input??hours?.prices??(Number.isFinite(hours?.adultPrice)?{adultPrice:hours.adultPrice,childPrice:hours.childPrice}:{});
 const dailyFields=(key==='rhein'?['adultPrice','childPrice','onlineAdult','onlineChild']:['adultPrice','childPrice']).map(name=>renderPrice([name,rates[name]??''],true)).join('');
 const custom=['original','open','closed'].includes(input?.status)?input.status:hours?.closed?'closed':hours?.open?'open':'original';
 const footer=(mode)=>`<div class="actions${mode==='guide-day'?' primary-save':''}"><button name="mode" value="${mode}">Speichern</button></div>`;
 return `<nav aria-label="Bad auswählen" class="venue-tabs">${nav}</nav>
 ${message?`<p role="status" class="note ${error?'error':''}">${esc(message)}</p>`:''}
 <form method="get" class="guide-date compact-date"><input type="hidden" name="venue" value="${key}"><label>Datum<input name="date" type="date" value="${date}" min="2000-01-01" max="2099-12-31" required></label><button class="secondary">Öffnen</button></form>
 ${dateLinks?`<details class="saved-days"><summary>Gespeicherte Tage</summary><div class="guide-tabs">${dateLinks}</div></details>`:''}
 <form method="post">${hidden}
 <section class="guide-section" id="zeiten"><h2>Öffnungszeiten</h2><div class="field hours-fields"><label>Betrieb<select name="status"><option value="original"${custom==='original'?' selected':''}>Standard</option><option value="open"${custom==='open'?' selected':''}>Sonderzeiten</option><option value="closed"${custom==='closed'?' selected':''}>Geschlossen</option></select></label>
 <label>Öffnet<input name="open" type="time" value="${esc(input?.open??hours?.open??'')}"></label><label>Schließt<input name="close" type="time" value="${esc(input?.close??hours?.close??'')}"></label></div></section>
 <section class="guide-section" id="preise"><h2>Preise · ${key==='rhein'?'Tageskarte':'3 Stunden'}</h2><div class="field">${dailyFields}</div><small>Leer = Standardpreis</small></section>
 <section class="guide-section" id="hinweis"><label class="compact-note">Öffentlicher Hinweis<textarea name="note" rows="2" maxlength="350" aria-describedby="public-note-help">${esc(input?.note??hours?.note??'')}</textarea></label><small id="public-note-help">Für alle Besucher sichtbar. Keine personenbezogenen oder internen Angaben.</small></section>
 ${footer('guide-day')}</form>
 ${hours?`<form method="post" class="actions">${hidden}<button class="secondary" name="mode" value="guide-remove">Tag zurücksetzen</button></form>`:''}
 <details class="guide-section compact-panel"${input?.mode==='guide-prices'?' open':''}><summary>Standardpreise</summary><form method="post">${hidden}<div class="field">${Object.entries(prices).map(([name,value])=>renderPrice([name,input?.mode==='guide-prices'?input[name]??value:value])).join('')}</div>${footer('guide-prices')}</form>
 ${entry.prices?`<form method="post" class="actions">${hidden}<button class="secondary" name="mode" value="guide-price-reset">Standardpreise zurücksetzen</button></form>`:''}</details>
 `;
}
