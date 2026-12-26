# HireHub Job Portal

A mini job board with two roles. Employers post jobs and manage applications. Job seekers browse jobs and apply with a PDF resume.

Tech stack: React (Vite), Node.js (Express), PostgreSQL, JWT, Docker.

## What it does
- Role-based login (employer or job seeker) with JWT
- Job list with **pagination** (5 per page) and search by title, company or location
- Rich-text job descriptions (bold, italic, lists), cleaned on the server before saving
- Apply with a PDF resume (max 2 MB), stored on disk in `server/uploads`
- Employer **admin panel**: applications grouped by job, **filter by status** (New, Shortlisted, Rejected), change a status, download resumes
- Employers can edit and delete their jobs (**My jobs**). Job seekers see their applications and status (**My applications**). Everyone can edit their name (**My profile**)

## Review it in 3 minutes
1. Register an employer, post a job with some bold text, log out.
2. Register a job seeker, open the job and upload a PDF.
3. Log in as the employer, open **Applications**, use the status filter, change a status and download the resume.
4. Add 6 or more jobs to see pagination.

## Run with Docker Compose
1. Copy `.env.example` to `.env` and change the values.
2. Run `docker compose up --build`
3. Open http://localhost:5173

This starts PostgreSQL, the API (port 4000) and the web app (port 5173). Tables are created automatically. Data and uploads are kept in Docker volumes.

## Run without Docker
1. Create a PostgreSQL database (a free one from neon.tech works).
2. Copy `server/.env.example` to `server/.env` and set `DATABASE_URL` and `JWT_SECRET`.
3. Backend: `cd server`, `npm install`, `npm start`
4. Frontend, in a second terminal: `cd client`, `npm install`, `npm run dev`
5. Open http://localhost:5173

Never commit `.env` files.

## Deploy as one service (for example on Render)
The root `Dockerfile` builds the React app and serves it together with the API from one service.
1. Create a free PostgreSQL database at neon.tech and copy its connection string.
2. On render.com choose **New, Web Service**, connect this GitHub repository and pick the **Docker** runtime.
3. Add the environment variables `DATABASE_URL` (the Neon string) and `JWT_SECRET` (a long random text).
4. Deploy and open the URL Render gives you.

On Render's free plan the disk is temporary, so uploaded resumes are lost when the service restarts. A real deployment would use cloud storage.

## Tests
`cd server`, `npm test`. The tests use a fake database, so PostgreSQL is not needed.

## Code structure
    client/src/
      main.jsx      Navigation and routes
      pages.jsx     All pages
      api.js        Calls to the API and login token handling
    server/
      app.js        All API routes and validation
      index.js      Starts the server and creates the tables
      schema.sql    Database tables: users, jobs, applications
      test/         Unit tests
    Dockerfile            One-service image for deployment
    docker-compose.yml    Database, API and web app for local use
    REFLECTION.md         Assumptions, next steps and lessons learned

## API
Send the login token as `Authorization: Bearer <token>`.

| Method | Path | Who | Description |
|---|---|---|---|
| POST | /api/auth/register | anyone | name, email, password (8+), role |
| POST | /api/auth/login | anyone | Returns a token valid for 1 day |
| GET | /api/jobs?page=1&q=react | anyone | 5 jobs per page, optional search |
| GET | /api/jobs/:id | anyone | One job |
| POST | /api/jobs | employer | title, company, location, description |
| PUT, DELETE | /api/jobs/:id | employer who owns it | Edit or delete (deleting removes its applications) |
| GET | /api/my/jobs | employer | The employer's own jobs |
| POST | /api/jobs/:id/apply | seeker | PDF in field `resume`, one per job |
| GET | /api/my/applications | seeker | Own applications and status |
| GET | /api/applications?status=New | employer | Applications for the employer's jobs |
| PATCH | /api/applications/:id | employer | Body: `status` |
| GET | /api/applications/:id/resume | employer | Download the PDF |
| GET, PATCH | /api/me | any logged-in user | View or change your name |

## Assumptions and limits
See `REFLECTION.md`. The Docker Compose setup was not run by the author on their own machine, and deleting a job leaves its resume files on disk.
