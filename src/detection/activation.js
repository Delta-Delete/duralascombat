  function autorise(){
    if(window.DuralasHUD||document.querySelector('[data-duralas-pilote]')||/^\/t556(?:p\d+)?(?:[-/]|$)/.test(location.pathname))return false;
    for(const a of document.querySelectorAll('.nav a[href],a.nav[href]')){
      if(a.closest('.postbody'))continue;
      if(/(?:^|\/)f(?:2|67|46|342)(?:[-/?#]|$)/.test(a.getAttribute('href')))return false;
    }
    return true;
  }
