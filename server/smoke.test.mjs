import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {spawn} from 'node:child_process';
import {query,pool} from './db/pool.mjs';
const port=18877,base=`http://127.0.0.1:${port}/api`;
const call=async(path,method='GET',body,token)=>{const r=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},body:body===undefined?undefined:JSON.stringify(body)});return {status:r.status,data:r.status===204?undefined:await r.json()};};
test('PostgreSQL: auth, CRUD, ownership, favorites, validation and moderation',async()=>{
 const server=spawn(process.execPath,['server/index.mjs'],{env:{...process.env,PORT:String(port),HOST:'127.0.0.1',OPENAI_API_KEY:'',OPENAI_MODEL:''},stdio:['ignore','pipe','pipe']});
 const emails=[`test-${randomUUID()}@example.test`,`test-${randomUUID()}@example.test`];const password='example-test-password';
 try{
 await new Promise((resolve,reject)=>{let stderr='';const t=setTimeout(()=>reject(Error('Server startup timeout: '+stderr)),15000);server.stderr.on('data',d=>stderr+=d);server.stdout.on('data',d=>{if(String(d).includes('Zhailau API ready')){clearTimeout(t);resolve();}});server.once('exit',code=>{clearTimeout(t);reject(Error('Server exited '+code+': '+stderr));});server.once('error',e=>{clearTimeout(t);reject(e);});});
 assert.equal((await call('/health')).data.database,'postgresql');assert.equal((await call('/posts')).status,401);assert.equal((await call('/missing')).status,404);
 const a=await call('/auth/register','POST',{name:'Demo One',email:emails[0],password});assert.equal(a.status,201);assert.equal(a.data.user.password_hash,undefined);const ta=a.data.token;
 assert.equal((await call('/auth/register','POST',{name:'Demo One',email:emails[0],password})).status,409);
 const b=await call('/auth/register','POST',{name:'Demo Two',email:emails[1],password});assert.equal(b.status,201);const tb=b.data.token;
 assert.equal((await call('/auth/login','POST',{email:emails[0],password:'wrong password'})).status,401);assert.equal((await call('/auth/login','POST',{email:emails[0],password})).status,200);assert.equal((await call('/auth/me','GET',undefined,ta)).data.name,'Demo One');
 assert.equal((await call('/posts','POST',{text:''},ta)).status,400);
 const place='test-'+randomUUID();const created=await call('/posts','POST',{text:'Test park',placeId:place,placeName:'Test Park'},ta);assert.equal(created.status,201);const id=created.data.id,path='/posts/'+id;
 assert.equal((await call('/posts?place='+place,'GET',undefined,tb)).data[0].text,'Test park');
 assert.equal((await call(path,'PATCH',{text:'Updated test'},tb)).status,403);assert.equal((await call(path,'PATCH',{text:'Updated test'},ta)).status,200);
 assert.equal((await query('SELECT text FROM posts WHERE id=$1',[id])).rows[0].text,'Updated test');
 assert.equal((await call(path+'/like','POST',undefined,tb)).status,200);assert.equal((await call(path+'/comment','POST',{text:'Nice view'},tb)).status,201);
 const listed=(await call('/posts?place='+place,'GET',undefined,ta)).data[0];assert.equal(listed.likes,1);assert.equal(listed.comments.length,1);
 assert.equal((await call(path+'/report','POST',{commentId:listed.comments[0].id},ta)).status,200);assert.equal((await call('/posts?place='+place,'GET',undefined,ta)).data[0].comments.length,0);
 assert.equal((await call(path,'DELETE',undefined,tb)).status,403);assert.equal((await call(path,'DELETE',undefined,ta)).status,204);assert.equal((await call(path,'DELETE',undefined,ta)).status,404);
 const fav={id:place,name:'Test Park',latitude:43.2,longitude:76.9};assert.equal((await call('/saved/favorites/'+place,'PUT',fav,ta)).status,200);assert.equal((await call('/saved','GET',undefined,ta)).data.favorites[0].id,place);assert.equal((await call('/saved','GET',undefined,tb)).data.favorites.length,0);assert.equal((await call('/saved/favorites/'+place,'DELETE',undefined,ta)).status,204);
 const plan={id:'test-plan',request:'park',budget:10000,total:3000,duration:90,stops:[]};assert.equal((await call('/saved/plans/test-plan','PUT',plan,ta)).status,200);assert.equal((await call('/saved','GET',undefined,ta)).data.plans[0].id,plan.id);assert.equal((await call('/saved/plans/test-plan','DELETE',undefined,ta)).status,204);
 const {rows:[u]}=await query('SELECT password_hash FROM users WHERE email=$1',[emails[0]]);assert.match(u.password_hash,/^\$2[aby]\$/);assert.notEqual(u.password_hash,password);
 assert.equal((await call('/auth/logout','POST',undefined,ta)).status,200);assert.equal((await call('/auth/me','GET',undefined,ta)).status,401);
 }finally{server.kill();try{await query('DELETE FROM users WHERE email=ANY($1::text[])',[emails]);}finally{await pool.end();}}
});
