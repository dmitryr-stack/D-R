'use strict';
// Kriterien des Eigentümers je App, gemessen im Browser bei 390x844 mit vierfach gebremster CPU:
// Hauptaktion ohne Scrollen sichtbar, wenige Tipps bis zum Ergebnis, schnelle Reaktion, klarer Rückweg.
// Aufruf: node scripts/one-task-qa.cjs preview   Ein echtes Telefon ersetzt das nicht.
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]||'preview');
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const server=http.createServer((q,r)=>{let f=path.normalize(path.join(root,decodeURIComponent(q.url.split('?')[0])));if(!f.startsWith(root)){r.writeHead(403);return r.end()}if(f.endsWith(path.sep))f+='index.html';fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':types[path.extname(f)]||'text/plain'});r.end(e?'':b)})});
// 200 ms gilt lokal; geteilte CI-Rechner schwanken, dort wird die Grenze per QA_RESPONSE_MS gelockert.
const LIMIT=Number(process.env.QA_RESPONSE_MS||200);
// main: Hauptaktion auf dem Start; steps: Tipps bis zum Ergebnis; done: sichtbares Ergebnis
const apps=[
 ['Schwaketenbad','/schwaketenbad/?view=app&lang=de','#home [data-plan-action=prices]',['#home [data-plan-action=prices]'],'#prices .estimate'],
 ['Bodensee-Therme','/bodensee-therme/?view=app&lang=de','#home [data-plan-action=prices]',['#home [data-plan-action=prices]'],'#prices .estimate'],
 ['Belegungsplan','/belegungsplan/?view=app&lang=de&week=2027-01-11','#plan-review-button',['#plan-review-button'],'dialog[open]'],
 ['The Salon','/the-salon/app/?lang=de','[data-salon-go=leistungen]',['[data-salon-go=leistungen]'],'#salon-tier-choice'],
 ['Freshbites','/freshbites/app/?lang=de','#fresh-quick-bowls button',['#fresh-quick-bowls button'],'#bowl-live-total'],
 ['Dance4You','/dance4you/app/?lang=de','#home-next button, #home-next a',['#home-next button, #home-next a'],'#probe form'],
];
const inView=(page,sel)=>page.locator(sel).first().evaluate(e=>{const r=e.getBoundingClientRect(),dock=[...document.querySelectorAll('nav')].map(n=>[n.getBoundingClientRect(),getComputedStyle(n).position]).filter(([q,p])=>p==='fixed'&&q.top>innerHeight/2).map(([q])=>q.top);return{top:Math.round(r.top),bottom:Math.round(r.bottom),height:Math.round(r.height),limit:Math.round(Math.min(innerHeight,...dock))}});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});let failed=0;
 try{for(const [name,url,main,steps,done] of apps){
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'de-DE',serviceWorkers:'block'});
  try{
   const page=await ctx.newPage(),errors=[];page.setDefaultTimeout(8000);page.on('pageerror',e=>errors.push(String(e)));
   await page.clock.setFixedTime(new Date('2027-01-11T10:00:00Z'));
   await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate',{rate:4});
   await page.goto(origin+url,{waitUntil:'load'});await page.locator(main).first().waitFor();
   const box=await inView(page,main);assert.ok(box.top>=0&&box.bottom<=box.limit,'Hauptaktion nicht ohne Scrollen sichtbar '+JSON.stringify(box));assert.ok(box.height>=44,'Hauptaktion niedriger als 44 px '+JSON.stringify(box));
   await page.evaluate(()=>{window.__tap=[];new PerformanceObserver(l=>{for(const e of l.getEntries())if(e.interactionId)window.__tap.push(e.duration)}).observe({type:'event',durationThreshold:16,buffered:true})});
   for(const s of steps)await page.locator(s).first().tap();
   await page.locator(done).first().waitFor({state:'visible'});await page.waitForTimeout(250);
   const ms=Math.max(0,...await page.evaluate(()=>window.__tap));assert.ok(ms<=LIMIT,'Reaktion '+ms+' ms > '+LIMIT);
   const result=await inView(page,done);assert.ok(result.top<result.limit&&result.bottom>0,'Ergebnis nicht im Bild '+JSON.stringify(result));
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontaler Überlauf');
   if(await page.locator('dialog[open]').count())await page.keyboard.press('Escape');else await page.goBack();
   await page.locator(main).first().waitFor({state:'visible'});
   assert.deepEqual(errors,[]);
   console.log('PASS',name,JSON.stringify({tipps:steps.length,reaktion_ms:ms,hauptaktion:[box.top,box.bottom],grenze:box.limit}));
  }catch(e){failed++;console.log('FAIL',name,String(e.message).split('\n')[0].slice(0,300))}finally{await ctx.close()}
 }}finally{await browser.close();server.close()}
 console.log('ONE_TASK_RESULT',apps.length-failed+'/'+apps.length);process.exitCode=failed?1:0;
})().catch(e=>{console.error(e);process.exitCode=2;server.close()});
