/* Une seule révision pour l'interface, le collage, les portraits et le moteur. */
(function(document){
  'use strict';
  const base=new URL('../',location.href);
  const feedback=document.getElementById('feedback');
  const frame=document.getElementById('frame');
  const controls=document.querySelectorAll('main button,main select');
  async function json(path,signal){
    const response=await fetch(new URL(path,base),{cache:'no-store',credentials:'omit',redirect:'error',signal});
    if(!response.ok)throw Error('Indisponible');
    return response.json();
  }
  async function start(){
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),12000);
    const resources=[];
    const {signal}=controller;
    for(const control of controls)control.disabled=true;
    feedback.hidden=true;
    feedback.replaceChildren();
    frame.textContent='Chargement du HUD…';
    try{
      const cfg=await json('config.json',signal);
      if(cfg?.schema!==1||typeof cfg.revision!=='string'||!/^[a-zA-Z0-9._-]{1,80}$/.test(cfg.revision))throw Error();
      const version='?v='+cfg.revision;
      function resource(path){
        return new Promise((ok,fail)=>{
          if(signal.aborted)return fail();
          const style=path.endsWith('.css');
          const node=document.createElement(style?'link':'script');
          resources.push(node);
          const url=new URL(path+version,base).href;
          if(style){node.rel='stylesheet';node.href=url}
          else{
            if(path==='moteur.js')node.setAttribute('data-simulateur','');
            node.src=url;
          }
          signal.addEventListener('abort',fail,{once:true});
          node.onload=()=>ok(node);
          node.onerror=fail;
          // Les styles propres au simulateur gardent la priorité à poids égal.
          if(style)document.head.insertBefore(node,document.querySelector('style'));
          else document.head.append(node);
        });
      }
      const [engine,reader,ui,data]=await Promise.all([
        resource('moteur.js'),resource('simulateur/lecture.js'),resource('simulateur/simulateur.js'),
        json('data/portraits.json'+version,signal),resource('hud.css')
      ]);
      const hud=engine.duralasPreview(data,base.href,cfg.revision);
      if(signal.aborted||typeof reader.lecture?.lire!=='function'||typeof hud.diagnose!=='function'||typeof hud.isReserved!=='function'||typeof hud.isHidden!=='function'||typeof hud.isAbilityClass!=='function')throw Error();
      document.getElementById('version').textContent='Dùralas · V'+cfg.revision;
      for(const control of controls)control.disabled=false;
      ui.demarrer(hud,data,reader.lecture);
    }catch{
      controller.abort();
      feedback.hidden=false;
      frame.textContent='Aperçu indisponible.';
      const retry=document.createElement('button');
      retry.type='button';
      retry.textContent='Réessayer';
      retry.onclick=start;
      feedback.replaceChildren('Le simulateur n’a pas pu être chargé. Le texte saisi reste disponible. ',retry);
    }finally{
      clearTimeout(timer);
      for(const node of resources){
        node.onload=node.onerror=null;
        if(node.localName==='script'||signal.aborted)node.remove();
      }
    }
  }
  start();
})(document);
