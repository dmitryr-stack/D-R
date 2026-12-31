// Reverse API Engineer method, adapted to the existing D | R Playwright workflow.
// This tool never accepts a remote URL, opens a signed-in browser or records a HAR.
'use strict';
const assert=require('node:assert/strict');
const keys=['plan','salon','fresh','dance'];
const cases=[['Schwak','/schwaketenbad/',null],['Therme','/bodensee-therme/',null],['Plan','/belegungsplan/','plan'],['Salon','/the-salon/app/','salon'],['Fresh','/freshbites/app/','fresh'],['Dance','/dance4you/app/','dance']];
function classify(origin,method,raw){
 let u,base;try{u=new URL(raw);base=new URL(origin)}catch{return {kind:'blocked'}}
 if(base.protocol!=='http:'||base.hostname!=='127.0.0.1'||base.username||base.password||u.origin!==base.origin||u.username||u.password||method!=='GET')return {kind:'blocked'};
 if(u.pathname.includes('%'))return {kind:'blocked'}; // reject encoded separators and ambiguous paths
 const match=u.pathname.match(/^\/api\/project-config\/(plan|salon|fresh|dance)$/);
 if(match)return u.search||u.hash?{kind:'blocked'}:{kind:'config',path:u.pathname};
 if(/^\/(api|admin|baederguide)(\/|$)/.test(u.pathname))return {kind:'blocked'};
 return {kind:'asset'};
}
function proof(origin,method,url,status){const c=classify(origin,method,url);return c.kind==='config'?{method:'GET',path:c.path,status}:null}
module.exports={classify,proof,keys,cases};
if(require.main===module)main().catch(e=>{console.error('API_OBSERVATION_FAILED',e.message);process.exitCode=1});
async function main(){
 const {chromium}=require('playwright');const {spawn}=require('node:child_process');const net=require('node:net');
 // The existing dev server owns a fresh in-memory SQLite fixture. Never use a real account or database.
 const port=await new Promise((resolve,reject)=>{const s=net.createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})});
 const origin=`http://127.0.0.1:${port}`;
 const server=spawn(process.execPath,['scripts/dev-server.mjs'],{env:{PATH:process.env.PATH,PORT:String(port),NODE_NO_WARNINGS:'1'},stdio:['ignore','pipe','pipe']});
 let browser;
 try{
  await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('Local synthetic server not ready')),20000);server.once('error',e=>{clearTimeout(timeout);reject(e)});server.once('exit',()=>{clearTimeout(timeout);reject(Error('Local synthetic server exited'))});server.stdout.on('data',d=>{if(d.toString().includes('Local QA preview on')){clearTimeout(timeout);resolve()}});server.stderr.resume()});
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']});
  const results=[];
  for(const [name,path,key] of cases){
   const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});let events=[],blocked=0;
   await context.route('**/*',r=>{const c=classify(origin,r.request().method(),r.request().url());if(c.kind==='blocked'){blocked++;return r.abort()}return r.continue()});
   const page=await context.newPage();page.on('response',r=>{const p=proof(origin,r.request().method(),r.url(),r.status());if(p)events.push(p)});
   try{
    const awaited=key?page.waitForResponse(r=>r.url()===origin+'/api/project-config/'+key&&r.status()===200,{timeout:10000}):null;
    await page.goto(origin+path+'?lang=de',{waitUntil:'load'});
    if(awaited){const response=await awaited;const body=await response.json();assert.deepEqual(Object.keys(body).sort(),['data','revision']);assert.equal(body.revision,0);assert.equal(body.data,null);}
    else await page.waitForTimeout(100);
    assert.equal(blocked,0,`${name}: unexpected blocked request`);
    assert.ok(key?events.length>0&&events.every(e=>e.path==='/api/project-config/'+key&&[200,304].includes(e.status)):events.length===0);
    results.push({case:name,mode:key?'local-config-observed':'no-config-endpoint',observed:[...new Map(events.map(x=>[JSON.stringify(x),x])).values()],pass:true});
   }finally{await context.close()}
  }
  // Re-check the actual worker's ETag semantics with fresh, unauthenticated synthetic requests.
  for(const key of keys){const url=origin+'/api/project-config/'+key;const response=await fetch(url);assert.equal(response.status,200);const tag=response.headers.get('etag');assert.equal(tag,'"r0"');const next=await fetch(url,{headers:{'If-None-Match':tag}});assert.equal(next.status,304);results.push({case:key,mode:'conditional-get',status:304,pass:true})}
  console.log('API_OBSERVATION_RESULT '+JSON.stringify({total:results.length,pass:results.length,fail:0,scope:'local synthetic only',credentialsCaptured:0,externalRequests:0,writeRequests:0,results}));
 }finally{if(browser)await browser.close();server.kill()}
}
