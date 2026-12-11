/* Dependency-free integrity checks; run from the repository root. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const pages = ['index.html','case-novo-brisacliente.html','cases/governanca-backlog/index.html','cases/governanca-automacao/index.html','cases/automacao-contratos/index.html'];
const read = p => fs.readFileSync(p,'utf8');
const docs = new Map(pages.map(p=>[p,read(p)]));
const ids = new Map([...docs].map(([p,s])=>[p,[...s.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1])]));
let links = 0, contents = 0;
const failures = [];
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
    if(!hash) continue;
    const dest=file?path.posix.normalize(path.posix.join(path.posix.dirname(p),file.split('?')[0])):p;
    if(!docs.has(dest)) continue;
    links++;
    const targetIds=ids.get(dest);
    check(targetIds.includes(hash)||targetIds.includes('page-'+hash),p+': missing '+href);
  }
  const views=[...s.matchAll(/<main\b[^>]*id="(?:page-case-[^"]+|case-main)"[^>]*>[\s\S]*?<\/main>/g)];
  contents+=views.length;
  for(const [view] of views){
    const label=view.match(/<main\b[^>]*id="([^"]+)"/)?.[1];
    const localIds=[...view.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
    check((view.match(/<details class="case-reading-disclosure"/g)||[]).length===1,p+': index '+label);
    check(view.includes('class="recruiter-summary"'),p+': summary '+label);
    check(view.includes('data-share-case='),p+': share '+label);
    for(const m of view.matchAll(/<a href="#([^"]+)" data-track="case-section-jump"/g)) check(localIds.includes(m[1]),p+': invalid reading link '+m[1]);
  }
  for(const m of s.matchAll(/<(?:script|link|img)\b[^>]*(?:src|href)="([^"]+)"[^>]*>/g)){
    const href=m[1];
    if(/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(href))continue;
    const file=path.resolve(path.dirname(p),href.split(/[?#]/)[0]);
    check(fs.existsSync(file),p+': missing asset '+href);
  }
}
check(contents===12,'Expected 12 contents, got '+contents);
const css=read('case-actions.css');
const tokens=[...css.matchAll(/(--portfolio-editorial-[a-z-]+)\s*:/g)].map(x=>x[1]);
check(tokens.length===11&&new Set(tokens).size===11,'Expected 11 unique editorial tokens');
for(const [,token] of css.matchAll(/var\((--portfolio-editorial-[a-z-]+)\)/g))check(tokens.includes(token),'Undefined token '+token);
check(css.includes('-webkit-text-fill-color:var(--portfolio-editorial-surface)!important'),'Pill text fill regression');
for(const p of ['analytics.js','portfolio.js','portfolio-a11y.js','portfolio-evolucao.js','portfolio-share.js','portfolio-metrics.js','case-reading.js']){
  try{new vm.Script(read(p),{filename:p});}catch(e){failures.push(p+': '+e.message);}
}
console.log(JSON.stringify({documents:pages.length,contents,links,tokens:tokens.length,failures},null,2));
assert.equal(failures.length,0,'Static regression checks failed');
