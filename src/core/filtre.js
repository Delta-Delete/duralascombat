/* Dùralas • point d’entrée du lanceur Forumactif V2.6. */
(function(script){
  'use strict';
  if(!script)return;
  // Les mêmes règles sont réévaluées par le moteur si le DOM a changé.
  // @include detection/exclusions.js
  // @include detection/activation.js
  // @include detection/candidat.js
  let pending=false;
  script.duralasStart=async function(base,revision){
    if(pending||typeof revision!=='string'||!/^[a-zA-Z0-9._-]{1,80}$/.test(revision))return false;
    const type=typePage(),diagnostic=diagnosticRequested();
    if(!type||(!diagnostic&&!candidat(type==='fiche')))return false;
    const original=pageSujet(location.pathname);
    pending=true;
    try{
      // L'adresse de la seconde ressource provient du script déjà chargé.
      // L'argument de l'appelant ne peut pas désigner un autre hébergeur.
      const source=new URL(script.src);
      if(source.protocol!=='https:'||source.username||source.password||
         source.href!==base+'hud.js?v='+revision||new URL('.',source).href!==base)return false;
      const engine=document.createElement('script');
      engine.async=true;
      engine.crossOrigin='anonymous';
      engine.referrerPolicy='no-referrer';
      engine.src=new URL('moteur.js?v='+revision,source).href;
      const loaded=await new Promise(resolve=>{
        const finish=ok=>{
          clearTimeout(timer);
          engine.onload=engine.onerror=null;
          engine.remove();
          resolve(ok);
        };
        const timer=setTimeout(()=>finish(false),8000);
        engine.onerror=()=>finish(false);
        engine.onload=()=>finish(true);
        try{document.head.appendChild(engine)}catch{finish(false)}
      });
      if(!loaded||typeof engine.duralasStart!=='function'||original!==pageSujet(location.pathname)||
         typePage()!==type||diagnostic!==diagnosticRequested())return false;
      return await engine.duralasStart(base,revision);
    }catch{return false}
    finally{pending=false}
  };
})(document.currentScript);
