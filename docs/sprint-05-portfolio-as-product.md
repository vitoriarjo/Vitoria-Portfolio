# Sprint 05 — Portfolio as a Product

## Fonte e recorte
Consulta agregada de tendências PostHog, projeto pessoal, UTC. 01–28/11/2026 (mês parcial); consulta 30/10–28/11 retornou as mesmas contagens, sem eventos nos dois dias de outubro. URLs verificadas na taxonomia correspondem ao portfólio; a consulta original não aplicou filtro explícito de host, versão, tráfego próprio ou bots. Atribuição exclusiva e exclusões devem ser verificadas em próxima leitura. Não armazenar URLs brutas, parâmetros, IDs de sessão, gravações ou dados individuais.

| Evento / agregação | Valor |
|---|---:|
| $pageview / total | 44 |
| $pageview / dau (intervalo mensal) | 30 |
| $pageview / unique_session (intervalo mensal) | 32 |
| case_opened / total | 3 |
| case_filter_selected / total | 20 |
| whatsapp_clicked / total | 1 |

Breakdown case_slug de case_opened: governanca-backlog 1, portfolio-product 1, troca-tecnologia 1. Amostra insuficiente para ranking. Cliques não comprovam visita, download concluído, contato ou contratação. Não dividir contagens heterogêneas para inferir conversão.

## Auditoria
Código analytics.js prevê pageview virtual, portfolio_viewed, case_viewed, case_depth_reached (25/50/75/100), professional_intent_clicked, cliques de CV/LinkedIn/contato e filtros; deduplicação de rotas consecutivas, mecanismo de navegador interno, mascaramento de autocapture, gravações PostHog desabilitadas no SDK. A configuração remota e recepção dos novos eventos não foram validadas. O SDK pode coletar propriedades automáticas; não afirmar anonimização absoluta. Clarity presente no site, painel inacessível nesta consulta. Não houve alteração de analytics, configurações, currículo ou catálogo.

## Definições propostas
NSM: sessões distintas com professional_intent_clicked. Taxa: sessões com intenção e pageview / sessões com pageview, mesmo recorte, exclusões de tráfego próprio/teste/bot quando verificadas. Funil sequencial na mesma sessão: portfolio_viewed ou $pageview → case_viewed → case_depth_reached >=50 → professional_intent_clicked. Caminho direto separado. Contato efetivo é externo. Valores do funil e NSM ainda indisponíveis. Catálogo PostHog consultado sem métricas aprovadas.

## Backlog e critério de avanço
P0 verificar coleta e deduplicação (incluindo acesso direto, hash, navegação anterior/próximo, filtros, CV/LinkedIn e exclusão interna), conferir versão e host. P1 resumos e CTAs. P2 ordem e filtros. P3 fricção mobile após evidência Clarity. Registrar hipótese, recorte, métrica e proteção; definir efeito mínimo e amostra antes de experimento controlado. Não declarar causalidade de comparação simples. Reavaliar com período comparável e volume adequado.

## Validação
Validação estática de conteúdo, integridade de links internos, 11 cases e preservação dos arquivos de analytics e catálogo. Testes reais de navegador, recebimento de eventos e Clarity pendentes.
