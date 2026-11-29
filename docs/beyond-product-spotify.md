# Beyond Product — In Constant Beta

Seção Home após Insights, antes de Contato. Capa autoral original otimizada (WebP 320 × 320, 5.016 bytes), hospedada no repositório. Player oficial incorporado apenas após clique; sem autoplay ou permissão de autoplay. Fechar remove iframe. Link público sem parâmetros de colaboração; fallback disponível mesmo sem JavaScript. Aviso de privacidade e política Spotify. Eventos playlist_opened e playlist_closed usam o listener existente (captura antes da alteração de data-track), sem integrar professional_intent_clicked; não equivalem a reprodução. Sem novas credenciais, SDK ou dependências.

Validação estática e simulação de interação: conferir estrutura, capa, estado inicial, abrir/fechar/reabrir, fallback, eventos e preservação dos cases. Reprodução real, disponibilidade pública da playlist, layout em navegador e recebimento PostHog permanecem pendentes.

## Revisão — incorporação direta
Substitui o componente customizado pelo iframe oficial fornecido pela titular, depois do CTA profissional. Remove o carregador JS da Home. Lazy loading não equivale a consentimento prévio; política de privacidade atualizada. A permissão autoplay do embed oficial não solicita início automático de reprodução (sem parâmetro autoplay). Eventos históricos de playlist permanecem no analytics, mas o iframe não emite os antigos eventos de abertura/fechamento. Reprodução real pendente de conferência em navegador.
