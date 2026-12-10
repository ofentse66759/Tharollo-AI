# Tharollo AI

Listen. Connect. Resolve.

Tharollo AI is a Next.js 15 prototype by The AI Whisperers (SMU) for the DIRISA Student Datathon Challenge 2026. It connects student reporting, SRC and university response, authorised external collaboration and Sasria aggregate insights. The research workspace is separate from the student experience.

> **New to the project?** To run it on your computer, follow [LOCAL-SETUP.md](LOCAL-SETUP.md): what to install, starting the backend and frontend, and access codes. For the demo script, code map and deployment, see [TEAM-GUIDE.md](TEAM-GUIDE.md).

## Run locally

Use Node.js 20 or newer.

```powershell
npm ci
npm run dev
```

Open http://127.0.0.1:4176. Choose a role at `/login`. Browse campus listings and their sources at `/universities`.

```powershell
npm run check
npm run build
npm start
```

### Deploy to Netlify

`netlify.toml` sets the build (`npm run build`, Node 22); Netlify applies its Next.js runtime automatically. In Netlify, import the repository, then under **Site configuration › Environment variables** set `NEXT_PUBLIC_API_BASE_URL` to the backend's https URL (e.g. the Render service). The value is read at build time, for both the API calls and the Content-Security-Policy, so trigger a new deploy after changing it. On the backend, add the Netlify URL to `THAROLLO_ALLOWED_ORIGINS`.

With `NEXT_PUBLIC_API_BASE_URL` set, cases are **shared** through the API's database: a report made on one device reaches management on another, and replies come back within about 15 seconds. Students need no account. Staff roles enter the access code configured on the backend (`THAROLLO_CODE_<ROLE>`).

Without `NEXT_PUBLIC_API_BASE_URL` the site runs as a self-contained demo: cases stay in each browser, any role can be picked without a code, the built-in keyword classifier is used, and there is no model evaluation data or website guide.

## Appearance

Every page has a light/dark toggle (header on public pages, sidebar in workspaces). The first visit follows the operating-system preference; the choice is then stored in `localStorage` under `tharollo-theme`. All colours are CSS custom properties defined once per theme at the top of `app/globals.css`, so add any new colour as a token in **both** themes rather than as a literal. Charts read the same tokens.

Footers: public pages use `SiteFrame` (`components/layout/site-frame.tsx`), which keeps the footer at the bottom of short pages. Workspaces show a compact footer under the content column on every screen size.

## Security

- HTTP headers are set in `next.config.mjs`: Content-Security-Policy, `X-Frame-Options: DENY`, `nosniff`, Referrer-Policy, Permissions-Policy (microphone allowed only for voice dictation), COOP, and HSTS in production. `X-Powered-By` is disabled.
- The CSP allows inline scripts because the Next.js App Router emits inline bootstrap scripts. Removing `'unsafe-inline'` needs a per-request nonce from middleware, which makes every page dynamic. Do this before any deployment that holds real data.
- `NEXT_PUBLIC_API_BASE_URL` is accepted only over https (or http on localhost), and its origin is the only extra host in `connect-src`. Service calls send no cookies and time out after 10 seconds.
- Browser-stored state is shape-checked before it is restored and is discarded if it has been tampered with. Report titles, descriptions, notes and updates are length-capped in the state layer, not only in the form.
- `postcss` is pinned to a patched 8.5.x via `overrides` because Next 15 bundles a vulnerable copy. Run `npm run audit`.
- **Shared mode:** who may see and change each case is enforced by the API, not the browser. The session token is kept in `localStorage` and sent as a `Bearer` header, not a cookie, so there is no CSRF exposure. In exchange, the token is only as safe as the page is from script injection, which is another reason to tighten the CSP before handling real data.
- **Demo mode** (no API): role switching is a client-side demonstration, not access control.

## Demonstration

1. Sign in as Student and report an unpaid NSFAS allowance affecting accommodation. Type a description or dictate it in a supported browser. Review the transcript and suggested topics, check the matching community concern, and join it or submit a new fictional report.
2. Switch to University Management, open the grievance queue, assign a responsible team and deadline, record a commitment, and propose a resolution with formal next steps.
3. Switch back to Student, open the concern and confirm the outcome or ask for further help.
4. As Sasria, review aggregate service-response delays, compare the 2016 reported-loss snapshot, or run an illustrative financial scenario.
5. As Administrator, see the monthly confirmed-resolution measure, browse research datasets and review the planned model pipeline.

The SRC role can create assisted reports with consent, prepare a reviewed memorandum and schedule engagement. External stakeholders see only assigned, non-confidential cases in their organisation's referral queue.

## Data and services

- `types/`, `data/`, `services/` and `lib/` define typed records, reference data, the mock service contract and shared helpers.
- `components/layout/app-provider.tsx` exposes one `Store` interface to every screen, with two implementations chosen at build time. `remote-store.ts` is used when the API is configured: it loads the role-scoped workspace from `GET /workspace`, sends each change to the API and re-fetches, and refreshes every 15 seconds while the tab is visible and on focus. Connection or permission problems appear in a dismissible banner. `useLocalStore` is used without an API: the original browser-only demo. Drafts, theme and display preferences always stay in the browser. Attachments are represented by filenames.
- `services/cases.ts` is the client for the shared case store (`/session`, `/workspace`, `/cases…`, `/notifications/read`, `/meetings…`, `/nudges`). A student's session is kept separately, so switching to a staff role and back keeps the same student identity and reports.
- When `NEXT_PUBLIC_API_BASE_URL` is set (for the local API, `http://127.0.0.1:8000`), the frontend also uses: topic classification (`POST /classify`), the Model evaluation page (`GET /model-evaluation`), the Research page's response-time card (`GET /monitoring/historical-response`) and the "Ask Tharollo" website guide (`GET /assistant/status`, `POST /assistant`). If classification is unreachable or returns an unexpected response, the built-in keyword classifier is used and a console warning is logged. Categories the UI does not recognise are dropped. Historical-evidence matching ("Is this like yours?") still uses the curated list in `data/reference.ts`. Real data would additionally need per-person accounts, secure file uploads and a nonce-based CSP.
- Historical cases identify their sources, verification and limitations. The 2016 reported-loss snapshot comes from [SAnews/DHET](https://www.sanews.gov.za/node/30536). SASRIA supplementary records stay offline for model work and testing.
- The earlier HTML source is archived under `frontend/`.
