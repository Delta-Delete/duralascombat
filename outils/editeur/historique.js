/* Registre public de gh-pages. Une seule révision lue à la demande, sans jeton. */
(function(global){
  'use strict';
  const repo='Delta-Delete/duralascombat',path='data/portraits.json';
  const api='https://api.github.com/repos/'+repo+'/commits';
  const raw='https://raw.githubusercontent.com/'+repo+'/';
  const pages=new Map(),registries=new Map(),pageSize=10;
  const invalid='Cette version du registre est illisible ou incompatible.';
  const mismatch='L’identité de cette fiche a changé. Choisis une autre version.';
  const validSHA=s=>typeof s==='string'&&/^[a-f0-9]{40}$/.test(s);
  const ensure=(ok,message=invalid)=>{if(!ok)throw Error(message)};
  function cancelled(signal){
    if(signal?.aborted)throw new DOMException('Lecture annulée.','AbortError');
  }
  function cache(map,key,value){
    if(!map.has(key)&&map.size>=8)map.delete(map.keys().next().value);
    map.set(key,value);
  }
  async function get(url,signal){
    cancelled(signal);
    const controller=new AbortController(),abort=()=>controller.abort();
    const timeout=setTimeout(abort,12000);
    signal?.addEventListener('abort',abort,{once:true});
    try{
      let response,data;
      try{
        response=await global.fetch(url,{method:'GET',mode:'cors',credentials:'omit',
          redirect:'error',referrerPolicy:'no-referrer',cache:'no-cache',signal:controller.signal});
        if(response.ok){
          const bytes=Number(response.headers?.get?.('content-length'));
          if(!(bytes>8*1024*1024))data=await response.json();
        }
      }catch(e){
        cancelled(signal);
        if(controller.signal.aborted)throw Error('GitHub met trop de temps à répondre. Réessaie dans un instant.');
        throw Error(e instanceof SyntaxError?invalid:'Historique inaccessible. Vérifie ta connexion et réessaie.');
      }
      cancelled(signal);
      if(response.status===429||response.status===403)
        throw Error('Accès à l’historique limité par GitHub. Réessaie plus tard.');
      if(response.status===404)throw Error('Cette version est introuvable sur GitHub.');
      ensure(response.ok,'Historique indisponible sur GitHub. Réessaie plus tard.');
      ensure(data!=null);
      return {data,link:response.headers?.get?.('link')};
    }finally{
      clearTimeout(timeout);
      signal?.removeEventListener('abort',abort);
    }
  }
  function item(row){
    const sha=row?.sha,date=row?.commit?.committer?.date,message=row?.commit?.message;
    ensure(validSHA(sha)&&typeof date==='string'&&Number.isFinite(Date.parse(date))&&typeof message==='string');
    const title=message.split(/[\r\n]/,1)[0].trim().slice(0,160);
    return Object.freeze({sha,date:new Date(date).toISOString(),message:title||'Publication du registre'});
  }
  async function list(signal,page=1){
    cancelled(signal);
    ensure(Number.isSafeInteger(page)&&page>=1,'Page d’historique invalide.');
    const prior=pages.get(page);
    if(prior&&Date.now()-prior.time<60000)return prior.result;
    const query=new URLSearchParams({sha:'gh-pages',path,per_page:pageSize,page});
    const {data,link}=await get(api+'?'+query,signal);
    ensure(Array.isArray(data)&&data.length<=pageSize);
    const items=data.map(item);
    ensure(new Set(items.map(v=>v.sha)).size===items.length);
    // Le lien de pagination indique seulement s’il reste des résultats, jamais la destination.
    const more=link?/rel="next"/.test(link):items.length===pageSize;
    const result=Object.freeze({items:Object.freeze(items),more});
    cache(pages,page,{time:Date.now(),result});
    return result;
  }
  function snapshot(registry){
    ensure(registry.version===1&&Array.isArray(registry.portraits)&&registry.portraits.length<=5000);
    const ids=new Map();
    for(const p of registry.portraits){
      ensure(typeof p?.id==='string'&&/^[a-z0-9_-]{1,80}$/i.test(p.id)&&!ids.has(p.id.toLowerCase()));
      // Aucun lien, alias, champ d’opacité ni contenu de fichier ne passe dans le brouillon.
      const {id,name,category,forumId,x,y,zoom,mirror,paper,overflow}=p;
      ids.set(id.toLowerCase(),{id,name,category,forumId,image:typeof p.src==='string'&&!!p.src.trim(),
        frame:{x,y,zoom,mirror,paper,overflow}});
    }
    return ids;
  }
  async function read(version,portrait,signal){
    cancelled(signal);
    const sha=version?.sha;
    ensure(validSHA(sha),'Choisis une version de l’historique.');
    ensure(typeof portrait?.id==='string'&&/^[a-z0-9_-]{1,80}$/i.test(portrait.id),mismatch);
    if(!registries.has(sha)){
      const {data}=await get(raw+sha+'/'+path,signal);
      cache(registries,sha,snapshot(data));
    }
    return checked(registries.get(sha).get(portrait.id.toLowerCase()),portrait);
  }
  function checked(old,portrait){
    const R=global.Registre;
    ensure(old,'Cette fiche n’existait pas encore dans cette version.');
    ensure(old.id===portrait.id&&Object.hasOwn(R.categories,old.category)&&old.category===portrait.category&&
      typeof old.name==='string'&&old.name.trim()&&typeof portrait.name==='string'&&
      R.key(old.name)===R.key(portrait.name),mismatch);
    // Les premiers registres n’indiquaient pas les numéros de compte.
    const previous=R.playerId(old.forumId),current=R.playerId(portrait.forumId);
    ensure(!previous||!current||previous===current,mismatch);
    ensure(old.image,'Cette fiche était sans image dans cette version.');
    const f=old.frame;
    const between=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
    ensure(between(f.x,0,100)&&between(f.y,0,100)&&between(f.zoom,45,230)&&
      [f.mirror,f.paper,f.overflow].every(v=>typeof v==='boolean'),'Ce cadrage historique est invalide.');
    return {...f};
  }
  // Le relevé livré avec l’éditeur ne contient que les changements, sans les images.
  function archive(p){
    const result=[];
    for(const {frames,...version} of global.HUDCadrages||[]){
      const row=frames.find(r=>r[0]===p.id);
      if(!row||!validSHA(version.sha))continue;
      const [id,name,category,forumId,x,y,zoom,mirror,paper,overflow]=row;
      try{
        const frame=checked({id,name,category,forumId,image:true,frame:{x,y,zoom,mirror,paper,overflow}},p);
        result.push({version,frame});
      }catch{} // Ignorer les anciennes identités.
    }
    return result;
  }
  // Seule la liste varie après publication. Le contenu d’un commit reste immuable.
  global.DuralasHistorique=Object.freeze({list,read,archive,clear:()=>pages.clear()});
})(window);
