/* Progressive enhancement for static case indexes. */
(function(){
  'use strict';
  const indexes = [...document.querySelectorAll('.case-reading-disclosure')];
  if (!indexes.length) return;
  const wide = window.matchMedia('(min-width: 901px)');
  function applyViewport(){ indexes.forEach(index => { index.open = wide.matches; }); }
  applyViewport();
  function openArtifactFromHash(){
    const target = document.getElementById(window.location.hash.slice(1));
    if (target && target.matches('details.product-evidence-artifact')) target.open = true;
  }
  openArtifactFromHash();
  window.addEventListener('hashchange', openArtifactFromHash);
  if (wide.addEventListener) wide.addEventListener('change', applyViewport);
  else if (wide.addListener) wide.addListener(applyViewport);
  document.addEventListener('click', function(event){
    const link = event.target.closest('a[data-track="case-section-jump"]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const href = link.getAttribute('href');
    if (!href || href.charAt(0) !== '#') return;
    const target = document.getElementById(href.slice(1));
    if (!target) return;
    if (target.matches('details.product-evidence-artifact')) target.open = true;
    const destinationIndex = target.querySelector('.case-reading-disclosure');
    if (destinationIndex) destinationIndex.open = true;
    const disclosure = link.closest('.case-reading-disclosure');
    if (disclosure && !wide.matches) disclosure.open = false;
    // Embedded cases already have a router and accessible focus handling.
    if (target.closest('.single-page-view')) return;
    window.requestAnimationFrame(function(){
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'start',behavior:'auto'});
    });
  });
})();
