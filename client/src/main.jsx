import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, NavLink, Link } from 'react-router-dom'
import { Jobs, JobDetail, Applications, Placeholder } from './pages.jsx'
import './styles.css'

const future = { v7_startTransition: true, v7_relativeSplatPath: true }

createRoot(document.getElementById('root')).render(
  <BrowserRouter future={future}>
    <header>
      <Link to="/" className="logo">HireHub</Link>
      <nav>
        <NavLink to="/" end>Jobs</NavLink>
        <NavLink to="/employer/post">Post a job</NavLink>
        <NavLink to="/admin/applications">Applications</NavLink>
        <NavLink to="/login">Log in</NavLink>
      </nav>
    </header>
    <main>
      <Routes>
        <Route path="/" element={<Jobs />} />
        <Route path="/jobs/:id" element={<JobDetail />} />
        <Route path="/admin/applications" element={<Applications />} />
        <Route path="/employer/post" element={<Placeholder key="post" title="Post a job" note="Preview of the employer job form." />} />
        <Route path="/login" element={<Placeholder key="login" title="Log in" note="Preview of the sign-in form." />} />
        <Route path="*" element={<Placeholder title="Page not found" note="Use the menu to find your way back." />} />
      </Routes>
    </main>
    <footer>HireHub, a mini job board</footer>
  </BrowserRouter>
)
