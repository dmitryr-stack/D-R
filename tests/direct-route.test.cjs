const test=require('node:test');
const assert=require('node:assert/strict');
const directions=require('../dist/baederguide/directions.js');
test('A direct car route uses a map app suited to the device',()=>{
 assert.equal(directions.providerFor({userAgent:'iPhone'}),'apple');
 assert.equal(directions.providerFor({platform:'MacIntel',maxTouchPoints:5}),'apple');
 assert.equal(directions.providerFor({platform:'MacIntel',maxTouchPoints:0}),'google');
 assert.equal(directions.providerFor({userAgent:'Android'}),'google');
 const route=new URL(directions.mapURL('google','Schwaketenstraße 35','47.66000,9.17000'));
 assert.equal(route.searchParams.get('origin'),'47.66000,9.17000');
 const html=directions.render(de=>de,()=>'',{name:'Schwaketenbad'},'<span>Bus</span>');
 assert.doesNotMatch(html,/Autoroute|Mein Standort|travel-path/);
 assert.match(html,/data-travel-fallback hidden/);
});
