/* Dùralas • moteur de lecture V2.6. Seul le lanceur déclenche le rendu. */
(function(script){
  'use strict';
  if(!script)return;
  let enCours=false;
  // @include detection/exclusions.js
  // @include detection/activation.js
  // @include detection/annuaire.js
  // @include detection/candidat.js
  // @include core/registre.js
  // @include core/moteur.js
  // Le simulateur partage le lecteur et le registre du forum, sans parcourir la page.
  if(script.hasAttribute?.('data-simulateur')){
    script.duralasPreview=(registre,base,revision)=>moteur(lireRegistre(registre,https(base),revision),registre.opacity,true);
    return;
  }
  script.duralasStart=async function(base,revision){
    if(enCours)return false;
    const type=typePage(),fiche=type==='fiche';
    if(!type||!candidat(fiche))return false;
    const pageInitiale=pageSujet(location.pathname);
    const memePage=()=>pageSujet(location.pathname)===pageInitiale&&typePage(style)===type;
    enCours=true;
    let style,hud,controleur,delai;
    const visites=[];
    try{
      const racine=https(base);
      verifier(!/[?#]/.test(base)&&racine.pathname.endsWith('/'));
      verifier(typeof revision==='string'&&/^[A-Za-z0-9._-]{1,80}$/.test(revision));
      if(fiche){
        controleur=new AbortController();
        delai=setTimeout(()=>controleur.abort(),6500);
        if(!await ficheOrdinaire(controleur.signal,memePage))return false;
        clearTimeout(delai);
      }
      controleur=new AbortController();
      delai=setTimeout(()=>controleur.abort(),8000);
      async function charger(chemin){
        const r=await fetch(fichier(racine,chemin,revision),{
          mode:'cors',credentials:'omit',cache:'no-cache',referrerPolicy:'no-referrer',
          redirect:'error',signal:controleur.signal
        });
        verifier(r.ok);
        return r;
      }
      const [css,registre]=await Promise.all([
        charger('hud.css').then(r=>r.text()),
        charger('data/portraits.json').then(r=>r.json())
      ]);
      verifier(!controleur.signal.aborted&&typeof css==='string'&&!/^\s*</.test(css));
      verifier(css.trimEnd().endsWith('/* duralas-hud:2.6 */')&&css.includes('div[data-fdc]')&&css.includes('.fdc-head')&&css.includes('.fdc-stats'));
      clearTimeout(delai);
      const portraits=lireRegistre(registre,racine,revision);
      // Vérifier à nouveau au retour du réseau, avant de toucher à la page.
      if(!memePage())return false;
      hud=moteur(portraits,registre.opacity);
      style=document.createElement('style');
      style.setAttribute('data-duralas-pilote','2.6');
      // Une feuille liée résout ses URL depuis hud.css. Injectée sur le
      // forum, elle doit toujours viser les ressources du site du HUD.
      const assets=new URL('assets/',racine).href;
      style.textContent=css.replaceAll('url("assets/',()=>'url("'+assets);
      document.head.append(style);
      verifier(style.sheet?.cssRules?.length);
      // Ne pas suspendre une conversion au milieu d’un message. Rendre
      // la main entre deux messages coûteux, puis revalider la page.
      const clock=()=>window.performance?.now?.()||0;
      let total=0,debut=clock();
      for(const post of document.querySelectorAll('.postbody')){
        if(visites.length&&clock()-debut>=32){
          if(typeof window.scheduler?.yield==='function')await window.scheduler.yield();
          else await new Promise(resolve=>setTimeout(resolve,0));
          if(!memePage())throw new Error('Navigation pendant la lecture');
          debut=clock();
        }
        if(!document.body.contains(post)||!eligiblePost(post))continue;
        visites.push(post);
        total+=hud.enhancePost(post,{fiche});
      }
      if(!total&&!(fiche&&visites.some(post=>hud.hasTitles(post)))){style.remove();return false}
      window.DuralasHUD=hud;
      return true;
    }catch(e){
      controleur?.abort();
      for(const post of visites)hud.restore(post);
      style?.remove();
      console.warn('Dùralas • affichage original conservé. Vérifier le pilote et ses ressources.',e);
      return false;
    }finally{
      clearTimeout(delai);
      enCours=false;
    }
  };
})(document.currentScript);
