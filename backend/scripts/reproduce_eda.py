"""Reproduce six data-driven EDA stories from the supplied cleaned master CSV."""
from __future__ import annotations

import json
import sys
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
BUNDLE = ROOT / "backend" / "data" / "provided" / "eda_bundle"
RAW = BUNDLE / "Master_Dataset.csv"
CLEAN = BUNDLE / "Cleaned_Master_Dataset.csv"


def records(frame: pd.DataFrame) -> list[dict]:
    return frame.where(pd.notna(frame), None).to_dict(orient="records")


def main() -> None:
    raw = pd.read_csv(RAW, dtype=str, low_memory=False)
    clean = pd.read_csv(CLEAN, low_memory=False)
    tables = {name: group.dropna(axis=1, how="all").copy() for name, group in clean.groupby("Table")}
    aliases = {
        "University of Capetown": "University of Cape Town",
        "University of Free State": "University of the Free State",
        "Free State University": "University of the Free State",
        "Vaal University": "Vaal University of Technology",
    }
    for table in tables.values():
        if "University" in table:
            table["University"] = table["University"].replace(aliases)

    universities = tables["Universities"].set_index("University")
    public = set(universities.index)
    event_reports = tables["Protest_Events"]
    verified_reports = event_reports[event_reports["Validation_Status"].ne("Unverified")].copy()
    protests = verified_reports.drop_duplicates("Event_Cluster_ID").copy()
    public_protests = protests[protests["University"].isin(public)].copy()
    in_scope = public_protests[pd.to_numeric(public_protests["Event_Year"], errors="coerce").between(2010, 2026)].copy()

    grievance_rows = tables["Grievances"]
    eligible_event_ids = set(verified_reports["Event_ID"].dropna())
    grievances = grievance_rows[grievance_rows["Event_ID"].isin(eligible_event_ids)].drop_duplicates(
        ["Event_Cluster_ID", "Grievance_Category"]
    )
    grievances = grievances[
        grievances["University"].isin(public)
        & pd.to_numeric(grievance_rows["Event_Year"], errors="coerce").reindex(grievances.index).between(2010, 2026)
    ].copy()
    grievances["Event_Year"] = pd.to_numeric(grievances["Event_Year"], errors="coerce")
    grievances = grievances[grievances["Grievance_Category"].ne("Other")].copy()
    periods = [2009, 2014, 2016, 2019, 2022, 2026]
    labels = ["2010-14", "2015-16", "2017-19", "2020-22", "2023-26"]
    grievances["Period"] = pd.cut(grievances["Event_Year"], periods, labels=labels)
    share = pd.crosstab(grievances["Grievance_Category"], grievances["Period"], normalize="columns").mul(100)
    period_n = grievances.groupby("Period", observed=False)["Event_Cluster_ID"].nunique()
    recurrence_counts = grievances.groupby(["University", "Grievance_Category"])["Event_Year"].nunique()
    recurrence = (recurrence_counts.ge(2).groupby(level="Grievance_Category").mean().mul(100))

    enrolment = pd.to_numeric(universities["Student_Enrolment"], errors="coerce")
    university_counts = public_protests["University"].value_counts()
    per_10k = (university_counts / enrolment.reindex(university_counts.index) * 10_000).dropna().sort_values(ascending=False)

    damage = tables["Property_Damage"].copy()
    damage_cost = pd.to_numeric(damage["Damage_Cost_ZAR"], errors="coerce")
    reported_cost = pd.to_numeric(damage["Damage_Cost_ZAR_Reported"], errors="coerce")
    real_cost = pd.to_numeric(damage["Damage_Cost_ZAR_2025"], errors="coerce")
    official = damage[damage["Cost_Scope"].eq("Official university total") & reported_cost.notna()].copy()
    official["ReportYear"] = pd.to_numeric(official["Report_Date"].astype(str).str[:4], errors="coerce")
    o16 = official[official["ReportYear"].eq(2016)].copy()
    o16_real = real_cost.reindex(o16.index).groupby(o16["University"]).sum().sort_values(ascending=False)
    o16_nominal = reported_cost.reindex(o16.index).sum()
    total_2021 = reported_cost.reindex(official.index)[
        official["ReportYear"].eq(2021) & official["Protest_Related"].eq("Yes")
    ].sum()

    known_damage = in_scope[in_scope["Property_Damage"].isin(["Yes", "No"])]
    responses = tables["Stakeholder_Responses"]
    responses = responses[responses["Event_ID"].isin(eligible_event_ids)]
    response_known = responses[responses["Resolution_Status"].isin(["Resolved", "Unresolved", "Ongoing"])].copy()
    response_summary = response_known.groupby("Intervention_Type")["Resolution_Status"].agg(
        n="size", resolved_rate=lambda values: values.eq("Resolved").mean()
    )
    response_freq = responses["Intervention_Type"].value_counts()
    known_delays = responses[
        responses["Response_Delay_Method"].isin(["Reported", "Calculated from dates"])
    ]
    police = {}
    for outcome in ["Injuries_Reported", "Arrests_Reported"]:
        subset = public_protests[
            public_protests[outcome].isin(["Yes", "No"])
            & public_protests["Police_Involved"].isin(["Yes", "No"])
        ]
        police[outcome] = {
            actor: {"n": int(len(group)), "reported_yes": int(group[outcome].eq("Yes").sum()),
                    "rate": float(group[outcome].eq("Yes").mean())}
            for actor, group in subset.groupby("Police_Involved")
        }

    year_counts = protests[
        pd.to_numeric(protests["Event_Year"], errors="coerce").between(2008, 2026)
    ]["Event_Year"].astype(int).value_counts().sort_index()
    raw_tables = raw["Table"].value_counts().to_dict()
    cleaned_tables = clean["Table"].value_counts().to_dict()
    report = {
        "dataset": {
            "raw": {"rows": len(raw), "columns": len(raw.columns), "tableCounts": raw_tables},
            "cleaned": {"rows": len(clean), "columns": len(clean.columns), "tableCounts": cleaned_tables},
            "rowsRemoved": len(raw) - len(clean),
            "eventReports": len(event_reports), "notUnverifiedEventReports": len(verified_reports),
            "distinctVerifiedEventClusters": int(protests["Event_Cluster_ID"].nunique()),
            "publicUniversityClusters": int(public_protests["Event_Cluster_ID"].nunique()),
            "publicInScope2010_2026Clusters": int(in_scope["Event_Cluster_ID"].nunique()),
            "cleaningLogRepresentativeRows": int(clean["Is_Protest_Representative"].sum()),
            "exactDuplicateRows": int(clean["Is_Exact_Duplicate"].sum()),
            "verificationCounts": event_reports["Validation_Status"].value_counts(dropna=False).to_dict(),
            "damageScopeCounts": damage["Cost_Scope"].value_counts(dropna=False).to_dict(),
            "reportedVersusImputedDamageRows": {
                "reported": int((~damage["Damage_Cost_Imputed"].astype(bool)).sum()),
                "imputed": int(damage["Damage_Cost_Imputed"].astype(bool).sum()),
                "reported_cost_nonmissing": int(reported_cost.notna().sum()),
                "analysis_cost_nonmissing": int(damage_cost.notna().sum()),
            },
        },
        "stories": {
            "1_protest_waves": {
                "unit": "distinct Event_Cluster_ID among non-Unverified event records; all institutions, 2008-2026",
                "yearCounts": {str(int(year)): int(count) for year, count in year_counts.items()},
                "reportedStoryCounts": {str(y): int(year_counts.get(y, 0)) for y in [2015, 2016, 2025, 2026]},
                "sourceRows": int(len(event_reports)),
            },
            "2_grievance_shift": {
                "unit": "public university protest-cluster/category pairs, 2010-2026; one category counted once per cluster",
                "nClustersByPeriod": {str(k): int(v) for k, v in period_n.items()},
                "percentByCategoryAndPeriod": {str(cat): {str(period): round(float(val), 1) for period, val in row.items()} for cat, row in share.iterrows()},
                "categoryCounts": {str(k): int(v) for k, v in grievances["Grievance_Category"].value_counts().items()},
            },
            "3_institutionRates": {
                "denominator": "Student_Enrolment in Universities table (2021 headcount per notebook); all verified public protest clusters in available period",
                "per10k": [{"university": str(name), "protests": int(university_counts[name]), "enrolment": int(enrolment[name]), "rate": round(float(rate), 1)} for name, rate in per_10k.items()],
            },
            "4_damage": {
                "official2016NominalZAR": round(float(o16_nominal), 2),
                "official2016Real2025ZAR": round(float(o16_real.sum()), 2),
                "universitiesWith2016OfficialRows": int(o16["University"].nunique()),
                "top2Share": float(o16_real.head(2).sum() / o16_real.sum()),
                "top3Share": float(o16_real.head(3).sum() / o16_real.sum()),
                "topUniversities2025ZAR": [{"university": str(k), "amount": round(float(v), 2)} for k, v in o16_real.items()],
                "official2021ProtestRelatedNominalZAR": round(float(total_2021), 2),
                "reportedDamageRows": int(reported_cost.notna().sum()), "imputedDamageRows": int(damage["Damage_Cost_Imputed"].astype(bool).sum()),
                "costsNotSummedAcrossScopes": True,
            },
            "5_police_associations": {"unit": "public in-scope protest clusters with known police and outcome status", "outcomes": police,
                                      "interpretation": "Descriptive association; cannot establish cause."},
            "6_response_outcomes": {
                "responseRowsLinkedToNonUnverifiedEvents": int(len(responses)),
                "responsesWithKnownOutcome": int(len(response_known)),
                "byIntervention": [{"intervention": str(name), "nKnownOutcome": int(row.n), "resolvedRate": round(float(row.resolved_rate), 4), "allResponseRows": int(response_freq.get(name, 0))} for name, row in response_summary[response_summary["n"].ge(6)].sort_values("resolved_rate").iterrows()],
                "reportedOrCalculatedDelayCount": int(len(known_delays)),
                "interpretation": "Descriptive association, not a causal effect; outcomes are missing for many response rows.",
            },
        },
        "claimReconciliation": {
            "EDA_STORIES_claimed_verified_clusters": 619,
            "reproduced_verified_clusters": int(protests["Event_Cluster_ID"].nunique()),
            "EDA_STORIES_claimed_public_clusters": 582,
            "reproduced_public_clusters": int(public_protests["Event_Cluster_ID"].nunique()),
            "cleaningLogRepresentativeRows": int(clean["Is_Protest_Representative"].sum()),
            "note": "The EDA_STORIES.md figures do not match the supplied cleaned CSV. Keep the CSV-derived values and disclose the mismatch; do not silently alter records.",
        },
        "limitations": [
            "Reported records are shaped by source and media coverage; not a census of protest activity.",
            "The 2026 records are a partial year through the supplied dataset's cutoff.",
            "Missing and Unknown values are excluded from known-case percentages, never converted to zero.",
            "Reported and imputed amounts remain separate; 2016 institutional totals are not added to event-level or sector-level costs.",
            "Enrolment is an approximate/institution-year denominator and not a measure of students involved in protest.",
            "Association is not causation; response outcome groups have small denominators.",
        ],
    }
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    text = json.dumps(report, indent=2, ensure_ascii=False, default=str)
    if out:
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(text + "\n", encoding="utf-8")
    print(text)


if __name__ == "__main__":
    main()
