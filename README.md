# Social Post Scheduler

A full-stack web application for creating, scheduling, and automatically publishing social media posts, with background job processing for reliable scheduling.

## Tech Stack

- **Frontend:** Next.js (App Router), React
- **Backend:** Node.js, Express
- **Database:** MongoDB (Mongoose)
- **Queue:** Redis + BullMQ (scheduled jobs with automatic retries)
- **Auth:** JWT-based authentication with role-based access control (Admin / Viewer)

## Features

- User signup/login with hashed passwords (bcrypt) and JWT sessions
- Role-based access control: Admins can create/delete posts, Viewers can only view
- Create a post with a future publish time; a background job automatically marks it "published" at that time
- Automatic retries with exponential backoff if a scheduled job fails (simulated ~10% failure rate to demonstrate retry logic)
- Dashboard polls every 5 seconds to reflect status changes (draft → scheduled → published/failed)

## Project Structure

```
social-post-scheduler/
├── backend/
│   ├── src/
│   │   ├── models/       # Mongoose schemas (User, Post)
│   │   ├── routes/       # Express routes (auth, posts)
│   │   ├── middleware/   # JWT auth + RBAC middleware
│   │   ├── queue/        # BullMQ queue producer + worker
│   │   └── server.js     # Express app entry point
│   └── package.json
└── frontend/
    ├── src/
    │   ├── app/
    │   │   ├── login/      # Login/signup page
    │   │   └── dashboard/  # Main post management dashboard
    │   └── lib/api.js      # Axios client with JWT interceptor
    └── package.json
```

## Setup

### Prerequisites
- Node.js 18+
- MongoDB running locally or a connection string (e.g. MongoDB Atlas)
- Redis running locally or a connection string (e.g. Upstash, Redis Cloud)

### Backend

```bash
cd backend
npm install
cp .env.example .env   # then fill in your MONGO_URI, JWT_SECRET, REDIS_HOST/PORT
npm run dev             # starts the API server on port 5000
```

In a **second terminal**, start the queue worker (this processes scheduled jobs):

```bash
cd backend
npm run worker
```

### Frontend

```bash
cd frontend
npm install
cp .env.local.example .env.local   # points to your backend API URL
npm run dev              # starts frontend on port 3000
```

Visit `http://localhost:3000` to use the app.

## How Scheduling Works

1. When a post is created with a future `scheduledFor` time, the API calculates the delay and adds a delayed job to a BullMQ queue backed by Redis.
2. A separate worker process listens for jobs and "publishes" the post when the delay elapses (updates status to `published`).
3. If publishing fails, BullMQ automatically retries up to 3 times with exponential backoff (5s → 10s → 20s). After all retries are exhausted, the post is marked `failed`.
4. Deleting a scheduled post also removes its pending job from the queue, preventing it from firing after deletion.

## Notes

This is a learning/portfolio project. The "publish" step is simulated (it does not call real social media APIs), since that requires per-platform developer approval and OAuth credentials. The focus is on demonstrating the underlying architecture: authenticated APIs, role-based permissions, and reliable async job processing.
