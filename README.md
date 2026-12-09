# Tharollo AI

Listen. Connect. Resolve.

Tharollo AI is a Next.js 15 prototype by The AI Whisperers (SMU) for the DIRISA Student Datathon Challenge 2026. It connects student reporting, SRC and university response, authorised external collaboration and Sasria aggregate insights. The research workspace is separate from the student experience.

## Run locally

Use Node.js 20 or newer.

```powershell
npm ci
npm run dev
```

Open http://127.0.0.1:4176. Choose a fictional role at `/login`. Browse campus listings and their sources at `/universities`.

```powershell
npm run check
npm run build
npm start
```

The App Router, in-repository styles and locally bundled Inter support Vercel's standard Next.js deployment. Import the repository into Vercel with its Next.js preset and default install/build settings. The optional `NEXT_PUBLIC_API_BASE_URL` only needs to be set if connecting a compatible service. When configured, the public entry button reads **Sign in**.

## Demonstration

1. Sign in as Student and report an unpaid NSFAS allowance affecting accommodation. Type a description or dictate it in a supported browser. Review the transcript and suggested topics, check the matching community concern, and join it or submit a new fictional report.
2. Switch to University Management, open the grievance queue, assign a responsible team and deadline, record a commitment, and propose a resolution with formal next steps.
3. Switch back to Student, open the concern and confirm the outcome or ask for further help.
4. As Sasria, review aggregate service-response delays, compare the 2016 reported-loss snapshot, or run an illustrative financial scenario.
5. As Administrator, see the monthly confirmed-resolution measure, browse research datasets and review the planned model pipeline.

The SRC role can create assisted reports with consent, prepare a reviewed memorandum and schedule engagement. External stakeholders see only assigned, non-confidential cases in their organisation's referral queue.

## Data and services

- `types/`, `data/`, `services/` and `lib/` define typed records, reference data, the mock service contract and shared helpers.
- `components/layout/app-provider.tsx` owns the fictional case state and role in browser storage. Route layouts demonstrate role-based navigation. They do not provide production-grade security. Use synthetic information only. Attachments are represented by filenames.
- The optional service adapter supports `POST /demo/session`, `/classify`, `/evidence/match` and `/grievances`. Deployment with real data requires server-side identity, permission checks, a private data store and secure uploads. The UI prototype does not implement those services.
- Historical cases identify their sources, verification and limitations. The 2016 reported-loss snapshot comes from [SAnews/DHET](https://www.sanews.gov.za/node/30536). SASRIA supplementary records stay offline for model work and testing.
- The earlier HTML demo is retained under `frontend/` and can be run separately with `npm run dev:legacy` on port 4177. Storage is separate from the Next.js prototype.
