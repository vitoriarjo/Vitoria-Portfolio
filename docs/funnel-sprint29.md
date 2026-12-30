# Sprint 29 — Funil profissional e análise de conversão

## Status da coleta (30/12/2026)

**Bloqueada:** o projeto PostHog conectado não corresponde à configuração do portfólio. Nenhum evento de outro projeto foi consultado para calcular taxas; nenhum dashboard ou ambiente foi alterado. Os números históricos de novembro não representam a definição s15. Não há baseline, volume atual de visitantes ou taxa de conversão verificada. Esta entrega prepara a medição e não afirma melhorias de conversão. Sessões de recrutadores reais ficam fora desta sprint, conforme escopo.

Primeiro recorte sugerido: 21/12/2026 00:00 UTC até 28/12/2026 00:00 UTC (exclusivo), condicionado à confirmação de que a instrumentação s15 estava recebendo eventos durante os sete dias. Caso contrário, use a primeira semana completa após a validação. Uma janela sem dados não é automaticamente uma semana de zero interesse.

## Consulta agregada — substitui o primeiro starter da Sprint 15

Execute somente no projeto correto após validar a recepção, versão e esquema. A mesma janela e versão devem valer para todos os eventos. A consulta mede a primeira visualização elegível e só considera casos e intenções posteriores ou simultâneos àquela visualização; isso preserva a ordem mesmo se houver eventos anteriores à entrada no intervalo. Os caminhos podem coexistir; o total de intenção é deduplicado por sessão. Empates de timestamp entre caso e intenção contam como exploração, não como intenção direta. É uma proposta HogQL ainda não executada no projeto correto.

```sql
WITH relevant AS (
  SELECT toString(properties.$session_id) AS sid,
    timestamp AS ts, event,
    ifNull(toString(properties.intent_kind), '') AS kind
  FROM events
  WHERE timestamp >= toDateTime('START_UTC', 'UTC')
    AND timestamp < toDateTime('END_UTC', 'UTC')
    AND properties.measurement_version = 's15'
    AND notEmpty(ifNull(toString(properties.$session_id), ''))
    AND event IN ('portfolio_viewed','case_viewed','professional_intent_clicked')
), eligible AS (
  SELECT sid, min(ts) AS first_access
  FROM relevant WHERE event = 'portfolio_viewed' GROUP BY sid
), ordered AS (
  SELECT r.sid AS sid,
    countIf(r.event = 'case_viewed') AS cases,
    minIf(r.ts, r.event = 'case_viewed') AS first_case,
    countIf(r.event = 'professional_intent_clicked') AS intents,
    minIf(r.ts, r.event = 'professional_intent_clicked') AS first_intent,
    maxIf(r.ts, r.event = 'professional_intent_clicked') AS last_intent,
    countIf(r.event = 'professional_intent_clicked' AND r.kind = 'cv_access') AS cv,
    countIf(r.event = 'professional_intent_clicked' AND r.kind = 'contact_channel') AS contact,
    countIf(r.event = 'professional_intent_clicked' AND r.kind NOT IN ('cv_access','contact_channel')) AS unclassified
  FROM relevant AS r
  INNER JOIN eligible AS e ON r.sid = e.sid
  WHERE r.ts >= e.first_access
  GROUP BY r.sid
)
SELECT count() AS eligible_sessions,
  countIf(intents > 0) AS intent_sessions,
  countIf(cases > 0) AS exploration_sessions,
  countIf(cases > 0 AND intents > 0 AND last_intent >= first_case) AS exploration_then_intent,
  countIf(intents > 0 AND (cases = 0 OR first_intent < first_case)) AS direct_intent_sessions,
  countIf(cv > 0) AS cv_sessions,
  countIf(contact > 0) AS contact_sessions,
  countIf(unclassified > 0) AS unclassified_intent_sessions
FROM ordered
```

Execute também a verificação de qualidade (não substitua ID de sessão por ID de pessoa):

```sql
SELECT event, count() AS received_events,
  countIf(empty(ifNull(toString(properties.$session_id), ''))) AS missing_session_id_events
FROM events
WHERE timestamp >= toDateTime('START_UTC', 'UTC')
  AND timestamp < toDateTime('END_UTC', 'UTC')
  AND properties.measurement_version = 's15'
  AND event IN ('portfolio_viewed','case_viewed','professional_intent_clicked')
GROUP BY event
```

## Relatório privado semanal

Copie localmente o template de discovery (fora do repositório). Registre em analytics_weeks o período, os campos agregados da consulta, a soma dos missing_session_id_events, measurement_version s15, status validated e source_verified true **somente** após confirmar o projeto e a integridade da coleta. Se bloqueado, registre apenas período e status blocked. Não publique o arquivo preenchido, IDs, eventos, credenciais ou resultados individuais.

`node scripts/discovery-report.cjs /caminho/privado/tracker.json 2026-12-21 2026-12-28`

O relatório mantém o formato s15, calcula as taxas de exploração, intenção, contato, CV e transição case → intenção e identifica a sobreposição de caminhos. Contato e CV podem coexistir na mesma sessão. Taxas são nulas sem denominador, sem evidência ou sem detalhamento. Dados desconhecidos de intent_kind são sinalizados, não atribuídos arbitrariamente. Leve contagens e denominadores para cada revisão. O mesmo relatório mantém oportunidades registradas manualmente separadas da navegação.

## Decisões após baseline

- Acesso baixo: investigar aquisição e indexação antes de mudar o layout.
- Acesso razoável, exploração baixa: investigar clareza do posicionamento, relevância e encontrabilidade dos cases.
- Exploração alta, intenção baixa: auditar CTAs por cta_id e jornada mobile (consulta diagnóstica da Sprint 15); não atribuir causalidade a mera correlação.
- Intenção alta, contatos confirmados desconhecidos: não inferir entrevistas; manter acompanhamento privado.
- Falha de instrumentação ou projeto não confirmado: corrigir medição antes de decidir. Não usar amostras pequenas como prova de uplift.

## Critérios de saída

- [x] Corrigir a semântica de ordem e deduplicação da consulta proposta.
- [x] Estender o relatório local com validações de consistência, cobertura e ausência de dados; manter compatibilidade com semanas anteriores.
- [ ] Confirmar projeto correto e recebimento de dados, executar HogQL e validar o resultado.
- [ ] Registrar uma semana íntegra e gerar diagnóstico com dados reais.
- [ ] QA do PR aprovado antes de integrar.
