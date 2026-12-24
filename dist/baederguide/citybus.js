'use strict';
const cityBus=(()=>{
 const endpoint='https://www.efa-bw.de/rtMonitor/XML_TRIP_REQUEST2';
 const routes={
  therme:{line:'5',from:['de:08335:11918','Sternenplatz'],to:['de:08335:11815','Bodensee-Therme']},
  rhein:{line:'1',from:['de:08335:11351','Staad / Autofähre'],to:['de:08335:11918','Sternenplatz']},
 };
 const safeDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T12:00Z'))&&new Date(v+'T12:00Z').toISOString().slice(0,10)===v;
 const safeTime=v=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
 function routeFor(key,reverse=false){
  if(!Object.hasOwn(routes,key))return null;
  const r=routes[key];return reverse?{line:r.line,from:r.to,to:r.from}:r;
 }
 function dataUrl(route,day,time){
  if(!route||!safeDate(day)||!safeTime(time))return null;
  const q=new URLSearchParams({outputFormat:'rapidJSON',tripReductionMacro:'1',type_origin:'any',name_origin:route.from[0],
   type_destination:'any',name_destination:route.to[0],itdDate:day.replaceAll('-',''),itdTime:time.replace(':',''),
   calcNumberOfTrips:'8',calcOneDirection:'1',maxChanges:'0',useRealtime:'1',stateless:'1',locationServerActive:'1'});
  return endpoint+'?'+q;
 }
 function parseTrips(payload,route,day,after,berlin){
  if(!payload||!Array.isArray(payload.journeys))throw Error('invalid timetable');
  const stopsMatch=(point,id)=>point?.parent?.id===id||point?.id===id||point?.id?.startsWith(id+':');
  const stamp=x=>typeof x==='string'&&/(Z|[+-]\d\d:\d\d)$/.test(x)?Date.parse(x):NaN;
  const seen=new Set(),out=[];
  for(const trip of payload.journeys){
   const leg=trip.legs?.length===1?trip.legs[0]:null,{origin:o,destination:d,transportation:l}=leg||{};
   if(!l||String(l.number)!==route.line||l.product?.class!==5||!stopsMatch(o,route.from[0])||!stopsMatch(d,route.to[0]))continue;
   if(leg.isCancelled||leg.cancelled||leg.properties?.isCancelled||trip.isCancelled)continue;
   const planned=stamp(o.departureTimePlanned||o.departureTimeBaseTimetable), plannedArrival=stamp(d.arrivalTimePlanned||d.arrivalTimeBaseTimetable);
   if(!Number.isFinite(planned)||!Number.isFinite(plannedArrival))continue;
   const next=stamp(o.departureTimeEstimated),nextArrival=stamp(d.arrivalTimeEstimated);
   const usable=Number.isFinite(next)&&Math.abs(next-planned)<=2*60*60*1000;
   const depart=usable?next:planned,arrive=usable&&Number.isFinite(nextArrival)&&nextArrival>=depart?nextArrival:plannedArrival;
   const from=berlin(new Date(depart)),to=berlin(new Date(arrive)),plan=berlin(new Date(planned));
   const span=Math.round((arrive-depart)/60000);
   if(from.day!==day||from.m<after||span<1||span>120||seen.has(depart))continue;
   seen.add(depart);
   out.push({depart:from.m,arrive:to.m,span,delay:Math.round((depart-planned)/60000),planned:plan.m});
  }
  return out.sort((a,b)=>a.depart-b.depart).slice(0,8);
 }
 const boxes=new WeakMap(),state={therme:{reverse:false},rhein:{reverse:false}};
 function mount(key,ctx){
  const {t,clock,berlin,plus,icon,read,save}=ctx,box=document.querySelector('[data-citybus="'+key+'"]');
  if(!box||!Object.hasOwn(state,key))return;
  const st=state[key],route=()=>routeFor(key,st.reverse);
  const horizon=60;
  const now=berlin();
  if(st.day&&st.day<now.day){st.day='';st.time='';}
  const picked=()=>{const n=berlin(),day=st.day||n.day;return {day,time:st.time||(day===n.day?clock(n.m):'00:00')};};
  const keyOf=(r,d,time)=>key+'-'+(st.reverse?'back':'out')+'-'+d+'-'+time;
  const row=(x,r,i)=>'<div class="busTrip'+(i===0?' focusTrip':'')+'"><b>'+r.line+'</b><span><strong>'+clock(x.depart)+'</strong><small>'+r.from[1]+'</small></span><span class="tripSpan">'+x.span+' '+t('Min.','мин','min')+'</span><span><strong>'+clock(x.arrive)+'</strong><small>'+r.to[1]+'</small></span>'+(x.delay>0?'<span class="city-delay">+'+x.delay+' '+t('Min.','мин','min')+'</span>':'')+'</div>';
  const operator=()=>'<a class="btn light" href="https://www.stadtwerke-konstanz.de/bus/fahrplan/" target="_blank" rel="noopener noreferrer">'+t('Fahrplan beim Verkehrsunternehmen','Расписание у перевозчика','Operator timetable')+'</a>';
  function rowsToHtml(rows,r){
   if(!rows.length)return '<p class="hint">'+t('Für diese Uhrzeit wurden keine direkten Fahrten gefunden.','На это время прямых рейсов не найдено.','No direct trips found for this time.')+'</p><button class="btn light" type="button" data-city-action="next">'+t('Nächster Tag','Следующий день','Next day')+'</button>'+operator();
   return rows.slice(0,3).map((x,i)=>row(x,r,i)).join('')+(rows.length>3?'<details class="fold"><summary>'+t('Weitere Fahrten','Ещё рейсы','More departures')+'</summary><div>'+rows.slice(3).map((x,i)=>row(x,r,i+1)).join('')+'</div></details>':'');
  }
  function statusUpdate(message,content){
   if(!box.isConnected)return;
   box.querySelector('.city-status').textContent=message;
   box.querySelector('.city-results').innerHTML=content;
  }
  let sequence=0,controller=null,stamp=0;
  async function load(){
   const serial=++sequence,sel=picked(),r=route(),k=keyOf(r,sel.day,sel.time),matches=/^(\d\d):(\d\d)$/.exec(sel.time);
   if(controller)controller.abort();
   controller=new AbortController();
   const active=controller;
   stamp=Date.now();
   if(sel.day>plus(berlin().day,horizon)){
    statusUpdate(t('Fahrplan noch nicht verfügbar.','Расписание пока недоступно.','Timetable not yet available.'),operator())
    return
   }
   const cached=read('citybus-'+key+(st.reverse?'-back':'-out'));
   const fallback=cached?.key===k&&Array.isArray(cached.rows)?cached:null;
   statusUpdate(t('Fahrplan wird geladen …','Загружаю расписание…','Loading departures…'),fallback?rowsToHtml(fallback.rows,r):'');
   const timer=setTimeout(()=>active.abort(),9000);
   try{
    if(!matches)throw Error('time');
    const response=await fetch(dataUrl(r,sel.day,sel.time),{signal:active.signal,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'});
    if(!response.ok)throw Error('timetable service');
    const payload=await response.json();
    if(serial!==sequence||!box.isConnected)return;
    const rows=parseTrips(payload,r,sel.day,Number(matches[1])*60+Number(matches[2]),berlin);
    const at=berlin();
    save('citybus-'+key+(st.reverse?'-back':'-out'),{key:k,rows,checked:at.day+' · '+clock(at.m)});
    statusUpdate(t('Aktualisiert um ','Обновлено в ','Updated at ')+clock(at.m)+t(' · Prognose, falls verfügbar',' · задержки, если доступны',' · estimates when available'),rowsToHtml(rows,r));
   }catch{
    if(serial!==sequence||!box.isConnected)return;
    statusUpdate(fallback?t('Gespeicherter Stand: ','Сохранённое расписание: ','Saved schedule: ')+fallback.checked:t('Online-Fahrplan gerade nicht verfügbar.','Не удалось загрузить актуальное расписание.','The online timetable is unavailable.'),fallback?rowsToHtml(fallback.rows,r):'<button class="btn light" type="button" data-city-action="retry">'+t('Erneut laden','Повторить','Try again')+'</button>'+operator());
   }finally{clearTimeout(timer);}
  }
  function paint(){
   const sel=picked(),r=route(),n=berlin();
   const labels=[t('Hinfahrt','Туда','Outbound'),t('Rückfahrt','Обратно','Return')];
   box.innerHTML='<div class="line"><h2>'+icon('bus')+t('Busfahrplan','Расписание автобуса','Bus timetable')+'</h2><b class="serviceName">'+r.line+'</b></div>'+
    '<div class="busOperatorMark">'+icon('bus')+'<span>Stadtwerke Konstanz</span></div>'+
    '<p class="busHelp"><b>'+r.from[1]+' · '+r.to[1]+'</b>'+(key==='rhein'?'<br>'+t('Ab Sternenplatz ca. 5 Min. zu Fuß zum Rheinstrandbad.','От Sternenplatz около 5 мин пешком до пляжа.','About a 5-minute walk from Sternenplatz to the lido.'):'')+'</p>'+
    '<div class="tripDirection">'+labels.map((v,i)=>'<button type="button" data-city-action="'+(i?'back':'out')+'" aria-pressed="'+(Boolean(i)===st.reverse)+'">'+v+'</button>').join('')+'</div>'+
    '<div class="tripOptions"><label>'+t('Datum','Дата','Date')+'<input type="date" data-city-date min="'+n.day+'" max="'+plus(n.day,horizon)+'" value="'+sel.day+'"></label><label>'+t('Ab','С','From')+'<input type="time" data-city-time value="'+sel.time+'"></label><button type="button" data-city-action="now">'+t('Jetzt','Сейчас','Now')+'</button></div>'+
    '<p class="serviceDay city-status" role="status"></p><div class="city-results"></div><p class="visitor-note transit-credit">'+t('Fahrplandaten','Данные расписания','Timetable data')+': <a href="https://mobidata-bw.de/pages/showroom-abfahrts-und-ankunftsmonitor" target="_blank" rel="noopener noreferrer">MobiData BW / EFA-BW</a> · <a href="https://www.govdata.de/dl-de/by-2-0" target="_blank" rel="noopener noreferrer">DL-DE BY 2.0</a></p>';
   load();
  }
  box.addEventListener('click',ev=>{
   const a=ev.target.closest('button[data-city-action]')?.dataset.cityAction;
   if(!a)return;
   if(a==='retry'){load();return;}
   if(a==='now'){st.day='';st.time='';}
   if(a==='next'){const next=plus(picked().day,1);if(next>plus(berlin().day,horizon))return;st.day=next;st.time='00:00';}
   if(a==='out'||a==='back')st.reverse=a==='back';
   paint();
   box.querySelector(a==='next'?'[data-city-date]':'button[data-city-action="'+a+'"]')?.focus({preventScroll:true});
  });
  box.addEventListener('change',ev=>{
   const el=ev.target;if(!el.value||!el.validity.valid)return;
   if(el.hasAttribute('data-city-date')&&safeDate(el.value)){st.day=el.value;st.time=el.value===berlin().day?clock(berlin().m):'00:00';box.querySelector('[data-city-time]').value=st.time;}
   else if(el.hasAttribute('data-city-time')&&safeTime(el.value)){st.time=el.value;}
   else return;
   load();
  });
  boxes.set(box,()=>{if(!st.day&&!st.time&&Date.now()-stamp>120000&&!box.contains(document.activeElement)){box.querySelector('[data-city-time]').value=picked().time;load();}});
  paint();
 }
 function tick(){const box=document.querySelector('[data-citybus]');if(box)boxes.get(box)?.();}
 return {routeFor,dataUrl,parseTrips,mount,tick,setDay(key,day){Object.assign(state[key],{day,time:'',reverse:false})}};
})();
if(typeof module!=='undefined')module.exports=cityBus;
