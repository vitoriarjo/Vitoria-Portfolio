/* Browser regression suite; real Chromium, isolated analytics and network. */
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs');
const axe=require.resolve('axe-core/axe.min.js');
const base=process.env.QA_BASE_URL||'http://127.0.0.1:8765/';
const routes=[
 ['governanca-automacao','cases/governanca-automacao/'],
 ['autoagendamento','cases/autoagendamento/'],
 ['voice-cloud','cases/voice-cloud/'],
 ['troca-tecnologia','cases/troca-tecnologia/'],
 ['governanca-backlog','cases/governanca-backlog/'],
 ['novo-brisacliente','case-novo-brisacliente.html'],
 ['jornada-fibra','cases/jornada-fibra/'],
 ['formalizacao','cases/formalizacao/'],
 ['portfolio-product','cases/portfolio-product/'],
 ['automacao-capacidade','cases/automacao-capacidade/'],
 ['release-governance','cases/release-governance/'],
 ['automacao-contratos','cases/automacao-contratos/']
];
const failures=[], audit=[], runtimeErrors=[];
let scenarios=0;
function url(route,internal='1'){const u=new URL(route,base);u.searchParams.set('internal',internal);return u.href;}
async function run(name,fn){try{await fn();scenarios++;console.log('PASS',name);}catch(e){failures.push({name,error:String(e)});console.error('FAIL',name,String(e));}}
async function checkOverflow(page){
  const sizes=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
  if(sizes.scroll>sizes.width+2){
    const offenders=await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(el=>{
      const r=el.getBoundingClientRect(),s=getComputedStyle(el);
      return r.width>0 && r.right>document.documentElement.clientWidth+2 && s.visibility!=='hidden' && s.display!=='none';
    }).slice(0,12).map(el=>({tag:el.tagName,id:el.id,classes:String(el.getAttribute('class')||''),right:Math.round(el.getBoundingClientRect().right)})));
    assert.fail('Horizontal page overflow: '+JSON.stringify({ ...sizes,offenders }));
  }
}
async function setup(browser,width){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
  await context.route('**/*',route=>{const u=new URL(route.request().url());return u.origin===new URL(base).origin?route.continue():route.abort();});
  await context.addInitScript(()=>{
    window.__qaEvents=[];window.__qaCopied='';
    window.posthog={__SV:1,init(key,options){options.loaded?.();},capture(name,props){window.__qaEvents.push({name,props});}};
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{window.__qaCopied=value;}}});
  });
  const page=await context.newPage();
  page.on('pageerror',err=>runtimeErrors.push({url:page.url(),error:String(err)}));
  return {context,page};
}
function active(page){return page.locator('main.single-page-view.active, #case-main');}
async function inspectCase(page,slug,route,width){
  await page.goto(url(route),{waitUntil:'domcontentloaded'});
  const main=active(page,route);
  await main.locator('h1').waitFor({state:'visible'});
  await main.locator('.case-reading-disclosure').waitFor({state:'visible'});
  await checkOverflow(page);
  const pill=main.locator('.case-identifier').first();
  await pill.waitFor({state:'visible'});
  const colors=await pill.evaluate(el=>{const s=getComputedStyle(el);return {bg:s.backgroundColor,fg:s.color,fill:s.webkitTextFillColor,opacity:s.opacity};});
  assert.equal(colors.bg,'rgb(90, 31, 60)',slug+' pill background');
  assert.equal(colors.fg,'rgb(255, 255, 255)',slug+' pill foreground');
  assert.equal(colors.fill,'rgb(255, 255, 255)',slug+' pill fill');
  assert.equal(colors.opacity,'1',slug+' pill opacity');
  const index=main.locator('.case-reading-disclosure');
  assert.equal(await index.evaluate(el=>el.open),width>=901,slug+' default index state');
  await main.locator('.case-quick-links a').first().click();
  assert.equal(await index.evaluate(el=>el.open),true,slug+' index shortcut');
  const first=index.locator('a').first();const hash=await first.getAttribute('href');
  await first.click();await page.waitForURL(u=>u.hash===hash);
  await main.locator('h1').waitFor({state:'visible'});
  await checkOverflow(page);
  if(width===375){
    await page.addScriptTag({path:axe});
    const result=await page.evaluate(async()=>{const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}));});
    audit.push({slug,violations:result});
  }
}
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  for(const width of [320,375,768,1024,1440]){
   const {context,page}=await setup(browser,width);
   try{
    await run('home '+width,async()=>{
      await page.goto(url('index.html'),{waitUntil:'domcontentloaded'});
      await page.locator('#page-home.active h1').waitFor({state:'visible'});
      await checkOverflow(page);
      const cards=page.locator('#cases [data-case-focus]');
      assert.equal(await cards.count(),9);
      for(const filter of ['estrategia','growth','ops','ai','todos']){
        await page.locator('[data-case-filter="'+filter+'"]').click();
        const states=await cards.evaluateAll((els,f)=>els.map(el=>({hidden:el.hidden,expected:f!=='todos'&&!el.dataset.caseFocus.split(/\s+/).includes(f)})),filter);
        assert.ok(states.every(s=>s.hidden===s.expected),'Filter '+filter);
      }
      await checkOverflow(page);
    });
    for(const [slug,route] of routes)await run(slug+' '+width,()=>inspectCase(page,slug,route,width));
   }finally{await context.close();}
  }
  const {context,page}=await setup(browser,1024);
  try{
   for(const [slug,route] of routes.filter(([s])=>["troca-tecnologia","autoagendamento","voice-cloud","jornada-fibra","formalizacao","automacao-capacidade","release-governance","portfolio-product"].includes(s))){
    await run('legacy route '+slug,async()=>{
      await page.goto(url('index.html#case-'+slug),{waitUntil:'domcontentloaded'});
      await page.waitForURL(u=>u.pathname.endsWith('/'+route));
      await active(page).locator('h1').waitFor({state:'visible'});
      assert.equal(new URL(page.url()).searchParams.get('internal'),'1');
      const id='page-case-'+slug+'-reading-index';
      await page.goto(url('index.html#'+id),{waitUntil:'domcontentloaded'});
      await page.waitForURL(u=>u.pathname.endsWith('/'+route)&&u.hash==='#'+id);
      await page.locator('#'+id).waitFor({state:'visible'});
    });
   }
   await run('share and isolated analytics',async()=>{
    await page.goto(url('index.html','0'),{waitUntil:'domcontentloaded'});
    await page.locator('[data-track="ver-case-autoagendamento"][data-case-focus]').click();
    await page.waitForURL(u=>u.pathname.endsWith('/cases/autoagendamento/'));
    const main=page.locator('#page-case-autoagendamento.active');
    await main.locator('h1').waitFor({state:'visible'});
    await main.locator('[data-share-case]').click();
    await page.waitForFunction(()=>window.__qaCopied.endsWith('/cases/autoagendamento/'));
    await main.locator('.case-reading-links a').first().click();
    await page.waitForFunction(()=>window.__qaEvents.some(x=>x.name==='case_section_selected'&&x.props.case_slug==='autoagendamento'&&x.props.case_section));
    const events=await page.evaluate(()=>window.__qaEvents);
    assert.equal(events.filter(x=>x.name==='case_viewed'&&x.props.case_slug==='autoagendamento').length,1);
    assert.ok(events.some(x=>x.name==='case_link_copied'));
   });
  }finally{await context.close();}
 }finally{await browser.close();}
 fs.mkdirSync('qa-results',{recursive:true});
 fs.writeFileSync('qa-results/report.json',JSON.stringify({scenarios,failures,runtimeErrors,audit},null,2));
 const serious=audit.flatMap(a=>a.violations.filter(v=>['serious','critical'].includes(v.impact)).map(v=>({slug:a.slug,id:v.id,impact:v.impact})));
 console.log(JSON.stringify({scenarios,failures,runtimeErrors,serious},null,2));
 if(failures.length||runtimeErrors.length||serious.length)process.exitCode=1;
})().catch(error=>{console.error(error);process.exitCode=1;});
