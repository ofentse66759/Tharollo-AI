# Changelog

## [Unreleased] - 2026-12-09

### Changed
- Brand colour changed from orange to muted medium purple (`#9373D9`) in both themes: accent, focus ring, soft backgrounds, sidebar highlight, chart series 1 and the tagline animation. Buttons and accent text use deeper shades of the same purple (`#6B4FBB`, `#4C3591`), so text keeps at least 4.5:1 contrast. Chart series 4 changed from indigo to pink, so it can't be mistaken for the new purple. Status colours (amber warnings, green, red) are unchanged.
- Bright blues changed to vivid purple (`#A75BF2`): the student's chat bubbles (report page and "Ask Tharollo"), now with dark text (`#1D0A33`, 4.7:1), the tagline animation glow, and chart series 1. Chart series 3 changed from blue to gold, so it can't be mistaken for the purples. Navy headings, sidebar and footer are unchanged, and buttons stay `#6B4FBB` for readable white text.

### Added
- `LOCAL-SETUP.md`: step-by-step guide to running the backend and frontend on your own computer (Windows and macOS/Linux). It covers the tools to install, `backend/.env`, how to create and use local access codes, testing the shared-case flow with two browser windows, a checklist and troubleshooting. Linked from both READMEs and the team guide.
- `TEAM-GUIDE.md`: onboarding for new team members. It covers both repositories, roles and access codes (no secrets), local setup, tests, the demo script, the code map, deployment order and troubleshooting. Linked from the README.
- **Shared cases across devices** when `NEXT_PUBLIC_API_BASE_URL` is set. `components/layout/remote-store.ts` and `services/cases.ts` load the role-scoped workspace from the API, send every change there, and refresh every 15 s and on focus, so a report made on one device reaches management on another and replies come back. The `Store` interface is unchanged, so no screen needed rewriting. The original browser-only demo (`useLocalStore`) remains for builds without an API. The login screen asks staff roles for their access code; students need none, and their identity survives switching roles. A dismissible banner reports connection, session and permission problems. Consent and workspace notices now describe server storage in shared mode. Verified with two separate browser storages: a student's report on one appeared in management's queue on the other, and management's public reply appeared on the student's page without a reload.
- Animated home-page tagline ("Listen. Connect. Resolve."), CSS only, no new dependency. The words scan in with a blur and a brief chromatic glitch, a light sweep repeats every 7 s, and a signal line under the heading draws its three nodes in turn before a glowing pulse travels Listen → Connect → Resolve. Uses theme tokens (light and dark), stays a plain `<h1>` for screen readers (the SVG is `aria-hidden`), and shows the final state without animation under `prefers-reduced-motion`.
- Light/dark theme toggle in the public header and workspace sidebar. It follows the OS preference by default, remembers the choice, and sets the theme before first paint so pages don't flash.
- Shared public footer (brand, links, credits) and a compact workspace footer.
- Security headers and a Content-Security-Policy (`next.config.mjs`).
- `CHANGELOG.md`.

### Changed
- Accent colour changed from bright blue to orange (buttons, logo, links, highlights, active nav, primary chart series). Navy stays as the base colour for the sidebar and footer. Tokens were renamed `--blue`/`--blue-ink` → `--accent`/`--accent-ink`. Button, link and badge text meets WCAG AA contrast (4.5:1 or better) in both themes.
- Removed all user-facing "demo" wording. The entry button reads **Login** (previously "Demo login"/"Sign in"), "Switch demo role" became "Switch role", "Sign out of demo" became "Sign out", "Synthetic demo data" badges became "Sample data", and settings, reporting, FAQ and confidential-report copy were rewritten as product text. Signed-in users show their role name instead of "Demo …". Internal identifiers (`demo-student`, `/demo/session`) are unchanged.
- `app/globals.css` rebuilt on colour tokens with full dark-theme values. Hard-coded colours were removed from CSS, charts and the dashboard rings.
- Public pages, Settings, and the root error and not-found screens now share one frame (`SiteFrame`). The footer stays at the bottom of short pages, and Settings has the header and footer.
- Moved `/settings` into the `(public)` route group. The URL is unchanged.
- Route-group error, loading and not-found screens render inside their layout instead of nesting a second `<main>`.
- The workspace sidebar background now reaches the screen edge on wide monitors. Content is capped at 1440px.
- The public header is sticky and links to the campus directory.

### Added
- **Website guide**: an "Ask Tharollo" chat button on every page (`components/layout/site-assistant.tsx`) that answers questions about using the site and links to the right page. It appears only when the connected service reports the assistant is on. Conversations are kept only in the open widget, not in browser storage. Links are rendered only for same-site paths.
- `netlify.toml` for Netlify (Node 22, `npm run build`). A production build was verified locally.
- **Admin › Model evaluation** shows the real cross-validated results from the model service (`GET /model-evaluation`): the selected Sentence-BERT + Linear SVM, its headline metrics, a comparison table with Random Forest and Logistic Regression, and macro F1 per fold. Without a service it still shows the planned pipeline.
- **Admin › Research** fills the "Stakeholder response time" card and a by-year chart from `GET /monitoring/historical-response` (69 quote-verified records).
- Service methods `modelEvaluation()` and `responseHistory()`. Responses are shape-checked and malformed rows dropped.

### Fixed
- Connecting the local model API (`NEXT_PUBLIC_API_BASE_URL`) no longer breaks login and report submission. The adapter used to call `/demo/session`, `/evidence/match` and `/grievances`, which the model API does not provide. It now calls only `POST /classify`, keeps the other operations in the browser, and falls back to the built-in classifier if the service fails.

- The report page no longer says "no real AI model connected" when `NEXT_PUBLIC_API_BASE_URL` is set. It says suggestions come from the advisory model, with a built-in fallback.

### Security
- Classification responses from the connected service are shape-checked, and unknown categories are dropped before they reach the report form.
- Restored `localStorage` state is shape-validated. Corrupt or tampered data is discarded.
- Sign-in rejects unknown roles and organisations.
- Report, note and update text is length-capped in the state layer.
- The API base URL must be https (or localhost). Requests omit credentials, skip the cache, time out after 10s and require a JSON response.
- `rel="noopener noreferrer"` on the external-tab link.
- Fixed the high-severity PostCSS advisories (GHSA-qx2v-qp2m-jg93 and related) by overriding Next's bundled PostCSS to 8.5.34. `npm audit` now reports 0 vulnerabilities.
