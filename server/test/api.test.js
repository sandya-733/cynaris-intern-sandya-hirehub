// Unit tests: the database is faked, so PostgreSQL is not needed.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import { createApp } from '../app.js'

const db = { query: async (sql, p) => sql.startsWith('SELECT COUNT') ? { rows: [{ count: '1' }] }
  : sql.startsWith('INSERT INTO jobs') ? { rows: [{ id: 1, title: p[1], description: p[4] }] }
  : { rows: [{ id: 1 }] } }
const app = createApp(db, 'test')
const token = role => 'Bearer ' + jwt.sign({ id: 1, role }, 'test')
const job = { title: 'Dev', company: 'A', location: 'Remote', description: '<b>Hi</b><script>x()</script>' }

test('GET /api/jobs returns a page of jobs', async () => {
  const res = await request(app).get('/api/jobs').expect(200)
  assert.equal(res.body.pages, 1)
  assert.equal(res.body.jobs.length, 1)
})
test('POST /api/jobs needs an employer', async () => {
  await request(app).post('/api/jobs').send(job).expect(401)
  await request(app).post('/api/jobs').set('Authorization', token('seeker')).send(job).expect(403)
})
test('POST /api/jobs saves a cleaned description', async () => {
  const res = await request(app).post('/api/jobs').set('Authorization', token('employer')).send(job).expect(201)
  assert.equal(res.body.description, '<b>Hi</b>')
})
