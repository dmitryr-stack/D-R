'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const r=require('../engineering-team/TOOL-REGISTRY.json');
test('engineering tool registry distinguishes execution, method and pending authority',()=>{
 assert.equal(r.policy.paidOverage,false);assert.equal(r.policy.sharePrivateSessions,false);assert.equal(r.policy.autoInstallExternalTools,false);assert.equal(r.policy.publishRequiresOwnerApproval,true);
 const modes=new Set(['active','active-local-pilot','applied','evaluated','available-reference','not-connected']);
 assert.equal(new Set(r.tools.map(x=>x.name)).size,r.tools.length);
 for(const tool of r.tools){assert.ok(modes.has(tool.mode),tool.name);assert.ok(tool.flow);if(tool.mode==='active'||tool.mode==='active-local-pilot')assert.ok(tool.evidence,tool.name);}
 for(const key of ['Sleepytoken','NVIDIA NOCA','ELEA / separate external project'])assert.equal(r.tools.find(x=>x.name===key).mode,'not-connected');
});
