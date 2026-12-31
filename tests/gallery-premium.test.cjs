const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8');
const source=read('portfolio.js');
const code=source.slice(source.indexOf('function isInstalled()'),source.indexOf('function openInstallHelp()'));
function browser(navigator, standalone=false,native=false,secure=true){
 const control={hidden:null};const ctx={navigator,installedMode:{matches:standalone},window:{isSecureContext:secure,Capacitor:{isNativePlatform:()=>native}},$:()=>control};
 vm.runInNewContext(code+'\n syncInstall();result=[isAppleTouch(),isInstalled()]',ctx);
 return {hidden:control.hidden,apple:ctx.result[0],installed:ctx.result[1]};
}
test('Installation guidance supports iPhone, iPad and browsers without native prompt; hides in installed apps',()=>{
 assert.deepEqual(browser({userAgent:'iPhone',platform:'iPhone'}),{hidden:false,apple:true,installed:false});
 assert.deepEqual(browser({userAgent:'Macintosh',platform:'MacIntel',maxTouchPoints:5}),{hidden:false,apple:true,installed:false});
 assert.deepEqual(browser({userAgent:'Android',platform:'Linux'}),{hidden:false,apple:false,installed:false});
 assert.equal(browser({userAgent:'iPhone',standalone:true}).hidden,true);
 assert.equal(browser({userAgent:'Chrome'},true).hidden,true);
 assert.equal(browser({userAgent:'Chrome'},false,true).hidden,true);
 assert.equal(browser({userAgent:'Chrome'},false,false,false).hidden,true);
 assert.match(source,/if\(!promptInstall\)\{openInstallHelp\(\);return;/);
 assert.match(read('index.html'),/id="installDialog"[^>]+aria-labelledby="installTitle" hidden/);
});
test('All languages disclose illustrative fares and contain complete install guidance',()=>{
 const T=JSON.parse(source.slice(source.indexOf('const T=')+8,source.indexOf(';\nconst $=')));
 assert.match(T.de.sample,/Rechenbeispiel/);assert.match(T.en.sample,/Illustrative/);assert.match(T.ru.sample,/Пример расчёта/);
 for(const t of Object.values(T))for(const key of ['installTitle','installApple','installOther','installNote'])assert.ok(t[key]);
});
test('Gallery propagates selected language to all web and app views without losing hash or view',()=>{
 const code=source.slice(source.indexOf('const localizedProjectPaths'),source.indexOf('function setLanguage('));
 const env={URL};vm.createContext(env);vm.runInContext(code,env);
 const base='https://example.test/';
 for(const path of ['/schwaketenbad/?view=web','/bodensee-therme/?view=app','/belegungsplan/?view=app','/the-salon/app/#termin','/freshbites/?view=web','/dance4you/app/']){
  const target=new URL(env.localizeProjectHref(path,'ru',base));const orig=new URL(path,base);
  assert.equal(target.searchParams.get('lang'),'ru');assert.equal(target.searchParams.get('view'),orig.searchParams.get('view'));assert.equal(target.hash,orig.hash);
 }
 assert.equal(env.localizeProjectHref('https://outside.test/the-salon/','ru',base),'https://outside.test/the-salon/');
});
test('Right swipe and header return honor current URL language after a change',()=>{
 const callbacks={},hrefs=[],anchor={setAttribute(){}};let search='?lang=de';
 const location={pathname:'/the-salon/app/',get search(){return search},assign:v=>hrefs.push(v)};
 const document={documentElement:{lang:'de'},body:{},querySelector:k=>k==='[data-case-row]'?{append(){}}:null,querySelectorAll:()=>[],addEventListener:(k,fn)=>callbacks[k]=fn,createElement:()=>anchor};
 vm.runInNewContext(read('assets/return-swipe.js'),{location,document,URLSearchParams,window:{matchMedia:()=>({matches:true})},performance:{now:()=>1},innerWidth:390,sessionStorage:{getItem:()=>null}});
 assert.equal(anchor.href,'/?lang=de#salonProject');search='?lang=en';callbacks['dr:language']();assert.equal(anchor.href,'/?lang=en#salonProject');
 callbacks.touchstart({target:{closest:()=>null},touches:[{identifier:1,clientX:60,clientY:100}]});callbacks.touchend({touches:[],changedTouches:[{identifier:1,clientX:240,clientY:100}]});assert.equal(hrefs[0],'/?lang=en#salonProject');
});
test('Managed hours preserve original nodes on resets and use current language',()=>{
 const initial={textContent:'original'};const panel={childNodes:[initial],hidden:true,replaceChildren(...nodes){this.childNodes=nodes;}};const source={hidden:false};
 const make=()=>({children:[],textContent:'',append(...nodes){this.children.push(...nodes)}});
 const doc={documentElement:{lang:'de'},currentScript:{dataset:{project:'fresh',projectView:'app'}},querySelector:k=>k==='[data-managed-hours]'?panel:k==='[data-opening-source]'?source:null,createElement:make,addEventListener(){}};
 const ctx={document:doc,window:{},navigator:{},location:{search:''},URLSearchParams,addEventListener(){},setInterval(){}};
 vm.runInNewContext(read('assets/project-admin.js'),ctx);
 ctx.window.drDisplayOpening(null);assert.equal(panel.childNodes[0],initial);
 ctx.window.drDisplayOpening({mon:{open:'09:00',close:'14:00'}});assert.equal(panel.childNodes[0].children[0].textContent,'Mo');assert.equal(panel.childNodes[1].children[1].textContent,'Geschlossen');
 doc.documentElement.lang='ru';ctx.window.drDisplayOpening({mon:{open:'09:00',close:'14:00'}});assert.equal(panel.childNodes[0].children[0].textContent,'Пн');assert.equal(panel.childNodes[1].children[1].textContent,'Закрыто');
 ctx.window.drDisplayOpening(null);assert.equal(panel.childNodes[0],initial);assert.equal(panel.hidden,true);assert.equal(source.hidden,false);
});
