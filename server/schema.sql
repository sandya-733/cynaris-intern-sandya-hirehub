CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK (role IN ('employer','seeker')));
CREATE TABLE IF NOT EXISTS jobs (
  id SERIAL PRIMARY KEY, employer_id INT NOT NULL REFERENCES users(id),
  title TEXT NOT NULL, company TEXT NOT NULL, location TEXT NOT NULL,
  description TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS applications (
  id SERIAL PRIMARY KEY, job_id INT NOT NULL REFERENCES jobs(id),
  seeker_id INT NOT NULL REFERENCES users(id), resume_path TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New','Shortlisted','Rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), UNIQUE (job_id, seeker_id));
