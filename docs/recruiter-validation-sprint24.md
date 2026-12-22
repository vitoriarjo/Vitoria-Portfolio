# Sprint 24 — Recruiter Validation

**Status: prepared; no recruiter sessions or professional outcomes collected in this sprint.** The existing continuous-discovery protocol and s15 measurement contract remain authoritative. This operational round turns H02–H04 into comparable tasks and informs H05; it is not an A/B test.

## Recruitment and operating plan
- Proposed first round: 5 consenting participants (3 recruiters who hire PM/PO, 2 Product leaders). Prioritize remote PM/PO roles and varied mobile/desktop usage. Convenience sample, not representative.
- Run over two weeks after confirming the deployed release. Use the same public site version for the round; pause for critical blockers and log a new round after material changes.
- Invite individually, without bulk unsolicited outreach. No invitation has been sent by this sprint. Participation and notes are voluntary; participants can withdraw. Do not record audio/video unless separately agreed.
- Ask permission for anonymous structured notes. Avoid names, companies, vacancies with identifying data, transcripts, email addresses and third-party or confidential information. Keep any necessary coordination separately in private storage. Delete withdrawn session records.

## Invitation draft (review before sending)
Olá! Estou validando meu portfólio de Product Management e queria conhecer a sua perspectiva de quem avalia profissionais de Produto. Você teria 10 a 15 minutos para navegar pelo site e me contar o que ficou claro ou difícil de encontrar? É uma pesquisa voluntária para melhorar a experiência, não um pedido de indicação ou de avaliação formal. Não preciso de nenhuma informação confidencial. Se preferir, pode responder de forma assíncrona. Obrigada!

Link: https://vitoriarjo.github.io/Vitoria-Portfolio/

## Moderated task script (10–15 min)
Read each prompt without naming the expected section or pointing out the solution. Wait for independent completion before providing help. Do not switch a participant into internal mode; if observing on your own browser, use internal=1. Do not send analytics test data to production.

| Task key | Neutral prompt | Independent-success rubric |
| --- | --- | --- |
| positioning | Look at the initial page for up to 30 seconds. What does this person do, and what value can she bring? | Articulates a product role and at least one relevant concrete value/strength without prompting. |
| case_selection | Imagine you are hiring for a Product role with a realistic challenge. Which project would you explore and why? | Locates a case relevant to the challenge and explains why. |
| evidence | What decision and result would you cite in an evaluation? What is uncertain? | Locates a concrete documented decision and evidence, without confusing hypothesis, delivery or team impact with personal causal results. |
| cv | Where would you access the current CV? | Identifies the relevant CV link, without asking them to download it. |
| contact | If you wanted to discuss an opportunity, how would you reach out? | Identifies a professional contact route without sending a message or opening private accounts. |

For observed tasks: independent, assisted, failed, not_attempted; time in whole seconds only if measured, otherwise null. For positioning, stop at 30 seconds before asking what they recall; an incomplete answer is not independent success. Do not count unattempted tasks or async feedback in observed task denominators. Async feedback can still be coded for repeated friction. Ask one closing question: "O que faltaria para você considerar uma conversa para uma vaga?" Use the existing feedback-by-email route if useful; opening the draft is not a response.

## Coding and decision rules
Record only controlled codes in the structured tracker, once per participant per code:
- unclear_role, unclear_impact → H02 (positioning)
- case_discovery, unclear_evidence → H04 (case relevance)
- cv_discovery, contact_discovery → H03 (conversion friction)
- accessibility_blocker → guardrail (verify and correct immediately if confirmed)

Two independent participants reporting the same friction trigger review and a narrowly targeted hypothesis; a verified severe accessibility blocker can be actionable after one report. No reported friction is not proof of satisfaction. The aggregate tool reports recorded counts, task attempt denominators, independent completion rates and median duration only for timed independent completions. Five participants are a qualitative learning target, not a statistical power calculation. Re-test changes with fresh participants; never claim causal uplift from this round.

## Private tracker
1. Copy the blank template OUTSIDE the Git repository, e.g. `cp docs/recruiter-validation.template.json ~/portfolio.recruiter-private.json`.
2. Record one session per consenting participant. Use opaque IDs P001, P002, etc.; do not use actual names. The exact schema is enforced and free text is rejected.
3. Each session includes participant_id, date (YYYY-MM-DD UTC), role (recruiter/product_leader), method (moderated/async), device (mobile/desktop/other/unknown), consent (true), tasks (array of {task,outcome,seconds}), frictions (array of allowed codes). Async tasks must be empty. Retain no raw notes in Git.
4. Example date window, not real data: `node scripts/recruiter-validation.cjs ~/portfolio.recruiter-private.json 2026-12-22 2027-01-05`. Output is private—do not commit or upload the report or individual data. CLI refuses files within the repository, including symlink targets. Gitignore is a secondary safeguard, not access control.

## Connection with career outcomes
Use the existing private discovery tracker for actual contact/interview/offer/hire stages; only self-reported portfolio origin/contribution supports attribution. Do not join participant IDs to analytics visitor IDs. The s15 North Star remains distinct eligible sessions with professional intent; it is not an interview or hire. No new analytics source was verified; if unavailable, keep status blocked rather than zero. Sprint 25 can use confirmed patterns and stage records to prioritize conversion.

## Exit criteria
- Confirm the post-merge production release.
- Collect 5 voluntary participants with the proposed mix (or document recruitment shortfall), report actual attempts/denominators and privacy-safe aggregate findings.
- Review repeated friction and blockers against H02–H04; decide retain, adjust or collect more; do not redesign without evidence.
- Record actual opportunity stages separately if they occur.
- Share aggregate findings privately. No data, invitations, responses or opportunities are fabricated or published by this preparation PR.
