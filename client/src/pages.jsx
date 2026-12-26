import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, auth, downloadResume } from './api.js'

const Hero = ({ title, text }) => <div className="hero"><h1>{title}</h1>{text && <p>{text}</p>}</div>
const Msg = ({ error, children }) => children ? <p role={error ? 'alert' : 'status'} className={error ? 'error' : 'note'}>{children}</p> : null

function useLoad(path, deps) {
  const [state, setState] = useState({ data: null, error: '', loading: true })
  useEffect(() => {
    let live = true
    setState(s => ({ ...s, loading: true, error: '' }))
    api(path).then(data => live && setState({ data, error: '', loading: false }))
      .catch(e => live && setState({ data: null, error: e.message, loading: false }))
    return () => { live = false }
  }, deps)
  return [state, setState]
}

export function Jobs() {
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [input, setInput] = useState('')
  const [{ data, error, loading }] = useLoad(`/jobs?page=${page}&q=${encodeURIComponent(q)}`, [page, q])
  return (
    <>
      <Hero title="Your next job starts here" text="Find a role, read the details and apply with your resume." />
      <h2>Open jobs</h2>
      <form className="search" onSubmit={e => { e.preventDefault(); setPage(1); setQ(input.trim()) }}>
        <input value={input} onChange={e => setInput(e.target.value)} placeholder="Search by title, company or location" aria-label="Search jobs" />
        <button className="primary">Search</button>
      </form>
      {loading && <p>Loading jobs...</p>}
      <Msg error>{error}</Msg>
      {data && data.jobs.length === 0 && <p>{q ? `No jobs match "${q}".` : 'No jobs have been posted yet.'}</p>}
      {data && (
        <>
          <ul className="cards grid">
            {data.jobs.map(j => (
              <li key={j.id} className="card">
                <div className="avatar" aria-hidden="true">{j.company[0]}</div>
                <Link to={`/jobs/${j.id}`} className="title">{j.title}</Link>
                <p>{j.company}</p>
                <span className="tag">{j.location}</span>
              </li>
            ))}
          </ul>
          <div className="pager">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            Page {data.page} of {data.pages}
            <button disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </>
      )}
    </>
  )
}

export function JobDetail({ role }) {
  const { id } = useParams()
  const [{ data: job, error, loading }] = useLoad(`/jobs/${id}`, [id])
  const [file, setFile] = useState(null)
  const [result, setResult] = useState({})
  async function apply() {
    const form = new FormData()
    form.append('resume', file)
    try { await api(`/jobs/${id}/apply`, { method: 'POST', form }); setResult({ ok: 'Application sent.' }) }
    catch (e) { setResult({ error: e.message }) }
  }
  if (loading) return <p>Loading...</p>
  if (error) return <><Msg error>{error}</Msg><Link to="/">Back to jobs</Link></>
  return (
    <div className="detail">
      <div className="hero wide"><h1>{job.title}</h1><p>{job.company}, {job.location}</p></div>
      <div className="panel">
        <h2>Description</h2>
        <div dangerouslySetInnerHTML={{ __html: job.description }} />
      </div>
      <div className="panel side">
        <h2>Apply</h2>
        {role === 'seeker' ? (
          <>
            <label>Resume (PDF, max 2 MB)<input type="file" accept="application/pdf" onChange={e => { setFile(e.target.files[0]); setResult({}) }} /></label>
            <button className="primary" disabled={!file} onClick={apply}>Send application</button>
            <Msg>{result.ok}</Msg><Msg error>{result.error}</Msg>
          </>
        ) : <p>{role === 'employer' ? 'Employers cannot apply.' : <><Link to="/login">Log in</Link> as a job seeker to apply.</>}</p>}
      </div>
    </div>
  )
}

function Editor({ editorRef }) {
  const tool = (cmd, label) => <button type="button" onMouseDown={e => { e.preventDefault(); document.execCommand(cmd) }}>{label}</button>
  return (
    <>
      <div className="toolbar">{tool('bold', 'Bold')}{tool('italic', 'Italic')}{tool('insertUnorderedList', 'List')}</div>
      <div className="editor" contentEditable ref={editorRef} role="textbox" aria-label="Description" />
    </>
  )
}

export function PostJob({ role }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const editor = useRef(null)
  const [job, setJob] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { if (id) api(`/jobs/${id}`).then(setJob).catch(e => setError(e.message)) }, [id])
  useEffect(() => { if (job && editor.current) editor.current.innerHTML = job.description }, [job])
  if (role !== 'employer') return <><Hero title="Post a job" /><p>Log in as an employer to post jobs.</p></>
  async function submit(e) {
    e.preventDefault()
    const f = new FormData(e.target)
    const body = { title: f.get('title'), company: f.get('company'), location: f.get('location'), description: editor.current.innerHTML }
    try {
      const saved = await api(id ? `/jobs/${id}` : '/jobs', { method: id ? 'PUT' : 'POST', body })
      navigate(`/jobs/${saved.id}`)
    } catch (err) { setError(err.message) }
  }
  return (
    <>
      <Hero title={id ? 'Edit job' : 'Post a job'} />
      <form className="panel narrow" key={job ? job.id : 'new'} onSubmit={submit}>
        <label>Job title<input name="title" defaultValue={job?.title} required /></label>
        <label>Company<input name="company" defaultValue={job?.company} required /></label>
        <label>Location<input name="location" defaultValue={job?.location} required /></label>
        <Editor editorRef={editor} />
        <Msg error>{error}</Msg>
        <button className="primary">{id ? 'Save changes' : 'Post job'}</button>
      </form>
    </>
  )
}

export function MyJobs({ role }) {
  const [{ data, error, loading }, setState] = useLoad('/my/jobs', [])
  const [confirmId, setConfirmId] = useState(null)
  const [msg, setMsg] = useState('')
  if (role !== 'employer') return <><Hero title="My jobs" /><p>Log in as an employer to see your jobs.</p></>
  async function remove(jobId) {
    try {
      await api(`/jobs/${jobId}`, { method: 'DELETE' })
      setState(s => ({ ...s, data: s.data.filter(j => j.id !== jobId) }))
      setConfirmId(null); setMsg('')
    } catch (e) { setMsg(e.message) }
  }
  return (
    <>
      <Hero title="My jobs" text="Jobs you have posted." />
      {loading && <p>Loading...</p>}
      <Msg error>{error || msg}</Msg>
      {data && data.length === 0 && <p>You have not posted any jobs yet. <Link to="/employer/post">Post a job</Link></p>}
      {data && (
        <ul className="cards">
          {data.map(j => (
            <li key={j.id} className="card">
              <span className="grow"><Link to={`/jobs/${j.id}`} className="title">{j.title}</Link><br /><small>{j.company}, {j.location}</small></span>
              <Link to={`/employer/jobs/${j.id}/edit`}>Edit</Link>
              {confirmId === j.id
                ? <><button onClick={() => remove(j.id)}>Yes, delete</button><button onClick={() => setConfirmId(null)}>Cancel</button></>
                : <button onClick={() => setConfirmId(j.id)}>Delete</button>}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

export function Profile({ role }) {
  const [{ data, error, loading }, setState] = useLoad('/me', [])
  const [msg, setMsg] = useState({})
  if (!role) return <><Hero title="My profile" /><p><Link to="/login">Log in</Link> to see your profile.</p></>
  async function save(e) {
    e.preventDefault()
    try {
      const user = await api('/me', { method: 'PATCH', body: { name: new FormData(e.target).get('name') } })
      setState(s => ({ ...s, data: user })); setMsg({ ok: 'Saved.' })
    } catch (err) { setMsg({ error: err.message }) }
  }
  return (
    <>
      <Hero title="My profile" />
      {loading && <p>Loading...</p>}
      <Msg error>{error}</Msg>
      {data && (
        <form className="panel narrow" key={data.name} onSubmit={save}>
          <label>Name<input name="name" defaultValue={data.name} required /></label>
          <label>Email<input value={data.email} disabled readOnly /></label>
          <label>Role<input value={data.role === 'employer' ? 'Employer' : 'Job seeker'} disabled readOnly /></label>
          <Msg>{msg.ok}</Msg><Msg error>{msg.error}</Msg>
          <button className="primary">Save</button>
        </form>
      )}
    </>
  )
}

export function Login({ onLogin }) {
  const navigate = useNavigate()
  const [mode, setMode] = useState('login')
  const [error, setError] = useState('')
  async function submit(e) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.target))
    try {
      if (mode === 'register') await api('/auth/register', { method: 'POST', body: f })
      const { token } = await api('/auth/login', { method: 'POST', body: { email: f.email, password: f.password } })
      auth.save(token); onLogin(auth.role()); navigate('/')
    } catch (err) { setError(err.message) }
  }
  return (
    <>
      <Hero title={mode === 'login' ? 'Log in' : 'Create an account'} />
      <form className="panel narrow" onSubmit={submit}>
        {mode === 'register' && <label>Name<input name="name" required /></label>}
        <label>Email<input name="email" type="email" required /></label>
        <label>Password<input name="password" type="password" minLength="8" required /></label>
        {mode === 'register' && <label>I am a<select name="role"><option value="seeker">Job seeker</option><option value="employer">Employer</option></select></label>}
        <Msg error>{error}</Msg>
        <button className="primary">{mode === 'login' ? 'Log in' : 'Register'}</button>
        <p><button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}>
          {mode === 'login' ? 'New here? Register' : 'Have an account? Log in'}</button></p>
      </form>
    </>
  )
}

export function Applications({ role }) {
  const [status, setStatus] = useState('All')
  const [{ data, error, loading }, setState] = useLoad(`/applications${status === 'All' ? '' : `?status=${status}`}`, [status])
  const [msg, setMsg] = useState('')
  if (role !== 'employer') return <><Hero title="Applications" /><p>Log in as an employer to see applications.</p></>
  async function change(a, next) {
    try {
      await api(`/applications/${a.id}`, { method: 'PATCH', body: { status: next } })
      setState(s => ({ ...s, data: s.data.map(x => x.id === a.id ? { ...x, status: next } : x).filter(x => status === 'All' || x.status === status) }))
      setMsg('')
    } catch (e) { setMsg(e.message) }
  }
  const groups = data ? [...new Set(data.map(a => a.job_id))] : []
  return (
    <>
      <Hero title="Applications" text="Applications for your jobs." />
      <label>Status
        <select value={status} onChange={e => setStatus(e.target.value)}>
          {['All', 'New', 'Shortlisted', 'Rejected'].map(s => <option key={s}>{s}</option>)}
        </select>
      </label>
      {loading && <p>Loading...</p>}
      <Msg error>{error || msg}</Msg>
      {data && data.length === 0 && <p>No applications {status === 'All' ? 'yet' : `with status ${status}`}.</p>}
      {groups.map(jobId => {
        const rows = data.filter(a => a.job_id === jobId)
        return (
          <section key={jobId}>
            <h2>{rows[0].job_title}</h2>
            <ul className="cards">
              {rows.map(a => (
                <li key={a.id} className="card">
                  <span className="grow">{a.name}<br /><small>{a.email}</small></span>
                  <span className={`tag ${a.status}`}>{a.status}</span>
                  <button onClick={() => downloadResume(a.id).catch(e => setMsg(e.message))}>Resume</button>
                  <select aria-label={`Change status for ${a.name}`} value={a.status} onChange={e => change(a, e.target.value)}>
                    {['New', 'Shortlisted', 'Rejected'].map(s => <option key={s}>{s}</option>)}
                  </select>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </>
  )
}

export function MyApplications({ role }) {
  const [{ data, error, loading }] = useLoad('/my/applications', [])
  if (role !== 'seeker') return <><Hero title="My applications" /><p><Link to="/login">Log in</Link> as a job seeker to see your applications.</p></>
  return (
    <>
      <Hero title="My applications" text="Jobs you have applied for and where they stand." />
      {loading && <p>Loading...</p>}
      <Msg error>{error}</Msg>
      {data && data.length === 0 && <p>You have not applied for any jobs yet. <Link to="/">Browse jobs</Link></p>}
      {data && (
        <ul className="cards">
          {data.map(a => (
            <li key={a.id} className="card">
              <span className="grow"><Link to={`/jobs/${a.job_id}`} className="title">{a.job_title}</Link><br /><small>{a.company}</small></span>
              <span className={`tag ${a.status}`}>{a.status}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

export const NotFound = () => <><Hero title="Page not found" text="Use the menu to find your way back." /></>
