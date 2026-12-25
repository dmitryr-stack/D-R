const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '../dist', file), 'utf8');
const html = read('index.html');
const js = read('portfolio.js');
const css = read('assets/studio.css');
const locales = JSON.parse(js.slice(js.indexOf('const T=') + 8, js.indexOf(';\nconst $=')));

test('All labels and steps are present in German, Russian and English', () => {
  for (const lang of ['de', 'ru', 'en']) {
    const words = locales[lang];
    assert.deepEqual(Object.keys(words).sort(), Object.keys(locales.de).sort());
    assert.equal(words.w.length, 6);
    assert.ok(words.w.every(step => step.length === 3 && step.every(Boolean)));
    for(const [,key] of html.matchAll(/data-(?:t|label|title|service)="([^"]+)"/g)) {
      assert.ok(words[key], lang + ' missing ' + key);
    }
  }
});

test('Local anchors and ARIA references work, with unique IDs', () => {
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [,id] of html.matchAll(/(?:href="#|aria-(?:controls|labelledby)=")([^"]+)"/g)) {
    for(const token of id.split(/\s+/))assert.ok(ids.includes(token), token);
  }
  for(const [,tag] of html.matchAll(/(<a [^>]+target="_blank"[^>]+>)/g)) {
    assert.ok(tag.includes('noopener'));
  }
});

test('Offline installation, localized page fallback and safe cache boundaries', async () => {
  const scope = 'https://example.test/portfolio/';
  const listeners = {};
  const data = new Map();
  const cache = {put:(url,response)=>data.set(url,response),match:url=>data.get(url)};
  const self = {registration:{scope},location:new URL(scope),clients:{claim(){}},
    addEventListener:(type,fn)=>listeners[type]=fn};
  let offline=false;
  async function fetch(url) {
    if(offline) throw Error('offline');
    let file = new URL(url).pathname.slice('/portfolio/'.length) || 'index.html';
    if(file.endsWith('/'))file+='index.html';
    const body = read(file);
    return new Response(body, {headers:{'content-type':file.endsWith('index.html')?'text/html':'application/octet-stream'}});
  }
  vm.runInNewContext(read('sw.js'), {self,caches:{open:()=>cache},fetch,URL,Response});
  let install;
  listeners.install({waitUntil:promise=>install=promise});
  await install;
  for (const [,src] of html.matchAll(/(?:src|href|data-img)="((?:assets\/|portfolio\.js|fares\.js|manifest\.)[^"]+)"/g)) {
    assert.ok(data.has(scope+src),src);
  }
  for(const [,src] of css.matchAll(/url\(([^)]+)\)/g)) {
    assert.ok(data.has(new URL(src,scope+'assets/').href),src);
  }
  for(const icon of JSON.parse(read('manifest.webmanifest')).icons) assert.ok(data.has(scope+icon.src));
  offline=true;
  function request(url,method='GET',mode='navigate') {
    let result;
    listeners.fetch({request:{url,method,mode},respondWith:promise=>result=promise});
    return result;
  }
  assert.equal(await (await request(scope+'?lang=ru')).text(),html);
  assert.equal(await (await request(scope+'belegungsplan/?lang=en')).text(),read('belegungsplan/index.html'));
  for(const key of ['happyfit','sukanya','hofliebe']){
    assert.equal(request(scope+key+'/?lang=ru'),undefined);
  }
  assert.equal(request('https://external.test/'),undefined);
  assert.equal(request(scope,'POST'),undefined);
  assert.equal(request(scope+'other.html'),undefined);
});

test('The two BGK projects come first and THE SALON and Freshbites follow; archived demos remain standalone',()=>{
 const featured=[...html.matchAll(/data-project="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(featured,['guide','plan','salon','fresh','dance']);
 assert.ok(!html.includes('hero-projects'));
 assert.equal((html.match(/class="wrap project-switch"/g)||[]).length,0);
 assert.ok(!html.includes('id="planProject" data-project="plan" aria-labelledby="titlePlan" hidden'));
 assert.ok(html.includes('id="name" aria-label="D | R"'));
 assert.doesNotMatch(html,/id="qr-code"|id="qr-plan"/);
 for(const key of ['happyfit','sukanya','hofliebe']){
  assert.ok(!html.includes(key));
  assert.ok(!fs.existsSync(path.join(__dirname, '../dist', key)));
  assert.ok(fs.readFileSync(path.join(__dirname, '../archived-demos', key, 'index.html'), 'utf8').includes('class="'+key+'"'));
 }
});

test('Guide portfolio has no duplicate feature cards; interactive demo remains',()=>{
 const guide=html.slice(html.indexOf('id="guideProject"'),html.indexOf('id="planProject"'));
 assert.ok(!guide.includes('class="wrap feats"'));
 assert.ok(!guide.includes('data-demo="compare"'));
 assert.ok(guide.includes('/baederguide/?view=app#home'));
 assert.doesNotMatch(html,/id="demo"/);
});

test('Inquiry form and links removed; exactly three navigation sections',()=>{
 assert.ok(!html.includes('id="anfrage"'));
 assert.ok(!html.includes('href="#anfrage"'));
 assert.ok(!js.includes("$('#brief')"));
 const nav=html.slice(html.indexOf('<nav id="links"'),html.indexOf('</nav>'));
 assert.equal((nav.match(/<a /g)||[]).length,3);
});

test('Planner portfolio has no duplicate feature cards; interactive calendar remains',()=>{
 const plan=html.slice(html.indexOf('id="planProject"'),html.indexOf('id="prozess"'));
 assert.ok(!plan.includes('class="wrap feats"'));
 assert.match(plan, /<a class="phone plan-phone" href="belegungsplan\/\?view=app" data-plan-link/);
 assert.ok(!html.includes('id="planModal"'));
});

test('Featured projects offer direct web and app actions instead of QR/copy popups',()=>{
 for(const key of ['guide','plan']){
  const card=html.split('id="'+key+'Project"')[1].split('</article>')[0];
  const actions=card.match(/<div class="actions">([\s\S]*?)<\/div>/)[1];
  assert.match(actions,/view=web/);assert.match(actions,/view=app/);
  assert.doesNotMatch(actions,/data-qr|data-share|<button/);
 }
});

test('Unified footer retains installation only: no brand return or print button',()=>{
 const footer=html.slice(html.indexOf('<footer class="wrap site-footer dr-footer-shell">'),html.indexOf('</footer>'));
 assert.doesNotMatch(footer,/dr-return|footmark|href="#profil"|data-label="top"/);
 assert.match(footer, /id="install"/);
 assert.match(html,/<a class="brand" href="#profil"/);
 assert.ok(!footer.includes('id="print"'));
 assert.ok(!js.includes("$('#print')"));
});

test('Approved Indigo design is the default across the localized portfolio',()=>{
 assert.ok(html.includes('data-style="reference" data-tone="indigo"'));
 assert.ok(html.includes('reference-indigo'));
});

test('D | R installation retains the approved brand and language fallback',()=>{
 const manifest=JSON.parse(read('manifest.webmanifest'));
 assert.equal(manifest.name,'D | R');
 assert.equal(manifest.short_name,'D | R');
 const expr=js.match(/let lang=(.+),t,toastId;/)[1];
 const choose=(forcedLang,savedLang,browserLang)=>vm.runInNewContext(expr,{forcedLang,savedLang,browserLang});
 assert.equal(choose(null,'invalid','ru'),'ru');
 assert.equal(choose('en','ru','de'),'en');
 assert.equal(choose(null,'invalid','fr'),'de');
});
test('Backdrop requires pointer-down and click outside; touch navigation restores visible focus',()=>{
 assert.ok(js.includes('startedOutside&&outside(e)&&d.open'));
 assert.ok(js.includes("d.addEventListener('pointercancel'"));
 assert.ok(js.includes("$('#hamburger').focus({preventScroll:true});menus();"));
});

test('The hero keeps the D | R wordmark separate from the Built around you aside',()=>{
 const hero=html.match(/<section id="profil"[^>]*>([\s\S]*?)<\/section>/)[1];
 assert.match(hero,/<div class="hero-lockup">\s*<h1 id="name" aria-label="D \| R">.*<\/h1>\s*<\/div>\s*<\/div>\s*<p class="dr-statement" lang="en">/);
 assert.match(hero,/<span class="dr-statement__intro">Built around<\/span>\s*<span class="dr-statement__front"><svg class="dr-statement__underline"[^>]*aria-hidden="true"[\s\S]*?<\/svg>\s*<span class="dr-statement__you">you<\/span>/);
 assert.doesNotMatch(hero,/Reframe|hero-purpose|dr-statement__step/);
});

test('Indigo page, scrolled header and installed app share the same 18/52/30 diagonal',()=>{
 assert.match(css, /--indigo-axis:linear-gradient\(var\(--indigo-direction\),[\s\S]*? 18%,[\s\S]*? 70%,[\s\S]*? 100%\);/);
 assert.match(css, /#bar::before\{[\s\S]*?background-image:var\(--indigo-canvas\);[^\n]*\n\s*background-size:100% var\(--indigo-canvas-height,200vh\);/);
 assert.match(css, /footer\.site-footer\{\s*background:none;border:0;border-radius:0;box-shadow:none;/);
 assert.match(js, /setProperty\('--indigo-canvas-height',height\)/);
 assert.match(css, /--indigo-direction:150deg/);
 assert.match(css, /--indigo-direction:155deg/);
 const worker=read('sw.js');
 for(const url of html.matchAll(/(?:href|src)="((?:assets\/studio\.css|portfolio\.js)\?v=[^"]+)"/g))assert.ok(worker.includes(url[1]));
 assert.match(html, /M3 6h18M3 12h18M3 18h18/);
});

test('Indigo signature, glass and print keep the shared palette',()=>{
 assert.match(css, /backdrop-filter:blur\(16px\) saturate\(115%\)/);
 assert.match(css, /print-color-adjust:exact/);
 assert.match(css, /background:var\(--indigo-surface\)!important/);
 assert.match(css, /background:var\(--indigo-card\)!important/);
 assert.match(css, /background:var\(--indigo-signature\)!important/);
});

test('Installed iPhone preview can paint the status-area inset without hiding the clock',()=>{
 assert.match(html, /viewport-fit=cover/);
 assert.match(html, /name="apple-mobile-web-app-status-bar-style" content="black-translucent"/);
 assert.match(css, /--status-area:env\(safe-area-inset-top,0px\)/);
 assert.match(css, /padding-top:var\(--status-area\)/);
 assert.match(css, /height:calc\(var\(--status-area\) \+ min\(12px,var\(--status-area\) \* \.28\)\)/);
 assert.match(css, /#17263b00 100%/);
 assert.match(css, /#bar \.brand \.dr-letters i\{\s*height:\.90em/);
 assert.match(css, /\.dr-letters i\{display:block;width:max\(1px,\.014em\);height:1\.04em/);
});

test('The preview signature has a restrained two-layer lift without changing the logo',()=>{
 assert.match(css, /font-size:clamp\(1\.56rem,3\.05vw,2\.65rem\)/);
 assert.match(css, /filter:drop-shadow\(0 1px 0 #fff4dfb8\) drop-shadow\(0 4px 3px #162b4c46\)/);
 assert.match(html, /id="name" aria-label="D \| R"><span class="dr-letters" aria-hidden="true">D<i><\/i>R<\/span>/);
});

test('Indigo keeps one painted ground and limits live glass to the floating header',()=>{
 const glass=css.slice(css.indexOf('/* The page uses a single Indigo ground.'),css.indexOf('/* A third project'));
 assert.match(glass, /#profil,#projekt,#prozess/);
 assert.match(glass, /background:transparent!important/);
 assert.match(glass, /#planProject \.show,#prozess \.dr-services,#prozess \.work/);
 assert.doesNotMatch(glass, /backdrop-filter:(?!none)/);
 assert.match(css, /#bar\.open #links\{\s*position:static;[^}]*background:none;/);
 assert.match(css, /prefers-reduced-transparency:reduce/);
 const scroll=js.slice(js.indexOf('function scrollState()'),js.indexOf('function queueScrollState()'));
 assert.match(scroll,/for\(const bounds of sectionBounds\)/);
 assert.doesNotMatch(scroll,/getBoundingClientRect|offsetHeight|clientHeight/);
 assert.match(js,/new ResizeObserver\(queueMeasureNavigation\)/);
});

test('Navigation fades below its frame without adding a boundary line',()=>{
 const seam=css.slice(css.indexOf('/* Shared Indigo canvas'));
 assert.match(seam,/background-image:var\(--indigo-canvas\);[^\n]*\n\s*background-size:100% var\(--indigo-canvas-height,200vh\);/);
 assert.match(seam,/--bar-fade:linear-gradient\(to bottom,#000 calc\(100% - var\(--bar-feather\) - 13px\),.*#0004.*#0001.*transparent calc\(100% - 2px\)\)/);
 assert.match(seam,/--bar-feather:10px/);
 assert.match(seam,/#bar::before\{[^}]*backdrop-filter:none;[^}]*opacity:0/);
 assert.match(seam,/#bar:is\(\.open,\.scrolled\)::before\{opacity:\.90\}/);
 assert.match(seam,/#bar::after\{content:none\}/);
 assert.match(seam,/transition:opacity 160ms ease-out/);
 assert.match(seam,/prefers-reduced-transparency:reduce/);
 assert.match(seam,/#links a::after\{content:none\}/);
 assert.match(css,/height:calc\(var\(--status-area\) \+ min\(12px,var\(--status-area\) \* \.28\)\)/);
});

test('The Salon card offers separate direct site and app links', ()=>{
 const card=html.match(/<article id="salonProject"[\s\S]*?<\/article>/)?.[0];
 assert.ok(card);
 assert.match(card,/\/the-salon\/\?view=web" data-t="compareWeb"/);
 assert.match(card,/\/the-salon\/app\/" data-label="salonApp"/);
 assert.match(card,/href="\/the-salon\/app\/\?view=app"/);
 assert.doesNotMatch(card,/data-qr|data-share/);
 assert.match(css,/#bar #lang\{min-height:44px;min-width:44px/);
});

test('The small header shares the page gradient and preserves 44px language targets',()=>{
 const nav=css.slice(css.indexOf('/* Compact navigation'));
 assert.match(nav,/#bar\{--bar:44px\}/);
 assert.match(nav,/#bar\{--bar:48px\}/);
 assert.match(nav,/#bar #lang\{min-height:44px;min-width:44px/);
});

test('Mobile menu has one glass surface, 44px rows and no decorative active highlight',()=>{
 const menu=css.slice(css.indexOf('/* Keep the notch and control row'));
 assert.match(menu,/--glass-edge:calc\(var\(--status-area\) \+ var\(--bar\)\)/);
 assert.match(menu,/backdrop-filter:blur\(16px\) saturate\(115%\)/);
 assert.match(menu,/#bar\.open #links a\[aria-current\]\{[^}]*min-height:44px;[^}]*background:none;box-shadow:none;/);
 assert.doesNotMatch(menu,/\[aria-current\]::before/);
});

test('Page end blends into the same underlying color and menu has no bright bottom stroke',()=>{
 assert.ok(css.includes('--indigo-floor:#195966;') && css.includes('background:var(--indigo-floor)'));
 assert.ok(css.includes('transparent 0 calc(100% - 76px),var(--indigo-floor)),var(--indigo-canvas)'));
 const menu=css.slice(css.indexOf('/* Keep the notch and control row'));
 assert.ok(menu.includes('margin:0 var(--gutter) 6px'));
 assert.doesNotMatch(menu,/inset 0 -1px/);
});

test('Language chooser and mobile navigation share the glass palette; card edges keep no hard rim',()=>{
 const glass=css.slice(css.indexOf('/* Take the edge off'));
 assert.ok(glass.includes('background:var(--glass-sheen),var(--glass-menu-clear)'));
 assert.ok(glass.includes('backdrop-filter:blur(16px) saturate(115%)'));
 assert.ok(glass.includes('border-radius:clamp(23px,2.4vw,32px);border-color:transparent'));
 assert.ok(glass.includes('min-height:44px'));
});

test('The localized product description remains available in site metadata',()=>{
 assert.match(js,/t.heroPurpose\+' · '\+t.heroBenefit/);
 assert.equal(locales.de.heroPurpose,'Websites & Apps');
 assert.equal(locales.de.heroBenefit,'Digitale Lösungen, die den Arbeitsalltag erleichtern.');
 assert.equal(locales.en.heroPurpose,'Websites & Apps');
 assert.equal(locales.en.heroBenefit,'Digital products that make work simpler.');
 assert.equal(locales.ru.heroPurpose,'Сайты и приложения');
 assert.equal(locales.ru.heroBenefit,'Цифровые решения, которые упрощают работу.');
});

test('All five cases offer translated facts without hiding their demos or QR codes',()=>{
 assert.equal(html.split('class="case-proof"').length-1,5);
 for(const l of Object.values(locales)){
  assert.ok(l.caseTitle && l.planCardAction && l.casePlanTwo && l.caseSalonTwo);
 }
 assert.ok(html.includes('class="salon-screen"'));
 assert.ok(css.includes('prefers-reduced-motion:no-preference'));
});

test('Salon uses its original supplied wordmark and the pool cards use their original logos without the extra badge',()=>{
 assert.ok(html.includes('class="salon-brand-plate"'));
 assert.ok(html.includes('assets/the-salon-original.png'));
 assert.ok(fs.existsSync(path.join(__dirname,'../dist/assets/the-salon-original.png')));
 assert.ok(read('sw.js').includes('assets/the-salon-original.png'));
 assert.equal((html.match(/src="assets\/schwaketenbad-official\.svg"/g)||[]).length,1);
 assert.match(html, /id="planProject"[\s\S]*?schwaketenbad-official\.svg[\s\S]*?id="salonProject"/);
 assert.ok(read('sw.js').includes('assets/schwaketenbad-official.svg'));
 const guideCard=html.split('id="guideProject"')[1].split('id="planProject"')[0];
 assert.match(guideCard, /guide-brand-lockup"[^>]*>\s*<img[^>]*alt="Konstanzer Bäder"/);
 assert.equal((guideCard.match(/konstanzer-baeder-gradient\.svg/g)||[]).length,1);
 assert.ok(!/bodensee-therme-official|konstanzer-baeder-official/.test(guideCard));
 assert.ok(read('sw.js').includes('assets/konstanzer-baeder-gradient.svg'));
 for (const color of ['#174396','#0F73AF','#0FA0AF']) assert.ok(read('assets/konstanzer-baeder-gradient.svg').includes(color));
 assert.ok(!html.includes('data-t="planIndependent"'));
 assert.ok(html.includes("Mit Beispieldaten."));
 assert.ok(!html.includes("Live-Demo</span>"));
 assert.ok(html.includes('class="phone plan-phone"'));
});

test('Portfolio uses direct venue links; fare calculation remains in guide',()=>{
 for(const venue of ['home','therme','rhein'])assert.ok(html.includes('/baederguide/?view=app#'+venue));
 assert.doesNotMatch(html,/<dialog|id="directions"|id="adults"/);
 const Fares=require('../dist/fares.js');
 const group={adults:1,reduced:2,duration:'day',weekend:false,family:false};
 assert.deepEqual(['home','therme','rhein'].map(key=>Fares.quote(key,group).total),[3000,5150,1020]);
});

test('Schwaketenbad gradient keeps the original sign paths and both logos preserve the official contours',()=>{
 const logo=read('assets/schwaketenbad-gradient.svg');
 const original=read('assets/schwaketenbad-official.svg');
 assert.deepEqual(logo.match(/<path[^>]+>/g),original.match(/<path[^>]+>/g));
 assert.match(logo,/<linearGradient[^>]+>/);
 assert.match(logo,/#007bc2/);
 const kb=read('assets/konstanzer-baeder-gradient.svg');
 const kbOriginal=read('assets/konstanzer-baeder-official.svg');
 assert.deepEqual(kb.match(/ d="[^"]+"/g),kbOriginal.match(/ d="[^"]+"/g));
 assert.ok(!css.includes('url(pinyon-signature.woff)'));
});

test('Guide handset keeps a native clickable screen in a realistic frame',()=>{
 const guide=html.split('id="guideProject"')[1].split('id="planProject"')[0];
 assert.match(guide,/class="phone guide-handset"[^>]*><div class="guide-screen"/);
 assert.equal((guide.match(/class="spot"/g)||[]).length,3);
 assert.doesNotMatch(guide,/Hörnle|data-demo="horn"/);
 assert.ok(guide.includes('guide-status')&&guide.includes('guide-home-line'));
 assert.match(css,/aspect-ratio:1\/2\.06/);
});

test('The reference slogan uses an ivory italic caption and a copper foreground',()=>{
 assert.match(css,/#profil \.composition\.hero-composition\{[\s\S]*?grid-template-columns:minmax\(0,1.15fr\) minmax\(0,1fr\)/);
 assert.match(css,/\.dr-statement__intro\{[^}]*font:italic 650[^}]*Georgia/);
 assert.match(css,/\.dr-statement__you\{[^}]*font:italic 700[^}]*Georgia[^}]*color:#b27652/);
 assert.match(css,/forced-colors:none[\s\S]*?linear-gradient\(150deg,#b3694c 6%,#cb8961 23%,#edb68f 31%,#ca885d 43%,#aa6044 68%,#974b37 100%\)[\s\S]*?background-clip:text;color:transparent/);
 assert.match(css,/translateZ\(202px\) rotateY\(-9deg\) rotateZ\(-6deg\)/);
 assert.match(css,/\.dr-statement__you\{\s*transform:translateY\(var\(--dr-you-offset,-\.12em\)\) rotate\(-4\.5deg\);/);
 assert.match(css,/\.dr-statement__intro\{transform:translateZ\(12px\)\}/);
 assert.match(css,/\.dr-statement__intro\{transform:translateZ\(6px\)\}/);
 assert.match(css,/\.dr-statement__front\{transform:translateZ\(100px\) rotateY\(-5deg\) rotateZ\(-4deg\)\}/);
 assert.match(html,/class="dr-statement__front"[^>]*>\s*<svg[\s\S]*?dr-statement__underline[\s\S]*?<\/svg>\s*<span class="dr-statement__you">you<\/span>/);
 assert.match(html,/id="dr-caption-ink"/);
 const taper=html.match(/d="M4 (\d+) C52 ([\d.]+) 121 ([\d.]+) 178 12\.4 C121 ([\d.]+) 52 ([\d.]+) 4 (\d+)/);
 assert.ok(taper,'single arc must have paired cubic control points');
 const [,start,left,right,r2,l2,end]=taper.map(Number);
 const pressure=[end-start,l2-left,r2-right,0];
 assert.ok(pressure[0]>=7 && pressure.every((p,i)=>!i||pressure[i-1]>p));
 for(let i=1;i<pressure.length;i++)assert.ok(Math.abs((pressure[i-1]-pressure[i])-pressure[0]/3)<.02);

 assert.match(css,/\.dr-statement__underline\{[^}]*inline-size:8\.1em;max-inline-size:100%[^}]*pointer-events:none/);
 assert.match(css,/\.dr-statement__underline\{transform:translateX\(\.42em\) rotate\(5\.5deg\);filter:drop-shadow/);
 assert.doesNotMatch(html,/dr-you-ink|dr-statement__arc|dr-statement__depth|dr-statement__exclaim/);
});

test('Five cards have no QR/share/copy dialogs and preserve a common visual control radius',()=>{
 assert.doesNotMatch(html,/class="inlineqr"|data-share|id="qrmodal"|id="compareDialog"|id="demo"/);
 assert.match(css,/--project-control-radius/);
 assert.equal((html.match(/class="btn outline project-app"/g)||[]).length,5);
});

test('The five project cards expose the same actions without replacing their live previews',()=>{
 const cards=[...html.matchAll(/<article id="(?:guide|plan|salon|fresh|dance)Project"[\s\S]*?<\/article>/g)];
 assert.equal(cards.length,5);
 for (const [card] of cards) {
  const block=card.match(/<div class="actions">([\s\S]*?)<\/div>/)?.[1];
  assert.deepEqual([...block.matchAll(/<(?:a|button) class="([^"]+)"/g)].map(m=>m[1]),['btn primary project-open','btn outline project-app']);
  assert.ok(block.includes('data-t="compareWeb"')&&block.includes('data-t="compareApp"')&&card.includes('data-t="caseTitle"'));
 }
 assert.match(cards[0][0],/guide-handset[\s\S]*?view=app#home/);
 assert.match(cards[1][0],/<a class="phone plan-phone" href="belegungsplan\/\?view=app" data-plan-link/);
 assert.match(cards[2][0],/<a class="salon-handset salon-app-link"[^>]+\/app\//);
});

test('Every demo card follows the same title, visual, actions, and case order',()=>{
 for (const id of ['guideProject','planProject','salonProject','freshProject','danceProject']) {
  const card=html.split('id="'+id+'"')[1].split('</article>')[0];
  const order=['<h2','class="product project-media','class="project-copy','<details class="case-proof"'].map(key=>card.indexOf(key));
  assert.ok(order.every((x,i)=>x>=0&&(!i||x>order[i-1])),id);
  assert.match(card,/data-t="compareWeb">Web/);
 }
 assert.equal(locales.ru.projectOpen,'Перейти к демо');
});

test('All process steps start collapsed and restore only user-opened state',()=>{
 assert.ok(js.includes('row.open=opened[i]??false;'));
 assert.ok(!js.includes('row.open=opened[i]??(i===0);'));
});

test('Freshbites has an unambiguous direct mobile web app address',()=>{
 const card=html.match(/<article id="freshProject"[\s\S]*?<\/article>/)[0];
 const app='/freshbites/app/';
 assert.ok(card.includes('href="'+app+'" data-label="freshApp"'));
 assert.ok(card.includes('href="/freshbites/app/?view=app"'));
 assert.doesNotMatch(card,/data-qr|data-share/);
 for(const l of Object.values(locales)) assert.ok(l.freshLead&&l.freshScan&&l.caseFreshTwo);
 assert.ok(read('sw.js').includes('assets/fresh-bowl-mark.svg'));
});

test('Only five projects ship; the old public gallery URL forwards to them',()=>{
 const target=path.join(__dirname,'../dist');
 const names=fs.readdirSync(target,{withFileTypes:true}).filter(x=>x.isDirectory()&&!['.openai','client','server'].includes(x.name)).map(x=>x.name).sort();
 assert.deepEqual(names,['assets','baederguide','belegungsplan','dance4you','freshbites','projekte','the-salon']);
 assert.deepEqual(fs.readdirSync(path.join(target,'projekte')),['index.html']);
 assert.deepEqual([...html.matchAll(/<article[^>]*data-project="([^"]+)"/g)].map(m=>m[1]),['guide','plan','salon','fresh','dance']);
 assert.doesNotMatch(html,/data-gallery-link|Alle 18 Projekte/);
 assert.match(read('projekte/index.html'),/location\.replace/);
 assert.match(read('projekte/index.html'),/\/#projekt/);
 for(const key of ['the-salon','freshbites','dance4you'])assert.ok(fs.existsSync(path.join(target,key,'app/index.html')));
 assert.ok(!fs.existsSync(path.join(target,'demos.js')));
});

test('iPhone and installable D | R use the minimal graphite D | R icon',()=>{
 const icon='assets/dr-preview-home.svg',apple='apple-touch-icon-preview-v5.png';
 assert.match(html,/rel="apple-touch-icon" sizes="180x180" href="\/apple-touch-icon-preview-v5\.png"/);
 assert.ok(html.includes(icon));
 const manifest=JSON.parse(read('manifest.webmanifest'));
 assert.deepEqual(manifest.icons.map(x=>x.src),['assets/dr-preview-home-192.png','assets/dr-preview-home-512.png']);
 const svg=read(icon);
 for(const color of ['#394657','#233144','#21494f','#fff5e3'])assert.ok(svg.includes(color));
 assert.match(svg,/M48.5 29v38/);
 for(const [src,size] of [[apple,180],...manifest.icons.map(x=>[x.src,parseInt(x.sizes,10)])]){
  const buf=fs.readFileSync(path.join(__dirname,'../dist',src));
  assert.equal(buf.readUInt32BE(16),size);assert.equal(buf.readUInt32BE(20),size);
  assert.ok(read('sw.js').includes(src));
 }
});

test('Portfolio does not show Admin; demo headers load the gated sign-in',()=>{
 assert.doesNotMatch(html,/class="case-admin"|id="local-login"/);
 for(const root of ['baederguide','belegungsplan','the-salon','the-salon/app','freshbites','freshbites/app','dance4you','dance4you/app'])assert.match(read(root+'/index.html'),/project-admin\.js\?v=20/);
 const login=read('assets/project-admin.js');
 assert.match(login,/button.href='\/admin\/'\+key/);
 assert.doesNotMatch(login,/showModal|dr-login-form|Live-Einstellungen|Testzugang/);
 assert.match(login,/!localMode&&!appView&&host/);
 assert.match(login,/body > header > \.wrap/);
 assert.match(login,/brand\.after\(button\)/);
 assert.match(read('assets/project-admin.css'),/#ed6427.*#a92122/);
});

test('All eight pilot pages use a single notch-aware masthead with 44 px controls',()=>{
 const views={
  'baederguide':'guide','belegungsplan':'plan','the-salon':'salon','the-salon/app':'salon-app',
  'freshbites':'fresh','freshbites/app':'fresh','dance4you':'dance','dance4you/app':'dance'
 };
 for(const [path,key] of Object.entries(views)){
  const html=read(path+'/index.html');
  assert.match(html,/viewport-fit=cover/);
  assert.deepEqual([...html.matchAll(/data-case-mast="([^"]+)"/g)].map(m=>m[1]),[key]);
  assert.equal((html.match(/\bdata-case-row\b/g)||[]).length,1);
 }
 const css=read('assets/project-admin.css');
 assert.match(css,/--dr-safe-top:env\(safe-area-inset-top,0px\)/);
 assert.match(css,/--dr-case-control-size:44px/);
 assert.match(css,/inset:0 0 -18px;width:auto;z-index:-1/);
 assert.match(css,/padding-block:calc\(var\(--dr-safe-top\) \+ 4px\) 4px/);
 assert.match(css,/main>\.tabs\{top:var\(--dr-safe-header\)\}/);
});

test('All five primary demo links request website mode, even from the D | R home-screen icon',()=>{
 const links=[...read('index.html').matchAll(/class="btn primary project-open"[^>]*href="([^"]+)"/g)].map(r=>r[1]);
 assert.equal(links.length,5);
 assert.ok(links.every(link=>new URL(link,'https://example.test/').searchParams.get('view')==='web'));
 const admin=read('assets/project-admin.js');
 assert.match(admin,/projectView==='app'\|\|view==='app'\|\|\(view!=='web'&&installed\)/);
 assert.match(read('portfolio.js'),/dest\.searchParams\.set\('view','web'\)/);
});

test('Right swipe goes to D | R from a demo without intercepting a scroll, slider or system edge',()=>{
 const source=read('assets/return-swipe.js'),vm=require('node:vm');
 const run=(x,y,endX,endY,{excluded=false,modal=false,elapsed=240,coarse=true,multi=false}={})=>{
  const events={},go=[],target={closest:()=>excluded?{}:null,scrollWidth:0,clientWidth:0,parentElement:null};let t=0;
  vm.runInNewContext(source,{innerWidth:390,window:{matchMedia:()=>({matches:coarse})},performance:{now:()=>t},location:{assign:url=>go.push(url)},document:{body:{prepend(){}},createElement:()=>({}),querySelector:()=>modal?{}:null,addEventListener:(k,fn)=>events[k]=fn}});
  events.touchstart({target,touches:[{identifier:1,clientX:x,clientY:y},...(multi?[{}]:[])]});
  t=elapsed;
  events.touchend({touches:[],changedTouches:[{identifier:1,clientX:endX,clientY:endY}]});
  return go;
 };
 assert.deepEqual(run(60,300,215,320),['/']);
 for(const result of [run(15,300,215,320),run(60,300,215,440),run(215,300,65,302),run(60,300,215,320,{excluded:true}),run(60,300,215,320,{modal:true}),run(60,300,215,320,{coarse:false}),run(60,300,215,320,{multi:true})])assert.deepEqual(result,[]);
 assert.doesNotMatch(read('index.html'),/return-swipe\.js/);
 for(const dir of ['baederguide','belegungsplan','the-salon','the-salon/app','freshbites','freshbites/app','dance4you','dance4you/app'])assert.match(read(dir+'/index.html'),/return-swipe\.js\?v=3/);
});

test('Preview and every case allow accessible pinch zoom and preserve focus navigation',()=>{
 for(const page of ['index.html','pilot.html','projekte/index.html',...['baederguide','belegungsplan','the-salon','the-salon/app','freshbites','freshbites/app','dance4you','dance4you/app'].map(d=>d+'/index.html')]){
  assert.doesNotMatch(read(page),/<meta name="viewport"[^>]+(?:maximum-scale=1|user-scalable=no)/);
  assert.match(read(page),/app-scale\.js\?v=3/);
 }
 assert.doesNotMatch(read('assets/app-scale.js'),/gesturestart|gesturechange|preventDefault/);
 assert.match(read('assets/app-scale.css'),/touch-action: pan-x pan-y pinch-zoom/);
});

test('The D | R title is unchanged by language, and every demo has its own accessible link name',()=>{
 assert.match(html,/<title>D \| R<\/title>/);
 assert.match(html,/property="og:title" content="D \| R"/);
 assert.match(read('portfolio.js'),/document.title='D \| R'/);
 for(const key of ['Project','Plan','Salon','Fresh','Dance']){
  assert.ok(html.includes('id="open'+key+'" aria-labelledby="open'+key+' title'+key+'"'));
  assert.ok(html.includes('id="title'+key+'"'));
 }
});

test('Client-facing gallery explains the product and preserves the five live cases',()=>{
 assert.match(html,/class="gallery-intro"[\s\S]*?data-t="galleryPrompt"[\s\S]*?data-t="heroPurpose"[\s\S]*?data-t="heroBenefit"/);
 for(const l of ['de','en','ru']){
  assert.ok(locales[l].galleryPrompt);
  for(const key of ['pp','bpLead','salonLead','freshLead','danceLead'])assert.ok(locales[l][key]);
 }
 assert.match(html,/og:image[^>]*share-v175\.jpg/);
 assert.ok(read('assets/share-v175.jpg').length>1000);
});

test('Direct web and app navigation covers all five cases, without submitting personal data',()=>{
 const cards=[...html.matchAll(/<article id="(guide|plan|salon|fresh|dance)Project"([\s\S]*?)<\/article>/g)];
 assert.deepEqual(cards.map(x=>x[1]),['guide','plan','salon','fresh','dance']);
 for(const [_,key,card] of cards){
  const block=card.match(/<div class="actions">([\s\S]*?)<\/div>/)[1];
  const links=[...block.matchAll(/href="([^"]+)"/g)].map(m=>new URL(m[1],'https://demo.test/'));
  assert.deepEqual(links.map(l=>l.searchParams.get('view')),['web','app'],key);
  for(const link of links)assert.ok(fs.existsSync(path.join(__dirname,'../dist',link.pathname,'index.html')),link.href);
  assert.doesNotMatch(block,/<form|<input|<button|mailto:/);
 }
 assert.match(js,/#projekt article\[data-project\] a\[href\]/);
 assert.doesNotMatch(html,/Projekt planen|launchType|compareDialog|<dialog/);
});

test('Arbeitsleistungen consolidates six concise deliverables and separate optional technical details',()=>{
 const section=html.split('class="dr-services-grid v187-services"')[1].split('</div>\n  <details')[0];
 assert.equal((section.match(/<article>/g)||[]).length,6);
 assert.equal((html.match(/class="dr-tech"/g)||[]).length,1);
 for(const lang of ['de','en','ru'])for(let n=0;n<6;n++){
  assert.ok(locales[lang]['serviceTitle'+n]);assert.ok(locales[lang]['serviceBody'+n].length<=120);
 }
 assert.match(css,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
});
test('Living card motion only affects the five gallery cards and respects motion preferences',()=>{
 assert.match(js,/all\('#projekt > article\[data-project\]'\)/);
 assert.match(js,/inView\.unobserve\(target\)/);
 assert.match(js,/e.pointerType!=='mouse'/);
 assert.match(css,/@media screen and \(prefers-reduced-motion:no-preference\) and \(forced-colors:none\)\{\s*#projekt>article\[data-project\]/);
 assert.match(css,/dr-glass-arrive/);assert.match(css,/dr-device-float/);assert.match(css,/dr-glass-light/);
 assert.match(css,/case-arrived:focus-within/);
});

test('Each of the five preview phones has a decorative live wallpaper with a local pause control',()=>{
 assert.equal((html.match(/class="live-wallpaper" aria-hidden="true"/g)||[]).length,7);
 for(const name of ['guide','plan','salon','fresh','dance'])assert.match(css,new RegExp('#'+name+'Project \\.live-wallpaper'));
 assert.match(css,/\.live-wallpaper\{[^}]*pointer-events:none;z-index:-1/);
 assert.match(css,/\.project-media \.live-wallpaper::before\{animation:dr-wall-drift[^}]+paused/);
 assert.match(css,/wallpapers-paused #projekt[^}]+animation-play-state:paused!important/);
 assert.match(js,/wallpaperMotion\.addEventListener\('change',syncWallpaperControl\)/);
 assert.match(js,/document\.addEventListener\('visibilitychange',syncWallpaperControl\)/);
 assert.match(html,/id="wallpaperToggle"/);
});

test('Gallery has one laptop, two tablets and a salon phone trio',()=>{
 assert.equal((html.match(/class="wide-device laptop-device/g)||[]).length,1);
 assert.equal((html.match(/class="wide-device tablet-device/g)||[]).length,2);
 assert.equal((html.match(/class="live-wallpaper" aria-hidden="true"/g)||[]).length,7);
 const angles=[...css.matchAll(/#(guide|plan|salon|fresh|dance)Project [^\n]*\{transform:translateZ\((?:24|34|36|27|32)px\) rotateY\(([-\d]+)deg\) rotateZ\(([-\d]+)deg\)/g)];
 assert.ok(angles.length>=5);
 assert.equal(new Set(angles.map(m=>m[2]+','+m[3])).size,5);
 assert.match(html,/class="wide-device laptop-device plan-wide" href="belegungsplan\/\?view=web"/);
 for(const [name,route] of [['fresh','freshbites'],['dance','dance4you']])assert.match(html,new RegExp(name+'-wide" href="/'+route+'/\\?view=web"'));
 assert.match(css,/grid-area:1\/2\/3\/3;z-index:3/);
});

test('Salon has three distinct phone perspectives and direct section links',()=>{
 const card=html.split('id="salonProject"')[1].split('</article>')[0];
 assert.equal((card.match(/class="salon-handset /g)||[]).length,3);
 assert.match(card,/the-salon\/app\/#leistungen/);
 assert.match(card,/the-salon\/app\/#termin/);
 assert.match(css,/salon-services-mini\{grid-area:2\/1;z-index:2/);
 assert.match(css,/salon-booking-mini\{grid-area:2\/3;z-index:3/);
 assert.match(css,/salon-app-link\{grid-area:2\/2;z-index:4/);
});

test('Device stages have a stable height and wallpapers observe the stage separately from card entrance',()=>{
 assert.match(css,/height:var\(--project-visual-height\);min-height:0;max-height:var\(--project-visual-height\)/);
 assert.match(css,/\.show>\.project-copy>\.actions\{margin-top:auto/);
 assert.match(js,/target.classList.toggle\('wallpaper-visible',isIntersecting\)/);
 assert.match(js,/screensInView.observe\(stage\)/);
 assert.match(css,/project-media\.wallpaper-visible \.live-wallpaper::before/);
 assert.match(html,/planner-desktop-preview\.webp/);
 assert.ok(fs.statSync(path.join(__dirname,'../dist/assets/planner-desktop-preview.webp')).size<fs.statSync(path.join(__dirname,'../dist/assets/planner-desktop-preview.jpg')).size);
});

test('The gallery hierarchy is concise and mobile service cards retain the unified expandable detail',()=>{
 const top=html.split('<header class="gallery-intro">')[1].split('</header>')[0];
 assert.match(top,/<p class="gallery-eyebrow" data-t="galleryPrompt">Fünf interaktive Demos selbst ausprobieren<\/p>/);
 assert.match(top,/<div class="gallery-copy"><h2 data-t="heroPurpose">Websites &amp; Apps<\/h2><p data-t="heroBenefit">Digitale Lösungen, die den Arbeitsalltag erleichtern\.<\/p>/);
 assert.equal((top.match(/data-t="heroPurpose"/g)||[]).length,1);
 assert.match(css,/\.gallery-copy::before\{[^}]*linear-gradient/);
 assert.match(css,/dr-tech-copy>div\{[^}]*border-radius/);
 assert.match(css,/footer\.site-footer\.dr-footer-shell:has\(#install\[hidden\]\)\{display:none\}/);
});
test('Every case retains its header return without any duplicate footer badge',()=>{
 for(const page of ['baederguide','belegungsplan','the-salon','the-salon/app','freshbites','freshbites/app','dance4you','dance4you/app']){
  const markup=read(page+'/index.html');assert.match(markup,/data-case-row/);assert.match(markup,/return-swipe\.js\?v=3/);
  assert.doesNotMatch(markup,/class="dr-return-mark"|class="dr dr-return-mark"|<footer class="dr-return"/,page);
 }
 const guide=read('baederguide/app.js');assert.doesNotMatch(guide,/function drReturn\(|\+drReturn\(\)|<footer class="dr-return"/);
 assert.match(guide, /href="#venues"/);
});
