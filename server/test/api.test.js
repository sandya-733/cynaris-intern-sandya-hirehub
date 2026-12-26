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

test('GET /api/applications rejects an unknown status', async () => {
  await request(app).get('/api/applications?status=Maybe').set('Authorization', token('employer')).expect(400)
  await request(app).get('/api/applications').set('Authorization', token('seeker')).expect(403)
})
test('PATCH /api/applications/:id changes a status', async () => {
  const res = await request(app).patch('/api/applications/1').set('Authorization', token('employer')).send({ status: 'Shortlisted' }).expect(200)
  assert.equal(res.body.id, 1)
  await request(app).patch('/api/applications/1').set('Authorization', token('employer')).send({ status: 'Hired' }).expect(400)
})

test('GET /api/my/applications is only for seekers', async () => {
  await request(app).get('/api/my/applications').set('Authorization', token('seeker')).expect(200)
  await request(app).get('/api/my/applications').set('Authorization', token('employer')).expect(403)
})

test('GET /api/me needs a login and returns the user', async () => {
  await request(app).get('/api/me').expect(401)
  await request(app).get('/api/me').set('Authorization', token('seeker')).expect(200)
})
test('DELETE /api/jobs/:id is only for employers', async () => {
  await request(app).delete('/api/jobs/1').set('Authorization', token('seeker')).expect(403)
  await request(app).delete('/api/jobs/1').set('Authorization', token('employer')).expect(204)
})
