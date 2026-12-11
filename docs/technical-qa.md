# Technical QA — Sprint 13

## Scope
Incremental refactor of editorial components, preserving prototype palettes and the existing CSS cascade. `case-actions.css` owns 11 shared editorial tokens (10 colors and one font stack). Only four redundant or overridden rules were removed; further reductions require browser evidence. The HTML changes only invalidate CSS cache versions.

## Quality gates
- `node scripts/qa-static.cjs`: document language and viewport, duplicate IDs, internal anchors, 12 case/recorte indexes and share controls, local assets, token references and JavaScript syntax.
- `node scripts/qa-browser.cjs`: requires Playwright 1.51.1, axe-core 4.10.3, Chromium and a local HTTP server at port 8765 (override `QA_BASE_URL`). Covers the home and 12 case/recorte routes at 320/375/768/1024/1440 px; filters, horizontal overflow, computed pill colors, disclosure and section navigation, clipboard stub and isolated analytics capture. axe WCAG checks at 375 px. Runtime errors and serious/critical axe findings fail the suite. Reports are stored in `qa-results/report.json`.
- GitHub Actions `Portfolio QA` runs on pull requests targeting main, with read-only repository permissions. External requests are blocked in browser tests; analytics uses a stub and no events are sent to production. Browser tests use fallback fonts when external fonts are unavailable. The suite does not replace visual comparison, manual keyboard/screen-reader testing, cross-browser checks, Lighthouse or real analytics ingestion.

## Evidence in this revision
Connector-side static comparison: 5 HTML files, 12 case/recorte views, 225 internal hash links checked, no mismatches; HTML content unchanged except CSS version strings. Expanding the 11 tokens reproduces prior shared CSS (case-insensitive color notation), except the superseded empty-feedback declaration. Browser suite and CI execution must be verified separately before treating this PR as homologated. No PostHog configuration or business evidence changed.
