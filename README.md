<div align="center">

<img src="apps/web/src/app/icon.svg" width="72" height="72" alt="SkillSwap logo" />

# SkillSwap

**Teach what you know. Learn what you love.**

A free peer-to-peer skill exchange: list what you can teach and what you want to learn, get matched with people whose skills and schedule fit yours, then chat, meet on video and review each other. No money changes hands.

[**Live site**](https://skill-swap-web-three.vercel.app) · [Deployment guide](DEPLOYMENT.md) · [Security](SECURITY.md)

[![CI](https://github.com/AtharvaError/Skill_Swap/actions/workflows/ci.yml/badge.svg)](https://github.com/AtharvaError/Skill_Swap/actions/workflows/ci.yml)
![Next.js 16](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![NestJS 11](https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Prisma_7-4169E1?logo=postgresql&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)

<img src="https://skill-swap-web-three.vercel.app/opengraph-image" width="720" alt="SkillSwap: teach what you know, learn what you love" />

</div>

---

## How it works

1. **List your skills.** Add what you can teach, what you want to learn, and when you are usually free.
2. **Connect with a match.** Discover ranks people by two-way skill fit and shared availability. Send a request; chat opens once it is accepted.
3. **Swap or book a lesson.** Teach each other for free, or pay for a lesson in credits you earned by teaching someone else.

## Features

| | |
|---|---|
| **Matching** | People are ranked by two-way skill fit, shared weekly availability, rating and experience. Search by name, skill, category or college. |
| **Connection requests** | Connecting is a request the other person accepts or declines. Chat and scheduling open once it is accepted. |
| **Real-time chat** | Socket.IO messaging with presence and typing indicators, plus an inbox of conversations. |
| **Sessions and video** | Schedule a session with a topic and notes, add it to your calendar, join the video call, cancel, or mark it complete. |
| **Credits** | One credit is 15 minutes of teaching. A two-way swap is free; a lesson's credits are held at booking, paid to the teacher when the learner confirms it, and refunded if it is cancelled. Rules live in [`credits.rules.ts`](apps/api/src/credits/credits.rules.ts). |
| **Rewards** | Spend credits on rewards from an admin-managed catalogue, such as gift codes and course coupons. |
| **Reviews and badges** | Rate your partner after each session. Badges (First Swap, Mentor, Top Rated, Verified skill) are awarded automatically. |
| **Safety** | Report or block a member. A block works both ways: you disappear from each other's Discover, the connection ends, and upcoming sessions are cancelled with credits refunded. |
| **Accounts** | Email and password or **Sign in with Google**. New members confirm their email before they can connect with anyone; password-reset links are single-use and expire after an hour. |
| **Help assistant** | A help chat on every signed-in page answers questions about SkillSwap and the member's own credits, sessions and requests. It uses no AI service, so it costs nothing and only answers SkillSwap questions. |
| **Admin panel** | For emails in `ADMIN_EMAILS`: review reports, suspend or reinstate accounts, manage the rewards catalogue and fulfil reward requests. |
| **Profiles and leaderboard** | Public profiles with skills, availability, badges and reviews; a leaderboard ranked by completed sessions. |
| **Search-ready public pages** | A page per skill (`/skills/python`, …), sitemap, robots rules, Open Graph previews, structured data and an `llms.txt` for AI answer engines. |

### Optional integrations

Each one turns on when its environment variables are set.

| Integration | Without it | With it |
|---|---|---|
| Google sign-in | Email and password only | "Continue with Google" on the login and signup pages |
| Google Calendar | "Add to Google Calendar" link on every session | Events with a Meet link are created and your partner is invited |
| Daily.co | Video opens in a new tab (Google Meet or a Jitsi room) | Video call embedded in the session page |
| Resend | Reset links are printed in the API console (development) | Password-reset emails are sent |

## Architecture

```mermaid
flowchart LR
  B[Browser] -->|HTTPS| W[Web app<br/>Next.js on Vercel]
  B -->|REST + cookies| A[API<br/>NestJS]
  B <-->|Socket.IO| A
  A --> D[(PostgreSQL<br/>Neon)]
  A -.-> G[Google OAuth<br/>and Calendar]
  A -.-> V[Daily.co video]
  A -.-> R[Resend email]
```

| Path | What it is |
|---|---|
| [`apps/web`](apps/web) | Next.js 16 (App Router), React 19, Tailwind CSS 4, React Query |
| [`apps/api`](apps/api) | NestJS 11, Prisma 7, PostgreSQL, Socket.IO |
| [`packages/shared`](packages/shared) | Shared TypeScript types |

Authentication uses short-lived JWTs in httpOnly cookies, with rotating refresh tokens and CSRF protection. See [SECURITY.md](SECURITY.md).

## Getting started

**Requirements:** Node.js 20+ and a PostgreSQL database ([Neon](https://neon.tech) works well, or run `docker-compose up -d` for a local one).

```bash
# 1. Install dependencies
npm install

# 2. Configure the API: copy the example and fill in DATABASE_URL and the three secrets
cp apps/api/.env.example apps/api/.env

# 3. Create the database tables
npm run db:migrate

# 4. (Optional) Load a demo community of eight members
npm run db:seed

# 5. Run the web app and the API
npm run dev
```

The web app runs at `http://localhost:3000` and the API at `http://localhost:3001`.

Demo accounts are `<name>@demo.skillswap.test`; the shared password is `DEMO_PASSWORD` in [`seed.ts`](apps/api/prisma/seed.ts). `npm run db:seed:reset` removes them.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Run the API and web app in watch mode |
| `npm run build` | Production build of both apps |
| `npm run lint` | Lint both apps |
| `npm test` | API unit tests |
| `npm run test:e2e --workspace=apps/api` | API tests against the configured database |
| `npm run test:smoke --workspace=apps/api` | End-to-end HTTP checks against a running API with demo data (needs bash) |
| `npm run test:browser --workspace=apps/web` | Browser tests: sign up, post a skill request, sign out. Start the API and web app first; CI runs them against a throwaway Postgres |
| `npm run db:migrate` | Apply pending database migrations |
| `npm run db:seed` / `db:seed:reset` | Load or remove the demo community |

After changing [`schema.prisma`](apps/api/prisma/schema.prisma), create a migration from `apps/api` with `npx prisma migrate dev --name <change>`.

## Deployment

The web app deploys to **Vercel** and the API to **Render** (a [`render.yaml`](render.yaml) Blueprint is included), with **Neon** for PostgreSQL. Environment variables and step-by-step instructions are in [DEPLOYMENT.md](DEPLOYMENT.md).
