import {createHash} from 'node:crypto';
import {query} from '../db/pool.mjs';
export const fail=(status,message)=>Object.assign(new Error(message),{status});
export const wrap=fn=>(req,res,next)=>Promise.resolve().then(()=>fn(req,res,next)).catch(next);
export const clean=(v,max=500)=>typeof v==='string'?v.trim().slice(0,max):'';
export function safeText(s,max){const t=clean(s,max);if(/https?:\/\/|\b\S+@\S+\.\S+|(?:\+?\d[\s().-]*){7,}/i.test(t))throw fail(400,'Не публикуйте ссылки, телефоны или электронную почту.');return t;}
export const hashToken=token=>createHash('sha256').update(token).digest('hex');
export const userView=u=>({id:u.id,name:u.name,email:u.email});
export const requireAuth=wrap(async(req,res,next)=>{
 const token=/^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization||'')?.[1];
 if(!token)throw fail(401,'Войдите в аккаунт.');
 req.tokenHash=hashToken(token);
 const {rows:[u]}=await query('SELECT u.id,u.name,u.email FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>now()',[req.tokenHash]);
 if(!u)throw fail(401,'Войдите в аккаунт.');req.user=u;next();
});
export const uuid=(id)=>{if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id||''))throw fail(400,'Некорректный идентификатор.');return id;};
export function limit(max,ms=60000){const limits=new Map();return (req,res,next)=>{const now=Date.now();if(limits.size>10000)for(const [k,v] of limits)if(v.until<now)limits.delete(k);const key=req.user?.id||req.ip;let v=limits.get(key);if(!v||v.until<now){v={count:0,until:now+ms};limits.set(key,v);}if(++v.count>max)return next(fail(429,'Слишком много запросов. Попробуйте позже.'));next();};}
export function errorHandler(err,req,res,next){if(res.headersSent)return next(err);const status=err.code==='23505'?409:err.code==='23514'||err.code==='22P02'?400:err.status||500;if(status>=500)console.error(err.message);res.status(status).json({error:status===409?'Запись уже существует.':status===500?'Ошибка сервера.':err.type==='entity.parse.failed'?'Некорректный JSON.':err.type==='entity.too.large'?'Файл слишком большой.':status===400&&err.code?'Некорректные данные.':err.message});}
