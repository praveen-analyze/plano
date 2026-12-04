# SEO task tool (pilot)

A simple, Notion-style task tracker built for your SEO team: Employee ID login,
roles (Owner/Manager, Team Lead, Worker), self-assignment, and priority/status
tracking.

## 1. Create your MongoDB database

1. Go to mongodb.com/cloud/atlas and sign up (free tier is enough).
2. Create a free cluster (pick a region close to you).
3. Under Database Access, create a database user (username + password — save it).
4. Under Network Access, allow your IP (or `0.0.0.0/0` while testing).
5. Click "Connect" → "Drivers" and copy the connection string — it looks like
   `mongodb+srv://USERNAME:PASSWORD@cluster0.xxxxx.mongodb.net/`.

## 2. Configure the app

Copy `.env.local.example` to `.env.local` and fill in:

```
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@cluster0.xxxxx.mongodb.net/seo_task_tool?retryWrites=true&w=majority
MONGODB_DB=seo_task_tool
SESSION_SECRET=a_long_random_string
```

`SESSION_SECRET` signs the login session cookie — generate one with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## 3. Create your own Admin / Manager account

These are one-time steps, run from your terminal:

```bash
npm install
node scripts/init-db.mjs
node scripts/seed-admin.mjs EMP001 "Your Name" yourpassword
```

`init-db.mjs` sets up the database indexes (including the unique Employee ID
index). `seed-admin.mjs` creates the very first account — yours — as
Owner/Manager with Admin rights. From then on, you add everyone else through
the Admin screen in the app itself (no more scripts needed).

## 4. Run it locally to try it out

```bash
npm run dev
```

Open http://localhost:3000, log in with the Employee ID and password you just
created.

- Go to `/admin` to add your Team Lead and the 3 workers (one of them the web
  developer). Set their starting password there — tell them to use it to log in.
- Go to `/dashboard` to see and create tasks.

## 5. Deploy to Vercel (so your team can use it for real)

1. Push this project to a GitHub repository.
2. Go to vercel.com, sign up (free), click "Add New Project", import the repo.
3. In the Vercel project's Environment Variables settings, add the same
   values from your `.env.local`.
4. Deploy. Vercel gives you a live URL — that's what you share with your team.
5. In MongoDB Atlas → Network Access, make sure Vercel's traffic is allowed
   (easiest for a pilot: allow `0.0.0.0/0`).

## How the roles work in this pilot

- **Worker** — sees only their own tasks (assigned to them, or self-assigned),
  can self-assign new tasks, cannot assign to anyone else.
- **Team lead** — can assign tasks to anyone on the SEO team, can self-assign,
  and (per your visibility setting) sees everyone's self-assigned tasks too.
- **Owner / Manager** — same visibility as Team Lead, sees everything.
- **Admin** (a flag on top of any role) — can add new team members at `/admin`.

This is deliberately just the SEO team for now. Once this is working well for
real use, the same structure extends to add the Social Media team, the
strategist tag levels, and the per-team visibility toggle we designed.

## Report assistant and task updates

Set GROQ_API_KEY in .env.local (or your deployment server environment), optionally set GROQ_MODEL (default openai/gpt-oss-120b), and restart the app. Never use a NEXT_PUBLIC_ prefix for the key. The integration uses the [Groq Chat Completions API](https://console.groq.com/docs/api-reference).

Team Leads and Owner/Managers can open **Plano Ai** on the dashboard, choose Today, Yesterday, or a custom date, then ask follow-up questions. Reports use India time and the signed-in user's team; TL reports respect the self-assignment visibility setting. Task names, assignee names, dates, and completion notes are sent to Groq. Reports distinguish creation/completion activity on the date from current outstanding work. The existing database does not retain full historical status, deleted tasks, or earlier completions of reopened tasks. The bottom-right chatbox summarizes every visible task by person, including previously completed tasks, and flags overdue work using India time. Its prompt is maintained in src/lib/report-context.ts. You can ask a question before generating a summary. Each conversation supports ten answers; generate a new report to reset. Reports exceeding 500 relevant tasks return an explicit size error.

Tasks now have To do, In progress, and Done statuses. Legacy Blocked records display as To do immediately; running node scripts/init-db.mjs also migrates their stored status. In-progress tasks show **Old** only when created more than seven days ago, otherwise **New**. Only the original assigner can delete a task (including self-assigned tasks), enforced on the server.

The notification bell shows unread assignments: workers see their own assignments, leads/managers see their team's assignments. Self assignments are excluded. The dropdown shows the latest 50; its badge counts all unread assignments. Mark all read persists per user. Visible pages refresh notifications every minute. Deleted tasks disappear from this assignment feed. Deletions now retain the task with a deleted_at timestamp and an atomic actor/assignee snapshot. The Deleted tasks button beside Task Queue shows worker deletions to Team Leads, and worker/TL/manager deletions to Managers within the same team. Earlier permanently deleted tasks are unavailable. Deleted records are excluded from the board, analytics, exports and Plano Ai.

Validation: node --test scripts/features.test.mjs, node node_modules/typescript/bin/tsc --noEmit --incremental false, and npm run lint.
