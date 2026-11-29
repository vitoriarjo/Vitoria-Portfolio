/* Catálogo público: somente valores autorizados; sem bases internas. */
(function(){'use strict';const metrics=Object.freeze({
  "autoagendamentos": {
    "value": "26,9 mil+",
    "label": "Autoagendamentos realizados",
    "period": "até 28/11/2026",
    "source": "Painel operacional de autoagendamento",
    "evidence": "observado"
  },
  "instalacoes": {
    "value": "16 mil+",
    "label": "Instalações após autoagendamento",
    "period": "até 28/11/2026",
    "source": "Painel operacional de autoagendamento",
    "evidence": "observado"
  },
  "taxaInstalacao": {
    "value": "59,41%",
    "label": "Instalações sobre autoagendamentos",
    "period": "até 28/11/2026",
    "source": "Painel operacional de autoagendamento",
    "evidence": "observado"
  },
  "primeiraAgenda": {
    "value": "76,61%",
    "label": "Sucesso no primeiro agendamento entre instalações concluídas",
    "period": "até 28/11/2026",
    "source": "Painel operacional de autoagendamento",
    "evidence": "observado"
  },
  "aderencia": {
    "value": "15,14%",
    "label": "Participação do autoagendamento",
    "period": "até 28/11/2026",
    "source": "Painel operacional de autoagendamento",
    "evidence": "observado"
  },
  "horas": {
    "value": "71h/mês",
    "label": "Esforço manual economizado",
    "period": "novembro de 2026",
    "source": "Indicadores consolidados da squad",
    "evidence": "observado"
  },
  "automacoes": {
    "value": "5",
    "label": "Automações em produção ou piloto",
    "period": "novembro de 2026",
    "source": "Indicadores consolidados da squad",
    "evidence": "observado"
  },
  "entregas": {
    "value": "8",
    "label": "Entregas realizadas",
    "period": "novembro de 2026",
    "source": "Indicadores consolidados da squad",
    "evidence": "observado"
  },
  "telas": {
    "value": "−82%",
    "label": "Redução aproximada de telas obrigatórias (17 para 3)",
    "period": "2026",
    "source": "Comparação dos fluxos de formalização",
    "evidence": "entrega"
  },
  "produtos": {
    "value": "7",
    "label": "Produtos B2B geridos simultaneamente",
    "period": "2023–2024",
    "source": "Histórico profissional",
    "evidence": "escopo"
  },
  "base": {
    "value": "1,6M+",
    "label": "Base da operação de fibra",
    "period": "contexto da atuação 2025–2026",
    "source": "Histórico profissional",
    "evidence": "contexto"
  }
});document.querySelectorAll('[data-portfolio-metric]').forEach(el=>{const m=metrics[el.dataset.portfolioMetric];if(!m)return;el.textContent=m.value;el.title=[m.label,m.period,m.source,m.evidence].join(' · ');});})();
