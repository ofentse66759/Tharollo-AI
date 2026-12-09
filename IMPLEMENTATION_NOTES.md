# Implementation plan and data quality report

## Implementation plan

1. Retain the existing CSV-backed research workspace and expose its current evidence with provenance caveats.
2. Add a distinct local demonstration workflow for student-submitted cases, advisory classification, collective participation and status updates.
3. Define a PostgreSQL starter schema and document the boundary between local demo and hosted deployment.
4. After the actual research bundle and EDA materials are available, validate their schema and reproduce analyses before adding those findings.
5. For production, implement identity, role authorization, RLS, secure attachments, notifications, referrals, model evaluation and institution-specific stakeholder workflows.

## Data quality findings

- Repository report is explicitly provisional: 2 source-reviewed protest events, 12 student grievance rows, 5 property-damage rows, and 15 response rows.
- Reference roster lists all 26 public universities; only 2 have a protest event row in this reviewed extraction. No national completeness claim is supported.
- Broader integrated candidates number 411 in the existing dashboard payload, are mixed-source leads, and need source/event validation. They are not a unique protest count.
- Reports identify intentionally missing dates, IDs, outcomes, cost itemisation, and event links. Unknown damage is not zero.
- The prompt's named PDF and EDA ZIP, including EDA_STORIES.md and notebooks, were not found. Their six analytical stories and model results therefore remain unverified and unreproduced.
- The existing data dictionary notes distinct reported, estimated, repair, claim, institutional and sector monetary scopes. Do not aggregate incompatible amounts.
