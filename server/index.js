import pg from 'pg'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createApp } from './app.js'

const { DATABASE_URL, JWT_SECRET, PORT = 4000 } = process.env
if (!DATABASE_URL || !JWT_SECRET) throw new Error('Set DATABASE_URL and JWT_SECRET in server/.env')
const db = new pg.Pool({ connectionString: DATABASE_URL })
await db.query(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))
createApp(db, JWT_SECRET, fileURLToPath(new URL('../client/dist', import.meta.url))).listen(PORT, () => console.log(`API on port ${PORT}`))
