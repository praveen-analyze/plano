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
