const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {DatabaseSync}=require('node:sqlite');
test('D1 migration order, tracked repeat and upgrade preserve config and history',()=>{
 const dir=path.join(__dirname,'../drizzle'),names=fs.readdirSync(dir).filter(n=>n.endsWith('.sql')).sort();
 assert.deepEqual(names.map(n=>n.slice(0,4)),['0000','0001','0002','0003','0004','0005','0006']);
 assert.equal(new Set(names.map(n=>n.split('_')[0])).size,names.length);
 const db=new DatabaseSync(':memory:');
 // Simulate the documented D1 migration ledger, which applies only unapplied files.
 db.exec('CREATE TABLE d1_migrations(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT UNIQUE,applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)');
 const apply=list=>{for(const n of list){
  if(db.prepare('SELECT 1 FROM d1_migrations WHERE name=?').get(n))continue;
  db.exec('BEGIN');try{db.exec(fs.readFileSync(path.join(dir,n),'utf8'));db.prepare('INSERT INTO d1_migrations(name) VALUES(?)').run(n);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
 }};
 apply(names.slice(0,3));
 db.prepare('INSERT INTO pilot_project_config(project,revision,data,updated_at) VALUES(?,?,?,?)').run('salon',1,'{"price":10}','sample');
 apply(names.slice(0,6));
 const insert=db.prepare('INSERT INTO flowdesk_order VALUES(?,?,?,?,?,?,?,?)');
 const owner='v2:'+'f'.repeat(64),legacy=['new','active','done','cancelled'];
 for(let i=0;i<legacy.length;i++)insert.run(owner,crypto.randomUUID(),'Title '+i,'Demo',i*100,legacy[i],i+1,'2026-01-01');
 const snapshot=db.prepare('SELECT * FROM flowdesk_order ORDER BY id').all();
 apply(names);apply(names);
 assert.deepEqual(db.prepare('SELECT * FROM flowdesk_order ORDER BY id').all(),snapshot);
 db.prepare("UPDATE flowdesk_order SET status='waiting' WHERE status='active'").run();
 assert.equal(db.prepare("SELECT COUNT(*) AS n FROM flowdesk_order WHERE status='waiting'").get().n,1);
 assert.throws(()=>db.prepare("UPDATE flowdesk_order SET status='unknown' WHERE status='waiting'").run());
 assert.throws(()=>db.prepare('INSERT INTO flowdesk_order VALUES(?,?,?,?,?,?,?,?)').run(...Object.values(snapshot[0])));

 assert.deepEqual(db.prepare('SELECT name FROM d1_migrations ORDER BY id').all().map(r=>r.name),names);
 assert.equal(db.prepare('SELECT revision FROM pilot_project_config WHERE project=?').get('salon').revision,1);
 assert.equal(db.prepare('SELECT count(*) AS n FROM pilot_project_history WHERE project=?').get('salon').n,2);
 assert.ok(db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='pilot_admin_login_attempt'").get());
 db.close();
});

test('Generated Wrangler configuration points to all seven source migrations',()=>{
 const configPath=path.join(__dirname,'../dist/server/wrangler.json');
 const config=JSON.parse(fs.readFileSync(configPath,'utf8'));
 const dir=path.resolve(path.dirname(configPath),config.d1_databases[0].migrations_dir);
 assert.equal(dir,path.join(__dirname,'../dist/drizzle'));
 const files=fs.readdirSync(dir).filter(n=>n.endsWith('.sql')).sort();assert.equal(files.length,7);
 for(const name of files)assert.deepEqual(fs.readFileSync(path.join(dir,name)),fs.readFileSync(path.join(__dirname,'../drizzle',name)));
 assert.equal(fs.existsSync(path.join(__dirname,'../dist/client/drizzle')),false);
});
