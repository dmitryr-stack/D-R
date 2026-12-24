const test = require('node:test');
const assert = require('node:assert/strict');
const load = () => import('../scripts/openrouter-dev.mjs');
const reply = (data,status=200) => new Response(JSON.stringify(data),{status});
test('single request uses only free router, fixed synthetic prompt, timeout, no fallback',async()=>{
  const { askFreeModel, ENDPOINT, DEFAULT_PROMPT } = await load(); let count=0;
  const r=await askFreeModel({key:'sk-or-test',fetcher:async(url,options)=>{
    count++;assert.equal(url,ENDPOINT);assert.equal(options.headers.Authorization,'Bearer sk-or-test');
    assert.equal(options.redirect,'error');assert.ok(options.signal);
    const body=JSON.parse(options.body);assert.equal(body.model,'openrouter/free');assert.equal(body.models,undefined);
    assert.deepEqual(body.messages,[{role:'user',content:DEFAULT_PROMPT}]);assert.equal(body.max_tokens,512);
    return reply({model:'model:free',choices:[{message:{content:'OK'},finish_reason:'stop'}],usage:{prompt_tokens:7,completion_tokens:1,total_tokens:8,cost:0}});
  }});
  assert.equal(count,1);assert.equal(r.ok,true);assert.equal(r.costUSD,0);assert.equal(r.totalTokens,8);
});
test('missing key, empty prompt, oversized prompt never call API',async()=>{
  const {askFreeModel}=await load();const fetcher=()=>assert.fail('network called');
  await assert.rejects(askFreeModel({key:'bad',fetcher}),/OPENROUTER_API_KEY/);
  for(const prompt of ['', 'a'.repeat(8001)])await assert.rejects(askFreeModel({key:'sk-or-test',prompt,fetcher}),/Prompt/);
});
test('empty answer retains diagnostic data without false success',async()=>{
  const {askFreeModel}=await load();
  const r=await askFreeModel({key:'sk-or-test',fetcher:async()=>reply({model:'reasoner:free',choices:[{message:{content:null},finish_reason:'length'}],usage:{total_tokens:512,completion_tokens_details:{reasoning_tokens:500},cost:0}})});
  assert.equal(r.ok,false);assert.equal(r.finishReason,'length');assert.equal(r.reasoningTokens,500);
});
for (const status of [401,402,403,429,500])test('error '+status+' has no secret or retry',async()=>{
  const {askFreeModel}=await load();let calls=0;
  await assert.rejects(askFreeModel({key:'sk-or-test',fetcher:async()=>{calls++;return reply({error:{message:'Bearer sk-or-test'}},status)}}),e=>e.message.includes(String(status))&&!e.message.includes('sk-or-test'));
  assert.equal(calls,1);
});
test('network failure is sanitized',async()=>{
  const {askFreeModel}=await load();
  await assert.rejects(askFreeModel({key:'sk-or-test',fetcher:async()=>{throw new Error('sk-or-test')}}),e=>!e.message.includes('sk-or-test'));
});
test('explicit stdin-compatible prompt remains isolated from project files',async()=>{
  const {askFreeModel}=await load();
  const r=await askFreeModel({key:'sk-or-test',prompt:'Synthetic question',fetcher:async(_,opts)=>{
    assert.deepEqual(JSON.parse(opts.body).messages,[{role:'user',content:'Synthetic question'}]);return reply({choices:[{message:{content:'OK'}}]});
  }});assert.equal(r.ok,true);assert.equal(r.costUSD,null);
});
