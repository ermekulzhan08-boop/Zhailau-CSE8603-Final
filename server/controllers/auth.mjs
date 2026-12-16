import {randomBytes,randomUUID} from 'node:crypto';
import bcrypt from 'bcrypt';
import {query} from '../db/pool.mjs';
import {clean,safeText,fail,hashToken,userView} from '../middleware/http.mjs';
async function session(u){const token=randomBytes(32).toString('hex');await query('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval \'7 days\')',[hashToken(token),u.id]);return {token,user:userView(u)};}
const validPassword=p=>typeof p==='string'&&p.length>=8&&Buffer.byteLength(p,'utf8')<=72;
export async function register(req,res){const b=req.body||{},email=clean(b.email,254).toLowerCase(),name=safeText(b.name,40);if(!name||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||!validPassword(b.password))throw fail(400,'Введите имя, корректный e-mail и пароль от 8 символов (не более 72 байт).');const digest=await bcrypt.hash(b.password,12);const {rows:[u]}=await query('INSERT INTO users(id,name,email,password_hash) VALUES($1,$2,$3,$4) RETURNING id,name,email',[randomUUID(),name,email,digest]);res.status(201).json(await session(u));}
export async function login(req,res){const b=req.body||{};if(!validPassword(b.password))throw fail(401,'Неверный логин или пароль.');const {rows:[u]}=await query('SELECT id,name,email,password_hash FROM users WHERE email=$1',[clean(b.email,254).toLowerCase()]);if(!u||!await bcrypt.compare(b.password,u.password_hash))throw fail(401,'Неверный логин или пароль.');res.json(await session(u));}
export function me(req,res){res.json(userView(req.user));}
export async function logout(req,res){await query('DELETE FROM sessions WHERE token_hash=$1',[req.tokenHash]);res.json({ok:true});}
