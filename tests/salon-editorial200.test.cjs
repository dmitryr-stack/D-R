'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=f=>fs.readFileSync(__dirname+'/../dist/the-salon/'+f,'utf8');
test('Salon leads with its existing editorial photograph, then one direct estimator CTA',()=>{
 const html=read('app/index.html'),home=html.split('<section id="start"')[1].split('<section id="leistungen"')[0];
 assert.ok(home.indexOf('class="task-editorial"')<home.indexOf('class="salon-consult"'));
 assert.equal((home.match(/data-salon-go="leistungen"/g)||[]).length,1);
 assert.ok(html.indexOf('pilot.css?v=')<html.indexOf('editorial.css?v='));
 const css=read('media/editorial.css');
 assert.match(css,/#start>\.case-immersive-actions\{display:none!important\}/);
 assert.match(css,/--salon-ink:#211d19/);
 assert.match(css,/#salon-estimator input\[type=range\][^}]*accent-color:var\(--salon-ink\)/);
});
