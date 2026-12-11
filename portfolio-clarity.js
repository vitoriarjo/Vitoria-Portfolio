/* Shared Clarity loader for the Home and migrated cases. */
(function(){
    if (window.__portfolioLegacyRedirect) return;
    try{
        var params=new URLSearchParams(window.location.search);
        if(params.get("internal")==="1") localStorage.setItem("portfolio_internal","1");
        if(params.get("internal")==="0") localStorage.removeItem("portfolio_internal");
        if(localStorage.getItem("portfolio_internal")==="1") return;
    }catch(e){}
    (function(c,l,a,r,i,t,y){
        c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
        t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
        y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
    })(window, document, "clarity", "script", "ymvuvgg1zd");
})();
