// Local preview only. In-memory sample database, synthetic identity, never deploy this server.
import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {readFile,readdir,stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,extname,sep} from 'node:path';
import {spawnSync} from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url));
const built=spawnSync(process.execPath,['scripts/build-admin.mjs'],{cwd:root,stdio:'inherit'});
if(built.status!==0)process.exit(built.status||1);
const {default:worker}=await import('../dist/server/index.js');
const db=new DatabaseSync(':memory:');
for(const f of (await readdir(resolve(root,'drizzle'))).filter(x=>x.endsWith('.sql')).sort())db.exec(await readFile(resolve(root,'drizzle',f),'utf8'));
const base=resolve(root,'dist/client');
const type={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff':'font/woff','.woff2':'font/woff2','.ico':'image/x-icon'};
const env={DR_ADMIN_AUTH_MODE:'sites-ingress',DR_PILOT_OWNER_EMAIL:'preview@example.test',DR_ADMIN_LIVE_SECRET:process.env.DR_ADMIN_LIVE_SECRET||crypto.randomUUID().replaceAll('-',''),DB:{prepare:q=>({bind:(...args)=>({first:async()=>db.prepare(q).get(...args)??null,run:async()=>db.prepare(q).run(...args),all:async()=>({results:db.prepare(q).all(...args)})})})},ASSETS:{async fetch(req){
 const url=new URL(req.url);
 let file=resolve(base,'.'+decodeURIComponent(url.pathname));
 if(file!==base&&!file.startsWith(base+sep))return new Response('Not found',{status:404});
 try{if((await stat(file)).isDirectory())file=resolve(file,'index.html');
 return new Response(await readFile(file),{headers:{'Content-Type':type[extname(file)]||'application/octet-stream','Cache-Control':'no-store'}});}
 catch{return new Response('Not found',{status:404});}
}}};
const port=Number(process.env.PORT||3000);
createServer(async(req,res)=>{
 try{
  const forwardedHost=req.headers['x-forwarded-host']||req.headers.host||('localhost:'+port);
  const forwardedProto=req.headers['x-forwarded-proto']||'http';
  const origin=forwardedProto+'://'+forwardedHost;
  const headers=new Headers();
  for(const [k,v] of Object.entries(req.headers))if(v!==undefined&&!k.startsWith('oai-authenticated-'))headers.set(k,Array.isArray(v)?v.join(', '):v);
  headers.set('oai-authenticated-user-id','local-preview-owner');headers.set('oai-authenticated-user-email','preview@example.test');
  const chunks=[];for await(const chunk of req){chunks.push(chunk);if(chunks.reduce((a,b)=>a+b.length,0)>32768){res.writeHead(413);res.end();return;}}
  const out=await worker.fetch(new Request(origin+req.url,{method:req.method,headers,...(req.method==='POST'?{body:Buffer.concat(chunks)}:{})}),{...env,DR_SITE_ORIGIN:origin});
  res.writeHead(out.status,Object.fromEntries(out.headers));res.end(Buffer.from(await out.arrayBuffer()));
 }catch(e){console.error(e.message);res.writeHead(500);res.end('Preview error');}
}).listen(port,'127.0.0.1',()=>console.log('Local QA preview on http://127.0.0.1:'+port));
