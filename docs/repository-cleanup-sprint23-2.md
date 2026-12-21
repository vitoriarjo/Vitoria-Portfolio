# Sprint 23.2 — Repository cleanup

Removed 19 obsolete files (2359557 bytes of tracked file contents) from the active tree, not Git history.

## Removed
- cases-v2.css
- cases-v3.css
- portfolio-case-review.css
- portfolio-cases-v2.css
- portfolio-evidencias.css
- portfolio-evolucao.css
- portfolio-qualidade.css
- portfolio-share.css
- portfolio-sprint01.css
- portfolio-sprint03.css
- portfolio-sprint04.css
- portfolio-sprint07.css
- portfolio-sprints.css
- portfolio-tradeoffs.css
- beyond-product.js
- Retrato no evento CGPL.png
- vitoria-retrato-square.png
- assets/in-constant-beta.webp
- assets/outis/favicon-coruja.png

## Evidence and limits
All HTML documents, active CSS/JS and QA scripts were inspected for direct filename references. The references in portfolio-enhancements.css are historical comments identifying consolidated CSS, not imports. Historical docs may still describe old paths; they describe previous revisions. No external-link telemetry was available, so both identical CV URLs and all legacy case routes remain. No case content, active styles, analytics, prototypes or CI configuration were removed. Browser QA remains required. File-size savings are repository-tree size, not measured page transfer or Git history savings.
