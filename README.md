# HireHub

A mini job board with two roles. Employers post jobs and manage applications. Job seekers browse jobs and apply with a PDF resume.

## Tech stack
React (Vite), Node.js (Express), PostgreSQL, JWT auth, Docker Compose

## Features
- Role-based login (employer or seeker) with JWT
- Rich-text job descriptions (bold, italic, lists), sanitised on the server
- Job list with pagination (5 jobs per page)
- Apply with a PDF resume, stored on disk in `server/uploads`
- Search jobs by title, company or location
- Employers can edit and delete their own jobs (**My jobs**) and download applicants' resumes
- Everyone can view and edit their name under **My profile**
- Job seekers can see their applications and status under **My applications**
- Admin panel for employers: all applications grouped by job, **filter by status** (New, Shortlisted, Rejected), and change a status

## Run with Docker Compose
1. Copy `.env.example` to `.env` and change the values.
2. Run `docker compose up --build`
3. Open http://localhost:5173

This starts PostgreSQL, the API (port 4000) and the web app (port 5173). Tables are created automatically, and uploads and data are kept in Docker volumes.

## Run without Docker
1. Create a PostgreSQL database (a free one from neon.tech works).
2. Copy `server/.env.example` to `server/.env` and set `DATABASE_URL` and `JWT_SECRET`.
3. Start the backend: `cd server`, `npm install`, `npm start`
4. In a second terminal start the frontend: `cd client`, `npm install`, `npm run dev`
5. Open http://localhost:5173

Never commit `.env` files.

## Try it
1. Register an employer, post a job, and log out.
2. Register a job seeker, open the job and upload a PDF.
3. Log in as the employer, open **Applications**, use the status filter, and change a status.

## Tests
`cd server`, `npm test`. The tests use a fake database, so PostgreSQL is not needed.

## API
Send the login token as `Authorization: Bearer <token>`.

| Method | Path | Who | Description |
|---|---|---|---|
| POST | /api/auth/register | anyone | name, email, password (8+), role |
| POST | /api/auth/login | anyone | Returns a token valid for 1 day |
| GET | /api/jobs?page=1&q=react | anyone | 5 jobs per page, optional search, returns `jobs`, `page`, `pages` |
| GET | /api/my/jobs | employer | The employer's own jobs |
| PUT, DELETE | /api/jobs/:id | employer who owns it | Edit or delete a job (deleting also removes its applications) |
| GET | /api/applications/:id/resume | employer who owns the job | Download the PDF |
| GET, PATCH | /api/me | any logged-in user | View or change your name |
| GET | /api/jobs/:id | anyone | One job |
| POST | /api/jobs | employer | title, company, location, description |
| POST | /api/jobs/:id/apply | seeker | PDF in field `resume`, max 2 MB, one per job |
| GET | /api/my/applications | seeker | The seeker's own applications and their status |
| GET | /api/applications?status=New | employer | Applications for the employer's jobs |
| PATCH | /api/applications/:id | employer | Body: `status` |
| GET | /api/jobs/:id/applications?status=New | employer | Applications for one job |

## Known limits
- Deleting a job removes its applications but leaves the resume files on disk.
- The Docker setup runs the Vite dev server for the frontend and has not been run on every machine.
