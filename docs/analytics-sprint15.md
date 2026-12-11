# Sprint 15 — Analytics & Conversion

## Measurement contract (s15)

North Star: distinct eligible sessions with at least one professional_intent_clicked at or after portfolio_viewed, deduplicated by PostHog's $session_id. Denominator: distinct eligible sessions with portfolio_viewed. Report counts and rate together, using the same half-open UTC date interval and measurement_version=s15. Sessions without $session_id are a data-quality gap; do not substitute distinct_id. Explicit internal=1 disables collection and persists when storage is available; bots and other internal traffic are not assumed to be completely excluded. Session-boundary effects apply to date windows. No new baseline has been verified.

Intent is a proxy, not a completed download, conversation, application or hire. CV access (cv_access) and contact channels (contact_channel) must be reported separately as well as together. LinkedIn recommendation and article links are not professional intent. The legacy channel click events are retained, including broader historical linkedin_clicked. Direct contact-section navigation is not intent. Repeated clicks remain raw events; deduplicate analytically, not by suppressing valid interactions.

| Event | Grain / meaning |
| --- | --- |
| portfolio_viewed | Virtual view, normalized Home; direct canonical cases count |
| case_viewed | Actual case view, once per active route per document |
| case_opened | Click from a case link; not a confirmed view |
| case_depth_reached | Highest reached, not-yet-recorded bucket (25/50/75/100), viewport proxy; no synthesized skipped milestones. depth_method is a heuristic based on last navigation/input signal: initial, anchor_jump, user_scroll, resize |
| case_section_selected | Explicit selection of a section or index, not exposure |
| case_section_exposed | H2 with at least 50% intersection in visible document, once per view and section; not reading |
| contact_section_selected | Hero shortcut to contact; not professional intent |
| professional_cta_viewed | At least 50% intersection of identified professional link in visible document; once per view and CTA id; not proof of attention |
| professional_intent_clicked | Explicit CV, professional profile, mailto or wa.me click; raw click |
| case_link_copied | Existing successful clipboard event, retained |

CTA properties: cta_id = normalized route:placement:channel, cta_placement, cta_variant=s15, intent_channel, intent_kind, case_slug on cases. This is a version label, not a randomized variant. The same placement/channel on the same route is a single logical CTA. No raw target URL, email, phone or visitor identifier is added to custom event properties. Existing SDK automatic collection and Clarity are unchanged. CTA exposure is a diagnostic, not a prerequisite for intent, because a click can precede observer delivery or visibility threshold.

## Funnel and decision framework

Primary: access → case view → intent, ordered within a session; direct access → intent before any case is a separate path. CTA exposure is a supporting stage: analyze matching cta_id and session, exposure before click. Use access, exploration, section exposure and CTA exposure as separate diagnostics. A visitor is not necessarily a recruiter.

Change hypotheses: Hero contact shortcut and CV link in all 12 case summaries reduce effort. Guardrails: case exploration rate, mobile/keyboard QA, zero serious/critical axe findings in the test scope, no false attribution. First validate data receipt, then collect a baseline from the first full comparable UTC interval, report weekly counts/rates and channel mix. Do not claim uplift from a simple pre/post comparison or small sample. Confirmed contacts/interviews: record manually in a private tracker, with dates and self-reported source if available; no personal records in public portfolio analytics. Keep attribution unknown when not supported.

## HogQL starter queries (not executed; validate schema and date window in the correct PostHog project)

Replace START_UTC and END_UTC with explicit UTC timestamps. Only s15 events; historical November counts remain separate. Filter identified bots only once a reliable filter is available. Session counts may be truncated at window boundaries.

```sql
WITH session_events AS (
  SELECT
    toString(properties.$session_id) AS sid,
    countIf(event = 'portfolio_viewed') AS accesses,
    minIf(timestamp, event = 'portfolio_viewed') AS first_access,
    countIf(event = 'case_viewed') AS case_views,
    minIf(timestamp, event = 'case_viewed') AS first_case,
    countIf(event = 'professional_intent_clicked') AS intents,
    minIf(timestamp, event = 'professional_intent_clicked') AS first_intent,
    maxIf(timestamp, event = 'professional_intent_clicked') AS last_intent
  FROM events
  WHERE timestamp >= toDateTime('START_UTC', 'UTC')
    AND timestamp < toDateTime('END_UTC', 'UTC')
    AND properties.measurement_version = 's15'
    AND notEmpty(ifNull(toString(properties.$session_id), ''))
    AND event IN ('portfolio_viewed','case_viewed','professional_intent_clicked')
  GROUP BY sid
)
SELECT
  countIf(accesses > 0) AS eligible_sessions,
  countIf(accesses > 0 AND intents > 0 AND last_intent >= first_access) AS intent_sessions,
  round(100.0 * countIf(accesses > 0 AND intents > 0 AND last_intent >= first_access) / nullIf(countIf(accesses > 0), 0), 2) AS intent_rate_pct,
  countIf(accesses > 0 AND case_views > 0 AND first_case >= first_access) AS exploration_sessions,
  countIf(accesses > 0 AND case_views > 0 AND intents > 0 AND first_case >= first_access AND last_intent >= first_case) AS exploration_then_intent,
  countIf(accesses > 0 AND intents > 0 AND first_intent >= first_access AND (case_views = 0 OR first_intent < first_case)) AS direct_intent_sessions
FROM session_events
```

Direct and exploration paths can overlap when a session has intent both before and after a case. The North Star deduplicates across them.

```sql
WITH eligible AS (
  SELECT toString(properties.$session_id) AS sid
  FROM events
  WHERE event = 'portfolio_viewed'
    AND properties.measurement_version = 's15'
    AND timestamp >= toDateTime('START_UTC', 'UTC')
    AND timestamp < toDateTime('END_UTC', 'UTC')
    AND notEmpty(ifNull(toString(properties.$session_id), ''))
  GROUP BY sid
),
cta_sessions AS (
  SELECT toString(properties.$session_id) AS sid,
    toString(properties.cta_id) AS cta_id,
    countIf(event = 'professional_cta_viewed') AS exposures,
    countIf(event = 'professional_intent_clicked') AS clicks,
    minIf(timestamp, event = 'professional_cta_viewed') AS first_exposure,
    maxIf(timestamp, event = 'professional_intent_clicked') AS last_click
  FROM events
  WHERE timestamp >= toDateTime('START_UTC', 'UTC')
    AND timestamp < toDateTime('END_UTC', 'UTC')
    AND properties.measurement_version = 's15'
    AND event IN ('professional_cta_viewed','professional_intent_clicked')
    AND notEmpty(ifNull(toString(properties.cta_id), ''))
    AND toString(properties.$session_id) IN (SELECT sid FROM eligible)
  GROUP BY sid, cta_id
)
SELECT cta_id,
  countIf(exposures > 0) AS exposed_sessions,
  countIf(clicks > 0) AS clicked_sessions,
  countIf(exposures > 0 AND clicks > 0 AND last_click >= first_exposure) AS exposed_then_clicked_sessions,
  round(100.0 * countIf(exposures > 0 AND clicks > 0 AND last_click >= first_exposure) / nullIf(countIf(exposures > 0), 0), 2) AS exposed_click_rate_pct
FROM cta_sessions
GROUP BY cta_id
ORDER BY exposed_sessions DESC
```

Data quality checks in real project: verify receipt/version, missing session IDs, known internal exclusion, duplicate route views, click vs exposure by CTA, and schema for each event. Use sandbox test data only in CI. No project settings, API key, dashboards or real events were changed by this sprint. Connected project does not match portfolio key; ingestion and query execution remain unverified.
