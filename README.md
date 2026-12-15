# HireHub

A mini job board with two user roles: employers post jobs and review applications, and job seekers browse jobs and apply with a PDF resume.

## Tech stack

- Frontend: React (Vite)
- Backend: Node.js (Express)
- Database: PostgreSQL
- Auth: JWT, with employer and seeker roles
- Deployment files: Docker Compose

## Status

| Week | Milestone | State |
|---|---|---|
| 1 | Project setup and UI skeleton | Done |
| 2 | Backend API, tests, database persistence | Done |
| 4 | Frontend and backend connected, deployment | Not started |

The frontend currently shows placeholder data. It is not connected to the API yet.

## Requirements

- Node.js 22 or newer
- A PostgreSQL database. A free one from [neon.tech](https://neon.tech) works well.

## Run the backend

1. Create a PostgreSQL database and copy its connection string.
2. Copy `server/.env.example` to `server/.env` and fill it in:

       DATABASE_URL=postgresql://user:password@host/dbname
       JWT_SECRET=a_long_random_text

3. Install and start the server:

       cd server
       npm install
       npm start

The server runs on port 4000. The database tables are created automatically on startup. Check that it works at `http://localhost:4000/api/health`.

Never commit `server/.env`, because it contains your database password.

## Run the tests

    cd server
    npm test

The tests use a fake database, so they run without PostgreSQL. They cover listing jobs, role checks when posting a job, and cleaning of the job description.

## Run the frontend

    cd client
    npm install
    npm run dev

Open `http://localhost:5173`.

## API

Send the token from login as `Authorization: Bearer <token>`.

| Method | Path | Who | Description |
|---|---|---|---|
| POST | `/api/auth/register` | anyone | Body: `name`, `email`, `password` (8+ characters), `role` (`employer` or `seeker`) |
| POST | `/api/auth/login` | anyone | Body: `email`, `password`. Returns a token valid for 1 day |
| GET | `/api/jobs?page=1` | anyone | Jobs, 5 per page, newest first |
| GET | `/api/jobs/:id` | anyone | One job |
| POST | `/api/jobs` | employer | Body: `title`, `company`, `location`, `description` (HTML is sanitised) |
| POST | `/api/jobs/:id/apply` | seeker | Form data with a PDF file in the field `resume` (max 2 MB). One application per job |
| GET | `/api/jobs/:id/applications?status=New` | employer who owns the job | Applications, optionally filtered by `New`, `Shortlisted` or `Rejected` |

Errors return JSON like `{ "error": "message" }` with the matching status code (400, 401, 403, 404, 409 or 500).

## Project structure

    client/                React app (placeholder data for now)
    server/
      app.js               Express routes
      index.js             Starts the server and creates the tables
      schema.sql           Database tables
      test/                Unit tests
      uploads/             Uploaded resumes (created at runtime, not committed)
    docker-compose.yml     Database, server and client containers
    .env.example           Variables for Docker Compose

## Docker Compose (optional)

Docker Compose is included for the final deployment milestone and has not been tested yet.

    cp .env.example .env
    docker compose up --build

## Not built yet

- Connecting the frontend to the API
- Rich-text editor in the job form
- Resume upload from the frontend
- Updating an application's status
- Deployment