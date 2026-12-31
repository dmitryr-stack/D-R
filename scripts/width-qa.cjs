'use strict';
// Kein Bildschirm darf seitlich überlaufen: gängige Telefonbreiten, drei Sprachen, mehrere Uhrzeiten der Bäder.
// Systemschriften sind je nach Gerät verschieden breit. Der CI-Rechner nutzt eine breite; lokal eine per FONTCONFIG_FILE wählen.
// Aufruf: node scripts/width-qa.cjs preview
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(process.argv[2]||'preview'),widths=[320,344,360,375,384,390,393,412,430];
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'};
const server=http.createServer((q,r)=>{let f=path.normalize(path.join(root,decodeURIComponent(q.url.split('?')[0])));if(!f.startsWith(root)){r.writeHead(403);return r.end()}if(f.endsWith(path.sep))f+='index.html';fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':types[path.extname(f)]||'text/plain'});r.end(e?'':b)})});
const tabs={'/':[''],'/schwaketenbad/':['home','times','prices','courses','route','settings'],'/bodensee-therme/':['home','times','prices','offers','route','settings'],'/belegungsplan/':[''],'/the-salon/app/':['start','leistungen','termin','kontakt'],'/freshbites/app/':['start','karte','mix','besuch'],'/dance4you/app/':['start','kurse','probe','preise','besuch']};
const times=['2027-01-11T10:00:00Z','2027-01-16T05:00:00Z','2027-01-13T21:30:00Z'];
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 const jobs=[];for(const lang of ['de','en','ru'])for(const [url,list] of Object.entries(tabs))for(const tab of list)for(const time of /schwak|therme/.test(url)&&tab==='home'?times:times.slice(0,1))jobs.push([lang,url,tab,time]);
 let screens=0;const bad=[];
 const worker=async()=>{const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:false,hasTouch:true,serviceWorkers:'block'});for(let job;job=jobs.shift();){const [lang,url,tab,time]=job,page=await ctx.newPage();
  try{await page.clock.setFixedTime(new Date(time));await page.goto(`${origin}${url}?${url==='/'?'':'view=app&'}lang=${lang}${tab?'#'+tab:''}`,{waitUntil:'load'});await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(150);
   for(const width of widths){await page.setViewportSize({width,height:844});const over=await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r(document.documentElement.scrollWidth-innerWidth))));screens++;if(over>0)bad.push([width,lang,url+tab,time.slice(5,16),over+' px'].join(' '))}
  }catch(e){bad.push([lang,url+tab,String(e.message).split('\n')[0]].join(' '))}finally{await page.close()}}await ctx.close()};
 try{await Promise.all([0,1,2,3].map(worker))}finally{await browser.close();server.close()}
 for(const b of bad)console.log('FAIL',b);console.log('WIDTH_RESULT',screens-bad.length+'/'+screens);process.exitCode=bad.length?1:0;
})().catch(e=>{console.error(e);process.exitCode=2;server.close()});
