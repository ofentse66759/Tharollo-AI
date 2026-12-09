# Local API

All bodies and responses are JSON. This local demonstration API has no authentication and must not be exposed to the public internet.

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/dashboard` | Historical dashboard payload from local project CSVs |
| GET | `/api/historical-analytics` | Curated event, grievance, damage and response counts with denominators and source-scope caveats |
| GET | `/api/grievances` | Live demonstration cases |
| POST | `/api/grievances` | Create case; requires `university`, `title`, `description`; accepts `campus`, `requestedResolution`, `category`, `confidential` |
| POST | `/api/classify` | Rule-based advisory classification; body `{ "text": "..." }` |
| POST | `/api/grievances/{id}/join` | Increment demonstration collective participant count |
| POST | `/api/grievances/{id}/update` | Demo status update; accepts `status`, optional `text`, `author` |
| GET | `/api/live-analytics` | Counts derived from live demo records only |
| GET | `/api/alerts` | Explainable alerts from overdue demo commitments and unresolved collectives |
| POST | `/api/grievances/{id}/response` | Add a demonstration stakeholder response |
| POST | `/api/grievances/{id}/referral` | Record a stakeholder referral |
| POST | `/api/grievances/{id}/tasks` | Add a commitment; optional ISO `dueAt` enables overdue alerts |
| POST | `/api/grievances/{id}/resolution` | Record student satisfaction; false reopens the case |
| GET | `/api/grievances/{id}/similar` | Return live match count and source-linked historical grievance matches |
| POST | `/api/whatsapp/simulator` | Consent-gated simulated message; requires unique `messageId`, university and text |

Creation returns HTTP 201 and a unique `IZW-year-token` case reference. Invalid input returns 400; missing case returns 404. Supported update statuses: Under Review, Assigned, In Progress, Awaiting Feedback, Resolved, Reopened. This local API is not OpenAPI/FastAPI and does not implement production identity, secure attachments, notification delivery, or real WhatsApp webhooks.

The local WhatsApp simulator deduplicates by `messageId`; it does not send or receive WhatsApp messages. The demo API has no authentication. Do not expose it to external users.
