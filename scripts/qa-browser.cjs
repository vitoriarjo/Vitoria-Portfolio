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
  page.on('response',res=>{if(res.status()>=400&&new URL(res.url()).origin===new URL(base).origin)runtimeErrors.push({url:res.url(),error:'First-party HTTP '+res.status()});});
  page.on('pageerror',err=>runtimeErrors.push({url:page.url(),error:String(err)}));
  return {context,page};
}
function active(page){return page.locator('main.single-page-view.active, #case-main');}
async function checkMetricReflow(main,slug){
  const metrics=main.locator('.csd-metric strong');
  const failures=await metrics.evaluateAll(els=>els.flatMap(el=>{
    const node=el.firstChild;
    if(!node||node.nodeType!==Node.TEXT_NODE)return ['Missing metric text'];
    const bounds=el.getBoundingClientRect();
    return [...node.textContent.matchAll(/\S+/g)].flatMap(match=>{
      const range=document.createRange();
      range.setStart(node,match.index);
      range.setEnd(node,match.index+match[0].length);
      const rects=[...range.getClientRects()];
      return rects.length===1&&rects.every(rect=>rect.left>=bounds.left-1&&rect.right<=bounds.right+1)
        ?[]:[{metric:el.textContent,token:match[0],width:bounds.width,lines:rects.length}];
    });
  }));
  assert.deepEqual(failures,[],slug+' metric tokens must remain intact and inside their columns');
  if(slug==='governanca-automacao'){
    assert.equal(await metrics.filter({hasText:'71h/mês'}).count(),1,'Hours metric remains visible');
  }
}
async function checkEditorialSpacing(main,slug){
  const sections=main.locator('.csd-reading-body .csd-chapter > section');
  const insets=await sections.evaluateAll(els=>els.map(el=>{
    const s=getComputedStyle(el);
    return [parseFloat(s.paddingLeft),parseFloat(s.paddingRight)];
  }));
  assert.ok(insets.length>=6&&insets.every(([left,right])=>left>=12&&right>=12),slug+' every chapter section needs internal gutters');
  const storyInsets=await main.locator('.csd-reading-body .csd-chapter > section:is(.case-story-visual,.case-editorial-focus) > .container').evaluateAll(els=>els.map(el=>{
    const style=getComputedStyle(el);
    return [parseFloat(style.paddingLeft),parseFloat(style.paddingRight)];
  }));
  assert.ok(storyInsets.every(([left,right])=>left>=14&&right>=14),slug+' nested visual surfaces need internal gutters');
  const comparisons=await main.locator('.csd-reading-body .cs-before-after').evaluateAll(els=>els.flatMap(el=>{
    const bounds=el.getBoundingClientRect();
    return [...el.querySelectorAll('.cs-before-after-col')].map(col=>{
      const r=col.getBoundingClientRect();
      return {left:r.left-bounds.left,right:bounds.right-r.right,overflow:col.scrollWidth-col.clientWidth};
    });
  }));
  assert.ok(comparisons.every(c=>c.left>=-1&&c.right>=-1&&c.overflow<=2),slug+' comparison cards must fit their grid');
  const headings=await main.locator('.csd-chapter-heading').evaluateAll(els=>els.map(el=>parseFloat(getComputedStyle(el).marginBottom)));
  assert.ok(headings.every(gap=>gap>=14),slug+' chapter headings need breathing room');
  if(slug==='governanca-backlog'){
    const cards=main.locator('#reading-governanca-backlog-2 + .steps > article');
    assert.equal(await cards.count(),4,'Outis role cards');
    const padding=await cards.evaluateAll(els=>els.map(el=>{
      const s=getComputedStyle(el);return [s.paddingTop,s.paddingRight,s.paddingBottom,s.paddingLeft].map(parseFloat);
    }));
    assert.ok(padding.every(values=>values.every(value=>value>=16)),'Outis cards need symmetric internal padding');
    const gap=await cards.first().evaluate(el=>parseFloat(getComputedStyle(el.parentElement).gap));
    assert.ok(gap>=12,'Outis cards need an inter-card gap');
  }
}
async function inspectCase(page,slug,route,width){
  await page.goto(url(route),{waitUntil:'domcontentloaded'});
  const main=active(page,route);
  await main.locator('h1').waitFor({state:'visible'});
  const curated=await main.locator('.csd-reading-layout').count()===1;
  await main.locator(curated?'.csd-chapters':'.case-reading-disclosure').waitFor({state:'visible'});
  if(['troca-tecnologia','governanca-automacao','autoagendamento','voice-cloud','governanca-backlog','novo-brisacliente','jornada-fibra','formalizacao','portfolio-product'].includes(slug)){
    assert.equal(await main.locator('.csd-hero').count(),1,slug+' shared hero');
    assert.deepEqual(await main.locator('.csd-facts dt').allTextContents(),['Meu papel','Período','Contexto']);
    const chapters=main.locator('.csd-chapters a');
    assert.equal(await chapters.count(),6,slug+' editorial chapters');
    assert.equal(await main.locator('.case-reading-disclosure').count(),0,slug+' duplicate index removed');
    assert.equal(await main.locator('.csd-chapter').count(),6,slug+' real chapters');
    for(const href of await chapters.evaluateAll(els=>els.map(el=>el.getAttribute('href')))){
      assert.equal(await main.locator(href).count(),1,slug+' chapter target '+href);
    }
    await checkOverflow(page);
  }
  const editorial=main.locator('.case-summary-editorial');
  if(['troca-tecnologia','governanca-automacao','autoagendamento','voice-cloud','governanca-backlog','novo-brisacliente','jornada-fibra','formalizacao','portfolio-product'].includes(slug)){
    assert.equal(await editorial.count(),1,slug+' editorial summary');
    assert.deepEqual(await editorial.locator('dt').allTextContents(),['Evidência','Problema','Minha contribuição','Decisão']);
    await checkMetricReflow(main,slug);
    await checkEditorialSpacing(main,slug);
    if(width===375||width===1440){
      const folder='qa-results/visual';
      fs.mkdirSync(folder,{recursive:true});
      const options={animations:'disabled',timeout:15000};
      await main.locator('.csd-hero').screenshot({...options,path:folder+'/'+slug+'-'+width+'-hero.png'});
      await main.locator('.csd-chapter[aria-labelledby="csd-chapter-2"]').screenshot({...options,path:folder+'/'+slug+'-'+width+'-role.png'});
      const visual=main.locator('.csd-chapter > .case-story-visual');
      if(await visual.count())await visual.first().screenshot({...options,path:folder+'/'+slug+'-'+width+'-story.png'});
    }
    const evidence=main.locator('.csd-chapters a[href="#csd-chapter-5"]');
    const hash=await evidence.getAttribute('href');
    await evidence.click();
    await page.waitForURL(u=>u.hash===hash);
    await main.locator(hash).waitFor({state:'visible'});
    await checkOverflow(page);
    const decision=main.locator('.csd-chapters a[href="#csd-chapter-4"]');
    const decisionHash=await decision.getAttribute('href');
    await decision.click();
    await page.waitForURL(u=>u.hash===decisionHash);
    await main.locator(decisionHash).waitFor({state:'visible'});
    const artifact=main.locator('.case-quick-links a').filter({hasText:'Ver artefato'});
    if(await artifact.count()){
      const artifactHash=await artifact.getAttribute('href');
      await artifact.click();
      await page.waitForURL(u=>u.hash===artifactHash);
      assert.equal(await main.locator(artifactHash).evaluate(el=>el.open),true,slug+' artifact deep link');
      await checkOverflow(page);
      await main.locator(artifactHash+' > summary').click();
    }
  }
  await checkOverflow(page);
  const pill=main.locator('.case-identifier').first();
  await pill.waitFor({state:'visible'});
  const sequence=['troca-tecnologia','governanca-automacao','autoagendamento','voice-cloud','governanca-backlog','novo-brisacliente','jornada-fibra','formalizacao','portfolio-product'];
  const position=sequence.indexOf(slug);
  if(position>=0){
    assert.ok((await pill.innerText()).trim().startsWith(String(position+1).padStart(2,'0')),slug+' case numbering');
    const nav=main.locator('.case-sequence');
    const prev=nav.locator('.is-prev'),next=nav.locator('.is-next');
    assert.equal(await prev.count(),position===0?0:1,slug+' previous link count');
    assert.equal(await next.count(),position===sequence.length-1?0:1,slug+' next link count');
    if(position>0)assert.ok((await prev.getAttribute('href')).includes(sequence[position-1]),slug+' previous route');
    if(position<sequence.length-1)assert.ok((await next.getAttribute('href')).includes(sequence[position+1]),slug+' next route');
  }
  const colors=await pill.evaluate(el=>{const s=getComputedStyle(el);return {bg:s.backgroundColor,fg:s.color,fill:s.webkitTextFillColor,opacity:s.opacity};});
  assert.equal(colors.bg,'rgb(90, 31, 60)',slug+' pill background');
  assert.equal(colors.fg,'rgb(255, 255, 255)',slug+' pill foreground');
  assert.equal(colors.fill,'rgb(255, 255, 255)',slug+' pill fill');
  assert.equal(colors.opacity,'1',slug+' pill opacity');
  const index=main.locator(curated?'.csd-chapters':'.case-reading-disclosure');
  if(!curated){
    assert.equal(await index.evaluate(el=>el.open),width>=901,slug+' default index state');
    await main.locator('.case-quick-links a').first().click();
    assert.equal(await index.evaluate(el=>el.open),true,slug+' index shortcut');
  }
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
      assert.equal(await page.title(),await page.locator('meta[property="og:title"]').getAttribute('content'),'Home title matches public metadata after routing');
      assert.ok(await page.locator('.hero-microstats').isVisible(),'Career availability visible');
      assert.match(await page.locator('.hero-microstats').innerText(),/oportunidades remotas/);
      assert.ok(await page.locator('.hero-actions [data-track="contact-section-jump"]').isVisible(),'Hiring CTA visible');
      const portrait=page.locator('.portrait-v3 img');
      assert.equal(await portrait.count(),1);
      await portrait.evaluate(img=>img.decode());
      const image=await portrait.evaluate(img=>({width:img.naturalWidth,height:img.naturalHeight,priority:img.fetchPriority}));
      assert.ok(image.width>0&&image.height>0,'Portrait loads');
      assert.equal(image.priority,'high');
      assert.equal(await page.locator('link[rel="icon"]').getAttribute('href'),'favicon.svg');
      const favicon=await page.request.get(new URL('favicon.svg',base).href);
      assert.ok(favicon.ok(),'External favicon resolves');
      assert.equal(await page.locator('link[rel="canonical"]').count(),1);
      assert.ok((await page.locator('meta[property="og:image:alt"]').getAttribute('content')).trim());

      await checkOverflow(page);
      const cards=page.locator('#cases [data-case-focus]');
      assert.equal(await cards.count(),9);
      const featured=page.locator('#cases .strategic-featured > a');
      assert.deepEqual(await featured.evaluateAll(els=>els.map(el=>el.dataset.track)),['ver-case-troca-tecnologia','ver-case-governanca-automacao','ver-case-autoagendamento','ver-case-voice-cloud']);
      assert.equal(await page.locator('#impacto .impact-card-v3').count(),4);
      assert.deepEqual(await cards.locator('.case-index').allTextContents(),['01','02','03','04','05','06','07','08','09']);
      const filters=page.locator('#case-curation-controls');
      assert.equal(await filters.isVisible(),true,'Filters visible without expansion');
      const strategy=filters.locator('[data-case-filter="estrategia"]');
      await strategy.focus();
      await strategy.press('Enter');
      assert.equal(await strategy.getAttribute('aria-pressed'),'true','Keyboard activates filter');
      await checkOverflow(page);
      for(const filter of ['estrategia','growth','ops','ai','todos']){
        await page.locator('[data-case-filter="'+filter+'"]').click();
        const states=await cards.evaluateAll((els,f)=>els.map(el=>({hidden:el.hidden,expected:f!=='todos'&&!el.dataset.caseFocus.split(/\s+/).includes(f)})),filter);
        assert.ok(states.every(s=>s.hidden===s.expected),'Filter '+filter);
        assert.equal(await page.locator('[data-case-filter="'+filter+'"]').getAttribute('aria-pressed'),'true');
      }
      assert.equal(await cards.evaluateAll(els=>els.every(el=>!el.hidden)),true,'All cases visible after reset');
      await page.evaluate(()=>{location.hash='competencias'});
      await page.waitForFunction(()=>document.activeElement===document.querySelector('#competencias > summary'));
      await page.evaluate(()=>{location.hash='cases'});
      await page.waitForFunction(()=>document.activeElement===document.querySelector('#cases h2'));
      const competencies=page.locator('#competencias');
      await competencies.locator('summary').click();
      assert.equal(await competencies.evaluate(el=>el.open),true,'Complementary evidence opens');
      await checkOverflow(page);
      await competencies.locator('summary').click();
      assert.equal(await competencies.evaluate(el=>el.open),false);
      await checkOverflow(page);
    });
    for(const [slug,route] of routes)await run(slug+' '+width,()=>inspectCase(page,slug,route,width));
   }finally{await context.close();}
  }
  // Check the metric layout at the overview's column transition and reported screenshot width.
  for(const width of [430,567,850,851,1001,1134]){
    await run('metric reflow '+width,async()=>{
      const {context,page}=await setup(browser,width);
      try{
        for(const [slug,route] of routes.filter(([s])=>['governanca-automacao','formalizacao','autoagendamento'].includes(s))){
          await page.goto(url(route),{waitUntil:'load'});
          const main=active(page,route);
          await checkMetricReflow(main,slug);
          await checkEditorialSpacing(main,slug);
          await checkOverflow(page);
        }
      }finally{await context.close();}
    });
  }
  // Critical reading/navigation must survive blocked scripts or disabled JavaScript.
  await run('production no-JavaScript reading and contact routes',async()=>{
    const context=await browser.newContext({viewport:{width:375,height:900},javaScriptEnabled:false,reducedMotion:'reduce'});
    try{
      await context.route('**/*',route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort());
      const page=await context.newPage();
      page.on('response',res=>{if(res.status()>=400&&new URL(res.url()).origin===new URL(base).origin)runtimeErrors.push({url:res.url(),error:'First-party HTTP '+res.status()});});
      for(const [slug,route] of [['home','index.html'],...routes,['privacy','privacy.html']]){
        const res=await page.goto(url(route),{waitUntil:'load'});
        assert.ok(res?.ok(),slug+' document HTTP');
        const main=slug==='home'?page.locator('#page-home'):slug==='privacy'?page.locator('main'):active(page);
        await main.locator('h1').first().waitFor({state:'visible'});
        await checkOverflow(page);
        if(slug==='home'){
          const links=main.locator('a[data-case-focus]');
          assert.equal(await links.count(),9,'Case links remain available without scripts');
          await links.first().waitFor({state:'visible'});
          const href=await links.first().getAttribute('href');
          assert.ok(href&&!href.startsWith('#'),'Direct case URL is available');
        }else if(slug!=='privacy'){
          await main.locator('a[data-track="baixar-cv"]').first().waitFor({state:'visible'});
        }
      }
    }finally{await context.close();}
  });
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
   // Prevent external navigation/downloads while exercising the real event listener.
   async function clickIsolated(selector){
     await page.locator(selector).first().evaluate(el=>{
       el.addEventListener('click',e=>e.preventDefault(),{once:true});
       el.click();
     });
   }
   await run('s15 direct contact, CTA exposure and exclusions',async()=>{
     await page.goto(url('index.html','0'),{waitUntil:'domcontentloaded'});
     await page.waitForFunction(()=>window.__qaEvents.some(x=>x.name==='portfolio_viewed'&&x.props.measurement_version==='s15'));
     await page.locator('.hero-actions [data-track="contact-section-jump"]').click();
     await page.waitForURL(u=>u.hash==='#contato');
     await page.locator('#contato a[data-track="linkedin"]').scrollIntoViewIfNeeded();
     await page.waitForFunction(()=>window.__qaEvents.some(x=>x.name==='professional_cta_viewed'&&x.props.cta_id==='home:contato:linkedin'));
     await clickIsolated('#contato a[data-track="linkedin"]');
     await clickIsolated('#contato a[data-track="baixar-cv"]');
     await clickIsolated('#contato a[data-track="baixar-cv"]');
     await clickIsolated('.reco-all-link');
     await clickIsolated('[data-track="insight-linkedin-post"]');
     const events=await page.evaluate(()=>window.__qaEvents);
     const intent=events.filter(x=>x.name==='professional_intent_clicked');
     assert.equal(intent.length,3,'Raw intent clicks; repeated CV clicks remain distinct');
     assert.equal(intent.filter(x=>x.props.intent_channel==='cv'&&x.props.intent_kind==='cv_access').length,2);
     assert.equal(intent.filter(x=>x.props.intent_channel==='linkedin'&&x.props.cta_placement==='contato'&&x.props.intent_kind==='contact_channel').length,1);
     assert.ok(intent.every(x=>x.props.measurement_version==='s15'&&x.props.cta_variant==='s15'&&x.props.cta_id));
     assert.equal(events.filter(x=>x.name==='professional_cta_viewed'&&x.props.cta_id==='home:contato:linkedin').length,1);
     assert.equal(events.filter(x=>x.name==='portfolio_viewed').length,1,'Home anchor must not inflate views');
     assert.ok(events.some(x=>x.name==='contact_section_selected'));
     assert.ok(!intent.some(x=>/recommendation|insight/.test(x.props.portfolio_action||'')));
     for(const x of intent)assert.ok(!JSON.stringify(x.props).includes('mailto:')&&!JSON.stringify(x.props).includes('wa.me/'));
   });
   await run('s15 case summary CTA and section exposure',async()=>{
     await page.goto(url('cases/autoagendamento/','0'),{waitUntil:'domcontentloaded'});
     const main=active(page);
     const cv=main.locator('.case-quick-links a[data-track="baixar-cv"]');
     await cv.scrollIntoViewIfNeeded();
     await page.waitForFunction(()=>window.__qaEvents.some(x=>x.name==='professional_cta_viewed'&&x.props.cta_id==='case-autoagendamento:case_summary:cv'));
     await clickIsolated('.case-quick-links a[data-track="baixar-cv"]');
     const h2=main.locator('h3.case-reading-target[id]').first();
     await h2.scrollIntoViewIfNeeded();
     const id=await h2.getAttribute('id');
     await page.waitForFunction(id=>window.__qaEvents.some(x=>x.name==='case_section_exposed'&&x.props.case_section===id),id);
     const events=await page.evaluate(()=>window.__qaEvents);
     assert.ok(events.some(x=>x.name==='professional_intent_clicked'&&x.props.case_slug==='autoagendamento'&&x.props.cta_id==='case-autoagendamento:case_summary:cv'));
     assert.equal(events.filter(x=>x.name==='professional_cta_viewed'&&x.props.cta_id==='case-autoagendamento:case_summary:cv').length,1);
     assert.equal(events.filter(x=>x.name==='case_section_exposed'&&x.props.case_section===id).length,1);
   });
   await run('s15 deep anchor does not fabricate earlier milestones',async()=>{
     await page.goto(url('cases/autoagendamento/','0'),{waitUntil:'domcontentloaded'});
     await page.waitForFunction(()=>window.__qaEvents.some(x=>x.name==='case_viewed'));
     const start=await page.evaluate(()=>window.__qaEvents.length);
     await page.evaluate(()=>{
       const target=document.querySelector('.recruiter-contact[id]');
       location.hash=target.id;
       window.scrollTo(0,document.documentElement.scrollHeight);
     });
     await page.waitForFunction(start=>window.__qaEvents.slice(start).some(x=>x.name==='case_depth_reached'&&x.props.depth_percent>=75&&x.props.depth_method==='anchor_jump'),start);
     const events=await page.evaluate(start=>window.__qaEvents.slice(start),start);
     const depths=events.filter(x=>x.name==='case_depth_reached');
     assert.ok(!depths.some(x=>x.props.depth_percent===25||x.props.depth_percent===50),'Deep jump must not synthesize 25/50%');
     assert.ok(depths.every(x=>x.props.depth_definition==='viewport_reach'));
   });
   await run('s15 internal exclusion persists across pages',async()=>{
     await page.goto(url('index.html','1'),{waitUntil:'domcontentloaded'});
     await clickIsolated('.hero-actions a[data-track="baixar-cv"]');
     await page.goto(new URL('cases/autoagendamento/',base).href,{waitUntil:'domcontentloaded'});
     await clickIsolated('.case-quick-links a[data-track="baixar-cv"]');
     const events=await page.evaluate(()=>window.__qaEvents);
     assert.ok(!events.some(x=>['portfolio_viewed','professional_intent_clicked','professional_cta_viewed','case_section_exposed'].includes(x.name)));
     assert.equal(await page.evaluate(()=>localStorage.getItem('portfolio_internal')),'1');
   });
   await run('s16 voluntary feedback separate from professional intent',async()=>{
     for(const route of ['index.html','cases/portfolio-product/']){
       await page.goto(url(route,'0'),{waitUntil:'domcontentloaded'});
       const selector='a[data-track="discovery-feedback-open"]';
       const feedback=page.locator(selector);
       assert.equal(await feedback.count(),1);
       await feedback.scrollIntoViewIfNeeded();
       await feedback.waitFor({state:'visible'});
       const href=await feedback.getAttribute('href');
       assert.ok(href.startsWith('mailto:')&&href.includes('subject=')&&href.includes('body='));
       await page.waitForFunction(()=>window.__qaEvents.some(x=>x.name==='portfolio_viewed'));
       const before=await page.evaluate(()=>window.__qaEvents.length);
       await clickIsolated(selector);
       await page.waitForFunction(start=>window.__qaEvents.slice(start).some(x=>x.name==='discovery_feedback_opened'),before);
       const events=await page.evaluate(start=>window.__qaEvents.slice(start),before);
       const click=events.filter(x=>x.name==='discovery_feedback_opened');
       assert.equal(click.length,1);
       assert.equal(click[0].props.discovery_version,'s16');
       assert.equal(click[0].props.measurement_version,'s15');
       assert.ok(!events.some(x=>['professional_intent_clicked','email_clicked'].includes(x.name)));
       assert.ok(!JSON.stringify(click[0].props).includes('mailto:'));
       assert.ok(!click[0].props.intent_channel&&!click[0].props.cta_id);
     }
   });
   await run('share and isolated analytics',async()=>{
    await page.goto(url('index.html','0'),{waitUntil:'domcontentloaded'});
    await page.locator('[data-track="ver-case-autoagendamento"][data-case-focus]').click();
    await page.waitForURL(u=>u.pathname.endsWith('/cases/autoagendamento/'));
    const main=page.locator('#page-case-autoagendamento.active');
    await main.locator('h1').waitFor({state:'visible'});
    await main.locator('[data-share-case]').click();
    await page.waitForFunction(()=>window.__qaCopied.endsWith('/cases/autoagendamento/'));
    await main.locator('.csd-chapters a').first().click();
    await page.waitForFunction(()=>window.__qaEvents.some(x=>x.name==='case_section_selected'&&x.props.case_slug==='autoagendamento'&&x.props.case_section));
    const events=await page.evaluate(()=>window.__qaEvents);
    assert.equal(events.filter(x=>x.name==='case_viewed'&&x.props.case_slug==='autoagendamento').length,1);
    assert.ok(events.some(x=>x.name==='case_link_copied'));
   });
  }finally{await context.close();}
 }finally{await browser.close();}
 fs.mkdirSync('qa-results',{recursive:true});
 fs.writeFileSync('qa-results/report.json',JSON.stringify({scenarios,failures,runtimeErrors,audit},null,2));
 const serious=audit.flatMap(a=>a.violations.filter(v=>['serious','critical'].includes(v.impact)).map(v=>({slug:a.slug,id:v.id,impact:v.impact,nodes:v.nodes})));
 console.log(JSON.stringify({scenarios,failures,runtimeErrors,serious},null,2));
 if(failures.length||runtimeErrors.length||serious.length)process.exitCode=1;
})().catch(error=>{console.error(error);process.exitCode=1;});
