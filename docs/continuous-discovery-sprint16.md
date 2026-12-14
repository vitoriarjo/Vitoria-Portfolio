# Sprint 16 — Continuous Discovery

## Purpose and current evidence
The portfolio is in operation; optimize its usefulness for professional evaluation rather than page volume. Sprint 15's 78/78 automated scenarios passed before merge. Historical November 2026 aggregate (44 pageviews, 30 analytics identities, 32 sessions, three case opening clicks and one WhatsApp click) predates s15. These counts are not a current conversion baseline or recruiter sample. Live PostHog project identity remains unconfirmed; no ingestion verification, validated baseline, interviews or opportunities have been collected by this sprint.

## Weekly cadence (proposed)
Monday: verify the source, query the previous complete seven-day UTC window using the s15 measurement contract and log data gaps. If unavailable, mark blocked, never zero. During the week: invite one or two relevant voluntary participants; observe a short task session or solicit asynchronous feedback. Friday: consolidate anonymized patterns, compare with hypotheses, decide one next step (retain, adjust, discard or collect more). Review opportunity stage changes privately; do not publish names, companies, messages, recordings or raw identifiers. After four comparable weeks of verified collection, reassess trend and volume before deciding whether a controlled experiment is feasible.

## Research protocol
Initial target: five voluntary sessions (proposed mix: three recruiters and two Product leaders; not statistically representative). Invite directly, without mass outreach. Ask permission for notes, explain voluntary purpose and allow withdrawal; do not record unless separately agreed. Start with neutral tasks, do not lead or teach the solution:
1. Spend up to 30 seconds on the Home; describe the role, strengths and business value in your own words.
2. Find a case that demonstrates the capability most relevant to a realistic role. Explain the evidence you would use and what remains unclear.
3. Find the CV and a professional contact method; report any friction.
4. What information would you need to decide whether to schedule a conversation?
Observe independent completion, assisted completion, failure, time and relevant friction; only count voluntary task attempts in denominators. Async feedback is not a timed task. Ask what contradicted expectations. Do not include employer confidential information or third-party data. The public invitation opens a draft in the visitor's mail app; it is not a submitted response. Analytics records discovery_feedback_opened only; excluded from professional intent, CTA exposure and email_clicked custom event. No auto-send.

## Opportunity backlog
| ID | Priority | Hypothesis | Next evidence | Proposed decision rule | Status |
|---|---|---|---|---|---|
| H01 | P0 | Instrumentation supports reliable decisions | Verify project/API key match privately, receipt, session ID coverage, internal exclusion, canonical routes and click vs exposure | If validation fails, keep blocked; start first complete baseline week only after validation | Blocked |
| H02 | P1 | Role and impact are understood in 30 seconds | Five voluntary task sessions; record independently understood role/value, missing evidence | If at least two independent participants show the same confusion, prioritize one targeted copy change; re-test qualitatively | Planned |
| H03 | P1 | Hero/contact and summary CV shortcuts reduce friction | Independent CV/contact task completion; CTA exposure/click and case exploration (s15) | Fix repeated navigation failures; no causal uplift claim from small samples or pre/post | In observation, effect unverified |
| H04 | P2 | Curated cases help find relevant competencies | Case selection, rationale, repeated navigation barriers | Reorder or rename only with repeated qualitative evidence and, when available, comparable exposure | Planned |
| H05 | P2 | Portfolio assists real professional opportunities | Private stage dates and self-reported origin | Report source-reported and assisted separately; keep unknown when no source, never infer from click | Planned |

No numerical targets are official business outcomes. Priorities are working assumptions, revisable after evidence. A finding from one participant is a signal, not prevalence; a severe accessibility blocker warrants immediate correction. Guardrails: no new serious/critical axe findings in CI scope, no functional regressions, exploration rate and qualitative task completion. Define experiment eligibility, minimum effect, sample and duration before a controlled test; do not run A/B tests with insufficient traffic.

## Operational tracker (local, never in public Git)
Copy the blank `docs/discovery-tracker.template.json` to a private path OUTSIDE the repository (for example ~/portfolio-discovery.discovery-private.json). Do not add any actual records to a PR, GitHub issue, Pages deployment or CI artifact. .gitignore provides an extra safeguard only, not an access control. Keep raw notes in private storage; use pseudonymous IDs and limit access. The local report has no network and prints only aggregates; do not publish small counts that could identify a participant. Verify input before use.

Fields:
- analytics_weeks: start, end (exclusive, seven UTC days), status (blocked/pending/validated); for validated only: measurement_version=s15, source_verified=true, eligible_sessions, intent_sessions, exploration_sessions, missing_session_id_events (nonnegative integers from verified source). Use the existing analytics-sprint15.md contract. Missing data is null in the report, not zero.
- feedback: id (unique), participant_id (private pseudonym), date, hypothesis (H01-H05), signal (supports/contradicts/unclear). Record role, method, task, duration, completion and anonymized evidence in separate private notes, not this public repo. Distinct participants per hypothesis and signal are counted; one participant can contribute multiple different signals.
- opportunities: id (unique private pseudonym), source (portfolio_reported = participant explicitly reports portfolio as origin; portfolio_assisted = explicitly reports contribution after another origin; other; unknown), stage_dates object with first date per achieved stage contact/interview/offer/hire. Dates must be chronological; stages may be unknown, and one opportunity may reach several stages. Preserve source evidence privately. This is event-period reporting, not a cohort funnel or causal attribution.

Run locally: `node scripts/discovery-report.cjs ~/portfolio-discovery.discovery-private.json 2026-12-14 2026-12-21` (example date window, not actual data). Report shows weekly NSM count, rate, exploration, data gaps, recorded participants and stages by attribution. Weekly unique sessions cannot be added to estimate monthly unique sessions without verifying boundaries. Zero recorded feedback/opportunities only means tracker contains no records for that interval. CI tests use synthetic fixtures only.

## Measurement compatibility
Keep measurement_version=s15 and cta_variant=s15 for the existing NSM/funnel. discovery_version=s16 labels the new feedback event only. No professional intent for a feedback click, even though it uses mailto. Do not infer email submission from link open. No project settings or real data changed. Recheck PostHog access before initiating live measurement; prior and current baselines remain distinct.
