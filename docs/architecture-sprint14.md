# Sprint 14 — Architecture & Performance

## Scope and compatibility

Eight pre-existing redirect-only directories under cases/ now contain the full original case HTML. Four existing standalone cases stay in place. Home retains its nine curated cards and four embedded insights, but no case bodies. The eight extracted main elements preserve their content, IDs, summary, disclosure, metrics and CTA markup; only page activation and link destinations change. All shared stylesheet versions and their order were retained.

Home source size: 257,748 → 106,668 JavaScript string characters at the measured revision (−58.6%); this is not a byte-transfer or Web Vitals measurement. A 120,000-character source regression budget is checked by qa-static. Shared CSS and the inline portrait were deliberately not changed. Browser, network and Lighthouse measurements remain necessary.

Each migrated page has a unique canonical URL, title, description, social metadata and Article structured data. Sitemap: 5 → 13 URLs. The 88 legacy aliases include both case/page-case route variants and original section IDs. The early redirect script preserves the query string and section hash via location.replace, without tracking the initial redirect as a separate Home view. Legacy hash redirects require JavaScript; ordinary canonical case links work without the Home router.

Analytics retains case slugs and event names, maps physical case paths, updates copied URLs and extracts the existing Clarity loader for the Home and eight migrated cases. Existing four standalone pages keep their prior analytics behavior. No project keys or business evidence changed. Ingestion in the actual PostHog project remains unverified.

## Validation

Connector checks: 13 HTML documents, 367 links between them (including local anchors), no broken references identified; 88 legacy targets checked, no missing targets. All eight migrated case bodies match the originals after normalizing main activation and anchor tags. All eight have canonical metadata and Clarity loader; nine Home cards remain.

The revised static and browser suites are in scripts/. Browser QA now covers direct canonical pages, legacy route and section redirects, preserved internal parameter, case filters, isolated analytics and clipboard. Overflow diagnostics report offending elements, without weakening the gate. The full suite has not yet been confirmed on this branch.

Previous Sprint 13 CI run 48862411575: environment installation and static checks passed; browser run had 62 passing scenarios, four overflow failures (Home and Voice Cloud, 320/375px), and serious axe findings: contrast in Autoagendamento, Outis and Formalização; keyboard-focusable scrolling region in Outis. These are a pre-existing baseline, not evidence of Sprint 14 regressions. They remain open for targeted remediation and rerun. No production deploy or Lighthouse score is asserted.

## Follow-up

Do not remove the legacy map until usage and external links have been reviewed. Avoid blanket overflow hiding. Measure performance in real browsers, resolve existing mobile and accessibility findings, and validate actual event ingestion before treating the migration as fully homologated.
