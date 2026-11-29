#!/usr/bin/env node
/** Teste de regressão estático, sem dependências. Uso: node scripts/smoke-portfolio.mjs
 * O ambiente de navegador e a aparência visual exigem validação complementar. */
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function validate(read, exists, compile, executeFilter, readBinary) {
  let checks = 0;
  const ok = (condition, message) => { if (!condition) throw Error(message); checks++; };
  const same = (actual, expected, message) => ok(JSON.stringify(actual) === JSON.stringify(expected), message + ': ' + JSON.stringify(actual));
  const html = read('index.html');
  const order = ['troca-tecnologia','autoagendamento','voice-cloud','governanca-automacao','governanca-backlog','novo-brisacliente','jornada-fibra','formalizacao','automacao-capacidade','release-governance','portfolio-product'];
  const names = ['Troca de Tecnologia','Autoagendamento','Voice Cloud','Governança e Automação','Outis','Novo BrisaCliente','Diagnóstico de Conversão','Efetivação e Onboarding','Automação de Capacidade','Release Governance','Portfolio as a Product'];
  const external = {'governanca-automacao':'cases/governanca-automacao/index.html','governanca-backlog':'cases/governanca-backlog/index.html','novo-brisacliente':'case-novo-brisacliente.html'};
  const fileFor = slug => external[slug] || 'index.html';
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  same(ids.length,new Set(ids).size,'IDs duplicados');
  for(const m of html.matchAll(/<a\b[^>]*href="#([^"]+)"/g)) ok(m[1]==='home'||ids.includes(m[1])||ids.includes('page-'+m[1]),'Âncora ausente '+m[1]);
  const jsFiles=['portfolio.js','portfolio-evolucao.js','portfolio-a11y.js','portfolio-share.js','analytics.js','portfolio-metrics.js'];
  for(const file of jsFiles){ok(exists(file),'JS ausente '+file);compile(read(file),file);checks++;}
  const section=html.slice(html.indexOf('<section id="cases">'),html.indexOf('<section class="method-section"'));
  ok(section.length>0,'Vitrine ausente');
  const cards=[...section.matchAll(/<a\b[^>]*data-track="ver-case-([^"]+)"[\s\S]*?<\/a>/g)].map(m=>({slug:m[1],number:m[0].match(/class="(?:case-number case-index|case-index)">(\d\d)/)?.[1],focus:m[0].match(/data-case-focus="([^"]+)"/)?.[1],featured:m[0].includes('class="case-card-v4'),href:m[0].match(/href="([^"]+)"/)?.[1]}));
  same(cards.map(c=>c.slug),order,'Ordem dos cards');
  same(cards.map(c=>c.number),order.map((_,i)=>String(i+1).padStart(2,'0')),'Numeração dos cards');
  same(cards.filter(c=>c.featured).map(c=>c.slug),order.slice(0,3),'Destaques');
  same(cards.filter(c=>!c.featured).length,8,'Oito complementares');
  same((html.match(/class="impact-card-v3"/g)||[]).length,6,'Seis Big Numbers');
  for(const metric of ['71h/mês','26,9 mil+','−82%','1,6M+'])ok(html.includes(metric),'Indicador ausente '+metric);
  ok(html.includes('Estratégia de produto, decisões orientadas por dados e impacto de negócio.'),'Hero');
  ok(html.includes('Product Manager · Governance, Automation &amp; AI'),'Cargo atual');
  ok(html.includes('squad de seis desenvolvedores'),'Liderança');
  ok(html.includes('Product Manager')&&html.includes('Product Owner Sênior'),'Vagas-alvo');
  ok(!html.includes('Em busca de oportunidades como Product Manager Pleno'),'Objetivo não deve dominar a hero');
  ok(html.includes('data-evidence="estimated" id="page-case-troca-tecnologia"'),'Projeção preservada');
  ok(html.includes('src="data:image/webp;base64,'),'Foto preservada');
  const pathFor=(slug,origin)=>{
    const file=fileFor(slug);const prefix=origin.startsWith('cases/')?'../../':'';
    return file==='index.html'?(origin==='index.html'?'':prefix+'index.html')+'#case-'+slug:prefix+file;
  };
  const viewFor=slug=>external[slug]?read(external[slug]):html.match(new RegExp('<main\\b[^>]*id="page-case-'+slug+'"[^>]*>[\\s\\S]*?<\\/main>'))?.[0];
  for(let i=0;i<order.length;i++){
    const slug=order[i],origin=fileFor(slug),view=viewFor(slug);ok(!!view,'View ausente '+slug);
    same(cards[i].href,pathFor(slug,'index.html'),'Destino do card '+slug);
    same(view.match(/class="(?:cs-badge )?case-identifier">(\d\d)/)?.[1],cards[i].number,'Identificador '+slug);
    const nav=view.match(/<div class="cs-case-nav case-sequence"[^>]*>([\s\S]*?)<\/div>/)?.[1];
    ok(!!nav,'Navegação ausente '+slug);
    const actual=[...nav.matchAll(/<a\b([^>]*class="cs-case-nav-link is-(prev|next)"[^>]*)>([\s\S]*?)<\/a>/g)].map(m=>({dir:m[2],href:m[1].match(/href="([^"]+)"/)?.[1].replace(/^\.\//,''),name:m[3].match(/class="cs-case-nav-name">([^<]+)/)?.[1]}));
    const expected=[i-1,i+1].filter(j=>j>=0&&j<order.length).map(j=>({dir:j<i?'prev':'next',href:pathFor(order[j],origin),name:names[j]}));
    same(actual,expected,'Anterior/próximo '+slug);
    ok(view.includes('data-share-case="'+slug+'"'),'Compartilhamento ausente '+slug);
    if(external[slug]){ok(view.includes('rel="canonical"'),'Canonical ausente '+slug);ok(view.includes('property="og:image"'),'OG ausente '+slug);}
    else {const redirect='cases/'+slug+'/index.html';ok(exists(redirect),'Permalink ausente '+slug);ok(read(redirect).includes('#case-'+slug),'Permalink incorreto '+slug);}
  }
  const catalog=read('portfolio-metrics.js');ok(catalog.includes('28/11/2026')&&catalog.includes('16 mil+'),'Catálogo atualizado');ok(!read('portfolio.js').includes('8.246'),'Métrica histórica removida do runtime');
  const auto=read(external['governanca-automacao']),outis=read(external['governanca-backlog']);
  ok(auto.includes('71h/mês')&&auto.includes('5')&&auto.includes('8'),'Indicadores do case de automação');
  for(const v of ['71h/mês','71 horas/mês','5 automações','8 entregas'])ok(!outis.includes(v),'Indicador atribuído ao Outis: '+v);
  const sitemap=read('sitemap.xml');for(const file of Object.values(external)){ok(sitemap.includes(file.replace(/index\.html$/,'')),'Sitemap ausente '+file);}
  ok(read('analytics.js').includes("return 'case-governanca-automacao'"),'Analytics novo case');
  ok(read('analytics.js').includes("case_opened")&&read('analytics.js').includes("professional_intent_clicked"),'Eventos preservados');
  ok(read('portfolio-share.js').includes('governanca-backlog|governanca-automacao'),'Raiz de compartilhamento');
  const css=read('portfolio-enhancements.css');ok(css.includes('#impacto .impact-grid-curated{grid-template-columns:repeat(3,minmax(0,1fr))}')&&css.includes('@media(max-width:480px)'),'Breakpoints dos indicadores');
  // Verificação de arquivos locais referenciados (CSS, scripts, links e imagens).
  const normalize=(path)=>{let stack=[];for(const part of path.split('/')){if(part==='..')stack.pop();else if(part&&part!=='.')stack.push(part)}return stack.join('/');};
  for(const filename of ['index.html',...Object.values(external)]){
    const page=read(filename),dir=filename.includes('/')?filename.slice(0,filename.lastIndexOf('/')+1):'';
    for(const m of page.matchAll(/<(?:link|script|a|img)\b[^>]*\b(?:href|src)="([^"]+)"/g)){
      const url=m[1];if(/^(?:#|[a-z][a-z0-9+.-]*:|\/\/)/i.test(url))continue;
      const path=normalize(dir+url.split(/[?#]/)[0]);if(!path)continue;
      ok(exists(path)||exists(path+'/index.html'),'Arquivo local ausente: '+filename+' → '+url);
    }
  }
  // Executa o script de filtros real com DOM simulado e compara visibilidade e contagem.
  const nodes=cards.map(c=>({dataset:{caseFocus:c.focus},hidden:false}));
  const buttons=['todos','estrategia','growth','ops'].map(value=>({dataset:{caseFilter:value},classList:{toggle(){}},attrs:{},setAttribute(k,v){this.attrs[k]=v},addEventListener(_,fn){this.click=fn}}));
  const element=()=>({textContent:'',hidden:false,setAttribute(){}});
  const featured={...element(),querySelectorAll:()=>nodes.slice(0,3)};
  const extra={...element(),querySelectorAll:()=>nodes.slice(3)};
  const status=element();const headings=Object.fromEntries(['#cases-section-heading','#cases-section-description','#other-cases-heading','#other-cases-description'].map(k=>[k,element()]));
  const root={querySelectorAll(sel){return sel==='[data-case-filter]'?buttons:nodes},querySelector(sel){return sel==='.cases-v3'?featured:sel==='.additional-cases'?extra:sel==='#case-curation-status'?status:headings[sel]}};
  executeFilter(read('portfolio-evolucao.js'),{getElementById:id=>id==='cases'?root:null});
  for(const button of [...buttons,buttons[0]]){button.click();const value=button.dataset.caseFilter;const expected=cards.filter(c=>value==='todos'||c.focus.split(/\s+/).includes(value)).length;same(nodes.filter(n=>!n.hidden).length,expected,'Filtro '+value);ok(status.textContent.includes(String(expected)),'Status filtro '+value);same(button.attrs['aria-pressed'],'true','ARIA filtro '+value);}
  ok(headings['#cases-section-description'].textContent.includes('onze'),'Título padrão dos filtros');
  const cv=readBinary('CV_Vitoria_Araujo_PM_Pleno_PO_Senior_2026.pdf'),legacy=readBinary('cv-vitoria-araujo.pdf');
  same(cv,legacy,'Aliases PDF idênticos');ok(cv.startsWith('%PDF-1.')&&cv.includes('/Count 2')&&cv.includes('%%EOF'),'PDF duas páginas');
  const offset=Number(cv.match(/startxref\s+(\d+)/)?.[1]);ok(cv.slice(offset,offset+4)==='xref','xref PDF');
  const xlines=cv.slice(offset).split('\n');for(let i=1;i<=9;i++){const pos=Number(xlines[i+2].slice(0,10));ok(cv.slice(pos).startsWith(i+' 0 obj'),'Objeto PDF '+i);}
  ok(cv.includes('Product Manager | Governance, Automation & AI')&&cv.includes('26 mil autoagendamentos')&&cv.includes('8 entregas'),'Conteúdo CV');
  same((html.match(/href="CV_Vitoria_Araujo_PM_Pleno_PO_Senior_2026.pdf"/g)||[]).length,2,'Links CV');
  return {checks,cases:order.length,featured:3,metrics:6,filters:buttons.map(b=>({name:b.dataset.caseFilter,count:cards.filter(c=>b.dataset.caseFilter==='todos'||c.focus.split(/\s+/).includes(b.dataset.caseFilter)).length}))};
}

const result = validate(
  path=>readFileSync(join(root,path),'utf8'),
  path=>existsSync(join(root,path)),
  (code,name)=>new Script(code,{filename:name}),
  (code,document)=>new Function('document',code)(document),
  path=>readFileSync(join(root,path)).toString('latin1')
);
console.log('OK:', JSON.stringify(result));
