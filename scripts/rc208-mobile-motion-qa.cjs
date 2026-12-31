'use strict';
// Independent supplement to existing RC208 gates. Never changes candidate files.
// Usage: CHROMIUM_PATH=/path/to/chrome NODE_PATH=/path/to/node_modules node acceptance.cjs /path/to/RC208
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');const http=require('node:http');
const {gzipSync}=require('node:zlib');
const candidate=path.resolve(process.argv[2]||'.');
const staticRoot=path.join(candidate,'preview');
const forced=process.env.QA_FORCED_COLORS==='active'?'active':'none';
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff':'font/woff','.woff2':'font/woff2'};
const routes=[
 {name:'Schwaketenbad',home:'/schwaketenbad/?view=app&lang=de#home',task:'prices',nav:'#dock',kind:'pool'},
 {name:'Bodensee-Therme',home:'/bodensee-therme/?view=app&lang=de#home',task:'prices',nav:'#dock',kind:'pool'},
 {name:'Belegungsplan',home:'/belegungsplan/?view=app&lang=de&week=2027-01-11',nav:'.calendar-views',kind:'plan'},
 {name:'THE SALON',home:'/the-salon/app/?lang=de#start',task:'leistungen',nav:'[data-project-tabs]',kind:'salon'},
 {name:'Freshbites',home:'/freshbites/app/?lang=de#start',task:'mix',nav:'[data-project-tabs]',kind:'fresh'},
 {name:'DANCE4YOU',home:'/dance4you/app/?lang=de#start',task:'kurse',nav:'[data-project-tabs]',kind:'dance'}
];
const money=async p=>{let s=(await p.textContent()).replace(/[^0-9,]/g,'').replace(',','.');return Number(s)};
async function serve(){
 const server=http.createServer((req,res)=>{
  try{
   if(!['GET','HEAD'].includes(req.method))return res.writeHead(405).end();
   const u=new URL(req.url,'http://127.0.0.1');let p=path.resolve(staticRoot,'.'+decodeURIComponent(u.pathname));
   if(p!==staticRoot&&!p.startsWith(staticRoot+path.sep))return res.writeHead(403).end();
   if(fs.existsSync(p)&&fs.statSync(p).isDirectory())p=path.join(p,'index.html');
   if(!fs.existsSync(p)||!fs.statSync(p).isFile())return res.writeHead(404).end();
   const body=fs.readFileSync(p);res.writeHead(200,{'Content-Type':types[path.extname(p)]||'application/octet-stream','Cache-Control':'no-store','Content-Length':body.length});res.end(req.method==='HEAD'?undefined:body);
  }catch{res.writeHead(404).end()}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));return {server,origin:'http://127.0.0.1:'+server.address().port};
}
function stripHash(u,origin){const url=new URL(u,origin);url.hash='';return url.href}
function getAssetBytes(resource,origin){
 const u=new URL(resource);if(u.origin!==origin)return null;
 let p=path.resolve(staticRoot,'.'+decodeURIComponent(u.pathname));if(p!==staticRoot&&!p.startsWith(staticRoot+path.sep))return null;
 if(!fs.existsSync(p))return null;if(fs.statSync(p).isDirectory())p=path.join(p,'index.html');if(!fs.existsSync(p))return null;
 const body=fs.readFileSync(p);
 const ext=path.extname(p);
 return {path:path.relative(staticRoot,p),raw:body.length,gzip:['.html','.css','.js','.mjs','.json','.svg','.webmanifest'].includes(ext)?gzipSync(body,{level:9}).length:body.length};
}
// This counts actually requested assets on the cold entry page, including fonts/images.
// Compression is estimated from local files, not a claim about server/network speed.
function firstLoad(requests,origin){
 const byPath=new Map();for(const url of requests){const data=getAssetBytes(url,origin);if(data)byPath.set(data.path,data)}
 return {count:byPath.size,estimatedKiB:Math.round([...byPath.values()].reduce((s,x)=>s+x.gzip,0)/1024*10)/10,rawKiB:Math.round([...byPath.values()].reduce((s,x)=>s+x.raw,0)/1024*10)/10};
}
async function geometry(p,nav,width){
 const result=await p.evaluate(sel=>{
  const r=x=>{let b=x.getBoundingClientRect();return {w:b.width,h:b.height,left:b.left,right:b.right,top:b.top,bottom:b.bottom,txt:(x.innerText||x.getAttribute('aria-label')||'').trim()}};
  const items=[...document.querySelectorAll(sel+' > a,'+sel+' > button')].filter(e=>e.getClientRects().length).map(r);
  const target=document.querySelector(sel);
  return {scroll:document.documentElement.scrollWidth,view:innerWidth,items,nav:target&&r(target)};
 },nav);
 assert.ok(result.scroll<=width+2,JSON.stringify(result));assert.ok(result.items.length>=3,JSON.stringify(result));
 assert.ok(result.items.every(x=>x.w>=43.5&&x.h>=43.5&&x.left>=-1&&x.right<=width+1),JSON.stringify(result));
 for(let i=1;i<result.items.length;i++){const a=result.items[i-1],b=result.items[i];assert.ok(a.right<=b.left+1||a.bottom<=b.top+1,JSON.stringify(result.items))}
 const marker=forced==='active'?await p.evaluate(sel=>{const selected=document.querySelector(sel+' [aria-current=location],'+sel+' [aria-pressed=true]');if(!selected)return null;const s=getComputedStyle(selected);return {outline:s.outlineStyle,width:parseFloat(s.outlineWidth),color:s.outlineColor}},nav):null;
 if(forced==='active')assert.ok(marker&&marker.width>=2&&marker.outline!=='none','forced-colors selected marker lost '+JSON.stringify(marker));
 return {width:result.scroll,controls:result.items.length,minTap:[Math.min(...result.items.map(x=>Math.round(x.w))),Math.min(...result.items.map(x=>Math.round(x.h)))],...(marker?{marker}:{})};
}
async function visibleMotion(p){
 return p.evaluate(()=>{
  const duration=d=>d.split(',').map(x=>x.trim().endsWith('ms')?parseFloat(x):1000*parseFloat(x)).filter(Number.isFinite);
  const isVisible=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return e.getClientRects().length&&r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&!e.closest('[hidden]')};
  const labels=e=>e.id?'#'+e.id:e.tagName.toLowerCase()+'.'+[...e.classList].slice(0,2).join('.');
  const findings=[];
  // CSS declarations are inspected for every exposed interactive control, plus visible active
  // document animations. Colors-only feedback does not count as spatial animation.
  for(const e of document.querySelectorAll('button,a[href],input,select,textarea,summary,[role=button],dialog[open]')){
   if(!isVisible(e))continue;
   for(const pseudo of [null,'::before','::after']){
    const s=getComputedStyle(e,pseudo);if(pseudo&&['none','normal'].includes(s.content))continue;
    const animation=duration(s.animationDuration),transition=duration(s.transitionDuration),props=s.transitionProperty.split(',').map(x=>x.trim());
    if(s.animationName!=='none'&&Math.max(0,...animation)>10)findings.push({target:labels(e),pseudo,kind:'declared-animation',name:s.animationName});
    if(props.some((x,i)=>/^(all|transform|translate|scale|rotate|opacity|top|left|right|bottom|width|height|margin|padding|clip-path|filter|background-position|offset-distance|grid-template)/.test(x)&&(transition[i%transition.length]||0)>10))findings.push({target:labels(e),pseudo,kind:'spatial-transition',name:s.transitionProperty});
   }
  }
  for(const a of document.getAnimations()){
   const t=a.effect?.target;
   if(t instanceof Element&&isVisible(t)&&['running','pending'].includes(a.playState)&&Number(a.effect.getComputedTiming().activeDuration)>10)findings.push({target:labels(t),kind:'runtime',name:a.animationName||a.transitionProperty||'WAAPI'});
  }
  return [...new Map(findings.map(f=>[JSON.stringify(f),f])).values()];
 });
}
async function settled(p,mode,stage,current){
 // Check running animations under both motion modes. Reduced-motion permits no
 // nonessential motion declaration above 10ms; fail with reproducible selectors.
 if(mode==='reduce'){const issues=await visibleMotion(p);if(issues.length)current.push({stage,issues});}
}
async function openSheet(p,trigger,dlg,width,mode,current,select){
 const t=p.locator(trigger).first(),d=p.locator(dlg);
 await t.focus();await t.press('Enter');await d.waitFor({state:'visible'});
 const opening=await d.evaluate(e=>({animation:getComputedStyle(e).animationName,active:e.getAnimations().map(a=>({type:a.animationName||a.transitionProperty||'WAAPI',duration:a.effect.getComputedTiming().activeDuration}))}));
 const settlingStart=performance.now();
 if(mode==='no-preference'){
  // Don't sample final geometry at the first keyframe. The sheet must settle
  // within 600ms; actual opening state/animation is preserved as evidence.
  await p.waitForFunction(sel=>{const e=document.querySelector(sel),r=e?.getBoundingClientRect();return e?.open&&r&&!e.getAnimations().some(a=>['running','pending'].includes(a.playState))&&Math.abs(r.bottom-innerHeight)<=3&&r.left>=-1},dlg,{timeout:600});
 }
 opening.settleMs=Math.round(performance.now()-settlingStart);
 const b=await d.evaluate(e=>{const r=e.getBoundingClientRect();return {w:r.width,h:r.height,x:r.left,bottom:r.bottom,view:innerHeight,open:e.open,focus:e.contains(document.activeElement)}});
 assert.ok(b.open&&b.focus&&b.w<=width+1&&b.x>=-1&&Math.abs(b.bottom-b.view)<=3,JSON.stringify(b));
 await settled(p,mode,'sheet '+dlg,current);
 // Native modal focus may pass briefly through browser chrome (document.body)
 // but must never place focus on content behind the dialog.
 for(let i=0;i<5;i++){
  await p.keyboard.press('Tab');
  assert.ok(await d.evaluate(e=>e.contains(document.activeElement)||document.activeElement===document.body),'focus escaped modal into page '+dlg);
 }
 await p.keyboard.press('Escape');
 await p.waitForFunction(sel=>!document.querySelector(sel)?.open,dlg);
 assert.ok(await t.evaluate(e=>e===document.activeElement||e.contains(document.activeElement)),'Escape failed to return focus '+dlg);
 await t.press('Enter');await d.waitFor({state:'visible'});
 await select(d);await p.waitForFunction(sel=>!document.querySelector(sel)?.open,dlg);
 return {focus:true,modal:[Math.round(b.w),Math.round(b.h)],opening};
}
async function taskState(p,r,width,mode,current){
 let state;
 if(r.kind==='pool'){
  const quote=p.locator('#prices .estimate'),slider=p.locator('#prices [data-count=adult]');
  const initial=await money(quote),count=Number(await slider.inputValue());await slider.focus();await slider.press('ArrowRight');
  const next=await money(quote);assert.equal(Number(await slider.inputValue()),count+1);assert.ok(next>initial);
  await settled(p,mode,'pool price change',current);
  let compareFinal;
  const sheet=await openSheet(p,'#prices [data-choice-key=duration]','#pool-choice',width,mode,current,async d=>{
   if(process.env.QA_EXPECT_POOL_COMPARE==='1'){
    const opts=d.locator('[data-choice-index] .compare-price');assert.equal(await opts.count(),3);
    compareFinal=await money(d.locator('[data-choice-index="2"] .compare-price'));assert.ok(compareFinal>next);
   }
   await d.locator('[data-choice-index="2"]').press('Enter');
  });
  const final=await money(quote);assert.ok(final>next,'duration did not change actual quote');
  if(compareFinal!==undefined)assert.equal(final,compareFinal,'previewed duration quote must equal selected result');
  state={initial,next,final,compareFinal,...sheet};
 }else if(r.kind==='plan'){
  const before=await p.locator('#range').textContent();
  const sheet=await openSheet(p,'#today','#weekDialog',width,mode,current,d=>d.locator('.week-choice[aria-pressed=false]').first().press('Enter'));
  assert.notEqual(await p.locator('#range').textContent(),before);state={before,after:await p.locator('#range').textContent(),...sheet};
  if(process.env.QA_EXPECT_PLAN_MINUTES==='1'){
   const day=p.locator('#plan-focus-days [data-day="1"]');await day.press('Enter');
   const motion=await p.locator('#calendar').evaluate(e=>e.getAnimations().map(a=>a.effect.getComputedTiming().activeDuration));
   assert.equal(await day.getAttribute('aria-pressed'),'true');
   const calc=await p.evaluate(()=>{const rows=[...document.querySelectorAll('#calendar .day:not([hidden]) .lesson-slot:not(.cancelled)')];return {minutes:rows.reduce((s,x)=>s+Number(x.dataset.end)-Number(x.dataset.start),0),text:document.querySelector('#plan-focus-note').textContent}});
   assert.ok(calc.text.includes(calc.minutes+' Min. Terminzeit'),JSON.stringify(calc));
   if(mode==='no-preference'&&forced==='none')assert.ok(motion.some(n=>n>0&&n<=250),'no actual day focus motion');
   else assert.deepEqual(motion,[],'plan day should not animate with accessibility preferences');
   state.dayFocus={...calc,motion};
  }
 }else if(r.kind==='salon'){
  const select=p.locator('#salon-goal'),total=p.locator('#salon-total'),initial=await total.textContent(),before=await select.inputValue();
  const sheet=await openSheet(p,'button.dr-picker:has(+ #salon-goal)','.dr-picker-dialog',width,mode,current,d=>d.locator('[aria-pressed=false]').first().press('Enter'));
  assert.notEqual(await select.inputValue(),before);assert.notEqual(await total.textContent(),initial);
  state={initial,after:await total.textContent(),...sheet};
 }else if(r.kind==='fresh'){
  const q=p.locator('#bowl-quantity'),total=p.locator('#bowl-quantity-total');const before=await money(total);
  const old=Number(await q.inputValue());await q.focus();await q.press('ArrowRight');
  const quantityMotion=await total.evaluate(e=>e.getAnimations().map(a=>({type:a.animationName||a.transitionProperty||'WAAPI',duration:a.effect.getComputedTiming().activeDuration,playState:a.playState})));
  assert.equal(Number(await q.inputValue()),old+1);const nextQuote=await money(total);assert.ok(Math.abs(nextQuote-(before/old*(old+1)))<.011,'wrong group quote '+nextQuote);
  let sameValueNoMotion;
  if(process.env.QA_EXPECT_FRESH_MOTION==='1'){
   if(mode==='no-preference'&&forced==='none')assert.ok(quantityMotion.some(a=>a.duration>0&&a.duration<=250),'actual new quantity total did not animate');
   else assert.deepEqual(quantityMotion,[],'quantity total must not animate with accessibility preferences');
   // Same-value keyboard action at the lower bound must not animate a made-up
   // change. Wait for the real reset motion first; no DOM state injection.
   await q.press('Home');await p.waitForFunction(()=>!document.querySelector('#bowl-quantity-total').getAnimations().some(a=>a.playState==='running'),null,{timeout:600});
   assert.equal(Number(await q.inputValue()),old);assert.equal(await money(total),before);
   await q.press('Home');
   const repeatedMotion=await total.evaluate(e=>e.getAnimations().filter(a=>a.playState==='running').length);
   assert.equal(repeatedMotion,0,'unchanged quantity triggered motion');sameValueNoMotion=true;
  }
  await settled(p,mode,'bowl real quantity change',current);
  const sheet=await openSheet(p,'button.dr-picker:has(+ #fresh-language)','.dr-picker-dialog',width,mode,current,d=>d.locator('[aria-pressed=false]').first().press('Enter'));
  assert.equal(await p.locator('html').getAttribute('lang'),'en');state={before,nextQuote,quantityChangedTo:old+1,quantityFinal:await q.inputValue(),quantityMotion,sameValueNoMotion,...sheet};
 }else if(r.kind==='dance'){
  const select=p.locator('#style'),before=await select.inputValue(),count=await p.locator('.course').count();
  const sheet=await openSheet(p,'button.dr-picker:has(+ #style)','.dr-picker-dialog',width,mode,current,d=>d.locator('[aria-pressed=false]').first().press('Enter'));
  assert.notEqual(await select.inputValue(),before);
  assert.ok(await p.locator('.course').count()<count,'filter did not change course results');state={before:count,after:await p.locator('.course').count(),...sheet};
  if(process.env.QA_EXPECT_DANCE_STALE_FIX==='1'){
   // Select Monday, switch to Tuesday, preserve the explicit outside-filter
   // selection and make the matching suggestion available again.
   await p.locator('#clear-filters').press('Enter');
   await p.locator('#week-rail [data-week-day="1"]').press('Enter');
   await p.locator('[data-select-course]').first().press('Enter');
   const oldChoice=await p.locator('#trial-course').inputValue();
   assert.ok(oldChoice);assert.equal(await p.locator('#matching-next').isVisible(),false);
   await p.locator('#week-rail [data-week-day="2"]').press('Enter');
   assert.equal(await p.locator('#trial-course').inputValue(),oldChoice);
   assert.match(await p.locator('#course-selection').textContent(),/Nicht im Filter/);
   assert.ok(await p.locator('#matching-next').isVisible(),'matching suggestion hidden by stale selection');
   assert.ok(await p.locator('#course-selection-next').isVisible(),'explicit preserved-course action missing');
   await p.locator('#course-selection-next').press('Enter');await p.waitForURL(/#probe$/);
   assert.equal(await p.locator('#trial-course').inputValue(),oldChoice);assert.equal(await p.locator('#draft').isVisible(),false);
   await p.locator(r.nav+' a[href="#kurse"]').press('Enter');await p.waitForURL(/#kurse$/);
   const detail=await p.locator('#matching-detail').textContent();
   await p.locator('#matching-pick').press('Enter');await p.waitForURL(/#probe$/);
   const newChoice=await p.locator('#trial-course').inputValue();
   assert.ok(newChoice&&newChoice!==oldChoice,'matching suggestion did not replace previous choice');
   assert.equal(await p.locator('#draft').isVisible(),false);
   state.staleFilter={oldChoice,newChoice,detail,preservedExplicitAction:true,noBooking:true};
  }
 }
 await settled(p,mode,'after actual state change',current);assert.equal(await p.locator('dialog[open]').count(),0);
 return state;
}
async function main(){
 assert.ok(fs.existsSync(path.join(staticRoot,'index.html')),'Generate candidate preview first (existing build-preview script)');
 const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
 const {server,origin}=await serve();let browser;
 const results=[];
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']});
  for(const width of forced==='active'?[390]:[320,390,430])for(const mode of forced==='active'?['reduce']:['no-preference','reduce'])for(const r of routes.filter(r=>!process.env.QA_CASE||r.name===process.env.QA_CASE)){
   const ctx=await browser.newContext({viewport:{width,height:844},locale:'de-DE',reducedMotion:mode,serviceWorkers:'block',forcedColors:forced});
   const blocked=[],requests=[],errors=[],resourceErrors=[],motionIssues=[];let record={name:r.name,width,mode,forcedColors:forced};
   try{
    await ctx.route('**/*',route=>{
     const request=route.request(),u=new URL(request.url());
     if(u.origin!==origin||!['GET','HEAD'].includes(request.method())){blocked.push({origin:u.origin,path:u.pathname,method:request.method()});return route.abort()}
     requests.push(stripHash(u.href,origin));return route.continue();
    });
    const p=await ctx.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(String(e.message)));p.on('response',x=>{if(x.status()>=400)resourceErrors.push({path:new URL(x.url()).pathname,status:x.status()})});
    await p.clock.setFixedTime(new Date('2027-01-11T10:00:00Z'));
    const res=await p.goto(origin+r.home,{waitUntil:'load'});assert.equal(res.status(),200);
    await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(150);
    record.firstLoad=firstLoad(requests,origin);assert.ok(record.firstLoad.count>3);
    assert.equal(await p.locator('dialog[open]').count(),0,'unsolicited initial popup');
    record.home=await geometry(p,r.nav,width);await settled(p,mode,'home',motionIssues);
    // Inspect all navigation destinations for real selected states/geometry.
    if(r.kind==='plan'){
     for(const id of ['coursePool','clubTab','sport2Pool']){
      const button=p.locator('#'+id);await button.press('Enter');assert.equal(await button.getAttribute('aria-pressed'),'true');
      await geometry(p,r.nav,width);await settled(p,mode,'plan tab '+id,motionIssues);
     }
    }else{
     const tabs=await p.locator(r.nav+' a[href^="#"]').evaluateAll(xs=>xs.map(e=>e.getAttribute('href')));
     for(const hash of tabs){
      const nav=p.locator(r.nav+' a[href="'+hash+'"]');await nav.press('Enter');
      await p.waitForFunction(({sel,h})=>document.querySelector(sel+' a[href="'+h+'"]')?.getAttribute('aria-current')==='location',{sel:r.nav,h:hash});
      await geometry(p,r.nav,width);await settled(p,mode,'tab '+hash,motionIssues);
     }
     await p.locator(r.nav+' a[href="#'+r.task+'"]').press('Enter');
     await p.waitForURL(new RegExp('#'+r.task+'$'));
    }
    record.state=await taskState(p,r,width,mode,motionIssues);
    assert.deepEqual(blocked,[],'external request or HTTP write attempted');
    assert.deepEqual(resourceErrors,[],'local resource errors');assert.deepEqual(errors,[],'runtime errors');
    assert.deepEqual(motionIssues,[],'reduced-motion violations');
    record.status='PASS';
   }catch(e){record.status='FAIL';record.error=String(e.message).slice(0,1500);record.motionIssues=motionIssues;record.blocked=blocked;record.errors=errors;record.resourceErrors=resourceErrors}
   finally{await ctx.close()}
   results.push(record);console.log(JSON.stringify(record));
  }
 }finally{if(browser)await browser.close();server.close()}
 const pass=results.filter(x=>x.status==='PASS').length;
 console.log('RC208_INDEPENDENT_RESULT '+JSON.stringify({results:results.length,pass,fail:results.length-pass,device:'Chromium emulation only',forcedColors:forced,network:'local GET/HEAD only; service workers disabled for cold-load observation'}));
 if(pass!==results.length)process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=2});
