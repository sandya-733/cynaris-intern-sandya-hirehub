import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { jobs, applications } from './data.js'

export function Jobs() {
  return (
    <>
      <div className="hero big">
        <h1>Your next job starts here</h1>
        <p>Find a role, read the details and apply with your resume.</p>
        <a href="#openings" className="cta">See open jobs</a>
      </div>
      <h2 id="openings">Open jobs</h2>
      <ul className="cards grid">
        {jobs.map(j => (
          <li key={j.id} className="card">
            <div className="avatar" aria-hidden="true">{j.company.slice(-1)}</div>
            <div className="grow">
              <Link to={`/jobs/${j.id}`} className="title">{j.title}</Link>
              <p>{j.company}</p>
              <span className="tag">{j.location}</span> <span className="tag">{j.type}</span>
            </div>
          </li>
        ))}
      </ul>
      <div className="pager"><button disabled>Previous</button>Page 1 of 1<button disabled>Next</button></div>
    </>
  )
}

export function JobDetail() {
  const { id } = useParams()
  const job = jobs.find(j => j.id === Number(id))
  const [file, setFile] = useState(null)
  const [sent, setSent] = useState(false)
  if (!job) return <Placeholder title="Job not found" note="Go to Jobs to see open roles." />
  return (
    <>
      <div className="detail">
      <div className="hero wide">
        <h1>{job.title}</h1>
        <p>{job.company}, {job.location}. {job.type}.</p>
      </div>
      <div className="panel">
      <h2>Description</h2>
      <p>The employer’s formatted description will appear here.</p>
      </div>
      <div className="panel side">
      <h2>Apply</h2>
      <label>Resume (PDF)<input type="file" accept=".pdf" onChange={e => { setFile(e.target.files[0]); setSent(false) }} /></label>
      <button className="primary" disabled={!file} onClick={() => setSent(true)}>Send application</button>
      {sent && <p role="status">{file.name} was selected. Nothing was uploaded, as this is a preview.</p>}
      <p className="note">Choose a PDF to try the form. Real upload is not built yet.</p>
      </div>
      </div>
    </>
  )
}

export function Applications() {
  const [status, setStatus] = useState('All')
  const shown = applications.filter(a => status === 'All' || a.status === status)
  return (
    <>
      <h1>Applications</h1>
      <label>Status
        <select value={status} onChange={e => setStatus(e.target.value)}>
          {['All', 'New', 'Shortlisted', 'Rejected'].map(s => <option key={s}>{s}</option>)}
        </select>
      </label>
      {jobs.map(j => {
        const rows = shown.filter(a => a.jobId === j.id)
        return rows.length > 0 && (
          <section key={j.id}>
            <h2>{j.title}</h2>
            <ul className="cards">{rows.map(a => <li key={a.id} className="card"><span className="grow">{a.name}</span><span className={`tag ${a.status}`}>{a.status}</span></li>)}</ul>
          </section>
        )
      })}
      {shown.length === 0 && <p>No applications with this status.</p>}
    </>
  )
}

export function Placeholder({ title, note }) {
  const [sent, setSent] = useState(false)
  const fields = title === 'Post a job' ? ['Job title', 'Company', 'Location'] : title === 'Log in' ? ['Email', 'Password'] : []
  return (
    <>
      <div className="hero"><h1>{title}</h1><p>{note}</p></div>
      {fields.length > 0 && (
        <form className="panel narrow" onSubmit={e => { e.preventDefault(); setSent(true) }}>
          {fields.map(f => <label key={f}>{f}<input type={f === 'Password' ? 'password' : f === 'Email' ? 'email' : 'text'} placeholder={f} required /></label>)}
          {title === 'Post a job' && <label>Description<textarea rows="5" placeholder="Describe the role" /></label>}
          <button className="primary">{title}</button>
          {sent && <p role="status">This is a preview. Nothing was saved, as the backend is not connected yet.</p>}
        </form>
      )}
    </>
  )
}
