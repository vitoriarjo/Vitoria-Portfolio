/* Portfolio interactions extracted from index.html. */



(function(){
  const views = [...document.querySelectorAll('.single-page-view')];
  const home = document.getElementById('page-home');
  if (!home || window.__portfolioLegacyRedirect) return;

  function setActiveView(view){
    views.forEach(v => {
      const active = v === view;
      v.classList.toggle('active', active);
      v.setAttribute('aria-hidden', active ? 'false' : 'true');
      v.toggleAttribute('inert', !active);
    });
  }

  function routeToPageId(route){
    if (!route || route === 'home') return 'page-home';
    if (route.startsWith('page-case-')) return route;
    if (route.startsWith('case-')) return 'page-' + route;
    if (route.startsWith('page-insight-')) return route;
    if (route.startsWith('insight-')) return 'page-' + route;
    return null;
  }

  function showHome(anchor, updateTitle=true){
    setActiveView(home);
    if (updateTitle) document.title = 'Vitória Araújo — Product Manager e Product Owner Sênior · Estratégia de Produto';
    requestAnimationFrame(() => {
      if (anchor) {
        const el = document.getElementById(anchor);
        if (el && home.contains(el)) el.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth', block:'start'});
        else window.scrollTo({top:0, behavior:'auto'});
      } else {
        window.scrollTo({top:0, behavior:'auto'});
      }
    });
  }

  function showRoute(route){
    const pageId = routeToPageId(route);
    const view = pageId ? document.getElementById(pageId) : null;
    if (!view || !view.classList.contains('single-page-view')) {
      showHome();
      return false;
    }
    setActiveView(view);
    const h1 = view.querySelector('h1');
    document.title = h1 ? h1.textContent.trim() + ' — Vitória Araújo' : 'Vitória Araújo — Product Manager e Product Owner Sênior · Estratégia de Produto';
    window.scrollTo({top:0, behavior:'auto'});
    return true;
  }

  function showCaseAnchor(anchor){
    const target = document.getElementById(anchor);
    if (!target) return false;

    const caseView = target.closest('.single-page-view.case-page-shell');
    if (!caseView) return false;

    setActiveView(caseView);
    const h1 = caseView.querySelector('h1');
    document.title = h1 ? h1.textContent.trim() + ' — Vitória Araújo' : 'Vitória Araújo — Product Manager e Product Owner Sênior · Estratégia de Produto';

    requestAnimationFrame(() => {
      target.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth', block:'start'});
    });
    return true;
  }

  function navigateHash(hash){
    if (window.__portfolioLegacyRedirect) return;
    const value = (hash || '').replace(/^#/, '');
    if (!value) return showHome();

    // Rotas principais dos cases.
    if (value.startsWith('case-')) {
      if (showCaseAnchor(value)) return;
      showRoute(value);
      return;
    }

    // Rotas dos artigos de Insights.
    if (value.startsWith('insight-') || value.startsWith('page-insight-')) {
      showRoute(value);
      return;
    }

    // Um hash page-case-* pode ser a página do case ou uma seção interna dela.
    if (value.startsWith('page-case-')) {
      const exactView = document.getElementById(value);
      if (exactView && exactView.classList.contains('single-page-view')) {
        showRoute(value);
        return;
      }
      if (showCaseAnchor(value)) return;
    }

    const anchor = document.getElementById(value);
    if (anchor && home.contains(anchor)) {
      showHome(value);
      return;
    }

    // Mantém o case aberto ao navegar por qualquer âncora interna.
    if (showCaseAnchor(value)) return;

    showHome();
  }

  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-route], a[data-home-anchor]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    if (link.dataset.route) {
      if (link.target === '_blank') return;
      event.preventDefault();
      const route = link.dataset.route;
      history.pushState({}, '', '#' + route);
      showRoute(route);
      return;
    }

    if (link.dataset.homeAnchor) {
      event.preventDefault();
      const anchor = link.dataset.homeAnchor;
      history.pushState({}, '', '#' + anchor);
      showHome(anchor);
    }
  });

  window.addEventListener('popstate', () => navigateHash(location.hash));
  window.addEventListener('hashchange', () => navigateHash(location.hash));

  // Initial load supports direct links, refreshes and shared URLs.
  navigateHash(location.hash);
})();


document.querySelector('.nav .brand')?.setAttribute('aria-label','Vitória Araújo — início');


/* Acessibilidade de teclado para os modais (css-drawer): Enter/Espaço ativam os gatilhos em <label>, ESC fecha, foco fica preso dentro do modal aberto. */
(function(){
  var toggles = Array.prototype.slice.call(document.querySelectorAll('.css-drawer-toggle'));
  if (!toggles.length) return;

  function drawerFor(cb){ return document.getElementById('css-' + cb.id); }
  function focusablesIn(el){
    return Array.prototype.slice.call(el.querySelectorAll('a[href],button,input,select,textarea,label[tabindex]')).filter(function(n){ return n.offsetParent !== null; });
  }
  function openToggle(){ return toggles.filter(function(cb){ return cb.checked; })[0]; }

  document.addEventListener('keydown', function(e){
    var target = e.target;
    if ((e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') && target && target.tagName === 'LABEL' && target.hasAttribute('tabindex') && target.hasAttribute('for')) {
      e.preventDefault();
      target.click();
    }
  });

  toggles.forEach(function(cb){
    cb.addEventListener('change', function(){
      if (!cb.checked) return;
      var drawer = drawerFor(cb);
      if (!drawer) return;
      var list = focusablesIn(drawer);
      if (list.length) list[0].focus();
    });
  });

  document.addEventListener('keydown', function(e){
    var openCb = openToggle();
    if (!openCb) return;
    if (e.key === 'Escape') {
      openCb.checked = false;
      return;
    }
    if (e.key === 'Tab') {
      var drawer = drawerFor(openCb);
      if (!drawer) return;
      var list = focusablesIn(drawer);
      if (!list.length) return;
      var first = list[0], last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    }
  });
})();

/* Rastreamento de eventos de conversão (Ver case, Baixar CV, LinkedIn).
   Agnóstico de ferramenta: dispara em qualquer provedor já carregado na página
   (GA4 via window.gtag, Plausible via window.plausible) e não faz nada se
   nenhum estiver presente, para não quebrar enquanto nenhuma ferramenta
   estiver conectada. */
(function(){
  function track(name, params){
    try{
      if(typeof window.gtag==='function') window.gtag('event', name, params||{});
      if(typeof window.plausible==='function') window.plausible(name, params?{props:params}:undefined);
    }catch(e){}
  }
  document.addEventListener('click', function(e){
    const el = e.target.closest('[data-track]');
    if(!el) return;
    track(el.getAttribute('data-track'), {href: el.getAttribute('href')||''});
  }, true);
})();

(function(){
  if(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var els = Array.prototype.slice.call(document.querySelectorAll('.section-head'));
  if(!els.length) return;
  els.forEach(function(el){ el.classList.add('reveal-init'); });
  function inView(el){
    var r = el.getBoundingClientRect();
    return r.top < window.innerHeight && r.bottom > 0;
  }
  els.forEach(function(el){ if(inView(el)) el.classList.add('is-visible'); });
  var pending = els.filter(function(el){ return !el.classList.contains('is-visible'); });
  if(!pending.length) return;
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(entry){
      if(entry.isIntersecting){ entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
    });
  }, {rootMargin:'0px 0px -8% 0px', threshold:0.1});
  pending.forEach(function(el){ io.observe(el); });
})();

/* Recomendações profissionais — depoimentos reais de LinkedIn.
   Para adicionar uma nova recomendação, inclua um novo objeto no array
   RECOMMENDATIONS abaixo. photo: caminho para uma foto própria (ex.:
   "assets/recomendacoes/nome.jpg"); deixe null para usar o avatar com
   iniciais. linkedinUrl: ainda sem link direto e verificado para cada
   recomendação — aponta para o perfil principal até existir um link
   direto confirmado; basta trocar o valor aqui quando houver um. */
(function(){
  var RECOMMENDATIONS = [
    {
      id: 'lais-verissimo',
      name: 'Laís Verissimo',
      role: 'Product Manager | Onboarding & User Journey | Telecom',
      company: 'Brisanet Telecomunicações',
      date: '29/09/2026',
      initials: 'LV',
      photo: null,
      textShort: 'Tenho o prazer de trabalhar com a Vitória no time de Jornada do Cliente e admiro muito a forma como ela atua em Produto. É uma profissional proativa, ágil e responsável, com muita facilidade para conectar diferentes áreas, analisar dados e transformar aprendizados em melhorias.',
      textFull: 'Tenho o prazer de trabalhar com a Vitória no time de Jornada do Cliente e admiro muito a forma como ela atua em Produto. É uma profissional proativa, ágil e responsável, com muita facilidade para conectar diferentes áreas, analisar dados e transformar aprendizados em melhorias. Além disso, tem uma comunicação leve, é super colaborativa e encara os desafios sempre com pensamento positivo. É uma ótima parceira de trabalho e uma pessoa muito boa de ter por perto no time!',
      linkedinUrl: 'https://www.linkedin.com/in/vitoriaaraujo-produto/details/recommendations/'
    },
    {
      id: 'ney-peres',
      name: 'Ney Peres',
      role: 'Senior Product Manager',
      company: 'Selbetti Tecnologia',
      date: '04/09/2023',
      initials: 'NP',
      photo: null,
      textShort: 'É um prazer recomendar a Vitória, nossa Agile Master do squad. Ela é uma profissional exemplar, conhecida por sua integridade, responsabilidade e dedicação ao time.',
      textFull: 'É um prazer recomendar a Vitória, nossa Agile Master do squad. Ela é uma profissional exemplar, conhecida por sua integridade, responsabilidade e dedicação ao time. Sua capacidade de apoio e empatia foram inestimáveis, sempre pronta para ajudar e garantir o sucesso do grupo. Pude contar com ela em todos os momentos e sua influência positiva é evidente em nosso progresso contínuo. Recomendo sem hesitação como uma líder ágil excepcional.',
      linkedinUrl: 'https://www.linkedin.com/in/vitoriaaraujo-produto/details/recommendations/'
    },
    {
      id: 'emerson-amancio',
      name: 'Emerson Amancio',
      role: 'Analista de Infraestrutura Sênior | Azure Solutions Architect (AZ-305) | AZ-104 | Hybrid Networking | DPO | Security & LGPD',
      company: 'Fortics Tecnologia',
      date: '21/05/2025',
      initials: 'EA',
      photo: null,
      textShort: 'Trabalhar com a Vitória foi uma experiência extremamente positiva. Como Product Owner, ela se destaca por sua proatividade, clareza na comunicação e foco em resolver problemas de forma inteligente e eficiente.',
      textFull: 'Trabalhar com a Vitória foi uma experiência extremamente positiva. Como Product Owner, ela se destaca por sua proatividade, clareza na comunicação e foco em resolver problemas de forma inteligente e eficiente. Vitória tem um olhar apurado para melhorias de processo e não mede esforços para inovar no dia a dia. Além da competência técnica, ela é organizada, responsável e transmite segurança nas decisões, o que a torna uma profissional completa. Mas o que mais encanta é a leveza com que ela conduz tudo isso. Vitória é humilde, divertida e cria um ambiente de trabalho colaborativo e agradável. Sem dúvida, uma daquelas pessoas que a gente tem orgulho de ter no time e com quem eu adoraria trabalhar novamente no futuro.',
      linkedinUrl: 'https://www.linkedin.com/in/vitoriaaraujo-produto/details/recommendations/'
    }
  ];

  function track(name, params){
    try{
      if(typeof window.gtag==='function') window.gtag('event', name, params||{});
      if(typeof window.plausible==='function') window.plausible(name, params?{props:params}:undefined);
    }catch(e){}
  }

  function escapeHtml(str){
    return String(str).replace(/[&<>"']/g, function(ch){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch];
    });
  }

  var grid = document.querySelector('[data-reco-grid]');
  if(!grid) return;

  RECOMMENDATIONS.forEach(function(reco){
    var card = document.createElement('article');
    card.className = 'reco-card';

    var avatarInner = reco.photo
      ? '<img src="' + escapeHtml(reco.photo) + '" alt="" loading="lazy"/>'
      : escapeHtml(reco.initials || '');

    var textId = 'reco-text-' + reco.id;

    card.innerHTML =
      '<span class="reco-quote" aria-hidden="true">“</span>' +
      '<div class="reco-head">' +
        '<div class="reco-avatar" aria-hidden="true">' + avatarInner + '</div>' +
        '<div class="reco-who">' +
          '<strong class="reco-name">' + escapeHtml(reco.name) + '</strong>' +
          '<span class="reco-role">' + escapeHtml(reco.role) + '</span>' +
          '<span class="reco-meta">' + escapeHtml(reco.company) + ' · ' + escapeHtml(reco.date) + '</span>' +
        '</div>' +
      '</div>' +
      '<p class="reco-text" id="' + textId + '"></p>' +
      '<div class="reco-actions">' +
        '<button type="button" class="reco-toggle" aria-expanded="false" aria-controls="' + textId + '" aria-label="Ler recomendação completa de ' + escapeHtml(reco.name) + '" data-track="recommendation-expand">Ler recomendação completa</button>' +
        '<a class="reco-linkedin" href="' + escapeHtml(reco.linkedinUrl) + '" target="_blank" rel="noopener noreferrer" aria-label="Ver recomendações recebidas por Vitória no LinkedIn, incluindo a de ' + escapeHtml(reco.name) + '" data-track="recommendation-linkedin">Ver recomendações no LinkedIn <span aria-hidden="true">↗</span></a>' +
      '</div>';

    var textEl = card.querySelector('.reco-text');
    textEl.textContent = reco.textShort;

    var toggle = card.querySelector('.reco-toggle');
    var expanded = false;
    toggle.addEventListener('click', function(){
      expanded = !expanded;
      textEl.textContent = expanded ? reco.textFull : reco.textShort;
      toggle.textContent = expanded ? 'Recolher' : 'Ler recomendação completa';
      toggle.setAttribute('aria-expanded', String(expanded));
      toggle.setAttribute('aria-label', (expanded ? 'Recolher recomendação de ' : 'Ler recomendação completa de ') + reco.name);
    });

    grid.appendChild(card);
  });

  if(typeof IntersectionObserver !== 'undefined'){
    var section = document.getElementById('recomendacoes');
    if(section){
      var seen = false;
      var sectionObserver = new IntersectionObserver(function(entries){
        entries.forEach(function(entry){
          if(entry.isIntersecting && !seen){
            seen = true;
            track('recommendation-section-view', {});
            sectionObserver.disconnect();
          }
        });
      }, {threshold: 0.3});
      sectionObserver.observe(section);
    }
  }
})();

/* Links opcionais para a publicação no LinkedIn correspondente a cada
   artigo de Insights. Preencha a URL real da publicação para que o link
   "Ver publicação no LinkedIn" apareça no rodapé do artigo — deixe a
   string vazia para não exibir nada. Nunca invente uma URL aqui. */
(function(){
  var INSIGHT_LINKEDIN_POSTS = {
    'page-insight-mvp': '',
    'page-insight-priorizacao': '',
    'page-insight-rollout': ''
  };

  Object.keys(INSIGHT_LINKEDIN_POSTS).forEach(function(pageId){
    var url = INSIGHT_LINKEDIN_POSTS[pageId];
    if(!url) return;
    var footer = document.querySelector('#' + pageId + ' .insight-article-footer');
    if(!footer || !footer.lastElementChild) return;
    var link = document.createElement('a');
    link.className = 'reco-linkedin';
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('data-track', 'insight-linkedin-post');
    link.textContent = 'Ver publicação no LinkedIn ↗';
    footer.insertBefore(link, footer.lastElementChild);
  });
})();
