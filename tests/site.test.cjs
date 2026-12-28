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
  for (const [,src] of html.matchAll(/(?:src|href|data-img)="((?:assets\/|pools\/|portfolio\.js|manifest\.)[^"]+)"/g)) {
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

test('The two standalone facility cases come first and THE SALON and Freshbites follow; archived demos remain standalone',()=>{
 const featured=[...html.matchAll(/data-project="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(featured,['schwak','therme','plan','salon','fresh','dance']);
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

test('Separate facility cards link to distinct modes and the retired umbrella is absent',()=>{
 for(const [key,route] of [['schwak','schwaketenbad'],['therme','bodensee-therme']]){
  const card=html.split('id="'+key+'Project"')[1].split('</article>')[0];
  assert.ok(card.includes('/'+route+'/?view=app'));assert.ok(card.includes('/'+route+'/?view=web'));
  assert.equal((card.match(/class="pool-project-preview/g)||[]).length,1);assert.doesNotMatch(card,/data-demo="compare"/);
 }
 assert.doesNotMatch(html,/baederguide|guideProject|Konstanzer Bäder|Rheinstrandbad|id="demo"/i);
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
 assert.match(plan, /<div class="phone plan-phone"><a class="device-link" href="belegungsplan\/\?view=app" data-plan-link="app"/);
 assert.ok(!html.includes('id="planModal"'));
});

test('Featured projects offer direct web and app actions instead of QR/copy popups',()=>{
 for(const key of ['schwak','therme','plan']){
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

test('The hero keeps three concise distinct elements',()=>{
 const hero=html.match(/<section id="profil"[^>]*>([\s\S]*?)<\/section>/)[1];
 assert.match(hero,/<div class="hero-lockup">\s*<h1 id="name" aria-label="D \| R">.*<\/h1>\s*<\/div>\s*<\/div>\s*<p class="hero-purpose" data-t="heroPurpose">Websites &amp; Mobile Apps<\/p>\s*<p class="dr-statement" lang="en">/);
 assert.match(hero,/<span class="dr-statement__intro">Built around<\/span>[\s\S]*?<span class="dr-statement__you">you<\/span>/);
 assert.doesNotMatch(hero,/Reframe|dr-statement__step/);
});

test('Indigo page, scrolled header and installed app share the same cream 10 / smoky 50 / turquoise 40 diagonal',()=>{
 assert.match(css, /--indigo-axis:linear-gradient\(var\(--indigo-direction\),[\s\S]*? 10%,[\s\S]*? 60%,[\s\S]*? 100%\);/);
 assert.match(css, /#bar::before\{[\s\S]*?background-image:var\(--indigo-canvas\);[^\n]*\n\s*background-size:100% var\(--indigo-canvas-height,200vh\);/);
 assert.match(css, /footer\.site-footer\{\s*background:none;border:0;border-radius:0;box-shadow:none;/);
 assert.match(js, /setProperty\('--indigo-canvas-height',height\)/);
 assert.match(css, /--indigo-direction:to bottom right/);
 assert.match(css, /--indigo-canvas:var\(--indigo-axis\)/);
 assert.doesNotMatch(css, /#profil::before\{/);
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
 assert.match(html, /id="name" aria-label="D \| R"><span class="dr-letters" aria-hidden="true"><span class="hero-letter">D<\/span><i><\/i><span class="hero-letter">R<\/span><\/span>/);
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
 assert.equal(locales.de.heroPurpose,'Websites & Mobile Apps');
 assert.equal(locales.de.heroBenefit,'Digitale Lösungen, die den Arbeitsalltag erleichtern.');
 assert.equal(locales.en.heroPurpose,'Websites & Mobile Apps');
 assert.equal(locales.en.heroBenefit,'Digital products that make work simpler.');
 assert.equal(locales.ru.heroPurpose,'Сайты и мобильные приложения');
 assert.equal(locales.ru.heroBenefit,'Цифровые решения, которые упрощают работу.');
});

test('All six cases offer translated facts without hiding their demos or QR codes',()=>{
 assert.equal(html.split('class="case-proof"').length-1,6);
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
 assert.equal((html.match(/src="assets\/schwaketenbad-official\.svg"/g)||[]).length,2);
 assert.match(html, /id="planProject"[\s\S]*?schwaketenbad-official\.svg[\s\S]*?id="salonProject"/);
 assert.ok(read('sw.js').includes('assets/schwaketenbad-official.svg'));
 for(const key of ['schwak','therme']){const card=html.split('id="'+key+'Project"')[1].split('</article>')[0];assert.match(card,/data-t="poolIllustration">Symbolbild/);assert.match(card,/pool-project-preview/);}
 assert.ok(!html.includes('data-t="planIndependent"'));
 assert.ok(html.includes("Mit Beispieldaten."));
 assert.ok(!html.includes("Live-Demo</span>"));
 assert.ok(html.includes('class="phone plan-phone"'));
});

test('Price estimates remain inside the two independent facility apps',()=>{
 assert.doesNotMatch(html,/id="directions"|id="adults"/);assert.deepEqual([...html.matchAll(/<dialog id="([^"]+)"/g)].map(m=>m[1]),["dr-intake"]);
 for(const route of ['schwaketenbad','bodensee-therme']){assert.match(read(route+'/index.html'),/pools\/engine\.js/);assert.ok(html.includes('/'+route+'/?view=app'));}
 assert.ok(!fs.existsSync(path.join(__dirname,'../dist/fares.js')));
});


test('Schwaketenbad gradient keeps the original sign paths and both logos preserve the official contours',()=>{
 const logo=read('assets/schwaketenbad-gradient.svg');
 const original=read('assets/schwaketenbad-official.svg');
 assert.deepEqual(logo.match(/<path[^>]+>/g),original.match(/<path[^>]+>/g));
 assert.match(logo,/<linearGradient[^>]+>/);
 assert.match(logo,/#007bc2/);
 assert.ok(!css.includes('url(pinyon-signature.woff)'));
});

test('Two pool cards have distinct imagery, correctly identified as illustration',()=>{
 const images=['pools/schwimmbad.webp','pools/therme.webp'];for(const image of images){assert.ok(html.includes(image));assert.ok(read('sw.js').includes(image));}
 assert.match(css,/\.pool-project-preview\{/);assert.equal((html.match(/data-t="poolIllustration">Symbolbild/g)||[]).length,2);
});


test('The restrained hero lockup shares a horizontal row at every viewport',()=>{
 assert.match(css,/#profil \.composition\.hero-composition\{[\s\S]*?grid-template-columns:minmax\(0,1fr\) minmax\(0,1\.15fr\) minmax\(0,1fr\)/);
 assert.match(css,/html #profil \.intro\.hero-brand #name\{margin:0;font-size:clamp\(2\.4rem,13\.8vw,13rem\)/);
 assert.match(css,/html #profil \.intro\.hero-brand #name\{font-size:clamp\(3\.2rem,15\.9vw,6\.1rem\)/);
 assert.match(css,/#profil \.intro\.hero-brand\{grid-area:1 \/ 1;justify-self:start/);
 assert.match(css,/#profil \.hero-purpose\{display:block;grid-area:1 \/ 2;[^}]*background:none[^}]*box-shadow:none/);
 assert.match(css,/#profil #name \.dr-letters\{text-shadow:/);
 assert.match(css,/min-width:761px\)\{#profil \.dr-statement\{justify-self:center/);
 assert.match(css,/#profil \.dr-statement\{grid-area:1 \/ 3;justify-self:end[^}]*text-align:right/);
 assert.match(css,/max-width:760px[\s\S]*?grid-template-columns:minmax\(0,\.92fr\) minmax\(0,1\.15fr\) minmax\(0,\.92fr\)/);
 assert.match(html,/class="dr-statement__underline"[^>]*aria-hidden="true"[\s\S]*?fill="#b3694c"/);
 assert.match(html,/<span class="dr-statement__you">you<\/span>/);
 assert.match(css,/\.dr-statement__intro\{font:italic 650[^}]*Georgia[^}]*color:#eee5df/);
 assert.doesNotMatch(css,/#profil \.dr-statement\{[^}]*transform:rotate/);
 assert.doesNotMatch(css,/\.dr-statement__intro\{[^}]*transform:rotate/);
 assert.match(css,/\.dr-statement__underline\{[^}]*transform:rotate\(-9deg\)/);
 assert.match(css,/\.dr-statement__you\{[^}]*font:italic 700[^}]*Georgia[^}]*rotate\(-4\.5deg\)/);
 assert.match(css,/\.dr-statement__you\{background:linear-gradient\(150deg,[^}]*background-clip:text;color:transparent/);
 assert.match(css,/\.dr-statement__you\{font-size:clamp\(2\.25rem,10vw,3\.8rem\)/);
});

test('Six cards have no QR/share/copy dialogs and preserve a common visual control radius',()=>{
 assert.doesNotMatch(html,/class="inlineqr"|data-share|id="qrmodal"|id="compareDialog"|id="demo"/);
 assert.match(css,/--project-control-radius/);
 assert.equal((html.match(/class="btn outline project-app"/g)||[]).length,6);
});

test('The six project cards expose the same actions without replacing their live previews',()=>{
 const cards=[...html.matchAll(/<article id="(?:schwak|therme|plan|salon|fresh|dance)Project"[\s\S]*?<\/article>/g)];
 assert.equal(cards.length,6);
 for (const [card] of cards) {
  const block=card.match(/<div class="actions">([\s\S]*?)<\/div>/)?.[1];
  assert.deepEqual([...block.matchAll(/<(?:a|button) class="([^"]+)"/g)].map(m=>m[1]),['btn primary project-open','btn outline project-app']);
  assert.ok(block.includes('data-t="compareWeb"')&&block.includes('data-t="compareApp"')&&card.includes('data-t="caseTitle"'));
 }
 assert.match(cards[0][0],/pool-project-preview[\s\S]*?schwaketenbad\/\?view=app/);
 assert.match(cards[1][0],/pool-project-preview[\s\S]*?bodensee-therme\/\?view=app/);
 assert.match(cards[2][0],/<div class="phone plan-phone"><a class="device-link" href="belegungsplan\/\?view=app" data-plan-link="app"/);
 assert.match(cards[3][0],/<div class="salon-handset salon-app-link"><a class="device-link"[^>]+\/app\//);
});

test('Every demo card follows the same title, visual, actions, and case order',()=>{
 for (const id of ['schwakProject','thermeProject','planProject','salonProject','freshProject','danceProject']) {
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

test('Only six projects ship; the old public gallery URL forwards to them',()=>{
 const target=path.join(__dirname,'../dist');
 const names=fs.readdirSync(target,{withFileTypes:true}).filter(x=>x.isDirectory()&&!['.openai','client','server','drizzle'].includes(x.name)).map(x=>x.name).sort();
 assert.deepEqual(names,['assets','belegungsplan','bodensee-therme','dance4you','freshbites','pools','projekte','schwaketenbad','the-salon']);
 assert.deepEqual(fs.readdirSync(path.join(target,'projekte')),['index.html']);
 assert.deepEqual([...html.matchAll(/<article[^>]*data-project="([^"]+)"/g)].map(m=>m[1]),['schwak','therme','plan','salon','fresh','dance']);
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
 for(const root of ['belegungsplan','the-salon','the-salon/app','freshbites','freshbites/app','dance4you','dance4you/app'])assert.match(read(root+'/index.html'),/project-admin\.js\?v=23/);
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
  'belegungsplan':'plan','the-salon':'salon','the-salon/app':'salon-app',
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

test('All six primary demo links request website mode, even from the D | R home-screen icon',()=>{
 const links=[...read('index.html').matchAll(/class="btn primary project-open"[^>]*href="([^"]+)"/g)].map(r=>r[1]);
 assert.equal(links.length,6);
 assert.ok(links.every(link=>new URL(link,'https://example.test/').searchParams.get('view')==='web'));
 const admin=read('assets/project-admin.js');
 assert.match(admin,/projectView==='app'\|\|view==='app'\|\|\(view!=='web'&&installed\)/);
 assert.match(read('portfolio.js'),/localizedProjectPaths/);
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
 for(const dir of ['belegungsplan','the-salon','the-salon/app','freshbites','freshbites/app','dance4you','dance4you/app'])assert.match(read(dir+'/index.html'),/return-swipe\.js\?v=5/);
});

test('Preview and every case allow accessible pinch zoom and preserve focus navigation',()=>{
 for(const page of ['index.html','pilot.html','projekte/index.html',...['belegungsplan','the-salon','the-salon/app','freshbites','freshbites/app','dance4you','dance4you/app'].map(d=>d+'/index.html')]){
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
 for(const key of ['Plan','Salon','Fresh','Dance']){
  assert.ok(html.includes('id="open'+key+'" aria-labelledby="open'+key+' title'+key+'"'));
  assert.ok(html.includes('id="title'+key+'"'));
 }
 for(const key of ['schwak','therme']){assert.ok(html.includes('id="open-'+key+'" aria-labelledby="open-'+key+' title-'+key+'"'));assert.ok(html.includes('id="title-'+key+'"'));}
});

test('Client-facing gallery explains the product and preserves the six live cases',()=>{
 assert.match(html,/id="name"[\s\S]*?class="hero-purpose" data-t="heroPurpose"[\s\S]*?class="dr-statement"/);
 for(const l of ['de','en','ru']){
  assert.ok(locales[l].heroPurpose);
  for(const key of ['schwakLead','thermeLead','bpLead','salonLead','freshLead','danceLead'])assert.ok(locales[l][key]);
 }
 assert.match(html,/og:image[^>]*share-v175\.jpg/);
 assert.ok(read('assets/share-v175.jpg').length>1000);
});

test('Direct web and app navigation covers all six cases, without submitting personal data',()=>{
 const cards=[...html.matchAll(/<article id="(schwak|therme|plan|salon|fresh|dance)Project"([\s\S]*?)<\/article>/g)];
 assert.deepEqual(cards.map(x=>x[1]),['schwak','therme','plan','salon','fresh','dance']);
 for(const [_,key,card] of cards){
  const block=card.match(/<div class="actions">([\s\S]*?)<\/div>/)[1];
  const links=[...block.matchAll(/href="([^"]+)"/g)].map(m=>new URL(m[1],'https://demo.test/'));
  assert.deepEqual(links.map(l=>l.searchParams.get('view')),['web','app'],key);
  for(const link of links)assert.ok(fs.existsSync(path.join(__dirname,'../dist',link.pathname,'index.html')),link.href);
  assert.doesNotMatch(block,/<form|<input|<button|mailto:/);
 }
 assert.match(js,/#projekt article\[data-project\] a\[href\]/);
 assert.doesNotMatch(html,/Projekt planen|launchType|compareDialog/);assert.deepEqual([...html.matchAll(/<dialog id="([^"]+)"/g)].map(m=>m[1]),["dr-intake"]);assert.doesNotMatch(html,/<form[^>]+action=/);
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
test('Living card motion only affects the six gallery cards and respects motion preferences',()=>{
 assert.match(js,/all\('#projekt > article\[data-project\]'\)/);
 assert.match(js,/inView\.unobserve\(target\)/);
 assert.match(js,/e.pointerType!=='mouse'/);
 assert.match(css,/@media screen and \(prefers-reduced-motion:no-preference\) and \(forced-colors:none\)\{\s*#projekt>article\[data-project\]/);
 assert.match(css,/dr-glass-arrive/);assert.match(css,/dr-device-float/);assert.match(css,/dr-glass-light/);
 assert.match(css,/case-arrived:focus-within/);
});

test('Remaining preview phones has a static decorative wallpaper and no pause control',()=>{
 assert.equal((html.match(/class="live-wallpaper" aria-hidden="true"/g)||[]).length,6);
 for(const name of ['plan','salon','fresh','dance'])assert.match(css,new RegExp('#'+name+'Project \\.live-wallpaper'));
 assert.match(css,/\.live-wallpaper\{[^}]*pointer-events:none;z-index:-1/);
 assert.doesNotMatch(css,/animation[^}]*infinite|dr-wall-drift|dr-wall-light|dr-wall-stage/);
 assert.doesNotMatch(js,/wallpaperToggle|syncWallpaperControl|wallpapersPaused/);
 assert.doesNotMatch(html,/id="wallpaperToggle"/);
});

test('Gallery has one laptop, two tablets and a salon phone trio',()=>{
 assert.equal((html.match(/class="wide-device laptop-device/g)||[]).length,1);
 assert.equal((html.match(/class="wide-device tablet-device/g)||[]).length,2);
 assert.equal((html.match(/class="live-wallpaper" aria-hidden="true"/g)||[]).length,6);
 const angles=[...css.matchAll(/#(schwak|therme|plan|salon|fresh|dance)Project [^\n]*\{transform:translateZ\((?:24|34|36|27|32)px\) rotateY\(([-\d]+)deg\) rotateZ\(([-\d]+)deg\)/g)];
 assert.ok(angles.length>=4);
 assert.ok(new Set(angles.map(m=>m[2]+','+m[3])).size>=4);
 assert.match(html,/class="wide-device laptop-device plan-wide" href="belegungsplan\/\?view=web"/);
 for(const [name,route] of [['fresh','freshbites'],['dance','dance4you']])assert.match(html,new RegExp(name+'-wide"><a class="device-link" href="/'+route+'/\\?view=web"'));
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

test('Device stages retain stable height and static wallpapers',()=>{
 assert.match(css,/height:var\(--project-visual-height\);min-height:0;max-height:var\(--project-visual-height\)/);
 assert.match(css,/\.show>\.project-copy>\.actions\{margin-top:auto/);
 assert.doesNotMatch(js,/wallpaper-visible|screensInView/);
 assert.match(html,/planner-desktop-preview\.webp/);
 assert.ok(fs.statSync(path.join(__dirname,'../dist/assets/planner-desktop-preview.webp')).size<fs.statSync(path.join(__dirname,'../dist/assets/planner-desktop-preview.jpg')).size);
});

test('The gallery hierarchy is concise and mobile service cards retain the unified expandable detail',()=>{
 const top=html.split('<section id="profil"')[1].split('</section>')[0];
 assert.match(top,/id="name"[\s\S]*?<p class="hero-purpose" data-t="heroPurpose">Websites &amp; Mobile Apps<\/p>[\s\S]*?class="dr-statement"/);
 assert.doesNotMatch(top,/galleryPrompt|heroBenefit|Privat(?:e)?[- ]Testversion/);
 assert.equal((html.match(/data-t="heroPurpose"/g)||[]).length,1);
 assert.doesNotMatch(css,/\.hero-purpose::before\{/);
 assert.match(css,/dr-tech-copy>div\{[^}]*border-radius/);
 assert.match(css,/footer\.site-footer\.dr-footer-shell:has\(#install\[hidden\]\)\{display:none\}/);
});
test('Every case retains its header return without any duplicate footer badge',()=>{
 for(const page of ['belegungsplan','the-salon','the-salon/app','freshbites','freshbites/app','dance4you','dance4you/app']){
  const markup=read(page+'/index.html');assert.match(markup,/data-case-row/);assert.match(markup,/return-swipe\.js\?v=5/);
  assert.doesNotMatch(markup,/class="dr-return-mark"|class="dr dr-return-mark"|<footer class="dr-return"/,page);
 }
 for(const page of ['schwaketenbad','bodensee-therme']){const markup=read(page+'/index.html');assert.equal((markup.match(/class="return"/g)||[]).length,1);assert.doesNotMatch(markup,/footer class="dr-return"/);}
 assert.match(read('pools/engine.js'),/exit.href=.*Project/);
});

test('Hero offer stays visible and responsive under every theme without deprecated width cap',()=>{
 assert.doesNotMatch(css,/\.hero-purpose\{display:none|\.hero-purpose\{max-width:min\(26ch,55vw\)/);
 assert.match(css,/#profil \.hero-purpose\{display:block;grid-area:1 \/ 2;[^}]*max-inline-size:100%/);
});

test('DR mobile principal mark gains depth, pool previews use matching portrait handset rails and direct links',()=>{
 assert.match(css,/font-size:clamp\(3\.2rem,15\.9vw,6\.1rem\)/);
 assert.match(css,/#profil #name \.dr-letters\{text-shadow:1px 1px 0 #111e30/);
 assert.match(css,/\.pool-phone\{[^}]*aspect-ratio:1\/2\.06/);
 for(const [id,logo,route] of [['schwak','schwaketenbad-official.svg','schwaketenbad'],['therme','bodensee-therme-official.svg','bodensee-therme']]){
  const card=html.split('id="'+id+'Project"')[1].split('</article>')[0];
  assert.match(card,/class="pool-phone"><div class="pool-phone-screen">/);assert.match(card,new RegExp('assets/'+logo.replace('.','\\.')));
  assert.ok(card.includes('/'+route+'/?view=web'));assert.ok(card.includes('/'+route+'/?view=app'));assert.ok(read('sw.js').includes(logo));
  assert.match(card,/data-t="poolIllustration">Symbolbild/);
 }
});

test('DR primary serif shadow is navy only; distinct copper signature and global background stay unchanged',()=>{
 const relief=Array.from(css.matchAll(/#profil #name \.dr-letters(?: i)?\{([^}]*)\}/g),m=>m[1]).join(' ');
 assert.match(relief,/#111e30/);assert.doesNotMatch(relief,/#(?:b87954|8e5137|89543c|fff0d6|f8e6d4)/);
 assert.match(css,/\.dr-statement__you\{[^}]*#9a533a/);
 assert.match(css,/font-family:Georgia,'Times New Roman',serif/);
 assert.match(css,/font-size:clamp\(2\.4rem,13\.8vw,13rem\)/);
});

test('hero signature has equal contrasting letter cells around a centered axis',()=>{assert.match(css,/#profil #name \.dr-letters\{display:inline-grid;grid-template-columns:1fr auto 1fr;align-items:center;column-gap:\.15em/);assert.match(css,/hero-letter:first-child\{justify-self:end\}/);assert.match(css,/hero-letter:last-child\{justify-self:start\}/)});

test('scrolled root mast has its unchanged 44px controls and one eased non-intercepting feather',()=>{assert.match(css,/#bar\{--bar:44px\}/);assert.match(css,/#bar\.scrolled:not\(\.open\)\{--bar-feather:34px\}/);assert.match(css,/#bar\.scrolled:not\(\.open\)::before\{\s*--bar-fade:linear-gradient\(to bottom,#000 calc\(100% - var\(--bar-feather\)\),#000d calc\(100% - 25px\),#0008 calc\(100% - 17px\),#0003 calc\(100% - 8px\),transparent 100%\);\s*pointer-events:none;backdrop-filter:none/)});


test('DR current six services and six process steps describe demonstrated value in all locales without native-store or unverified production claims',()=>{for(const lang of ['de','en','ru']){const l=locales[lang];assert.equal(l.w.length,6);for(const row of l.w){assert.equal(row.length,3);assert.ok(row.every(Boolean));}assert.equal([...Array(6).keys()].filter(i=>l['serviceTitle'+i]&&l['serviceBody'+i]).length,6);assert.match(l.serviceTitle1,/PWA/);assert.match(l.serviceBody3,/CSV/);assert.match(l.dr185Body5,/WCAG 2.2 AA/);assert.doesNotMatch(l.serviceBody1,/native Projektstruktur|native project structure|нативная структура/);}assert.match(locales.de.serviceBody2,/Preisrechner.*Kalender.*Belegungspläne/);assert.match(locales.de.serviceBody1,/Mobile Web-Apps.*Hoch-\/Querformat/);assert.match(locales.de.serviceBody3,/Kunden, Aufträge, Status, CSV/);assert.match(locales.de.w[5][2],/Veröffentlichung erst nach Hosting- und Sicherheitsprüfung; Betreuung nach Vereinbarung/);assert.match(html,/data-t="serviceTitle1">Mobile Web-Apps &amp; PWA/);assert.match(html,/data-t="how">Arbeitsweise – vom Konzept zur Übergabe/);assert.match(html,/portfolio.js\?v=classic-1/);});


test('all six public root cards add one local quiet-zone QR without changing the existing web/app actions or exposing owner Workflow',()=>{for(const key of ['schwak','therme','plan','salon','fresh','dance']){const card=html.split('id="'+key+'Project"')[1].split('</article>')[0];assert.equal((card.match(/class="case-qr"/g)||[]).length,1);assert.match(card,new RegExp('assets/qr/'+key+'\\.svg'));const svg=read('assets/qr/'+key+'.svg');assert.match(svg,/viewBox="0 0 49 49"/);assert.match(svg,/shape-rendering="crispEdges"/);assert.match(svg,/fill="#fff"/);for(const [,x,y,n] of svg.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)){assert.ok(+x>=4&&+y>=4&&+x+(+n)<=45&&+y<45);}}for(const l of Object.values(locales))assert.ok(l.qrOpen);assert.doesNotMatch(html,/assets\/qr\/workflow|flowdesk-demo/);assert.match(css,/\.case-qr img\{display:block;width:98px;height:98px/);});

test('v66 social metadata reflects six public cases and stable origin; owner Workflow source is opt-in only',()=>{assert.match(html,/og:description[^>]+Sechs interaktive Projekt-Demos/);assert.doesNotMatch(html,/dr-v188-studio|flowdeskPreview|flowdesk-demo/);assert.match(html,/dr-flowdesk-mobile-preview\.courageousbowl3\.chatgpt\.site/);assert.match(locales.de.bpMeta,/Sechs/);assert.match(locales.en.bpMeta,/Six/);assert.match(locales.ru.bpMeta,/Шесть/);for(const l of Object.values(locales)){assert.ok(l.flowText&&l.flowOpen)}assert.match(locales.en.flowText,/German/);assert.match(locales.ru.flowText,/немецком/);assert.ok(!fs.existsSync(path.join(__dirname,'../dist/flowdesk-demo')));});
