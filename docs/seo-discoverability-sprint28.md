# Sprint 28 — SEO & Professional Discoverability

## Baseline
Production of Sprint 27 (merge b91292afc862, Pages deploy 52553448025) completed successfully. Repository audit: 13 indexable canonical routes (home + 12 cases/recortes); privacy deliberately noindex. Sitemap and canonical URLs already aligned. Eight case pages had Article JSON-LD with author name only; four lacked structured content markup. The homepage had Person markup referencing the generic social card rather than its actual portrait; homepage titles differed at runtime and the social descriptions differed from the HTML description. Existing SEO architecture and social image are retained.

## Changes
- Home title emphasizes the existing target roles; description covers product strategy, growth, SaaS, automation, IA and remote availability. Persist the initial document title when returning to Home from internal insight routes.
- Use descriptive, concise case titles with relevant domain/skill context; title and description consistently shared across search, Open Graph and Twitter.
- Keep one ProfilePage entity on Home with the existing professional Person data, stable absolute author ID, visible profile portrait and public LinkedIn URL.
- All 12 case pages use one Article entity, same author ID and author URL, canonical page ID, matching headline/description and pt-BR language. No fabricated publication dates, ratings, rich-result eligibility or additional personal information.
- Add consistent Open Graph site name. Preserve social image, sitemap, privacy rule, all links and analytics. No new dependencies or CSS changes.
- Extend QA to verify entity types, author identity, URL and metadata equality on all public pages, and runtime home title.

References:
- https://developers.google.com/search/docs/appearance/structured-data/profile-page
- https://developers.google.com/search/docs/appearance/structured-data/article
- https://developers.google.com/crawling/docs/robots-txt/create-robots-txt

## External verification (not completed by this PR)
GitHub Pages project is at /Vitoria-Portfolio/; its project-level robots.txt is not the host-root robots.txt. The crawler discovery rule has host-root scope. Do not change a separate host-level repository or domain without authorization. Retain the project sitemap and submit its actual canonical URL through a verified Google Search Console URL-prefix property (https://vitoriarjo.github.io/Vitoria-Portfolio/). If verification is not set up, complete account ownership verification with the owner; never fabricate results.
After deploy, inspect the home and key case URLs in Search Console and validate structured data through the appropriate validators. Track impressions/clicks for branded and professional queries over comparable windows only when a verified source is available. No ranking, indexing, traffic gains or interview outcomes are implied by static metadata or QA.
