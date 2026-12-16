import 'dotenv/config';
import pg from 'pg';
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is missing. Copy .env.example to .env and configure PostgreSQL.');
export const pool = new pg.Pool({connectionString:process.env.DATABASE_URL});
export const query = (sql, params=[]) => pool.query(sql, params);
