# Architecture

```text
Browser (vanilla HTML/CSS/JS)
  ├── GET /api/dashboard ── local research CSVs (historical evidence)
  ├── /api/grievances and /api/live-analytics ── JSON store (demo cases)
  └── /api/classify ── transparent keyword baseline

Future deployment boundary: Next.js + authenticated FastAPI/NLP + Supabase PostgreSQL,
Storage and RLS. Migration starter: backend/migrations/001_izwi_core.sql.
```

The existing Node server and research UI were retained. Historical research and live platform activity have distinct routes and storage. The local server is a demonstration stack, not a production deployment. Before real use, add authenticated identity, server-side role checks, tested RLS for every table, encrypted object storage and upload scanning, consent and retention controls, audit trail, rate limits, secure secret management, error monitoring, and reviewed POPIA/institutional processes. Migrations enable default-deny RLS and selected policies; validate them in the target Supabase project and add remaining referral, notification and admin policies before deployment.

## NLP

`frontend/server.mjs` includes a deterministic keyword baseline. This is rule-based text matching, not a fitted TF-IDF/logistic-regression model. It produces suggestions and confidence heuristics only; no accuracy or F1 is reported. No student political activity or protest propensity is inferred.
