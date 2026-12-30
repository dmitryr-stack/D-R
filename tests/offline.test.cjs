const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'../dist');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
for(const [dir,pages] of Object.entries({
 '/':['/','/belegungsplan/'],'/schwaketenbad/':['/schwaketenbad/'],'/bodensee-therme/':['/bodensee-therme/'],
 '/dance4you/':['/dance4you/','/dance4you/app/'],
 '/the-salon/':['/the-salon/','/the-salon/app/'],
 '/freshbites/':['/freshbites/','/freshbites/app/'],'/freshbites/app/':['/freshbites/app/']
}))test('Offline navigation and public resources in '+dir,async()=>{
 const scope='https://example.test'+dir,location=new URL(scope),handlers={},data=new Map();
 const url=x=>new URL(x.url||x,scope);
 const self={location,registration:{scope},clients:{claim(){}},skipWaiting(){},addEventListener:(k,v)=>handlers[k]=v};
 let offline=false;
 const fetch=async x=>{
  if(offline)throw Error('offline');
  const u=url(x);
  assert.equal(u.origin,location.origin);
  assert.doesNotMatch(u.pathname,/^\/(admin|api)\//);
  const f=u.pathname+(u.pathname.endsWith('/')?'index.html':'');
  return new Response(read(f),{headers:{'Content-Type':f.endsWith('.html')?'text/html':'application/octet-stream'}});
 };
 const cache={match:async x=>data.get(url(x).href)?.clone(),put:(x,r)=>data.set(url(x).href,r),async addAll(files){
  for(const x of files){assert.ok(!(await this.match(x)),url(x).href);this.put(x,await fetch(x));}
 }};
 vm.runInNewContext(read(dir+'sw.js'),{self,location,caches:{open:async()=>cache},URL,Request:class extends Request{constructor(x,opts){super(url(x),opts)}},Response,fetch});
 let ready;
 handlers.install({waitUntil:p=>ready=p});await ready;offline=true;
 function get(x,mode='navigate',method='GET'){
  let result;handlers.fetch({request:{url:url(x).href,method,mode},respondWith:p=>result=p});return result;
 }
 for(const p of pages){
  const html=read(p+'index.html');
  assert.equal(await (await get(p+'?lang=ru')).text(),html);
  for(const [,asset] of html.matchAll(/(?:src|href)="([^"]+\.(?:css|js|webmanifest)(?:\?[^"]*)?)"/g)){
   const u=new URL(asset,location.origin+p);
   assert.ok((await get(u.href,'cors'))?.ok,u.href);
  }
 }
 for(const item of ['/api/project-config/plan','/admin/plan','https://outside.test/'])assert.equal(get(item),undefined);
 assert.equal(get(pages[0],'navigate','POST'),undefined);
});
test('Public config pauses offline, retries after errors and refreshes on reconnect',async()=>{
 const hooks={},navigator={onLine:false},window={};let attempts=0;
 const on=(k,fn)=>hooks[k]=fn;
 vm.runInNewContext(read('assets/project-admin.js'),{window,navigator,location:{search:''},URLSearchParams,document:{currentScript:{dataset:{project:'plan'}},querySelector:()=>null,addEventListener:on},addEventListener:on,setInterval:fn=>hooks.poll=fn,setTimeout:()=>1,clearTimeout(){},fetch:async()=>{attempts++;return {ok:false,status:503}}});
 window.drWatchProject(()=>{});await hooks.poll();assert.equal(attempts,0);
 navigator.onLine=true;await hooks.online();await hooks.poll();assert.equal(attempts,1);
 await hooks.online();assert.equal(attempts,2);
});

test('Native and static build modes never poll the configuration API or mount admin UI',async()=>{
 for(const drMode of ['static','native']){
  const window={},fail=()=>{throw Error('Local mode must not contact the backend or mount login');};
  const document={documentElement:{dataset:{drMode}},currentScript:{dataset:{project:'plan'}},querySelector:()=>null,addEventListener(){}};
  vm.runInNewContext(read('assets/project-admin.js'),{window,document,navigator:{},location:{search:'?view=web'},URLSearchParams,addEventListener(){},setInterval:fail,fetch:fail});
  window.drWatchProject(()=>{});
 }
});
test('All offline workers keep access-denied responses intact rather than masking them with cached pages',async()=>{
 for(const dir of ['/', '/schwaketenbad/', '/bodensee-therme/', '/dance4you/', '/the-salon/', '/freshbites/', '/freshbites/app/']){
  const scope='https://example.test'+dir,location=new URL(scope),handlers={};
  const self={location,registration:{scope},clients:{claim(){}},skipWaiting(){},addEventListener:(k,v)=>handlers[k]=v};
  const fallback=new Response('cached page');let status=403;
  const cache={match:async()=>fallback.clone()};
  vm.runInNewContext(read(dir+'sw.js'),{self,location,caches:{open:async()=>cache},URL,Response,fetch:async()=>new Response('blocked',{status})});
  const route=dir==='/'?'/belegungsplan/':dir;
  const navigate=async path=>{let result;handlers.fetch({request:{url:new URL(path,scope).href,method:'GET',mode:'navigate'},respondWith:p=>result=p});return result;};
  assert.equal((await navigate(route)).status,403,dir);
  status=503;assert.equal(await (await navigate(route+'index.html')).text(),'cached page',dir);
 }
});
