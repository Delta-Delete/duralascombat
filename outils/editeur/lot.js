/* Construction d’un lot à partir du registre exact relu sur GitHub. Aucun envoi ici. */
(function(global){
  'use strict';
  const base='https://delta-delete.github.io/duralascombat/';
  const rawOf=ref=>global.DuralasBases?.get(ref);
  // Le préfixe @ est réservé aux réglages et interdit dans les identifiants de fiches.
  const opacityId='@opacity';
  const opacity=(registry,fallback)=>global.Registre.opacity(registry,fallback);
  const find=(reg,id)=>reg?.portraits.find(p=>p.id===id);
  const index=reg=>new Map(reg.portraits.map(p=>[p.id,p]));
  const diff=(a,b)=>a&&b?global.DuralasRetouches.changes(a,b).length>0:!!(a||b);
  const check=(ok,message)=>{if(!ok)throw Error(message)};
  const stale='Le registre sur GitHub a changé. Sauvegarde tes retouches ici et rouvre l’atelier après le déploiement. Aucun envoi effectué.';
  function signature(p){
    return p?JSON.stringify(Object.keys(p).sort().map(k=>[k,p[k]])):'absent';
  }
  function origins(value){
    const map=new Map();
    if(Array.isArray(value))for(const item of value){
      if(Array.isArray(item)&&item.length===2&&typeof item[0]==='string'&&typeof item[1]==='string')map.set(...item);
    }
    return map;
  }
  // Les anciennes copies locales n'avaient pas de marqueur de lot supprimé.
  // La provenance enregistrée à la première retouche contient parfois encore
  // l'identifiant et le lot d'origine. Une simple absence ne suffit pas.
  function deletedLots(prior,local){
    const present=new Set(local.portraits.map(p=>p.id)),removed=new Set();
    for(const [id,origin] of prior){
      if(id===opacityId||origin==='absent'||present.has(id))continue;
      try{
        const source=Object.fromEntries(JSON.parse(origin));
        if(source.id===id&&Number.isSafeInteger(source.lot)&&source.lot>0)removed.add(source.lot);
      }catch{ /* Provenance non reconnue. Conserver la migration habituelle. */ }
    }
    return removed;
  }
  // Conserver la version vue AVANT la première retouche, y compris d’un onglet à l’autre.
  // Une ancienne sauvegarde sans provenance n'est pas assimilée à une retouche récente.
  function track(prior,site,current,next,id){
    const saved=new Map(prior);
    if(!id||!rawOf(site))return saved;
    if(id===opacityId){
      const initial=opacity(site);
      if(opacity(next,initial)===initial)saved.delete(id);
      else if(opacity(current,initial)===initial)saved.set(id,String(initial));
      return saved;
    }
    const initial=find(site,id),entry=find(next,id);
    if(!diff(initial,entry))saved.delete(id);
    else if(!saved.has(id)&&!diff(initial,find(current,id)))saved.set(id,signature(find(rawOf(site),id)));
    return saved;
  }
  function review(site,local,prior){
    check(rawOf(site),'Le registre en ligne est nécessaire pour comparer les versions. Ta copie locale reste disponible.');
    const before=index(site),after=index(local),raw=index(rawOf(site));
    const rows=global.DuralasRetouches.compare(site,local).map(d=>{
      const a=before.get(d.id),b=after.get(d.id);
      const known=prior.has(d.id),conflict=known&&prior.get(d.id)!==signature(raw.get(d.id));
      const image=!!b?.src&&b.src!==a?.src;
      return {...d,before:a,after:b,conflict,known,upload:image&&b.src.startsWith('data:'),
        external:image&&b.src.startsWith('https://')&&!b.src.startsWith(base),
        recommended:d.kind!=='removed'&&known&&!conflict};
    });
    const a=opacity(site),b=opacity(local,a);
    if(a!==b){
      const known=prior.has(opacityId),conflict=known&&prior.get(opacityId)!==String(a);
      rows.unshift({id:opacityId,kind:'opacity',name:'Opacité globale',before:a,after:b,
        known,conflict,recommended:known&&!conflict});
    }
    return rows;
  }
  function verify(site,snapshot){
    const source=rawOf(site),remote=snapshot?.registry,cfg=snapshot?.config;
    check(source&&source.version===1&&remote?.version===1&&Array.isArray(remote.portraits)&&
      source.portraits.length===remote.portraits.length&&opacity(source)===opacity(remote),stale);
    const map=index(remote);
    check(source.portraits.every(p=>signature(p)===signature(map.get(p.id))),stale);
    check(cfg?.schema===1&&['essai','sujets','off','forum'].includes(cfg.mode)&&
      Array.isArray(cfg.sujets)&&cfg.sujets.every(n=>Number.isSafeInteger(n)&&n>0)&&
      typeof cfg.revision==='string'&&/^[a-zA-Z0-9._-]{1,80}$/.test(cfg.revision),
      'Configuration du HUD incompatible. Vérifie le fichier config.json.');
    check(!snapshot.pending,'Une publication doit déjà être terminée.');
  }
  function random(){
    const a=global.crypto.getRandomValues(new Uint8Array(8));
    return Array.from(a,n=>n.toString(16).padStart(2,'0')).join('');
  }
  function checkedPublic(raw){
    const converted=raw.portraits.map(p=>{
      if(!p.src||p.src.startsWith('https://'))return p;
      const path=/^(?:art|uploads)\/([\w-]+)\.(?:png|webp|jpg)$/.exec(p.src)||/^webp\/([\w-]+)\.webp$/.exec(p.src);
      check(path&&path[1]===p.id,'Chemin de portrait invalide. Vérifie la fiche '+p.name+'.');
      return {...p,src:base+p.src};
    });
    check(converted.length>0,'Le registre public ne peut pas être vide.');
    return global.Registre.validate({...raw,portraits:converted});
  }
  function build(site,local,prior,snapshot,selection){
    verify(site,snapshot);
    const rows=review(site,local,prior).filter(d=>selection.has(d.id));
    check(rows.length&&rows.length===selection.size,'Sélectionne au moins une modification à publier.');
    const remote=index(snapshot.registry),record=index(site),copy=index(local),marks=new Map(prior),files=[];
    const R=global.Registre,F=global.DuralasFusion;
    for(const entry of rows){
      const {id,before,after}=entry;
      marks.delete(id);
      if(entry.kind==='opacity')continue;
      if(entry.kind==='removed'){remote.delete(id);record.delete(id);continue}
      const p=R.validate({version:1,portraits:[after]}).portraits[0];
      // Préserver le fichier du site pour un simple déplacement, même s’il est intégré à la sauvegarde.
      let src=p.src;
      if(p.src===before?.src)src=remote.get(id).src;
      else if(entry.upload){
        const type=/^data:image\/(jpeg|png|webp);base64,/.exec(src);
        check(type,'Format du portrait incompatible.');
        const path='uploads/'+id+'-'+random()+'.'+(type[1]==='jpeg'?'jpg':type[1]);
        files.push({path,base64:src.slice(type[0].length)});
        src=base+path;
        p.src=src;
      }
      check(!/(?:github_pat_|gh[pousr]_)[a-zA-Z0-9_]{8,}/i.test(JSON.stringify({...p,src})),
        'Une valeur ressemble à un identifiant privé. Vérifie les noms, alias et adresses avant de publier.');
      remote.set(id,{...p,src});record.set(id,p);copy.set(id,p);
    }
    const registry={...snapshot.registry,portraits:[...remote.values()]};
    const setting=rows.find(row=>row.kind==='opacity');
    if(setting)registry.opacity=setting.after;
    checkedPublic(registry);
    const reference=F.fromSite(R.validate({...registry,portraits:[...record.values()]}),R);
    const next=F.validate({...local,portraits:[...copy.values()]},R);
    global.DuralasBases.set(reference,registry);
    const revision=snapshot.config.revision.replace(/-p[a-f0-9]{16}$/,'').slice(0,62)+'-p'+random();
    const config={...snapshot.config,revision};
    const json=data=>JSON.stringify(data,null,2)+'\n';
    files.push({path:'data/portraits.json',text:json(registry)},{path:'config.json',text:json(config)});
    const count=rows.length-Number(!!setting),changes=[];
    if(count)changes.push(count+' fiche'+(count===1?'':'s'));
    if(setting)changes.push('opacité globale '+setting.after+' %');
    const message='Dùralas · Portraits · '+changes.join(' et ')+' · '+revision;
    return {files,rows,message,config,registry,reference,local:next,origins:marks};
  }
  global.DuralasPublication=Object.freeze({origins,deletedLots,track,review,verify,build,checkedPublic});
})(window);
