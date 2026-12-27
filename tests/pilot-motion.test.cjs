'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('15 motion adaptations are bounded, case-local, offline and reduced-motion opt-in',()=>{
 const css=read('styles/pilot-motion.css'),docs=read('docs/pilot-motion-v191.md');
 const patterns=['fade-slide','ripple-rings','state-tween','shadow-elevation','light-sweep','scale','active-indicator-glide','color-encoding-transition','border-reveal','accordion-expand','modal-lift','scale-pop','toast-stack','stagger','toggle-slide'];
 assert.equal(patterns.length,15);
 for(const name of patterns)assert.ok(docs.includes('| '+name+' |'),name);
 assert.match(css,/prefers-reduced-motion:no-preference/);
 assert.match(css,/forced-colors:none/);
 assert.doesNotMatch(css,/@import|url\(|\binfinite\b|scroll-behavior\s*:/);
 const js=read('dist/assets/dr-case-immersive.js');assert.match(js,/prefers-reduced-motion:no-preference/);assert.match(js,/active\?\.cancel\(\)/);assert.doesNotMatch(js,/fetch\(|XMLHttpRequest|sendBeacon/);
 for(const [dir,token] of [['schwaketenbad','dr-aqua-fade-slide 220ms'],['bodensee-therme','dr-therme-sweep 260ms'],['belegungsplan','--dr-active-index'],['the-salon','dr-salon-expand 180ms'],['freshbites','transform-origin:left center'],['dance4you','dr-dance-stagger 180ms']]){
  const css=read('dist/'+dir+'/'+(dir==='schwaketenbad'?'app.css':'pilot.css'));assert.ok(css.includes(token),dir);
 }
 assert.doesNotMatch(read('dist/index.html'),/dr-case-immersive\.js|pilot-motion/);
});
