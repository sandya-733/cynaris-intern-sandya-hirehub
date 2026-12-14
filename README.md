# HireHub
Mini job board: React (Vite), Node (Express), PostgreSQL, Docker.

## Run locally
    cd server && npm install && npm start      # http://localhost:4000/api/health
    cd client && npm install && npm run dev    # http://localhost:5173

## Run with Docker
    cp .env.example .env
    docker compose up --build

## Status (Week 1)
UI skeleton with placeholder data. Not built yet: database connection, JWT auth, job posting, resume upload, pagination logic.
