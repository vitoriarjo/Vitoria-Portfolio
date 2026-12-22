# Vitória Araújo — Portfólio de Produto

[Visite o portfólio](https://vitoriarjo.github.io/Vitoria-Portfolio/).

Portfólio profissional de Product Management com cases de estratégia, growth, SaaS B2B, produtos internos e IA.

## Comece por aqui

- [Troca de Tecnologia](cases/troca-tecnologia/index.html): estratégia, continuidade comercial e trade-offs.

- [Governança e Automação](cases/governanca-automacao/index.html): liderança, priorização e IA.
- [Autoagendamento](cases/autoagendamento/index.html): autonomia, adoção e rollout.
- [Voice Cloud](cases/voice-cloud/index.html): escopo de MVP e lançamento comercial.

## Evidências

Os cases distinguem resultados observados, contexto, entregas e hipóteses. Indicadores públicos possuem recortes e limitações; resultados coletivos não são atribuídos individualmente. O catálogo `portfolio-metrics.js` centraliza valores públicos vinculados na Home e nos cases. Ao atualizar um valor, atualize também o fallback HTML e revise período, denominador, contexto e ressalvas nos textos. O QA verifica a igualdade dos valores vinculados; não substitui revisão editorial de frases e diagramas.

## Evolução

Site estático em HTML, CSS e JavaScript, publicado via GitHub Pages. Alterações devem preservar acessibilidade, navegação, links, instrumentação e privacidade; revisar os checks de CI antes de integrar à main.

## Templates editoriais

Os títulos e a navegação dos seis capítulos dos nove cases principais são definidos em `scripts/case-templates.cjs`. Após alterar os rótulos, execute `node scripts/case-templates.cjs --write` e revise o diff; `node scripts/case-templates.cjs` verifica consistência sem escrever arquivos. O conteúdo de cada case, seus IDs históricos, URLs, metadados e protótipos permanecem no HTML estático. Não há build obrigatório para publicar no GitHub Pages. Execute `node --test scripts/case-templates.test.cjs` e `node scripts/qa-static.cjs` antes do PR.

## Validação com recrutadores

A [Sprint 24](docs/recruiter-validation-sprint24.md) estabelece roteiro de pesquisa, rubricas e critérios de decisão. O [template vazio](docs/recruiter-validation.template.json) e o relatório local são usados somente fora do repositório para registros reais. Não publique dados individuais, feedback bruto ou informações de processos seletivos em GitHub Pages ou CI.
