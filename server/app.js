import express from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import multer from 'multer'
import sanitizeHtml from 'sanitize-html'
import { mkdirSync } from 'node:fs'
import { unlink } from 'node:fs/promises'

const statuses = ['New', 'Shortlisted', 'Rejected']
const text = v => typeof v === 'string' && v.trim() !== ''
const id = v => /^[1-9]\d{0,8}$/.test(v)
const wrap = fn => (req, res, next) => fn(req, res, next).catch(next)
const fail = (res, code, error) => res.status(code).json({ error })

export function createApp(db, secret) {
  mkdirSync('uploads', { recursive: true })
  const upload = multer({
    dest: 'uploads', limits: { fileSize: 2 * 1024 * 1024 },
    fileFilter: (req, f, cb) => cb(null, f.mimetype === 'application/pdf')
  })
  const auth = role => (req, res, next) => {
    try { req.user = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), secret) }
    catch { return fail(res, 401, 'Log in first') }
    if (req.user.role !== role) return fail(res, 403, `Only a ${role} can do this`)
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
    const { rows } = await db.query('SELECT * FROM jobs ORDER BY id DESC LIMIT 5 OFFSET $1', [(page - 1) * 5])
    const count = await db.query('SELECT COUNT(*) FROM jobs')
    res.json({ jobs: rows, page, pages: Math.max(1, Math.ceil(Number(count.rows[0].count) / 5)) })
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

  app.use((err, req, res, next) => {
    if (err.code === '23505') return fail(res, 409, 'Already exists')
    if (err.code === '23503') return fail(res, 404, 'Job not found')
    if (err instanceof multer.MulterError || err.status === 400) return fail(res, 400, 'Invalid request')
    console.error(err)
    fail(res, 500, 'Server error')
  })
  return app
}
