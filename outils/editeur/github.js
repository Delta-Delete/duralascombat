/* Client REST de l'atelier. Une seule destination, deux branches, aucune écriture forcée. */
(function(global){
  'use strict';
  const root='https://api.github.com/repos/Delta-Delete/duralascombat/';
  const site='https://delta-delete.github.io/duralascombat/';
  const prefix='Dùralas · Portraits · ',configPath='config.json',registryPath='data/portraits.json';
  const image=/^uploads\/[a-zA-Z0-9_-]{1,80}(?:-[a-f0-9]{16})?\.(?:webp|png|jpg)$/;
  const allowed=p=>typeof p==='string'&&(p===configPath||p===registryPath||image.test(p));
  const exists=paths=>paths.has(configPath)&&paths.has(registryPath);
  const retry='Refais la vérification avant de continuer.';
  const mismatch='Le dépôt a changé depuis la lecture. '+retry;
  const divergence='Les branches main et gh-pages ont divergé. Vérifie les deux branches dans GitHub avant de publier.';
  const invalid='GitHub a renvoyé une réponse inattendue. '+retry;
  const uncertain=(detail,error)=>Error(detail+' '+error.message+(error.message.endsWith(retry)?'':' '+retry));
  function check(ok,reason=invalid){if(!ok)throw Error(reason)}
  function sha(value){
    check(typeof value==='string'&&/^[0-9a-f]{40}$/.test(value));
    return value;
  }
  function httpError(status,method,limited){
    if(status===401)return 'Jeton refusé par GitHub. Vérifie sa validité et sa date d’expiration.';
    if(status===429||status===403&&limited)return 'Limite de requêtes GitHub atteinte. Attends avant de relancer la vérification.';
    if(status===403)return 'GitHub refuse cet accès. Vérifie le dépôt autorisé, les droits Contents en lecture et écriture et les règles de branche.';
    if(status===404)return 'Dépôt, branche ou fichier introuvable. Vérifie l’accès du jeton à duralascombat.';
    if(status===409||status===422&&method==='PATCH')return 'GitHub refuse la mise à jour de la branche. '+retry;
    if(status===413)return 'Envoi trop volumineux. Réduis le poids des images.';
    if(status===422)return 'GitHub refuse les données envoyées. Vérifie les changements à publier.';
    return 'GitHub est indisponible. '+retry;
  }
  function parse(text){
    try{return JSON.parse(text)}catch{throw Error('Fichier JSON de publication illisible.')}
  }
  // Aucun réglage d’activation ne doit changer lors d’une publication de portraits.
  function sameSettings(before,after){
    const keys=o=>Object.keys(o).filter(k=>k!=='revision').sort();
    return before?.schema===1&&after&&typeof after.revision==='string'&&/^[a-zA-Z0-9._-]{1,80}$/.test(after.revision)&&
      before.revision!==after.revision&&JSON.stringify(keys(before))===JSON.stringify(keys(after))&&
      keys(before).every(k=>JSON.stringify(before[k])===JSON.stringify(after[k]));
  }
  function prepare(files,settings,token){
    const error='Lot de portraits invalide. Vérifie les fichiers à publier.';
    check(Array.isArray(files)&&files.length>=2&&files.length<3000,error);
    const paths=new Set(),items=[];
    let registry;
    for(const file of files){
      const {path,text,base64}=file||{};
      check(allowed(path)&&!paths.has(path.toLowerCase()),error);
      paths.add(path.toLowerCase());
      if(image.test(path)){
        check(text===undefined&&typeof base64==='string'&&base64.length>0&&
          base64.length<=Math.ceil(8*1024*1024/3)*4&&base64.length%4===0&&
          /^[a-zA-Z0-9+/]+={0,2}$/.test(base64),error);
      }else{
        check(base64===undefined&&typeof text==='string'&&!text.includes(token),error);
        const value=parse(text);
        if(path===configPath)check(sameSettings(settings,value),'La publication doit seulement modifier la révision du HUD dans config.json.');
        else registry=value;
      }
      // Figer la liste et les chaînes avant le premier appel asynchrone.
      items.push({path,text,base64});
    }
    check(exists(paths)&&registry?.version===1&&Array.isArray(registry.portraits),error);
    const referenced=new Set(registry.portraits.map(p=>p?.src));
    check(items.every(f=>!f.base64||referenced.has(f.path)||referenced.has(site+f.path)),
      'Une image à publier n’est associée à aucune fiche.');
    return items;
  }
  function connect(value){
    const token=typeof value==='string'?value.trim():'';
    check(/^github_pat_[A-Za-z0-9_]{1,2048}$/.test(token),'Utilise un jeton GitHub à permissions fines pour duralascombat.');
    let current=null,settings,busy=false;
    async function request(path,method='GET',body,raw=false){
      const controller=new AbortController();
      const timer=setTimeout(()=>controller.abort(),method==='POST'?60000:25000);
      let response,answer,more=false;
      try{
        response=await global.fetch(root+path,{
          method,signal:controller.signal,cache:'no-store',credentials:'omit',
          redirect:'error',referrerPolicy:'no-referrer',
          headers:{
            Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json',
            Authorization:'Bearer '+token,
            ...(body?{'Content-Type':'application/json'}:{})
          },
          ...(body?{body:JSON.stringify(body)}:{})
        });
        if(response.ok){
          answer=await response.json();
          more=/rel="next"/.test(response.headers?.get?.('link')||'');
        }
      }catch{
        // Ne pas faire remonter les en-têtes ou le texte d'une réponse dans l'interface.
        throw Error((controller.signal.aborted?'Délai de réponse de GitHub dépassé. ':'Communication avec GitHub interrompue. ')+retry);
      }finally{clearTimeout(timer)}
      if(!response.ok)throw Error(httpError(response.status,method,response.headers?.get?.('x-ratelimit-remaining')==='0'));
      return {answer,more};
    }
    const get=async path=>(await request(path)).answer;
    const post=async(path,body)=>sha((await request(path,'POST',body)).answer?.sha);
    const content=async(path,head)=>(await request('contents/'+path+'?ref='+head,'GET',null,true)).answer;
    async function advance(branch,head){
      const {answer}=await request('git/refs/heads/'+branch,'PATCH',{sha:head,force:false});
      check(answer?.ref==='refs/heads/'+branch&&sha(answer?.object?.sha)===head);
    }
    // Pour reprendre une publication, vérifier intégralement le seul commit en avance.
    // Ne jamais suivre une URL reçue dans l’en-tête de pagination.
    async function resumable(main,pages){
      const row=main.answer;
      check(row.parents?.length===1&&row.parents[0].sha===pages&&
        typeof row.commit.message==='string'&&row.commit.message.startsWith(prefix),divergence);
      const paths=new Set();
      let page=main;
      for(let n=1;;n++){
        const files=page.answer?.files;
        check(page.answer?.sha===row.sha&&Array.isArray(files)&&files.length,divergence);
        for(const f of files){
          const path=f?.filename;
          check(allowed(path)&&!paths.has(path.toLowerCase())&&!f.previous_filename&&
            ['added','modified'].includes(f.status),divergence);
          paths.add(path.toLowerCase());
        }
        check(paths.size<3000,divergence);
        if(!page.more)break;
        page=await request('commits/'+row.sha+'?page='+(n+1));
      }
      check(exists(paths),divergence);
    }
    async function heads(){
      const [main,site]=await Promise.all([request('commits/main'),get('commits/gh-pages')]);
      const head=sha(main.answer?.sha),tree=sha(main.answer?.commit?.tree?.sha),pages=sha(site?.sha);
      if(head!==pages)await resumable(main,pages);
      return {head,tree,pages,pending:head!==pages};
    }
    async function exclusively(action){
      check(!busy,'Une opération GitHub est déjà en cours.');
      busy=true;
      try{return await action()}finally{busy=false}
    }
    async function read(){
      current=null;
      const state=await heads();
      const [config,registry]=await Promise.all([content(configPath,state.head),content(registryPath,state.head)]);
      check(config?.schema===1&&typeof config.revision==='string'&&registry?.version===1&&Array.isArray(registry.portraits),
        'Le registre ou la configuration du dépôt est incompatible avec cet atelier.');
      if(state.pending)check(sameSettings(await content(configPath,state.pages),config),divergence);
      settings=JSON.parse(JSON.stringify(config));
      current=Object.freeze({...state,config,registry});
      return current;
    }
    async function verify(snapshot){
      const state=await heads();
      check(state.head===snapshot.head&&state.tree===snapshot.tree&&state.pages===snapshot.pages,mismatch);
    }
    async function finish(snapshot){
      check(current&&current===snapshot&&snapshot.pending,'Aucune publication à reprendre. '+retry);
      await verify(snapshot);
      current=null;
      try{await advance('gh-pages',snapshot.head)}
      catch(e){throw uncertain('La mise à jour de gh-pages n’est pas confirmée.',e)}
      return {sha:snapshot.head};
    }
    async function publish(snapshot,files,message,progress){
      check(current&&current===snapshot&&!snapshot.pending,'Vérifie le dépôt avant de publier.');
      check(typeof message==='string'&&message.startsWith(prefix)&&message.length>prefix.length&&
        !/[\u0000-\u001f\u007f]/.test(message)&&!message.includes(token),'Intitulé de publication invalide.');
      const items=prepare(files,settings,token);
      const report=step=>{try{progress?.(step)}catch{}};
      report('Vérification des deux branches…');
      await verify(snapshot);
      let i=0;
      const tree=[];
      for(const {path,text,base64} of items){
        const entry={path,mode:'100644',type:'blob'};
        if(base64){
          report('Envoi de l’image '+(++i)+' sur '+(items.length-2)+'…');
          entry.sha=await post('git/blobs',{encoding:'base64',content:base64});
        }else entry.content=text;
        tree.push(entry);
      }
      report('Regroupement des portraits dans un seul commit…');
      const nextTree=await post('git/trees',{base_tree:snapshot.tree,tree});
      check(nextTree!==snapshot.tree,'Les portraits sont déjà à jour.');
      const next=await post('git/commits',{tree:nextTree,parents:[snapshot.head],message});
      // Les objets Git sont prêts, mais aucune branche n’a encore bougé.
      // Vérifier à nouveau en cas d'envoi long et refuser tout écrasement.
      await verify(snapshot);
      current=null;
      report('Mise à jour de main…');
      try{await advance('main',next)}
      catch(e){throw uncertain('La mise à jour de main n’est pas confirmée.',e)}
      report('Mise à jour de gh-pages…');
      try{await advance('gh-pages',next)}
      catch(e){throw uncertain('Les retouches sont sur main. La mise à jour de gh-pages n’est pas confirmée.',e)}
      return {sha:next};
    }
    return Object.freeze({
      read:()=>exclusively(read),
      publish:(...args)=>exclusively(()=>publish(...args)),
      finish:snapshot=>exclusively(()=>finish(snapshot))
    });
  }
  global.DuralasGit=Object.freeze({connect});
})(window);
