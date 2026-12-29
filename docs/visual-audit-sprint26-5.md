# Sprint 26.5 — Visual quality audit

## Production baseline (29 Dec 2026)
Audited all nine primary case routes on the deployed commit `c0817aa1700d` in Chromium with the internal analytics-exclusion parameter. Desktop viewport: 1363 CSS px (1348 document client width). No root horizontal overflow observed at this viewport. All nine pages had chapter title separation restored by 26.4.

44 direct chapter subsections with an opaque background had zero horizontal padding, concentrated in Troca de Tecnologia, Autoagendamento, Voice Cloud, Diagnóstico de Conversão, Efetivação and Portfolio as a Product. White/soft classes already had insets; other legacy surfaces did not. The shared wrapper reset also removed insets from nested bordered story panels (visually confirmed on Portfolio as a Product). This made text and diagrams touch panel boundaries even though page-level overflow tests passed.

## Change
- Apply the existing responsive 12–28px section gutter to every direct chapter subsection, not just white/soft variants.
- Restore responsive 14–32px internal horizontal padding to nested bordered story/editorial focus containers. Scope to the case reading body; no change to the homepage, hero, metric values, content, or embedded demo styles.
- Expand browser assertions to all direct chapter sections and nested visual surfaces.
- Capture hero, role chapter and available story panels at 375px and 1440px in the existing QA artifact. All previous regression widths remain covered.

## PR #108 review
The six comparison topics and their disclaimers are already present on the current separate Autoagendamento and Voice Cloud pages: channel, exceptions, progressive rollout; MVP scope, evolution sequence, commercial value. The draft PR targeted the old monolithic index and is not mergeable. Recommend closing it as superseded rather than reviving the old layout. This audit does not close or merge that PR.

## Release gate
Desktop production baseline inspection completed. Mobile and updated visual screenshots/regressions are pending GitHub Actions validation and review. Do not claim fixes are deployed before merge and successful Pages build. Automated geometric checks do not constitute a complete manual visual inspection.

## First QA iteration
Run 52538676312 identified one browser regression: Formalização at 1024px, comparative after column extended the root by 22px. The fix gives comparison grids content-width-dependent tracks, shrinkable columns, adaptive padding and bounded result text. Added comparison bounds assertions and 1001px coverage at the sticky-index breakpoint. Second run pending.
