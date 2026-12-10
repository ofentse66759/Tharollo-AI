# Tharollo AI: team guide

Read this first if you are new to the project. It explains what the project is, how to run it on your computer, how access codes work, how to run the demo, and how to deploy. No secrets are written here, and none should ever be added.

---

## 1. What the project is

Tharollo AI is a prototype for the DIRISA Student Datathon. Students report campus concerns; university teams respond; everyone sees progress.

It is two GitHub repositories that work together:

| Part | Repository | Tech | Hosted on |
|---|---|---|---|
| **Frontend** (the website) | `ofentse66759/Tharollo-AI` | Next.js | Netlify |
| **Backend** (API, ML model, database) | `ofentse66759/Tharollo-AI-2.0` | Python FastAPI | Render (API + Postgres) |

The website calls the backend for topic suggestions (the ML model), the "Ask Tharollo" guide (OpenAI), and **shared cases**: a report made on one device reaches management on another.

All data in the prototype must be **fictional**. Never type real student information.

---

## 2. Roles and access codes

| Role | Needs a code? | Sees |
|---|---|---|
| Student | **No** | Only their own reports, plus anonymised community concerns |
| SRC representative | Yes | Collective, non-confidential cases |
| University management | Yes | **Everything**, including confidential cases |
| External stakeholder | Yes | Non-confidential cases referred to their organisation |
| Sasria collaborator | Yes | Anonymised totals only |
| System administrator | Yes | Anonymised totals, datasets, model pages |

**How codes work:**

- Nobody issues codes. **Whoever runs the backend chooses them** and stores them as environment variables named `THAROLLO_CODE_SRC`, `THAROLLO_CODE_MANAGEMENT`, `THAROLLO_CODE_STAKEHOLDER`, `THAROLLO_CODE_SASRIA` and `THAROLLO_CODE_ADMIN`.
- On your own computer, they go in `Tharollo_AI/backend/.env` (step 3.3). On the live site, they are set in the Render dashboard (section 6).
- Local codes and live codes are **different**. A code from your laptop does not work on the live site.
- A role with no code set is switched off, so nobody can sign in as that role.
- Codes are case-sensitive.
- **Live-site codes are held by the project owner.** Ask them privately for the one you need (usually management, for the demo).

**Rules:**

- Never put a code in GitHub, a screenshot, a slide, or a group chat. Send codes person to person.
- Give people only the code for their own role. The management code opens every case.
- To revoke a code (it leaked, or someone left), the owner changes it in Render and saves. Everyone using the old code is signed out.

---

## 3. Run it on your computer

> The full step-by-step version, including macOS/Linux commands and a troubleshooting table, is in [LOCAL-SETUP.md](LOCAL-SETUP.md). Below is the short version.

### 3.1 Install once

- **Git**
- **Node.js 20 or newer** (22 recommended)
- **Python 3.13** (3.11+ works)
- Windows PowerShell (the commands below are for Windows)

### 3.2 Get the code

```powershell
git clone https://github.com/ofentse66759/Tharollo-AI.git
git clone https://github.com/ofentse66759/Tharollo-AI-2.0.git
```

### 3.3 Backend (terminal 1)

```powershell
cd Tharollo-AI-2.0\Tharollo_AI\backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
copy .env.example .env
```

Open `backend\.env` in an editor and fill in:

```
THAROLLO_SESSION_SECRET=<random text, at least 32 characters>
THAROLLO_CODE_SRC=<a code you choose>
THAROLLO_CODE_MANAGEMENT=<a code you choose>
THAROLLO_CODE_STAKEHOLDER=<a code you choose>
THAROLLO_CODE_SASRIA=<a code you choose>
THAROLLO_CODE_ADMIN=<a code you choose>
OPENAI_API_KEY=<optional: only needed for "Ask Tharollo">
```

Write values with no quotes and no spaces. To make a random code, run this once per code:

```powershell
-join ((48..57)+(65..90)+(97..122) | Get-Random -Count 20 | % {[char]$_})
```

Start the backend:

```powershell
.\dev.ps1
```

Check that it works: open http://127.0.0.1:8000/health, which should show `"status":"ok"`.

`.env` is ignored by git, so your codes and keys stay on your computer. The backend keeps its local database in `backend\.data\tharollo.db`, which is also ignored by git. Six fictional demo cases are added the first time it starts.

### 3.4 Frontend (terminal 2)

```powershell
cd Tharollo-AI
npm ci
copy .env.example .env.local
npm run dev
```

`.env.local` already points to the local backend (`NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000`). Open http://127.0.0.1:4176 and go to **Login**.

- **Student:** pick it and continue. No code is needed.
- **Any other role:** pick it and enter the code **you** wrote in your `backend\.env`.

If you leave `NEXT_PUBLIC_API_BASE_URL` empty, the site runs as a browser-only demo: no codes, no shared cases, and a simpler built-in classifier.

### 3.5 Tests (before you push)

```powershell
# backend, from Tharollo-AI-2.0\Tharollo_AI
.\backend\.venv\Scripts\python.exe -m pytest tests -q

# frontend, from Tharollo-AI
npm run check
npm run build
```

All must pass. Update `README.md` and `CHANGELOG.md` when you change behaviour.

---

## 4. Running the demo

Use the **live site**, not a laptop. It works from any computer or phone and everyone shares one database.

**Before the demo:**

1. Get the live management code from the project owner, privately. Save it in your phone notes or a password manager. Do **not** open the codes file on a projected screen.
2. Do a full rehearsal on the live site the day before.

**The flow (about 3 minutes):**

1. **Window 1, normal Chrome:** open the site, choose **Login › Student**, then **Report a concern**. Type a fictional problem, such as "NSFAS allowance not paid, can't pay rent". Click **Suggest topics** to show the ML model's suggestion, then submit.
2. **Window 2, Incognito (Ctrl+Shift+N):** open the site, choose **Login › University management**, and paste the code. The new report is in the grievance queue. Open it, assign a team, and post a public reply.
3. **Back in window 1:** within about 15 seconds the reply appears, and the notification count goes up. This shows two devices sharing one system.
4. Optional extras: **Ask Tharollo** (the website guide), **Admin › Model evaluation**, and **Sasria** (anonymised totals).

If judges want to try it themselves, give them a code privately, then change it in Render afterwards.

---

## 5. Where things are (code map)

**Frontend (`Tharollo-AI`):**

- `app/`: pages, one folder per role (`(student)`, `(management)`, and so on)
- `components/features/`: screens (report, queue, login, and so on)
- `components/layout/app-provider.tsx`: the app's data store. It uses `remote-store.ts` when an API is configured, otherwise the browser-only demo.
- `services/`: calls to the backend (`cases.ts` for shared cases, `index.ts` for the model and the assistant)
- `app/globals.css`: all colours, defined at the top for light and dark themes (brand purple `#9373D9` / `#A75BF2`)

**Backend (`Tharollo-AI-2.0/Tharollo_AI`):**

- `backend/main.py`: wires everything together
- `backend/cases/`: shared cases, with the rules of who sees what in `domain.py` and the database in `sql_repository.py`
- `backend/identity.py`: sign-in and access codes
- `backend/assistant/`: the "Ask Tharollo" website guide
- `backend/classifier.py`, `onnx_encoder.py`: the ML model
- `tests/`: the test suite (70 tests)
- `render.yaml`, `Dockerfile` (repository root): deployment

---

## 6. Deploying (project owner)

Deploy in this order:

1. **Render (backend + database):** New › Blueprint › `Tharollo-AI-2.0`. Fill in the five `THAROLLO_CODE_*` values (key = variable name, value = the code only, no quotes or spaces), `OPENAI_API_KEY`, and `THAROLLO_ALLOWED_ORIGINS` (use a placeholder for now). Wait for **Live**, then check `https://<render-url>/health`. Render creates `DATABASE_URL` and `THAROLLO_SESSION_SECRET` itself, so don't add them.
2. **Netlify (frontend):** Add new site › Import from GitHub › `Tharollo-AI`. Set `NEXT_PUBLIC_API_BASE_URL` to the Render URL, then deploy.
3. **Connect them:** in Render, set `THAROLLO_ALLOWED_ORIGINS` to the exact Netlify URL (no trailing slash), then save.
4. **Test:** run the demo flow in section 4 on the live site.

Pushing to `main` redeploys both sites automatically. Work on a branch and merge when the tests pass.

Cost: Render API (starter) about $7/month and Postgres (basic-256mb) about $6/month. Netlify is free. Render's free Postgres is deleted after 30 days, so don't use it for anything you want to keep.

---

## 7. Troubleshooting

| Problem | Fix |
|---|---|
| Student can't log in, or a "case service could not be reached" banner shows | The backend isn't running or can't be reached. Locally, start `.\dev.ps1`. Live, check that Render shows **Live**. |
| "Wrong access code" | Check for a typo, an extra space, or the wrong case. Make sure you're using the right **environment's** code (local vs live). |
| A role says it isn't available | No code is set for that role in `.env` or in Render. |
| Live site: requests are blocked (CORS error in the browser console) | `THAROLLO_ALLOWED_ORIGINS` in Render doesn't exactly match the Netlify URL. |
| Changed `NEXT_PUBLIC_API_BASE_URL` but nothing changed | It's read at build time. Trigger a new Netlify deploy, or restart `npm run dev` locally. |
| "Ask Tharollo" says it's unavailable | `OPENAI_API_KEY` isn't set, or the key has run out of credit. |
| Reports from my laptop don't show on the live site | Expected: each computer has its own local database. The live site has its own. |
