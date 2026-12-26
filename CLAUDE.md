# HireLane

HireLane is a personal project for tracking job applications, referrals and interviews in one place. The user is a job seeker, not a recruiter. It runs locally only; do no deployment work.

## Commit and push rules (strict)

- **The user makes all commits and pushes themself, in their own terminal.** Never run `git add`, `git commit` or `git push`, even if the user says "commit" or "push". If they do, remind them of this rule and give them the commands to run.
- After each part of the work, show the user the changed files (`git status`) and give them the exact `git add` and `git commit` commands to run, with the commit message included. List files explicitly in `git add`; do not use `git add .` or `git add -A`.
- Read-only git commands (`git status`, `git diff`, `git log`, `git check-ignore`) are fine.
- Never commit secrets: `.env` files stay out of git (only `.env.example` is committed).

## Stack

- `client/`: React + Vite (JavaScript), Tailwind CSS v4, React Router, Axios, @dnd-kit
- `server/`: Node, Express 5, MongoDB with Mongoose, JWT, bcryptjs, zod
- No TypeScript, no Next.js, no paid services. Lowercase names in every `package.json`.
- Config comes from environment variables only: client `VITE_API_URL`; server `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, `PORT`.

## Commands (run from the repo root)

- `npm run dev`: start client and server together
- `npm run dev:server` / `npm run dev:client`: start one of them
- `npm test`: server tests (use their own `hirelane_test` database)
- `npm run setup`: install dependencies in root, server and client

## Rules to keep

- Every application query filters by the logged-in user. Another user's id returns 404.
- Stage changes go only through `PATCH /api/applications/:id/stage` (and undo through `POST .../stage/undo`). `PUT` ignores `stage` and `stageHistory`.
- Stage history is append-only; only "undo" removes the newest entry, never the first.
- Dates are compared by calendar day in Asia/Kolkata (see `server/src/utils/dates.js`). Today is never "the future".
- Never return `passwordHash`.

## Scope

Day 1 covers auth, applications, Kanban view and table view. Contacts, referral requests, charts, interview logs and AI features are not built yet.
