# TalentPilot AI — Recruitment Operating System

A working full-stack scaffold of the AI recruitment platform described in the
project brief: resume parsing, skill-based candidate ranking, adaptive
AI-style interview question generation, a real sandboxed coding assessment
engine (including debugging rounds), automated email notifications, and
real client-side interview-integrity signals (tab-switch/paste tracking).

This is a **working MVP with a real seeded dataset**, not a claim that every
feature in the original spec (WebRTC video proctoring, speech-to-text, S3,
Postgres+Redis at scale, a production LLM) is fully built out. Everything
included here actually runs end-to-end — see **"What's simplified"** below
for exactly what's scoped down and how to extend each piece.

## Quick start

Requires Node.js 18+.

### 1. Backend

```bash
cd backend
npm install
npm run seed   # populates 116 realistic resumes across 4 campaigns (see below)
npm run dev
```

Runs on `http://localhost:4000`. Data is stored in `backend/src/data/db.json`
(a JSON file via lowdb) — zero setup, no Postgres/Redis required. Uploaded
resumes are saved to `backend/uploads/`. A pre-seeded `db.json` ships in this
zip already, so you can skip `npm run seed` and start using the app
immediately — re-run it any time to reset to a clean 116-record dataset.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Runs on `http://localhost:3000`, talking to the backend via
`NEXT_PUBLIC_API_URL` in `frontend/.env.local`.

### 3. Log in with seeded accounts

| Role | Email | Password |
|---|---|---|
| Recruiter | `demo.recruiter@talentpilot.ai` | `Demo@1234` |
| Candidate | `candidate1@example.com` … `candidate6@example.com` | `Demo@1234` |

The recruiter account owns **4 campaigns** (Frontend Developer, Backend
Developer, Machine Learning Engineer, DevOps Engineer) already populated
with **116 parsed and ranked resumes** — open any campaign to see the full
ranked list, score breakdowns, and matched/missing skills immediately.
`candidate1`–`candidate6` each have a real pre-existing application you can
view at `/candidate/dashboard`.

### 4. Try the full flow yourself

1. Recruiter: open a campaign → **Upload resumes** (PDF/DOCX/TXT, or reuse
   files from `backend/sample-data/resumes/`) → see live parsing + ranking.
2. Click a candidate → **Generate personalized questions**, check the score
   breakdown and **email history** (auto-sent on shortlist/reject).
3. Candidate: `/apply` → apply to a role with a resume → `/candidate/dashboard`
   to track status → `/coding` to solve a problem (tab-switch and paste
   events are tracked live and shown to the recruiter).
4. Recruiter: `/dashboard/emails` — full log of every automated email sent.

## Project structure

```
talentpilot-ai/
├── backend/
│   ├── src/
│   │   ├── index.js              Express app entrypoint
│   │   ├── db/index.js           lowdb (JSON file) data layer
│   │   ├── middleware/auth.js    JWT auth middleware
│   │   ├── routes/               auth, campaigns, resumes, interviews, coding, emails
│   │   ├── seed/                 seed.js + resumeGenerator.js — builds the 116-record dataset
│   │   └── services/
│   │       ├── resumeParser.js   PDF/DOCX text extraction + field parsing
│   │       ├── ranking.js        explainable candidate scoring engine
│   │       ├── questionGenerator.js   resume-aware interview questions
│   │       ├── codeRunner.js     sandboxed JS execution + test scoring (incl. debug rounds)
│   │       └── emailService.js   templated email automation + log
│   ├── sample-data/resumes/      116 generated sample resume .txt files, by campaign
│   └── uploads/                  resumes uploaded through the live app
└── frontend/
    ├── app/                      Next.js App Router pages
    │   ├── dashboard/             recruiter: campaigns, candidates, email log
    │   ├── candidate/dashboard/   candidate: my applications
    │   ├── apply/                 candidate: browse + apply to open roles
    │   └── coding/                coding assessment with live integrity tracking
    ├── components/               Navbar, ScoreDial
    └── lib/api.js                typed fetch client for the backend
```

## What's fully working (verified end-to-end)

- **Auth**: JWT-based register/login for recruiter, candidate, and admin roles
- **Resume parsing**: real PDF/DOCX/TXT text extraction → name, email, phone,
  skills, experience years, GitHub/LinkedIn, projects, education signal
- **Ranking**: deterministic, explainable scoring (skill match, experience,
  projects, education) with a `reasons[]` array recruiters can audit
- **Bulk upload** (recruiter) and **self-apply** (candidate) both run through
  the identical parsing/ranking pipeline
- **Interview question generation**: resume-aware, skill- and project-derived
  questions with adaptive difficulty progression
- **Coding assessments**: 5 problems (3 build, 2 debugging-round) executed in
  a real sandboxed VM against hidden test cases, correctly scored
- **Interview integrity signals**: real browser-based tab-switch and
  paste-event tracking, timed and shown to the recruiter per submission
- **Email automation**: templated shortlist/rejection/offer/hold emails
  auto-sent on every status change, with a full recruiter-facing log
- **100+ record seeded dataset**: 116 resumes generated and run through the
  actual parsing/scoring code (not fake JSON), spread realistically across
  4 campaigns with a ~45% shortlist rate

## What's simplified (and how to extend it)

| Spec item | This build | To go further |
|---|---|---|
| AI resume parsing & ranking | Deterministic, explainable heuristics (regex + skill dictionary + weighted scoring) | Swap `services/ranking.js` and `resumeParser.js` for a Claude API call — same function signature, see comments in `questionGenerator.js` for the exact `fetch` pattern |
| AI interview questions | Template bank keyed by detected skills/projects | Replace `generateQuestions()` with an LLM call using the parsed resume + job description as context |
| Bulk resume processing | Synchronous, in-request | Add Redis + BullMQ: push each file as a job, process in a worker, emit progress over WebSocket |
| Database | JSON file via lowdb (zero setup) | Swap for PostgreSQL + Prisma — data access is already isolated in `src/db` and one file per route, so the swap is mostly mechanical |
| File storage | Local disk (`backend/uploads/`) | Swap `multer.diskStorage` for `multer-s3` pointed at an S3 bucket |
| Coding assessment | Real sandboxed execution (Node `vm`, timeout-limited) for JavaScript only | Add Docker-per-submission for multi-language support (Python, Java, C++, Go) with resource limits |
| Interview integrity | Real tab-switch + paste tracking (browser events) | Add WebRTC (`getUserMedia`/`getDisplayMedia`) for camera/screen monitoring and a face-count check via a lightweight vision model |
| Communication analysis | Not implemented | Add a speech-to-text step (e.g. Whisper) on recorded answers, then score pace/clarity from the transcript |
| Email delivery | Real automation logic + log, "sent" via console + DB record | Swap `emailService.sendEmail` body for `nodemailer` with a real SMTP/API provider — the trigger chain and templates don't change |
| Auth | JWT + bcrypt, email/password only | Add Google OAuth via `passport-google-oauth20` |

## Why these technologies (interview talking points)

- **Express + JWT**: minimal, well-understood auth flow — easy to reason
  about and to swap to NestJS's module system 1:1 if the team scales.
- **lowdb (JSON file) for the MVP DB**: zero infrastructure to demo the
  entire flow; the schema (`users`, `candidates`, `campaigns`, `resumes`,
  `interviews`, `submissions`, `emails`) maps directly onto Postgres tables.
- **Heuristic scoring engine**: explainable and deterministic — every score
  has a `reasons[]` array, which matters for fairness/auditability in
  hiring decisions, a real concern interviewers will ask about ("how do you
  avoid AI bias?").
- **`vm` module for code execution**: real sandboxing with a timeout, so
  submitted code can't hang the server or access the filesystem — the same
  pattern (minus true OS-level isolation) that judge systems like LeetCode
  use before adding container isolation for multi-language support.
- **Seed script that reuses production code**: `seed.js` doesn't fabricate
  JSON records — it generates resume text and pushes it through the exact
  same `parseResume`/`scoreResume` functions the live upload endpoint uses,
  so the 116-record dataset is a genuine proof the pipeline works at volume.

## API reference (backend)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | — | Create recruiter/candidate/admin account |
| POST | `/api/auth/login` | — | Log in, get JWT |
| POST | `/api/campaigns` | recruiter | Create hiring campaign |
| GET | `/api/campaigns` | recruiter | List own campaigns |
| GET | `/api/campaigns/public` | — | List open roles for candidates |
| POST | `/api/resumes/upload/:campaignId` | recruiter | Bulk upload + parse + rank resumes |
| POST | `/api/resumes/apply/:campaignId` | candidate | Self-apply with own resume |
| GET | `/api/resumes/mine` | candidate | List my own applications |
| GET | `/api/resumes/campaign/:campaignId` | recruiter | Ranked candidate list |
| PATCH | `/api/resumes/:id/status` | recruiter | Override AI decision (triggers email) |
| POST | `/api/interviews/generate/:resumeId` | any | Generate adaptive question set |
| POST | `/api/interviews/:id/answer` | any | Submit answer + rating, get next difficulty |
| GET | `/api/coding/problems` | any | List coding problems (build + debug) |
| POST | `/api/coding/submit` | any | Run code against hidden tests + log integrity signals |
| GET | `/api/emails` | recruiter | Full automated email log |
| GET | `/api/emails/resume/:resumeId` | any | Email history for one candidate |

## License

Built for personal/portfolio/interview use.

