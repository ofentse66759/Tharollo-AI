# Run Tharollo AI on your computer (local setup)

This guide gets the **backend** (API, ML model, database) and the **frontend** (website) running on your own computer, and explains how **access codes** work. It takes about 15 minutes the first time.

> Never put access codes or API keys in GitHub, screenshots, slides or group chats. They belong only in `backend/.env` on your own computer, which git ignores.

---

## 1. What you need

Install these once. Check each one in a terminal:

| Tool | Version | Check with | Download |
|---|---|---|---|
| Git | any recent | `git --version` | https://git-scm.com |
| Node.js | **20 or newer** (22 recommended) | `node --version` | https://nodejs.org |
| Python | **3.11 or newer** (we use 3.13) | `python --version` | https://www.python.org (Windows: tick **"Add python.exe to PATH"**) |

You also need:
- **About 2 GB of free disk space** (the ML model alone is 86 MB, plus the Python and Node packages).
- **About 1 GB of free RAM** while both parts are running.
- **Two terminals** open at the same time: one for the backend, one for the frontend.
- **Optional:** an OpenAI API key, only if you want the "Ask Tharollo" chat guide. Everything else works without it.

No database server or Docker is needed locally. The backend creates a small database file by itself.

---

## 2. Get the code

The project is two repositories. Clone both into the same folder:

```powershell
git clone https://github.com/ofentse66759/Tharollo-AI.git
git clone https://github.com/ofentse66759/Tharollo-AI-2.0.git
```

| Folder | What it is | Runs on |
|---|---|---|
| `Tharollo-AI` | Frontend (Next.js website) | http://127.0.0.1:4176 |
| `Tharollo-AI-2.0` | Backend (Python FastAPI, ML model, database) | http://127.0.0.1:8000 |

Start the **backend first**, then the frontend.

---

## 3. Backend (terminal 1)

### 3.1 Install (first time only)

**Windows (PowerShell):**

```powershell
cd Tharollo-AI-2.0\Tharollo_AI\backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
copy .env.example .env
```

**macOS / Linux:**

```bash
cd Tharollo-AI-2.0/Tharollo_AI/backend
python3 -m venv .venv
./.venv/bin/python -m pip install -r requirements-dev.txt
cp .env.example .env
```

The install takes a few minutes.

### 3.2 Fill in `backend/.env` (first time only)

Open `Tharollo_AI/backend/.env` in any editor (VS Code, Notepad). Set these lines; section 5 explains them:

```
THAROLLO_SESSION_SECRET=<random text, at least 32 characters>
THAROLLO_CODE_SRC=<a code you choose>
THAROLLO_CODE_MANAGEMENT=<a code you choose>
THAROLLO_CODE_STAKEHOLDER=<a code you choose>
THAROLLO_CODE_SASRIA=<a code you choose>
THAROLLO_CODE_ADMIN=<a code you choose>
```

Optional, only for the "Ask Tharollo" guide (both are needed for it to turn on):

```
OPENAI_API_KEY=<your OpenAI key>
THAROLLO_ASSISTANT_MODEL=gpt-4o-mini
```

Leave the other lines as they are.

### 3.3 Start the backend (every time)

**Windows**, from `Tharollo-AI-2.0\Tharollo_AI\backend`:

```powershell
.\dev.ps1
```

If PowerShell says scripts are disabled, run this once and try again:
`Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

**macOS / Linux**, from the `Tharollo-AI-2.0` folder (the repository root):

```bash
set -a; source Tharollo_AI/backend/.env; set +a
export THAROLLO_MODEL_DIR="AIWhisperers_project/backend/model notebook/AI whisper EDA data/final_models"
export THAROLLO_DATASET_PATH="AIWhisperers_project/backend/model notebook/AI whisper EDA data/Cleaned_Master_Dataset.csv"
./Tharollo_AI/backend/.venv/bin/python -m uvicorn backend.main:app --app-dir Tharollo_AI --host 127.0.0.1 --port 8000 --reload
```

**Check that it works:** open http://127.0.0.1:8000/health. It should show `"status":"ok"`. The first start takes 10–30 seconds while the model loads.

Leave this terminal running.

On first start the backend creates its database at `Tharollo_AI/backend/.data/tharollo.db` and adds six fictional demo cases. To start over with a fresh database, stop the backend, delete that file, and start it again.

---

## 4. Frontend (terminal 2)

### 4.1 Install (first time only)

```powershell
cd Tharollo-AI
npm ci
copy .env.example .env.local
```

On macOS / Linux use `cp .env.example .env.local`.

`.env.local` contains one line, which tells the website where the backend is:

```
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000
```

Leave it as it is.

### 4.2 Start the frontend (every time)

```powershell
npm run dev
```

Open **http://127.0.0.1:4176** in your browser and leave this terminal running.

To stop either part, press **Ctrl+C** in its terminal.

---

## 5. Access codes

### Who needs a code

| Role | Code needed? |
|---|---|
| Student | **No.** Just pick it and continue. |
| SRC representative | Yes, `THAROLLO_CODE_SRC` |
| University management | Yes, `THAROLLO_CODE_MANAGEMENT` (sees **all** cases) |
| External stakeholder | Yes, `THAROLLO_CODE_STAKEHOLDER` |
| Sasria collaborator | Yes, `THAROLLO_CODE_SASRIA` |
| System administrator | Yes, `THAROLLO_CODE_ADMIN` |

### Where codes come from

**Nobody gives you local codes. You make them up yourself** and write them in your own `backend/.env` (step 3.2). The backend reads them when it starts.

1. Make a random code for each role.

   Windows (run once per code):
   ```powershell
   -join ((48..57)+(65..90)+(97..122) | Get-Random -Count 20 | % {[char]$_})
   ```
   macOS / Linux:
   ```bash
   openssl rand -base64 15
   ```
   Use the same command for `THAROLLO_SESSION_SECRET`, run twice and joined, so it has at least 32 characters.

2. Paste each code after its `=` in `backend/.env`, for example:
   ```
   THAROLLO_CODE_MANAGEMENT=k3J9xQ2mLp7RtV1aZ8Wc
   ```
   Don't use quotes or spaces. Codes are case-sensitive. (This example is made up; use your own.)

3. **Restart the backend** (Ctrl+C, then start it again as in step 3.3). Codes are only read at start-up.

4. On the website: go to **Login**, choose the role, enter **the code you wrote for that role**, then click **Continue to workspace**.

### Rules to know

- **Codes belong to the computer running the backend.** Your codes work only on your computer, and a teammate's work only on theirs. Each person sets their own in their own `.env`.
- **Local codes are not the live-site codes.** The live site (Render) has separate codes, held by the project owner. Ask them privately when you need one, for example for the demo.
- **A role with an empty code can't be used.** That's deliberate: it switches the role off.
- `THAROLLO_SESSION_SECRET` keeps you signed in when the backend restarts. If it's empty, everyone is signed out on every restart.
- **Changing a code signs out everyone** who used the old one, after you restart the backend.

### Trying the shared-case flow on one computer

You need two separate browser sessions, as if they were two devices:

1. **Normal window:** Login › **Student** › Report a concern. Type a fictional problem, click **Suggest topics**, then submit.
2. **Incognito / private window** (Ctrl+Shift+N): Login › **University management**, enter your management code. The report is in the queue. Open it and post a public reply.
3. **Back in the normal window:** the reply appears within about 15 seconds.

Use **fictional details only**. Never enter real student information.

---

## 6. Quick checklist

- [ ] `node --version` shows 20 or newer, and `python --version` shows 3.11 or newer
- [ ] Both repositories are cloned
- [ ] Backend: `.venv` created and requirements installed
- [ ] `backend/.env` created, with the session secret and five codes filled in
- [ ] Backend running, and http://127.0.0.1:8000/health shows `ok`
- [ ] Frontend: `npm ci` done and `.env.local` created
- [ ] Frontend running at http://127.0.0.1:4176
- [ ] Student login works, and a staff login works with your own code

---

## 7. Problems and fixes

| Problem | Fix |
|---|---|
| Banner: "The case service could not be reached", or Student login doesn't work | The backend isn't running. Start it (step 3.3) and check http://127.0.0.1:8000/health. |
| "Wrong access code" | Check for a typo, an extra space or the wrong case. Did you restart the backend after editing `.env`? Are you using **your** local code, not the live one? |
| A role is not available at login | Its `THAROLLO_CODE_…` line is empty in `.env`. Fill it in and restart the backend. |
| `python` not found (Windows) | Reinstall Python with **"Add python.exe to PATH"** ticked, then open a new terminal. |
| `dev.ps1 cannot be loaded … scripts is disabled` | Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once. |
| Port 8000 or 4176 is already in use | An old copy is still running. Close its terminal, or restart the computer. |
| The site works but shows no model data, and anyone can pick any role with no code | `.env.local` is missing or empty, so the site is in browser-only demo mode. Create it (step 4.1) and restart `npm run dev`. |
| "Ask Tharollo" is unavailable | `OPENAI_API_KEY` or `THAROLLO_ASSISTANT_MODEL` is empty in `.env`. This is optional. |
| Changed `.env.local` but nothing changed | Stop the frontend (Ctrl+C) and run `npm run dev` again. |
| Signed out after every backend restart | Set `THAROLLO_SESSION_SECRET` in `.env`. |

For the full picture (demo script, code map, deploying to Render and Netlify), see [TEAM-GUIDE.md](TEAM-GUIDE.md).
