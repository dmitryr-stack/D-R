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

test('Late GPS success after a task switch cannot open maps, and explicit retry still works',()=>{
 directions.reset();let callback,requests=0,navigations=0,hidden=false;
 const handlers={},bus={hidden:true},car={hidden:true,querySelectorAll:()=>[]},message={textContent:''},fallback={hidden:true};
 const button={dataset:{travel:'car'},setAttribute(k,v){this[k]=v}};
 const root={isConnected:true,closest:()=>hidden?{}:null,querySelector:q=>({'#travel-bus':bus,'#travel-car':car,'[data-location-status]':message,'[data-travel-fallback]':fallback})[q],querySelectorAll:()=>[button],addEventListener:(k,fn)=>handlers[k]=fn,dispatchEvent:event=>handlers[event.type]?.(event)};
 const geo={getCurrentPosition:fn=>{callback=fn;requests++}};
 directions.mount(root,{t:de=>de,v:{address:'Sample'},mountBus(){},geo,navigate(){navigations++}});
 const click=()=>handlers.click({target:{closest:q=>q==='[data-travel]'?button:null}});
 const success=()=>callback({coords:{latitude:47.66,longitude:9.17}});
 click();click();assert.equal(requests,1);hidden=true;assert.equal(directions.cancelPending(root),true);success();assert.equal(navigations,0);assert.equal(car.hidden,true);
 hidden=false;click();assert.equal(requests,2);success();assert.equal(navigations,1);
 directions.reset();click();hidden=true;success();assert.equal(navigations,1);assert.equal(fallback.hidden,false);assert.match(message.textContent,/Karten-App/);directions.reset();
});
