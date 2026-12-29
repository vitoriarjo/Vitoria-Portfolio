/* Dependency-free integrity checks; run from the repository root. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const migrated = ["troca-tecnologia","autoagendamento","voice-cloud","jornada-fibra","formalizacao","automacao-capacidade","release-governance","portfolio-product"];
const pages = [...migrated.map(s=>'cases/'+s+'/index.html'),'index.html','case-novo-brisacliente.html','cases/governanca-backlog/index.html','cases/governanca-automacao/index.html','cases/automacao-contratos/index.html'];
const read = p => fs.readFileSync(p,'utf8');
const docs = new Map(pages.map(p=>[p,read(p)]));
const ids = new Map([...docs].map(([p,s])=>[p,[...s.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1])]));
let links = 0, contents = 0;
const failures = [];
try { require('./case-templates.cjs').run(); } catch(e) { failures.push(e.message); }
function check(condition,message){ if(!condition) failures.push(message); }
for(const [p,s] of docs){
  check(new Set(ids.get(p)).size===ids.get(p).length,p+': duplicate IDs');
  check(/<html\b[^>]*lang="pt-BR"/i.test(s),p+': document language');
  check(/<meta\b[^>]*name="viewport"/i.test(s),p+': viewport');
  for(const tag of ['main','section']) {
    const opens = [...s.matchAll(new RegExp('<'+tag+'\\b','g'))].length;
    const closes = [...s.matchAll(new RegExp('</'+tag+'>','g'))].length;
    check(opens===closes,p+': unbalanced '+tag);
  }
  for(const m of s.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>/g)){
    const href=m[1];
    if(/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(href)) continue;
    const [file,hash]=href.split('#');
    let dest=file?path.posix.normalize(path.posix.join(path.posix.dirname(p),file.split('?')[0])):p;
    if(dest.endsWith('/')) dest+='index.html';
    if(file && !docs.has(dest)) {check(fs.existsSync(dest),p+': missing link '+href);continue;}
    if(!docs.has(dest))continue;
    links++;
    if(hash){const targetIds=ids.get(dest);check(targetIds.includes(hash)||targetIds.includes('page-'+hash),p+': missing '+href);}
  }
  const views=[...s.matchAll(/<main\b[^>]*id="(?:page-case-[^"]+|case-main)"[^>]*>[\s\S]*?<\/main>/g)];
  contents+=views.length;
  for(const [view] of views){
    const label=view.match(/<main\b[^>]*id="([^"]+)"/)?.[1];
    const localIds=[...view.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
    const curated=view.includes('class="csd-reading-layout"');
    if(curated){
      check(!view.includes('class="cs-trio cs-trio-4"'),p+': repeated four-part overview removed');
      if(view.includes('class="csd-role-section"')){
        check((view.match(/class="csd-role-section"/g)||[]).length===1,p+': one role section');
        check(view.includes('<h4>Responsabilidades</h4>'),p+': role responsibilities');
      }
    }
    check((view.match(/<details class="case-reading-disclosure"/g)||[]).length===(curated?0:1),p+': index '+label);
    if(curated){
      check((view.match(/class="csd-chapters"/g)||[]).length===1,p+': single chapter navigation');
      check((view.match(/class="csd-chapter"/g)||[]).length===6,p+': six editorial chapters');
      for(let i=1;i<=6;i++)check(localIds.includes('csd-chapter-'+i),p+': missing chapter '+i);
    }
    const summaries=[...view.matchAll(/<aside\b[^>]*class="([^"]*)"[^>]*>[\s\S]*?<\/aside>/g)].filter(m=>m[1].split(/\s+/).includes('recruiter-summary'));
    check(summaries.length===1,p+': summary '+label);
    if(summaries.length===1&&summaries[0][1].split(/\s+/).includes('case-summary-editorial')){
      const terms=[...summaries[0][0].matchAll(/<dt>([^<]+)<\/dt>/g)].map(m=>m[1]);
      check(terms.join('|')==='Evidência|Problema|Minha contribuição|Decisão',p+': editorial summary order '+label);
      check(/class="case-summary-evidence"/.test(summaries[0][0]),p+': evidence highlight '+label);
      check(curated ? view.includes('href="#csd-chapter-5"') : /class="case-evidence-link"/.test(view),p+': evidence navigation '+label);
    }
    check(view.includes('data-share-case='),p+': share '+label);
    const quick=view.match(/<div class="case-quick-links">[\s\S]*?<\/div>/)?.[0]||'';
    const contact=view.match(/<div class="recruiter-contact-actions">[\s\S]*?<\/div>/)?.[0]||'';
    const cvHref=html=>html.match(/<a\b[^>]*data-track="baixar-cv"[^>]*href="([^"]+)"[^>]*>/)?.[1];
    check(!!cvHref(quick)&&cvHref(quick)===cvHref(contact),p+': CV shortcut missing or inconsistent '+label);
    for(const m of view.matchAll(/<a href="#([^"]+)" data-track="case-section-jump"/g)) check(localIds.includes(m[1]),p+': invalid reading link '+m[1]);
  }
  for(const m of s.matchAll(/<(?:script|link|img)\b[^>]*(?:src|href)="([^"]+)"[^>]*>/g)){
    const href=m[1];
    if(/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(href))continue;
    const file=path.resolve(path.dirname(p),href.split(/[?#]/)[0]);
    check(fs.existsSync(file),p+': missing asset '+href);
  }
}
// Public metric values must match their static, no-JavaScript fallback.
const metricSource=read('portfolio-metrics.js');
const metricMatch=metricSource.match(/Object\.freeze\((\{[\s\S]*?\})\);/);
check(!!metricMatch,'Missing public metric catalog');
const metricCatalog=metricMatch?JSON.parse(metricMatch[1]):{};
let metricBindings=0;
for(const [p,html] of docs){
  for(const m of html.matchAll(/<([a-z][a-z0-9]*)\b[^>]*data-portfolio-metric="([^"]+)"[^>]*>([^<]*)<\/\1>/g)){
    metricBindings++;
    const entry=metricCatalog[m[2]];
    check(!!entry,p+': unknown metric '+m[2]);
    if(entry)check(m[3]===entry.value,p+': stale metric fallback '+m[2]);
  }
}
check(metricBindings>=25,'Expected at least 25 shared metric bindings');
check(contents===12,'Expected 12 contents, got '+contents);
const legacy=read('legacy-case-routes.js');
const match=legacy.match(/Object\.freeze\((\{[^\n]+\})\)/);
check(!!match,'Missing legacy route map');
const aliases=match?JSON.parse(match[1]):{};
for(const [key,destination] of Object.entries(aliases)){
 const [folder,hash]=destination.split('#');
 const dest=folder+'index.html';
 check(docs.has(dest),'Legacy path '+key);
 if(hash&&docs.has(dest))check(ids.get(dest).includes(hash),'Legacy anchor '+key);
}
for(const slug of migrated){
 const dest='cases/'+slug+'/index.html',s=docs.get(dest),url='https://vitoriarjo.github.io/Vitoria-Portfolio/cases/'+slug+'/';
 check(aliases['case-'+slug]==='cases/'+slug+'/','Missing alias '+slug);
 check(aliases['page-case-'+slug]==='cases/'+slug+'/','Missing page alias '+slug);
 check(!s.includes('name="robots" content="noindex'),'Unexpected noindex '+slug);
 check(s.includes('rel="canonical" href="'+url+'"'),'Canonical '+slug);
 check(s.includes('aria-hidden="false"')&&!/<main[^>]*\binert\b/.test(s),'Inactive case '+slug);
 check(read('sitemap.xml').includes('<loc>'+url+'</loc>'),'Sitemap '+slug);
}
check(!/<main\b[^>]*id="page-case-/.test(docs.get('index.html')),'Embedded case remains on Home');
check(docs.get('index.html').length <= 120000,'Home HTML character budget exceeded');
check((docs.get('index.html').match(/<a\b[^>]*data-case-focus=/g)||[]).length===9,'Home card count changed');
// Sprint 25: preserve honest positioning and identical CV downloads.
const home=docs.get('index.html');
check(home.includes('Aberta a oportunidades remotas de PM Pleno e PO Sênior'),'Remote opportunity positioning');
check(home.includes('MVP disponibilizado para uma base de ~3.000 clientes')&&home.includes('Contexto de escala · não mede adoção')&&!home.includes('~3.000 clientes atendidos pela plataforma'),'Voice Cloud: base is not adoption');
// Sprint 27: content clarity without changing the case catalog or metric definitions.
check(home.includes('<h1>Estratégia de produto, do MVP à escala.</h1>'),'PM positioning headline');
check(home.includes('em uma operação com mais de 1,6 milhão de clientes de fibra'),'Fiber scale remains company context');
check(home.includes('Busco oportunidades remotas de Product Manager Pleno e Product Owner Sênior.'),'Contact target matches hero');
check(!home.includes('Aberta a oportunidades remotas de Product Manager e Senior Product Owner, com foco'),'Duplicate availability copy removed');
const curationCopy='Decisões de produto, resultados e trade-offs em diferentes contextos de negócio.';
check(home.includes(curationCopy)&&read('portfolio-evolucao.js').includes(curationCopy),'Case intro consistent before and after JS');
for(const p of ['cases/governanca-automacao/index.html','case-novo-brisacliente.html']){
 check(!docs.get(p).includes('<span class="eyebrow">Minha atuação</span>'),p+': duplicate role heading');
}
const cv=fs.readFileSync('CV_Vitoria_Araujo_PM_Pleno_PO_Senior_2026.pdf');
const cvAlias=fs.readFileSync('cv-vitoria-araujo.pdf');
check(cv.subarray(0,5).toString()==='%PDF-'&&cv.equals(cvAlias),'CV PDF and legacy alias must be valid and identical');
const css=read('case-actions.css');
const tokens=[...css.matchAll(/(--portfolio-editorial-[a-z-]+)\s*:/g)].map(x=>x[1]);
check(tokens.length===11&&new Set(tokens).size===11,'Expected 11 unique editorial tokens');
for(const [,token] of css.matchAll(/var\((--portfolio-editorial-[a-z-]+)\)/g))check(tokens.includes(token),'Undefined token '+token);
check(css.includes('-webkit-text-fill-color:var(--portfolio-editorial-surface)!important'),'Pill text fill regression');
for(const p of ['analytics.js','portfolio.js','portfolio-a11y.js','portfolio-evolucao.js','portfolio-share.js','portfolio-metrics.js','case-reading.js','legacy-case-routes.js','portfolio-clarity.js']){
  try{new vm.Script(read(p),{filename:p});}catch(e){failures.push(p+': '+e.message);}
}
console.log(JSON.stringify({documents:pages.length,contents,links,legacyAliases:Object.keys(aliases).length,tokens:tokens.length,failures},null,2));
assert.equal(failures.length,0,'Static regression checks failed');
