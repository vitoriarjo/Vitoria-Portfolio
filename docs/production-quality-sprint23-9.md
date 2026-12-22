# Sprint 23.9 — Production quality

## Release gates
- 14 HTML documents validated: 13 public URLs in the sitemap; privacy stays noindex.
- Consistent canonical, Open Graph and Twitter metadata, image descriptions and a shared cacheable favicon.
- Uncompressed local resource budgets: 70 KiB HTML, 380 KiB HTML + directly referenced local CSS/JS/images/favicon, 60 KiB portrait and 120 KiB social image. These are regression ceilings, not Core Web Vitals or network timings. External fonts, transfers, dynamic requests and PDF downloads are excluded from the route budget.
- The existing browser suite still covers 320/375/768/1024/1440 px and isolated analytics. Adds a 375 px no-JavaScript smoke across all public and privacy routes, and detects local HTTP errors during browser tests.
- `node scripts/qa-production.cjs` writes `qa-results/production.json`; CI uploads the report with browser evidence.

## Release procedure
Merge only after the Portfolio QA workflow passes. Verify the deployed GitHub Pages URL after deployment and spot-check Home, a case, privacy, CV download, and sharing. The automated suite is not a substitute for production network measurements, manual screen-reader testing or real recruiter discovery. Record Lighthouse/Core Web Vitals separately using real production evidence; do not interpret source budgets as measured speed.
