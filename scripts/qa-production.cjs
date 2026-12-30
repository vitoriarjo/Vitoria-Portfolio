/* Production-readiness budgets and metadata checks (no network or dependencies). */
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const base='https://vitoriarjo.github.io/Vitoria-Portfolio/';
const budget={html:70*1024, route:380*1024, portrait:60*1024, socialImage:120*1024};
const failures=[], report=[];
const check=(ok,msg)=>{if(!ok)failures.push(msg);};
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)): [path.join(dir,e.name)]);}
function attrs(tag){return Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/gs)].map(m=>[m[1].toLowerCase(),m[3]]));}
function tags(html,name){return [...html.matchAll(new RegExp('<'+name+'\\b[^>]*>','gi'))].map(m=>attrs(m[0]));}
function routeOf(file){return file==='index.html'?'':file.replace(/index\.html$/,'');}
const pages=['index.html','case-novo-brisacliente.html','privacy.html',...walk('cases').filter(p=>p.endsWith('.html'))];
const indexed=pages.filter(p=>p!=='privacy.html').map(p=>base+routeOf(p)).sort();
const sitemap=[...fs.readFileSync('sitemap.xml','utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]).sort();
check(JSON.stringify(indexed)===JSON.stringify(sitemap),'Sitemap must contain exactly the public routes, without duplicates or privacy');
check(fs.readFileSync('robots.txt','utf8').split(/\r?\n/).includes('Sitemap: '+base+'sitemap.xml'),'Robots sitemap');
const titles=new Set(),descriptions=new Set();
for(const file of pages){
  const html=fs.readFileSync(file,'utf8');
  const head=html.split(/<\/head>/i)[0];
  const meta=tags(head,'meta'), links=tags(head,'link');
  const values=key=>meta.filter(m=>(m.name||m.property)===key).map(m=>m.content);
  const one=key=>{const v=values(key);check(v.length===1&&!!v[0]?.trim(),file+': missing/duplicate '+key);return v[0];};
  const canonical=links.filter(x=>x.rel==='canonical');
  const robots=values('robots').join(',').toLowerCase();
  if(file==='privacy.html'){check(/\bnoindex\b/.test(robots),file+': noindex required');}
  else{
    const expected=base+routeOf(file);
    check(canonical.length===1&&canonical[0].href===expected,file+': canonical');
    check(!/\bnoindex\b/.test(robots),file+': unexpected noindex');
    const title=head.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim();
    const desc=one('description');
    check(!!title&&!titles.has(title),file+': missing/duplicate title');titles.add(title);
    check(!!desc&&!descriptions.has(desc),file+': missing/duplicate description');descriptions.add(desc);
    check(one('og:url')===expected,file+': og:url');
    check(one('og:title')===title&&one('twitter:title')===title,file+': social title consistency');
    check(one('og:description')===desc&&one('twitter:description')===desc,file+': social description consistency');
    check(one('og:site_name')==='Portfólio · Vitória Araújo',file+': site identity');
    const schemas=[...head.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
    check(schemas.length===1,file+': exactly one structured content entity');
    let schema={};
    try{schema=JSON.parse(schemas[0][1]);}catch{failures.push(file+': missing or invalid structured entity');}
    check(schema['@context']==='https://schema.org'&&schema.url===expected&&schema.description===desc&&schema.inLanguage==='pt-BR',file+': structured entity metadata');
    const authorId=base+'#vitoria-araujo';
    if(file==='index.html'){
      const person=schema.mainEntity||{};
      check(schema['@type']==='ProfilePage'&&schema['@id']===base+'#profile'&&schema.name===title,file+': professional profile schema');
      check(person['@type']==='Person'&&person['@id']===authorId&&person.name==='Vitória Araújo'&&person.url===base&&person.image===base+'assets/portrait-vitoria.webp',file+': profile identity and portrait');
      check(person.sameAs?.includes('https://www.linkedin.com/in/vitoriaaraujo-produto/'),file+': existing LinkedIn identity');
    }else{
      check(schema['@type']==='Article'&&schema['@id']===expected+'#article'&&schema.mainEntityOfPage?.['@id']===expected&&schema.headline+' | Vitória Araújo'===title,file+': case article identity');
      check(schema.author?.['@type']==='Person'&&schema.author?.['@id']===authorId&&schema.author?.name==='Vitória Araújo'&&schema.author?.url===base,file+': consistent case authorship');
    }
    for(const key of ['og:title','og:description','og:type','og:locale','og:image:alt','twitter:title','twitter:description','twitter:image:alt'])one(key);
    check(one('og:image')===base+'og-image.jpg',file+': social image');
    check(one('twitter:image')===base+'og-image.jpg',file+': twitter image');
    check(one('og:image:width')==='1200'&&one('og:image:height')==='630',file+': social dimensions');
    check(one('twitter:card')==='summary_large_image',file+': social card type');
  }
  const icons=links.filter(x=>x.rel==='icon');
  const iconUrl=file.startsWith('cases/')?'../../favicon.svg':'favicon.svg';
  check(icons.length===1&&icons[0].href===iconUrl,file+': shared favicon');
  for(const script of head.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
    try{JSON.parse(script[1]);}catch{failures.push(file+': invalid JSON-LD');}
  }
  for(const link of tags(html,'a'))if(link.target==='_blank')check((link.rel||'').split(/\s+/).includes('noopener'),file+': unsafe external tab');
  for(const img of tags(html,'img'))check(Object.hasOwn(img,'alt'),file+': missing image alt');
  const assets=new Set();
  for(const tag of [...tags(html,'script'),...tags(html,'link'),...tags(html,'img')]){
    const src=tag.src||tag.href;
    if(!src||/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(src))continue;
    const local=path.posix.normalize(path.posix.join(path.posix.dirname(file),src.split(/[?#]/)[0]));
    if(!fs.existsSync(local)||!fs.statSync(local).isFile()){failures.push(file+': missing local resource '+src);continue;}
    assets.add(local);
  }
  const htmlBytes=fs.statSync(file).size;
  const assetBytes=[...assets].reduce((sum,p)=>sum+fs.statSync(p).size,0);
  check(htmlBytes<=budget.html,file+': HTML budget exceeded');
  check(htmlBytes+assetBytes<=budget.route,file+': initial local payload budget exceeded');
  report.push({file,htmlBytes,assetBytes,totalBytes:htmlBytes+assetBytes,assetCount:assets.size});
}
for(const [file,max] of [['assets/portrait-vitoria.webp',budget.portrait],['og-image.jpg',budget.socialImage]])check(fs.statSync(file).size<=max,file+': image budget exceeded');
fs.mkdirSync('qa-results',{recursive:true});
fs.writeFileSync('qa-results/production.json',JSON.stringify({budget,routes:report,failures},null,2));
console.log(JSON.stringify({pages:pages.length,indexed:indexed.length,budget,routes:report,failures},null,2));
assert.equal(failures.length,0,'Production readiness checks failed');
