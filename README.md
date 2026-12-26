HireLane is a personal project for tracking job applications, referrals and interviews in one place. It is not affiliated with any company of the same name.

It is built for a job seeker (not a recruiter) and runs locally only: a React app, a small Node API and a local MongoDB.

## What it does

You add every job you apply to, move it through the stages as things progress, and always see where each one stands: how long it has been in its stage, and when to follow up.

## Features built so far

- **Accounts:** register, log in and log out. The login survives a page refresh. If your session expires you are sent back to the login page with a message, and returned to the page you were on after you log in.
- **Applications:** add, edit and delete applications (company, role, source, job link, location, notes, applied date, follow-up date). Every application belongs to one user, and nobody else can see, change, move or delete it.
- **Stages:** Wishlist, Applied, OA, Interview, Offer, Rejected, No response.
- **Stage history:** every real stage change adds one entry to a timeline on the application's page. Entries are never overwritten. You can pick a past date when adding or moving, which lets you record older applications correctly.
- **Undo:** the "Moved to ..." message has an Undo button for about 8 seconds. It removes only the newest history entry.
- **Kanban view:** one column per stage with a count. Drag a card to move it (mouse, touch with a short press, or keyboard), or use the stage dropdown on the card. The card moves immediately and goes back, with an error message, if the server rejects the move.
- **Table view:** search by company or role, filter by stage and source, and sort by applied date.
- **Both views** share the same search and filters, and the chosen view is remembered.
- **Dates** are shown in India time in the form "26 Dec 2026", and are compared by calendar day.
- **Responsive:** works from 375px wide upwards (the Kanban board scrolls sideways inside itself).

## Tech stack

- **Client** (`client/`): React, Vite, Tailwind CSS v4, React Router, Axios, @dnd-kit
- **Server** (`server/`): Node.js, Express 5, MongoDB with Mongoose, JWT, bcryptjs, zod
- **Tests** (`server/tests/`): Node's built-in test runner with supertest, against a separate test database
- JavaScript only. No paid services.

## Run it locally (Windows)

You need [Node.js](https://nodejs.org) (version 20.19 or newer) and [MongoDB Community Edition](https://www.mongodb.com/try/download/community) installed on your machine.

1. **Start MongoDB.** The Windows installer sets it up as a service that starts automatically. To check, open PowerShell and run:

   ```powershell
   Get-Service MongoDB
   ```

   If it is stopped, start it with `net start MongoDB` in an administrator PowerShell.

2. **Install dependencies** from the project folder:

   ```powershell
   npm run setup
   ```

3. **Create the two `.env` files** by copying the examples:

   ```powershell
   Copy-Item server\.env.example server\.env
   Copy-Item client\.env.example client\.env
   ```

4. **Set a secret** in `server\.env`. Replace the value of `JWT_SECRET` with a long random string. This command prints one:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

   The other defaults work for a normal local setup:

   | File | Variable | Default | Meaning |
   | --- | --- | --- | --- |
   | `server\.env` | `MONGO_URI` | `mongodb://127.0.0.1:27017/hirelane` | where MongoDB is running |
   | `server\.env` | `JWT_SECRET` | (you set it) | signs login tokens |
   | `server\.env` | `CLIENT_URL` | `http://localhost:5173` | allowed origin for the API |
   | `server\.env` | `PORT` | `5000` | API port |
   | `client\.env` | `VITE_API_URL` | `http://localhost:5000/api` | where the app finds the API |

5. **Start everything** with one command:

   ```powershell
   npm run dev
   ```

   Open <http://localhost:5173>, create an account and add your first application. `npm run dev:server` and `npm run dev:client` start just one half.

The `.env` files are ignored by git. Only the `.env.example` files are committed.

## Run the tests

MongoDB must be running. From the project folder:

```powershell
npm test
```

The tests use their own database, `hirelane_test`, and wipe it between tests, so your real `hirelane` data is never touched. They refuse to run against any database whose name does not end in `_test`. They cover login and registration, the application rules, stage history and undo, date handling in India time, and that one user can never read, edit, move, undo or delete another user's applications.

## Planned

These are not built yet.

- Referral tracking: contacts, and requests for referrals
- An analytics dashboard with charts
- Interview logs

## Project layout

```
client/   React app (pages, components, hooks, API calls)
server/   Express API (routes, controllers, models, services) and tests
```
