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
test('RC210 Salon keeps the calculator primary, service and team details available on demand',()=>{
 const html=read('app/index.html');
 assert.ok(html.indexOf('id="salon-estimator"')<html.indexOf('class="salon-service-list"'));
 assert.match(html,/<details class="salon-service-list"><summary>Leistungen<\/summary>/);
 assert.match(html,/<details class="pane salon-team" aria-labelledby="team-title"><summary id="team-title">Unser Team<\/summary>/);
 assert.equal((html.match(/<article class="pane service"/g)||[]).length,3);
 assert.match(html,/id="salon-prices-title"/);
});
