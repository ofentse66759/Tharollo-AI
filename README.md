# Tharollo AI · Student grievance-resolution demonstration

Tharollo AI is a public-site prototype showing how a student concern can move from reporting and classification to coordinated institutional action and a student-confirmed outcome. **It is a demonstration, not a production service.** All cases and performance figures shown in the demo are fictional and synthetic.

## Run locally

1. Install Node.js 20 or newer.
2. In VS Code, open this project folder and run `npm run dev` in the integrated terminal (or use the existing VS Code task).
3. Open <http://localhost:4176>.

The interactive demonstration saves synthetic case data in this browser's `localStorage`. It does not submit cases to the server. Use **Reset demo data** in the demo to restore the fictional examples, or clear this site's browser data to remove locally created cases. The server continues to provide a read-only historical research summary from the supplied files. The research corpus and browser demo data are separate.

## Demo roles

- **Students:** create individual or collective concerns, mark a concern confidential, correct the keyword category suggestion, join shared concerns, view timelines, message management and confirm or question a resolution.
- **SRC representatives:** view non-confidential cases, inspect synthetic category patterns and record an engagement recommendation.
- **University management:** view incoming and overdue cases, assign a responsible unit and deadline, update status, respond to students and create action plans with an owner, due date and steps.
- **Sasria representatives:** view aggregated synthetic insights only. This role cannot open individual cases. Confidential cases are excluded from SRC and Sasria views.

Case updates create role-relevant notifications inside the demonstration. Status and timeline entries include Submitted, Classified, Assigned, Under Review, Action Plan, Awaiting Student Feedback and Resolved. The success measure is cases students confirm as resolved each month.

## Rights, privacy and limits

- Do not enter real personal information or real grievance details. This prototype has no secure authentication or production case protections.
- Confidential demo cases are not shown to SRC or Sasria. The demo does not collect political affiliation, score protest risk or monitor political activity. Peaceful protest remains a legitimate right.
- The category helper is a transparent keyword baseline, not a trained AI model or institutional decision-maker.
- There are no official integrations with universities, NSFAS or DHET. The demo does not submit an official complaint or guarantee a response.
- Historical research is source-based but incomplete and descriptive. It is not a census, an estimate of prevalence or evidence of current institutional performance. Historical data is not merged with synthetic demo figures.

## Historical research source

The read-only `/api/historical-analytics` endpoint recalculates analysis from local historical research files when available. Research datasets and source documents are not included in this source repository; add approved files locally to enable historical analysis. Its source coverage, verification status, limitations and provenance are shown separately on the Research section. Missing local research files do not affect the synthetic demonstration.

## Project structure

- `frontend/index.html` and `frontend/styles.css` — public information site and responsive visual system.
- `frontend/src/app.js` — demo orchestration, role switching and browser events.
- `frontend/src/views/` — role-specific Student, SRC, University Management and Sasria views.
- `frontend/src/components/case-card.js` — shared case, timeline, action and metrics components.
- `frontend/src/store.js` and `frontend/src/classifier.js` — browser-only synthetic data and explainable keyword baseline.
- `frontend/server.mjs` — local static server and read-only historical research endpoint. Earlier server-backed grievance write routes return `410 Gone`.
- `backend/` and `FROM_NOISE_TO_NARRATIVE/` — supplied historical/research materials and legacy project assets.
