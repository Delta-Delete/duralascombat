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
  // @include diagnostics/conseils.js
  // @include diagnostics/panneau.js
  // @include core/moteur.js
  async function forumResources(racine,revision,signal){
    async function charger(chemin){
      const r=await fetch(fichier(racine,chemin,revision),{
        mode:'cors',credentials:'omit',cache:'no-cache',referrerPolicy:'no-referrer',
        redirect:'error',signal
      });
      verifier(r.ok);
      return r;
    }
    const [css,registre]=await Promise.all([
      charger('hud.css').then(r=>r.text()),
      charger('data/portraits.json').then(r=>r.json())
    ]);
    verifier(!signal.aborted&&typeof css==='string'&&!/^\s*</.test(css));
    verifier(css.trimEnd().endsWith('/* duralas-hud:2.6 */')&&css.includes('div[data-fdc]')&&css.includes('.fdc-head')&&css.includes('.fdc-stats'));
    const portraits=lireRegistre(registre,racine,revision);
    // Injectée dans le forum, la feuille doit résoudre les images sur le site du HUD.
    const assets=new URL('assets/',racine).href;
    return {portraits,opacity:registre.opacity,css:css.replaceAll('url("assets/',()=>'url("'+assets)};
  }
  // Le simulateur partage le lecteur et le registre du forum, sans parcourir la page.
  if(script.hasAttribute?.('data-simulateur')){
    script.duralasPreview=(registre,base,revision)=>moteur(lireRegistre(registre,https(base),revision),registre.opacity,true);
    return;
  }
  script.duralasStart=async function(base,revision){
    if(enCours)return false;
    const type=typePage(),fiche=type==='fiche',inspect=diagnosticRequested();
    if(!type||inspect&&document.querySelector('body > aside[data-fdc-diagnostic]'))return false;
    const convert=candidat(fiche);
    if(!convert&&!inspect)return false;
    const pageInitiale=pageSujet(location.pathname);
    const memePage=()=>pageSujet(location.pathname)===pageInitiale&&typePage(style)===type&&
      diagnosticRequested()===inspect;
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
      // Une page écartée par le préfiltre peut être expliquée à la demande.
      // Elle reste native, sans charger la feuille du HUD ni les portraits.
      let resources;
      if(convert){
        controleur=new AbortController();
        delai=setTimeout(()=>controleur.abort(),8000);
        resources=await forumResources(racine,revision,controleur.signal);
        clearTimeout(delai);
      }
      // Vérifier à nouveau au retour du réseau, avant de toucher à la page.
      if(!memePage())return false;
      const diagnostic=inspect?{entries:[],unavailable:0}:null;
      hud=moteur(resources?.portraits||[],resources?.opacity,false,diagnostic);
      if(resources){
        style=document.createElement('style');
        style.setAttribute('data-duralas-pilote','2.6');
        style.textContent=resources.css;
        document.head.append(style);
        verifier(style.sheet?.cssRules?.length);
      }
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
        if(!diagnostic)total+=hud.enhancePost(post,{fiche});
        else{
          const {count,report,unavailable}=diagnostic.read(post,fiche,convert);
          total+=count;
          if(unavailable)diagnostic.unavailable++;
          if(report)diagnostic.entries.push({post,number:visites.length,report});
        }
      }
      const active=!!total||fiche&&convert&&visites.some(post=>hud.hasTitles(post));
      if(!active)style?.remove();
      else window.DuralasHUD=hud;
      if(diagnostic){
        // Une erreur de l’outil facultatif ne doit pas annuler un tour valide.
        try{mountDiagnostic(diagnostic,racine,revision)}
        catch{console.warn('Dùralas • diagnostic indisponible.')}
        finally{diagnostic.entries.length=0}
      }
      return active;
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
