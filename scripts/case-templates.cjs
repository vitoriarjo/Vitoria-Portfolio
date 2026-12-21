/* Static case chapter templates. No runtime dependency or generated route changes. */
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const pages=['cases/troca-tecnologia/index.html','cases/governanca-automacao/index.html','cases/autoagendamento/index.html','cases/voice-cloud/index.html','cases/governanca-backlog/index.html','case-novo-brisacliente.html','cases/jornada-fibra/index.html','cases/formalizacao/index.html','cases/portfolio-product/index.html'];
const labels=Object.freeze(['Contexto e problema','Minha atuação','Discovery e estratégia','Solução e decisões','Resultados e evidências','Aprendizados e evolução']);
const navPattern=/<nav aria-label="Neste case"><p class="csd-nav-label">Neste case<\/p><ol class="csd-chapters">[\s\S]*?<\/ol><\/nav>/g;
const headingPattern=/<section class="csd-chapter" aria-labelledby="csd-chapter-(\d+)"><div class="csd-chapter-heading"><h2 id="csd-chapter-\d+" class="case-reading-target csd-chapter-title" tabindex="-1">[^<]*<\/h2><\/div>/g;
function navigation(){return '<nav aria-label="Neste case"><p class="csd-nav-label">Neste case</p><ol class="csd-chapters">'+labels.map((label,i)=>{const id='csd-chapter-'+(i+1);return '<li><a href="#'+id+'" data-track="case-section-jump" data-case-section="'+id+'">'+label+'</a></li>';}).join('')+'</ol></nav>';}
function heading(n){const id='csd-chapter-'+n;return '<section class="csd-chapter" aria-labelledby="'+id+'"><div class="csd-chapter-heading"><h2 id="'+id+'" class="case-reading-target csd-chapter-title" tabindex="-1">'+labels[n-1]+'</h2></div>';}
function render(html){
 const navs=[...html.matchAll(navPattern)];
 const chapters=[...html.matchAll(headingPattern)];
 if(navs.length!==1||chapters.map(m=>m[1]).join(',')!=='1,2,3,4,5,6')throw Error('Expected one navigation and six ordered chapters');
 return html.replace(navPattern,()=>navigation()).replace(headingPattern,(_,n)=>heading(Number(n)));
}
function run(write=false){
 let stale=[];
 for(const page of pages){const file=path.join(root,page);const before=fs.readFileSync(file,'utf8');const after=render(before);if(before!==after){stale.push(page);if(write)fs.writeFileSync(file,after);}}
 if(stale.length&&!write)throw Error('Stale shared chapters: '+stale.join(', ')+'; run node scripts/case-templates.cjs --write');
 return {pages:pages.length,chapters:pages.length*labels.length,updated:write?stale.length:0};
}
if(require.main===module){try{console.log(JSON.stringify(run(process.argv.includes('--write'))));}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={render,run,pages,labels,navigation,heading};
