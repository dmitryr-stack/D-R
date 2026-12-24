const {readFileSync}=require('node:fs');
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const s=readFileSync(require('node:path').join(__dirname,'../dist/baederguide/rocket.js'),'utf8');
function fixture(keepInputOpen){
 const timers=new Map();let seq=0,questions=[],open=true,requests=[],utterance;
 const mic={setAttribute(){},innerHTML:'',ariaLabel:''},voiceStatus={};
 const speechSynthesis={cancel(){},speak(u){utterance=u},getVoices(){return []}};
 const bridge={mic,voiceStatus,box:{get open(){return open}},loc:()=>'ru-RU',tr:s=>s.split('|')[1],setMode(){},input:{value:'draft',blur(){}},voiceChoice:null,voice:false,sound:{setAttribute(){}},svg:k=>k,speech:class{start(){requests.push(this);this.onstart()}abort(){this.onend()}},RocketIntent:{best:a=>a[0].transcript},submitQuestion:q=>{questions.push(q);bridge.say(q)},window:{speechSynthesis},speechSynthesis,SpeechSynthesisUtterance:class {},chooseSoftVoice:()=>undefined,clearTimeout:i=>timers.delete(i),setTimeout:(fn,delay)=>{timers.set(++seq,{fn,delay});return seq}};
 const code='let recognizer;const keepInputOpen='+keepInputOpen+';'+s.slice(s.indexOf('const say=text=>'),s.indexOf('const icons='))+s.slice(s.indexOf('let conversation=false'),s.indexOf('function maps('))+'\n globalThis.say=say;globalThis.endConversation=endConversation;';
 vm.runInNewContext(code,bridge);
 const advance=delay=>{[...timers].filter(([,v])=>v.delay===delay).forEach(([i,v])=>{if(timers.delete(i))v.fn()})};
 const speak=(request,...transcripts)=>{
  const results=transcripts.map(transcript=>Object.assign([{transcript}],{isFinal:true}));
  request.onresult({results});advance(620);
 };
 return {advance,speak,mic,voiceStatus,requests,questions,bridge,get utt(){return utterance},close(){open=false;bridge.endConversation()}};
}
test('desktop: pauses while speaking, resumes, stops on denial and close',()=>{
 const fx=fixture(false),{advance,speak,mic,voiceStatus,requests,questions,bridge}=fx;
 mic.onclick(); assert.equal(requests.length,1); assert.equal(mic.innerHTML,'stop');
 speak(requests[0],'Куда завтра с двумя детьми?');assert.equal(questions.length,1);
 advance(380);assert.equal(requests.length,1,'no listening while answer plays');
 fx.utt.onend();advance(380);assert.equal(requests.length,2);
 speak(requests[1],'А сколько за всех?');assert.equal(questions.length,2);
 assert.equal(bridge.input.value,'draft');
 mic.onclick();fx.utt.onend();advance(380);assert.equal(requests.length,2);assert.equal(mic.innerHTML,'mic');
 mic.onclick(); requests[2].onerror({error:'not-allowed'}); advance(380);
 assert.equal(requests.length,3); assert.match(voiceStatus.textContent,/Микрофон не разрешён/);
 mic.onclick();speak(requests[3],'Сколько стоит?');fx.close();
 fx.utt.onend();advance(380);assert.equal(requests.length,4,'no restart after chat close');
});

test('iPhone: three consecutive questions stay on one permission and one listener',()=>{
 const fx=fixture(true),{advance,speak,mic,voiceStatus,requests,questions}=fx;
 mic.onclick(); assert.equal(requests.length,1);const r=requests[0];
 speak(r,'Куда завтра с детьми?');
 advance(90000); // No site-imposed inactivity shutdown.
 speak(r,'Куда завтра с детьми?','А сколько за всех?');
 speak(r,'Куда завтра с детьми?','А сколько за всех?','И до скольки?');
 assert.deepEqual(questions,['Куда завтра с детьми?','А сколько за всех?','И до скольки?']);
 assert.equal(requests.length,1);assert.equal(fx.utt,undefined,'never plays audio over capture on iOS');
 assert.match(voiceStatus.textContent,/Слушаю/);
 r.onend(); assert.match(voiceStatus.textContent,/Восстанавливаю/);
 advance(500); assert.equal(requests.length,2);
 speak(requests[1],'А где сауна?');assert.equal(questions.length,4);
 fx.close();advance(500);assert.equal(requests.length,2);assert.equal(mic.innerHTML,'mic');
});
test('desktop: reconnects even when the browser drops the end-of-speech callback',()=>{
 const fx=fixture(false),{advance,speak,mic,requests}=fx;
 mic.onclick();speak(requests[0],'Куда завтра?');
 advance(7000);advance(380);assert.equal(requests.length,2);
});
