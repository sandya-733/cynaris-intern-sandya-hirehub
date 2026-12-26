# HireHub Job Portal: Reflection

## What I built
A job board where employers post jobs with a rich-text description and review applications, and job seekers browse a paginated job list and apply with a PDF resume. The stack is React (Vite), Node/Express and PostgreSQL, with JWT login, resumes stored on disk, `.env` files and Docker Compose.

## Assumptions I made
- The employer acts as the admin, and sees applications for their own jobs only.
- Applications have three statuses: New, Shortlisted and Rejected.
- Resumes must be PDFs up to 2 MB, and a seeker can apply once per job.
- The job list shows 5 jobs per page.
- The provided data files described an e-commerce platform, so I designed my own schema for users, jobs and applications.

## What I would do with more time
- Store resumes in cloud storage, because disk files are lost when a free host restarts, and remove a job's resume files when the job is deleted.
- Send an email when an application's status changes.
- Add password reset and token refresh.
- Add browser tests for the main flows. Today, unit tests cover the API with a fake database, and I checked the full flow by hand against a real one.
- Serve a production build of the frontend in Docker Compose, and run Compose on more than one machine to confirm it.

## What I learned
- **Testing in two layers.** Unit tests with a fake database run fast, but I still had to confirm that data survives a restart in real PostgreSQL.
- **Never trust rich text.** Job descriptions are HTML, so the server cleans them before saving.
- **Environment problems are part of the job.** Windows blocked a native build file, so I used a WebAssembly version of the tool. Docker did not work on my laptop, so I used a free hosted PostgreSQL database.
- **Build in small steps.** A skeleton first, then the API, then connecting them, made each step easier to check.
- **One image can serve everything.** Building the frontend into the server image makes deployment a single service.
