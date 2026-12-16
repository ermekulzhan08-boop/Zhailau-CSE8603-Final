import {readFile} from 'node:fs/promises';
import {pool,query} from './pool.mjs';
import bcrypt from 'bcrypt';
import {randomBytes} from 'node:crypto';
try {
 await query(await readFile(new URL('./schema.sql',import.meta.url),'utf8'));
 const hash=await bcrypt.hash(randomBytes(32).toString('hex'),12);
 await query('INSERT INTO users(id,name,email,password_hash) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING',['10000000-0000-4000-8000-000000000001','Demo Guide','guide@example.test',hash]);
 await query(await readFile(new URL('./seed.sql',import.meta.url),'utf8'));
 console.log('PostgreSQL schema and seed ready. Register your own test account to log in.');
} finally {await pool.end();}
