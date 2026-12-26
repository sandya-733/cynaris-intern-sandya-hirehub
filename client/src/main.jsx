import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, NavLink, Link } from 'react-router-dom'
import { auth } from './api.js'
import { Jobs, JobDetail, Applications, MyApplications, MyJobs, Profile, PostJob, Login, NotFound } from './pages.jsx'
import './styles.css'

const future = { v7_startTransition: true, v7_relativeSplatPath: true }

function App() {
  const [role, setRole] = useState(auth.role())
  const logout = () => { auth.clear(); setRole(null) }
  return (
    <BrowserRouter future={future}>
      <header>
        <Link to="/" className="logo">HireHub</Link>
        <nav>
          <NavLink to="/" end>Jobs</NavLink>
          {role === 'seeker' && <NavLink to="/my-applications">My applications</NavLink>}
          {role === 'employer' && <NavLink to="/employer/post">Post a job</NavLink>}
          {role === 'employer' && <NavLink to="/employer/jobs">My jobs</NavLink>}
          {role === 'employer' && <NavLink to="/admin/applications">Applications</NavLink>}
          {role && <NavLink to="/profile">My profile</NavLink>}
          {role ? <a href="/" onClick={logout}>Log out</a> : <NavLink to="/login">Log in</NavLink>}
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Jobs />} />
          <Route path="/jobs/:id" element={<JobDetail role={role} />} />
          <Route path="/admin/applications" element={<Applications role={role} />} />
          <Route path="/my-applications" element={<MyApplications role={role} />} />
          <Route path="/employer/jobs" element={<MyJobs role={role} />} />
          <Route path="/employer/jobs/:id/edit" element={<PostJob role={role} />} />
          <Route path="/profile" element={<Profile role={role} />} />
          <Route path="/employer/post" element={<PostJob role={role} />} />
          <Route path="/login" element={<Login onLogin={setRole} />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer>HireHub, a mini job board</footer>
    </BrowserRouter>
  )
}

createRoot(document.getElementById('root')).render(<App />)
