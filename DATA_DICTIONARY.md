# Data dictionary and evidence status

The current app uses the actual schemas described in `FROM_NOISE_TO_NARRATIVE/reports/Data_Dictionary.md` and `reports/Data_Quality_Report.md`. The curated evidence is stored in separate CSV tables for university reference, protest events, grievances, property damage, and stakeholder responses. Missing values remain unknown; monetary scopes are not combined.

| Dataset | Current reviewed row count in provisional report | Use and limits |
|---|---:|---|
| University reference | 26 | Roster coverage, not event coverage |
| Protest events | 2 | Source-reviewed events in the current extraction |
| Student grievances | 12 | Source-reported themes, not a representative survey |
| Property damage | 5 | Scope varies; amounts must not be summed without reconciliation |
| Stakeholder responses | 15 | Response records, not necessarily distinct cases |

The multi-million-byte integrated candidate CSV is a mixed-source review queue. Its source mentions are not equivalent to unique protests. Event cluster IDs and the exact requested EDA schemas were not available in the uploaded named bundle, so the six requested EDA stories and event-cluster validation metrics are not claimed as reproduced. Do not infer a zero event or zero loss from absent rows.

Live demo records are separate JSON objects with `reference`, `university`, `campus`, `title`, `description`, `category`, AI suggestion and confidence, `stakeholder`, `confidential`, `status`, participant count, timestamps, responses, referrals, action tasks, resolution feedback and optional WhatsApp simulator provenance. They are synthetic demonstration activity and never enter the historical research tables. Local list and aggregate routes omit records marked confidential; this demo filter does not replace authenticated access controls.
