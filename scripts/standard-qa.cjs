'use strict';
// Mobiler Standard D | R (docs/dr-mobile-standard.md), gemessen je App über alle Bereiche.
// Aufruf: node scripts/standard-qa.cjs preview   Ein echtes Telefon ersetzt das nicht.
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(process.argv[2]||'preview'),START=Number(process.env.QA_START_MS||2500);
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const zlib=require('node:zlib');
const server=http.createServer((q,r)=>{let f=path.normalize(path.join(root,decodeURIComponent(q.url.split('?')[0])));if(!f.startsWith(root)){r.writeHead(403);return r.end()}if(f.endsWith(path.sep))f+='index.html';fs.readFile(f,(e,b)=>{const type=types[path.extname(f)]||'text/plain';if(e){r.writeHead(404);return r.end()}
 const text=/text|json|svg|manifest/.test(type);r.writeHead(200,{'content-type':type,'cache-control':'no-cache',...(text?{'content-encoding':'gzip'}:{})});r.end(text?zlib.gzipSync(b):b)})});
// Bereiche; Hauptaktion; Eingabe, die gespeichert wird, und ihr Beleg nach dem Neustart
const apps=[
 ['Schwaketenbad','/schwaketenbad/?view=app&lang=de',['home','times','prices','courses','route','settings'],'#home [data-plan-action=prices]'],
 ['Bodensee-Therme','/bodensee-therme/?view=app&lang=de',['home','times','prices','offers','route','settings'],'#home [data-plan-action=prices]'],
 ['Belegungsplan','/belegungsplan/?view=app&lang=de&week=2027-01-11',[''],'#plan-review-button'],
 ['The Salon','/the-salon/app/?lang=de',['start','leistungen','termin','kontakt'],'[data-salon-go=leistungen]'],
 ['Freshbites','/freshbites/app/?lang=de',['start','karte','mix','besuch'],'#fresh-quick-bowls button'],
 ['Dance4You','/dance4you/app/?lang=de',['start','kurse','probe','preise','besuch'],'#home-next button, #home-next a'],
];
// Eingabe, die einen Neustart ohne Netz überstehen muss: [Bereich, Eingabe, Beleg]
const range=(p,sel,value)=>p.locator(sel).first().evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},value);
const keep={
 'Schwaketenbad':['prices',p=>range(p,'#prices [data-count=adult]','3'),p=>p.locator('#prices [data-count-value=adult]').first().innerText(),'3'],
 'Bodensee-Therme':['prices',p=>range(p,'#prices [data-count=adult]','3'),p=>p.locator('#prices [data-count-value=adult]').first().innerText(),'3'],
 'Belegungsplan':['',async p=>{await p.locator('.lesson-slot.planned').first().click();await p.locator('#statusDialog [data-attendance-status=arrived]').click()},p=>p.evaluate(()=>String(Object.keys(localStorage).some(k=>localStorage[k].includes('arrived'))&&document.querySelectorAll('.lesson-slot.arrived').length>=2)),'true'],
 'The Salon':['leistungen',p=>p.locator('#salon-tier-choice button').nth(1).click(),p=>p.locator('#salon-tier-choice button').nth(1).getAttribute('aria-pressed'),'true'],
 'Freshbites':['mix',async p=>{await p.locator('#mix input[name=protein]').nth(1).evaluate(e=>e.click());await p.locator('#bowl-form button[type=submit]').evaluate(e=>e.click())},async p=>{await p.goto('about:blank');await p.goto(p.__start);return String(await p.locator('#fresh-resume').isVisible())},'true'],
 'Dance4You':['probe',p=>p.locator('#trial-course').evaluate(e=>{e.selectedIndex=2;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}),p=>p.locator('#trial-course').evaluate(e=>String(e.selectedIndex)),'2'],
};
const scan=()=>{const seen=e=>e.checkVisibility({opacityProperty:true,visibilityProperty:true})&&e.getClientRects().length,small=[],tiny=[];
 for(const e of document.querySelectorAll('a[href],button,select,input:not([type=hidden]),summary,textarea,[role=button],[role=tab]')){if(!seen(e)||e.disabled||e.matches('.skip'))continue;let box=e.getBoundingClientRect();
  if(e.matches('input')){const label=e.closest('label')||document.querySelector(`label[for="${CSS.escape(e.id||'-')}"]`);if(label){const l=label.getBoundingClientRect();if(l.height>box.height)box=l}}
  if(box.width<2||box.height<2||box.right<0)continue;if(box.height<43.5||box.width<43.5)small.push([(e.id||e.className||e.tagName).toString().slice(0,28),e.innerText?.trim().slice(0,24)||'',Math.round(box.width)+'x'+Math.round(box.height)].join(' '))}
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);while(walker.nextNode()){const e=walker.currentNode.parentElement;if(!walker.currentNode.data.trim()||!seen(e)||e.closest('svg,script,style,option'))continue;const r=e.getBoundingClientRect();if(r.width<3||r.height<3)continue;const px=parseFloat(getComputedStyle(e).fontSize);if(px>1&&px<(e.closest('nav,header,[class*=brand]')?10.95:11.95))tiny.push(px.toFixed(1)+' '+walker.currentNode.data.trim().slice(0,24))}
 return {small:[...new Set(small)],tiny:[...new Set(tiny)],over:document.documentElement.scrollWidth-innerWidth}};
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});const results=[];
 const one=async([name,url,tabs,main])=>{const bad=[],info={};const add=(ok,text)=>{if(!ok)bad.push(text)};
  const at=tab=>origin+url+(tab?'#'+tab:'');
  // 1 und 3: Start mit gebremster CPU und langsamem Netz, Hauptaktion in Daumenreichweite
  {const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3,locale:'de-DE',serviceWorkers:'block'}),p=await ctx.newPage(),cdp=await ctx.newCDPSession(p);
   await p.clock.setFixedTime(new Date('2027-01-11T10:00:00Z'));await p.addInitScript(()=>{window.__lcp=0;new PerformanceObserver(l=>{for(const e of l.getEntries())window.__lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true})});
   let images=0,total=0;await cdp.send('Network.enable');const kind={};cdp.on('Network.responseReceived',e=>kind[e.requestId]=e.type);cdp.on('Network.loadingFinished',e=>{total+=e.encodedDataLength;if(kind[e.requestId]==='Image')images+=e.encodedDataLength});
   await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1.6e6/8,uploadThroughput:75e4/8});await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
   await p.goto(at(''),{waitUntil:'load'});await p.waitForTimeout(700);const box=await p.locator(main).first().boundingBox();
   info.start_ms=Math.round(await p.evaluate(()=>window.__lcp));info.bilder_kb=Math.round(images/1024);info.gesamt_kb=Math.round(total/1024);info.daumen=Math.round((box.y+box.height/2)/844*100)+' %';
   add(info.start_ms<=START,'Start '+info.start_ms+' ms');add(images<=160*1024,'Bilder '+info.bilder_kb+' KB');add(box.y+box.height/2>=844/3,'Hauptaktion zu weit oben '+info.daumen);await ctx.close()}
  // 2 und 5: Schrift, Tippflächen, große Schrift, Querformat, Zoom erlaubt
  {const ctx=await browser.newContext({viewport:{width:360,height:740},isMobile:true,hasTouch:true,locale:'de-DE',serviceWorkers:'block'}),p=await ctx.newPage();await p.clock.setFixedTime(new Date('2027-01-11T10:00:00Z'));
   for(const tab of tabs){await p.goto('about:blank');await p.goto(at(tab),{waitUntil:'load'});await p.waitForTimeout(250);const r=await p.evaluate(scan);add(!r.small.length,(tab||'start')+' Tippfläche: '+r.small.join(' | '));add(!r.tiny.length,(tab||'start')+' Schrift: '+r.tiny.join(' | '));
    await p.addStyleTag({content:'html{font-size:130%!important}'}).catch(()=>p.evaluate(()=>{const s=new CSSStyleSheet();s.replaceSync('html{font-size:130%!important}');document.adoptedStyleSheets=[...document.adoptedStyleSheets,s]}));await p.waitForTimeout(80);const big=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);add(big<=0,(tab||'start')+' große Schrift: '+big+' px Überlauf');
    await p.setViewportSize({width:740,height:360});await p.waitForTimeout(80);const wide=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);add(wide<=0,(tab||'start')+' Querformat: '+wide+' px Überlauf');await p.setViewportSize({width:360,height:740})}
   add(!/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(?![\d.])/.test(await p.locator('meta[name=viewport]').getAttribute('content')),'Zoom gesperrt');await ctx.close()}
  // 4: offline starten, jeder Bereich, dazu volle Ablage ohne Absturz
  {const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'de-DE'}),p=await ctx.newPage(),errors=[];ctx.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(String(e)));
   await p.goto(at(''),{waitUntil:'load'});await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>1));await p.waitForTimeout(500);await p.reload({waitUntil:'load'});await p.waitForTimeout(400);
   const [area,enter,proof,expected]=keep[name];await p.goto('about:blank');await p.goto(at(area),{waitUntil:'load'});await p.waitForTimeout(250);await enter(p);await p.waitForTimeout(250);await p.close();await ctx.setOffline(true);
   const o=await ctx.newPage();o.on('pageerror',e=>errors.push(String(e)));for(const tab of tabs){try{await o.goto('about:blank');await o.goto(at(tab),{waitUntil:'load',timeout:6000});await o.waitForTimeout(150);const lost=await o.evaluate(()=>[...document.images].filter(i=>i.checkVisibility()&&i.getBoundingClientRect().top<innerHeight&&i.complete&&!i.naturalWidth).map(i=>i.getAttribute('src')));add(!lost.length,(tab||'start')+' offline ohne Bild: '+lost.join(' '));add(await o.evaluate(()=>document.body.innerText.trim().length>80),(tab||'start')+' offline leer')}catch(e){add(false,(tab||'start')+' offline: '+e.message.split('\n')[0])}}
   await o.goto('about:blank');await o.goto(at(area),{waitUntil:'load'});await o.waitForTimeout(250);o.__start=at('');const kept=await proof(o);add(kept===expected,'Eingabe nach Neustart verloren: '+kept);info.gemerkt=kept===expected;
   await ctx.setOffline(false);await o.addInitScript(()=>{Storage.prototype.setItem=()=>{throw new DOMException('voll','QuotaExceededError')}});await o.goto('about:blank');await o.goto(at(''),{waitUntil:'load'});await o.locator(main).first().tap();await o.waitForTimeout(250);add(!errors.length,'Fehler: '+[...new Set(errors)].join(' | ').slice(0,200));await ctx.close()}
  results.push([name,info,bad])};
 try{const queue=[...apps];await Promise.all([0,1,2].map(async()=>{for(let a;a=queue.shift();)await one(a).catch(e=>results.push([a[0],{},[e.message.split('\n')[0]]]))}))}finally{await browser.close();server.close()}
 let failed=0;for(const [name,info,bad] of results){if(bad.length)failed++;console.log(bad.length?'FAIL':'PASS',name,JSON.stringify(info));for(const b of bad)console.log('   ',b)}
 console.log('STANDARD_RESULT',apps.length-failed+'/'+apps.length);process.exitCode=failed?1:0;
})().catch(e=>{console.error(e);process.exitCode=2;server.close()});
