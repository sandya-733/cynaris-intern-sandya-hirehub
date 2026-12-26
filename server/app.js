import express from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import multer from 'multer'
import sanitizeHtml from 'sanitize-html'
import { mkdirSync } from 'node:fs'
import { unlink } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { existsSync } from 'node:fs'

const statuses = ['New', 'Shortlisted', 'Rejected']
const text = v => typeof v === 'string' && v.trim() !== ''
const id = v => /^[1-9]\d{0,8}$/.test(v)
const wrap = fn => (req, res, next) => fn(req, res, next).catch(next)
const fail = (res, code, error) => res.status(code).json({ error })

export function createApp(db, secret, staticDir) {
  mkdirSync('uploads', { recursive: true })
  const upload = multer({
    dest: 'uploads', limits: { fileSize: 2 * 1024 * 1024 },
    fileFilter: (req, f, cb) => cb(null, f.mimetype === 'application/pdf')
  })
  const auth = role => (req, res, next) => {
    try { req.user = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), secret) }
    catch { return fail(res, 401, 'Log in first') }
    if (role && req.user.role !== role) return fail(res, 403, `Only a ${role} can do this`)
    next()
  }
  const app = express()
  app.use(express.json())
  app.get('/api/health', (req, res) => res.json({ ok: true }))

  app.post('/api/auth/register', wrap(async (req, res) => {
    const { name, email, password, role } = req.body
    if (![name, email, password].every(text) || password.length < 8 || !['employer', 'seeker'].includes(role))
      return fail(res, 400, 'name, email, password (8+ characters) and role are required')
    const { rows } = await db.query(
      'INSERT INTO users (name,email,password_hash,role) VALUES ($1,$2,$3,$4) RETURNING id,name,email,role',
      [name, email.toLowerCase(), await bcrypt.hash(password, 10), role])
    res.status(201).json(rows[0])
  }))

  app.post('/api/auth/login', wrap(async (req, res) => {
    const { email, password } = req.body
    if (!text(email) || !text(password)) return fail(res, 400, 'email and password are required')
    const { rows: [u] } = await db.query('SELECT * FROM users WHERE email=$1', [email.toLowerCase()])
    if (!u || !(await bcrypt.compare(password, u.password_hash))) return fail(res, 401, 'Wrong email or password')
    res.json({ token: jwt.sign({ id: u.id, role: u.role }, secret, { expiresIn: '1d' }) })
  }))

  app.get('/api/jobs', wrap(async (req, res) => {
    const page = id(req.query.page) ? Number(req.query.page) : 1
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : ''
    const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`
    const where = "WHERE ($1 = '' OR title ILIKE $2 OR company ILIKE $2 OR location ILIKE $2)"
    const { rows } = await db.query(`SELECT * FROM jobs ${where} ORDER BY id DESC LIMIT 5 OFFSET $3`, [q, like, (page - 1) * 5])
    const count = await db.query(`SELECT COUNT(*) FROM jobs ${where}`, [q, like])
    res.json({ jobs: rows, page, pages: Math.max(1, Math.ceil(Number(count.rows[0].count) / 5)) })
  }))

  app.get('/api/my/jobs', auth('employer'), wrap(async (req, res) => {
    const { rows } = await db.query('SELECT * FROM jobs WHERE employer_id=$1 ORDER BY id DESC', [req.user.id])
    res.json(rows)
  }))

  app.get('/api/me', auth(), wrap(async (req, res) => {
    const { rows } = await db.query('SELECT id,name,email,role FROM users WHERE id=$1', [req.user.id])
    rows.length ? res.json(rows[0]) : fail(res, 404, 'User not found')
  }))

  app.patch('/api/me', auth(), wrap(async (req, res) => {
    if (!text(req.body.name)) return fail(res, 400, 'name is required')
    const { rows } = await db.query('UPDATE users SET name=$1 WHERE id=$2 RETURNING id,name,email,role', [req.body.name.trim(), req.user.id])
    rows.length ? res.json(rows[0]) : fail(res, 404, 'User not found')
  }))

  app.get('/api/jobs/:id', wrap(async (req, res) => {
    if (!id(req.params.id)) return fail(res, 404, 'Job not found')
    const { rows: [job] } = await db.query('SELECT * FROM jobs WHERE id=$1', [req.params.id])
    job ? res.json(job) : fail(res, 404, 'Job not found')
  }))

  app.post('/api/jobs', auth('employer'), wrap(async (req, res) => {
    const { title, company, location, description } = req.body
    if (![title, company, location, description].every(text))
      return fail(res, 400, 'title, company, location and description are required')
    const { rows } = await db.query(
      'INSERT INTO jobs (employer_id,title,company,location,description) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [req.user.id, title, company, location, sanitizeHtml(description)])
    res.status(201).json(rows[0])
  }))

  app.put('/api/jobs/:id', auth('employer'), wrap(async (req, res) => {
    const { title, company, location, description } = req.body
    if (!id(req.params.id) || ![title, company, location, description].every(text))
      return fail(res, 400, 'title, company, location and description are required')
    const { rows } = await db.query(
      'UPDATE jobs SET title=$1,company=$2,location=$3,description=$4 WHERE id=$5 AND employer_id=$6 RETURNING *',
      [title, company, location, sanitizeHtml(description), req.params.id, req.user.id])
    rows.length ? res.json(rows[0]) : fail(res, 404, 'Job not found')
  }))

  app.delete('/api/jobs/:id', auth('employer'), wrap(async (req, res) => {
    if (!id(req.params.id)) return fail(res, 404, 'Job not found')
    const { rows } = await db.query(
      `WITH d AS (DELETE FROM applications WHERE job_id=$1 AND EXISTS (SELECT 1 FROM jobs WHERE id=$1 AND employer_id=$2))
       DELETE FROM jobs WHERE id=$1 AND employer_id=$2 RETURNING id`, [req.params.id, req.user.id])
    rows.length ? res.status(204).end() : fail(res, 404, 'Job not found')
  }))

  app.post('/api/jobs/:id/apply', auth('seeker'), upload.single('resume'), wrap(async (req, res) => {
    if (!req.file) return fail(res, 400, 'Attach a PDF as "resume"')
    try {
      if (!id(req.params.id)) throw Object.assign(new Error(), { code: '23503' })
      const { rows } = await db.query(
        'INSERT INTO applications (job_id,seeker_id,resume_path) VALUES ($1,$2,$3) RETURNING id,job_id,status',
        [req.params.id, req.user.id, req.file.path])
      res.status(201).json(rows[0])
    } catch (e) {
      await unlink(req.file.path)
      throw e
    }
  }))

  app.get('/api/jobs/:id/applications', auth('employer'), wrap(async (req, res) => {
    const { status } = req.query
    if (!id(req.params.id)) return fail(res, 404, 'Job not found')
    if (status && !statuses.includes(status)) return fail(res, 400, 'Unknown status')
    const job = await db.query('SELECT 1 FROM jobs WHERE id=$1 AND employer_id=$2', [req.params.id, req.user.id])
    if (!job.rows.length) return fail(res, 404, 'Job not found')
    const { rows } = await db.query(
      `SELECT a.id, u.name, u.email, a.status, a.resume_path FROM applications a
       JOIN users u ON u.id=a.seeker_id WHERE a.job_id=$1 AND ($2::text IS NULL OR a.status=$2) ORDER BY a.id`,
      [req.params.id, status || null])
    res.json(rows)
  }))

  app.get('/api/applications/:id/resume', auth('employer'), wrap(async (req, res) => {
    if (!id(req.params.id)) return fail(res, 404, 'Application not found')
    const { rows } = await db.query(
      'SELECT a.resume_path FROM applications a JOIN jobs j ON j.id=a.job_id WHERE a.id=$1 AND j.employer_id=$2',
      [req.params.id, req.user.id])
    if (!rows.length) return fail(res, 404, 'Application not found')
    res.type('application/pdf').sendFile(resolve(rows[0].resume_path), e => e && !res.headersSent && fail(res, 404, 'Resume file not found'))
  }))

  app.get('/api/my/applications', auth('seeker'), wrap(async (req, res) => {
    const { rows } = await db.query(
      `SELECT a.id, a.status, a.created_at, j.id AS job_id, j.title AS job_title, j.company FROM applications a
       JOIN jobs j ON j.id=a.job_id WHERE a.seeker_id=$1 ORDER BY a.id DESC`, [req.user.id])
    res.json(rows)
  }))

  app.get('/api/applications', auth('employer'), wrap(async (req, res) => {
    const { status } = req.query
    if (status && !statuses.includes(status)) return fail(res, 400, 'Unknown status')
    const { rows } = await db.query(
      `SELECT a.id, a.status, j.id AS job_id, j.title AS job_title, u.name, u.email FROM applications a
       JOIN jobs j ON j.id=a.job_id JOIN users u ON u.id=a.seeker_id
       WHERE j.employer_id=$1 AND ($2::text IS NULL OR a.status=$2) ORDER BY j.id DESC, a.id`,
      [req.user.id, status || null])
    res.json(rows)
  }))

  app.patch('/api/applications/:id', auth('employer'), wrap(async (req, res) => {
    if (!id(req.params.id) || !statuses.includes(req.body.status)) return fail(res, 400, 'Valid id and status are required')
    const { rows } = await db.query(
      `UPDATE applications a SET status=$1 FROM jobs j WHERE a.id=$2 AND j.id=a.job_id AND j.employer_id=$3
       RETURNING a.id, a.status`, [req.body.status, req.params.id, req.user.id])
    rows.length ? res.json(rows[0]) : fail(res, 404, 'Application not found')
  }))

  app.use('/api', (req, res) => fail(res, 404, 'Not found'))
  if (staticDir && existsSync(staticDir)) {
    app.use(express.static(staticDir))
    app.get('*', (req, res) => res.sendFile(join(staticDir, 'index.html')))
  }

  app.use((err, req, res, next) => {
    if (err.code === '23505') return fail(res, 409, 'Already exists')
    if (err.code === '23503') return fail(res, 404, 'Job not found')
    if (err instanceof multer.MulterError || err.status === 400) return fail(res, 400, 'Invalid request')
    console.error(err)
    fail(res, 500, 'Server error')
  })
  return app
}
