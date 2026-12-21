;(function () {
  'use strict';
  var base = "https://delta-delete.github.io/duralascombat/";
  var sujet = location.pathname.match(/^\/t(\d+)(?:p\d+)?(?:[-/]|$)/);
  if (!sujet || base.indexOf('https://') !== 0 || !window.fetch || !window.AbortController || window.DuralasHUD) { return; }
  var demande = new URLSearchParams(location.search).get('hud');
  if (demande === 'off') { return; }
  function demarrer() {
    if (window.__duralas26 || window.DuralasHUD || !document.querySelector('.postbody')) { return; }
    window.__duralas26 = true;
    var ctl = new AbortController();
    var delai = setTimeout(function () { ctl.abort(); }, 6000);
    function terminer() {
      clearTimeout(delai);
      delete window.__duralas26;
    }
    function charger(cfg) {
      clearTimeout(delai);
      var id = Number(sujet[1]);
      if (!cfg || cfg.schema !== 1 || typeof cfg.revision !== 'string' || !/^[a-zA-Z0-9._-]{1,80}$/.test(cfg.revision) ||
          !Array.isArray(cfg.sujets) || !cfg.sujets.every(function (n) { return Number.isSafeInteger(n) && n > 0; }) ||
          !(cfg.mode === 'forum' || ((cfg.mode === 'sujets' || (cfg.mode === 'essai' && demande === 'essai')) && cfg.sujets.indexOf(id) !== -1))) {
        terminer(); return;
      }
      var script = document.createElement('script');
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.referrerPolicy = 'no-referrer';
      script.src = base + 'hud.js?v=' + cfg.revision;
      function retirer() {
        clearTimeout(delai);
        script.onload = script.onerror = null;
        script.remove();
      }
      function annuler() { retirer(); terminer(); }
      script.onerror = annuler;
      script.onload = function () {
        var lancer = script.duralasStart;
        retirer();
        if (typeof lancer !== 'function' || window.DuralasHUD) { terminer(); return; }
        Promise.resolve().then(function () { return lancer(base, cfg.revision); }).then(terminer, terminer);
      };
      delai = setTimeout(annuler, 8000);
      document.head.appendChild(script);
    }
    fetch(base + 'config.json', {cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer', redirect:'error', signal:ctl.signal})
      .then(function (r) { return r.ok ? r.json() : null; }).then(charger).catch(terminer);
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', demarrer, {once:true}); }
  else { demarrer(); }
})();
