// Renders the six phone screens shown on the portfolio cards from the real apps in dist/.
// Usage: node scripts/render-campaign.cjs   (needs Playwright with Chromium and ImageMagick or Python Pillow)
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../dist'),out=path.join(root,'assets/campaign');
const types={html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',svg:'image/svg+xml',webp:'image/webp',png:'image/png',woff2:'font/woff2'};
const screens={plan:'/belegungsplan/?view=app&lang=de&week=2027-01-11',schwak:'/schwaketenbad/?view=app&lang=de#home',therme:'/bodensee-therme/?view=app&lang=de#prices',salon:'/the-salon/app/?view=app&lang=de#start',fresh:'/freshbites/app/?view=app&lang=de#start',dance:'/dance4you/app/?view=app&lang=de#start'};
const server=http.createServer((q,r)=>{let f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root)){r.writeHead(403);return r.end()}if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':types[f.split('.').pop()]||'application/octet-stream'});r.end(e?'':b)})});
server.listen(0,'127.0.0.1',async()=>{const browser=await chromium.launch();try{await Promise.all(Object.entries(screens).map(async([id,url])=>{
 const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1.36,isMobile:true,hasTouch:true,locale:'de-DE',timezoneId:'Europe/Berlin',serviceWorkers:'block',reducedMotion:'reduce'});
 const page=await context.newPage();await page.clock.setFixedTime(new Date('2027-01-11T09:00:00Z'));
 await page.goto(`http://127.0.0.1:${server.address().port}${url}`,{waitUntil:'load'});await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(800);
 const png=path.join(out,id+'.png');await page.screenshot({path:png});
 execFileSync('python3',['-I','-c','import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").resize((528,1142),Image.LANCZOS).save(sys.argv[2],quality=80,method=6)',png,path.join(out,id+'.webp')]);fs.unlinkSync(png);await context.close();
}))}finally{await browser.close();server.close()}});
