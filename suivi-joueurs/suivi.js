/* Suivi public des joueurs. Le registre sert à reconnaître les portraits.
   Seule la vérification des fiches a besoin du lecteur des capacités. */
(function(){
  'use strict';
  const forum='https://www.lemondededuralas.org/', site=new URL('../',location.href);
  const el=id=>document.getElementById(id);
  const identity=s=>String(s||'').trim().normalize('NFC').replace(/[’‘ʼ]/g,"'").replace(/\s+/g,' ').toLocaleLowerCase('fr');
  const key=s=>identity(s).normalize('NFD').replace(/\p{M}/gu,'');
  const pages=new Map(), descriptions=new Map();
  let registry, reader, checking, page=0, rows=[], selection=[], more=false;

  async function request(url){
    const response=await fetch(url,{
      credentials:'omit',cache:'no-cache',referrerPolicy:'no-referrer',redirect:'error',
      signal:AbortSignal.timeout(16000)
    });
    if(!response.ok)throw Error();
    return response;
  }

  async function loadRegistry(){
    const config=await (await request('../config.json')).json();
    const revision=config?.revision;
    if(config?.schema!==1||typeof revision!=='string'||!/^[a-zA-Z0-9._-]{1,80}$/.test(revision))throw Error();
    const [portraits,book]=await Promise.all(['portraits','fiches'].map(async name=>
      (await request('../data/'+name+'.json?v='+revision)).json()));
    if(portraits?.version!==1||!Array.isArray(portraits.portraits)||
       book?.version!==1||!book.fiches||typeof book.fiches!=='object'||Array.isArray(book.fiches))throw Error();
    const known=new Map();
    for(const p of portraits.portraits)if(p.category==='joueur'){
      // Un profil peut changer de personnage. Vérifier aussi le nom ou l’alias.
      const names=[p.name,...(p.aliases||[])].map(identity), sheet=book.fiches[p.id];
      const saved=sheet&&(!sheet.category||sheet.category==='joueur')&&names.includes(identity(sheet.name))?
        sheet.url?.match(/^https:\/\/www\.lemondededuralas\.org\/u([1-9]\d{0,8})rpgsheet$/)?.[1]:'';
      const id=String(p.forumId||saved||'');
      if(!/^[1-9]\d{0,8}$/.test(id))continue;
      if(!known.has(id))known.set(id,new Map());
      for(const name of names)known.get(id).set(name,p.id);
    }
    return {known,revision};
  }

  async function directory(number){
    const address=forum+'memberlist'+(number?'?mode=lastvisit&order=DESC&start='+(number*50)+'&username':'');
    const template=document.createElement('template');
    template.innerHTML=await (await request(address)).text();
    const doc=template.content, seen=new Set(), entries=[];
    const links=doc.querySelectorAll('tr .avatar a[href]');
    let recognized=false;
    for(const a of links){
      const forumId=a.getAttribute('href').match(/^\/u([1-9]\d{0,8})$/)?.[1];
      if(!forumId||seen.has(forumId))continue;
      const label=a.closest('tr').querySelector('a.gen[href="/u'+forumId+'"] .usr_grp_clr');
      // Circaën est classé parmi les elfes mais porte le rang de PNJ.
      const name=label?.textContent.trim();
      if(!name||name.length>150)continue;
      recognized=true;
      if(label.classList.contains('group-15')||forumId==='952')continue;
      seen.add(forumId);
      let image='';
      const src=a.querySelector('img')?.getAttribute('src');
      if(src&&URL.canParse(src,forum)){
        const url=new URL(src,forum);
        if(url.protocol==='https:'&&!url.username&&!url.password)image=url.href;
      }
      const record=registry.known.get(forumId)?.get(identity(name))||'';
      entries.push({name,forumId,image,url:forum+'u'+forumId+'rpgsheet',record,race:'',classe:''});
    }
    // Une page composée de PNJ est valide. Une réponse sans aucune ligne
    // reconnaissable doit pouvoir être relue et ne pas entrer en cache.
    if(!recognized)throw Error();
    const next=Array.from(doc.querySelectorAll('a[href*="memberlist?"]')).some(a=>{
      const href=a.getAttribute('href');
      if(!URL.canParse(href,forum))return false;
      const url=new URL(href,forum);
      return url.origin+url.pathname===forum+'memberlist'&&url.searchParams.get('start')===String((number+1)*50);
    });
    return {entries,next};
  }

  function controls(){
    const busy=!!checking;
    el('page').textContent='Page '+(page+1);
    el('prev').disabled=busy||!page;
    el('next').disabled=busy||!more;
    el('download').disabled=busy||!selection.length;
    el('scan').disabled=!selection.length||!!checking?.signal.aborted;
    el('scan').textContent=busy?'Arrêter':'Vérifier les fiches';
    el('search').disabled=el('filter').disabled=el('retry').disabled=busy;
  }

  function line(p){
    const box=descriptions.get(p.forumId);
    if(!box)return;
    const count=p.sheet?.traits?.length||0;
    const title=[p.race,p.classe].filter(Boolean).join(' · ');
    const detail=p.sheet?'Vitalité '+p.sheet.stats[0]+' · Vitesse '+p.sheet.stats[1]+' · Dégâts '+p.sheet.stats[2]+
      '\n'+count+' capacité'+(count===1?'':'s'):p.error;
    box.textContent=[title,detail].filter(Boolean).join('\n');
  }

  function add(parent,name,text){
    const node=document.createElement(name);
    if(text)node.textContent=text;
    parent.append(node);
    return node;
  }

  function list(onlyChanges=false){
    const query=key(el('search').value), flag=el('filter').value;
    const filtered=rows.filter(p=>key([p.name,p.race,p.classe].join(' ')).includes(query)&&
      (!flag||(flag==='done')===!!p.record));
    if(onlyChanges&&filtered.length===selection.length&&filtered.every((p,i)=>selection[i]===p))return controls();
    selection=filtered;
    el('list').replaceChildren();
    descriptions.clear();
    const count=selection.filter(p=>p.record).length;
    el('summary').textContent=selection.length+' personnages · '+count+' intégrés · '+(selection.length-count)+' à ajouter';
    for(const p of selection){
      const card=add(el('list'),'article');
      if(p.record)card.dataset.done='';
      if(p.image){
        const img=add(card,'img');
        img.alt=p.name;
        img.loading='lazy';
        img.referrerPolicy='no-referrer';
        img.src=p.image;
      }
      const box=add(card,'div');
      add(box,'strong',p.record?'Intégré':'À ajouter');
      add(box,'h2',p.name);
      descriptions.set(p.forumId,add(box,'p'));
      line(p);
      const nav=add(card,'nav'), a=add(nav,'a','Fiche ↗');
      a.href=p.url;
      a.target='_blank';
      a.rel='noopener noreferrer';
      if(p.record)add(nav,'a','Ajuster').href='../editeur/?portrait='+encodeURIComponent(p.record);
    }
    controls();
  }

  async function load(number){
    if(checking||number<0)return;
    el('tools').disabled=true;
    el('retry').hidden=true;
    if(!registry)el('summary').textContent='Lecture du registre…';
    el('status').textContent='Lecture de l’annuaire…';
    try{
      registry??=await loadRegistry();
      if(!pages.has(number))pages.set(number,await directory(number));
      page=number;
      ({entries:rows,next:more}=pages.get(page));
      el('status').textContent='';
      list();
      window.scrollTo(0,0);
    }catch{
      if(!pages.size)el('summary').textContent='Lecture interrompue.';
      el('status').textContent=registry?'Annuaire indisponible.':'Registre indisponible.';
      el('retry').onclick=()=>load(number);
      el('retry').hidden=false;
    }finally{
      el('tools').disabled=!pages.has(page);
    }
  }

  // Les deux scripts suivent la même révision que les données du relevé.
  // Une panne de lecture ne doit ni bloquer l’annuaire ni lancer un
  // interpréteur local qui donnerait un état différent à une capacité.
  async function script(name,signal){
    const node=document.createElement('script');
    if(name==='moteur.js')node.setAttribute('data-simulateur','');
    node.src=new URL(name+'?v='+registry.revision,site).href;
    let timer,cancel;
    try{
      return await new Promise((resolve,reject)=>{
        node.onload=()=>resolve(node);
        cancel=()=>reject(Error('Lecteur indisponible.'));
        node.onerror=cancel;
        signal.addEventListener('abort',cancel,{once:true});
        timer=setTimeout(cancel,12000);
        document.head.append(node);
      });
    }finally{
      clearTimeout(timer);
      signal.removeEventListener('abort',cancel);
      node.onload=node.onerror=null;
      node.remove();
    }
  }

  async function loadReader(signal){
    const [driver]=await Promise.all([script('moteur.js',signal),script('sources-fiches.js',signal)]);
    const api=window.DuralasSources;
    if(typeof api?.playerReport!=='function'||typeof api.readPage!=='function')throw Error();
    api.useHUD(driver.duralasPreview({version:1,portraits:[]},site.href,registry.revision));
    return api;
  }

  async function verify(p,signal){
    let report;
    try{
      const html=await reader.readPage(p.url,{signal});
      if(signal.aborted)return;
      report=reader.playerReport(html,{name:p.name,aliases:[]});
    }catch{
      if(signal.aborted)return;
      report={race:'',classe:'',error:'Fiche indisponible. Réessaie dans un instant.'};
    }
    // Une tentative achevée remplace tout le relevé précédent, même après
    // une panne réseau. Une annulation laisse la dernière lecture intacte.
    delete p.error;
    delete p.fields;
    delete p.sheet;
    Object.assign(p,report);
  }

  async function scan(){
    if(checking){
      checking.abort();
      controls();
      return;
    }
    checking=new AbortController();
    const {signal}=checking;
    const queue=selection.filter(p=>!p.sheet);
    let index=0,done=0;
    async function worker(){
      while(!signal.aborted&&index<queue.length){
        const p=queue[index++];
        await verify(p,signal);
        if(signal.aborted)return;
        line(p);
        el('status').textContent='Vérification en cours · '+(++done)+' / '+queue.length;
        if(index<queue.length)await new Promise(resolve=>setTimeout(resolve,430));
      }
    }
    controls();
    el('status').textContent='Préparation du lecteur de fiches…';
    try{
      reader??=await loadReader(signal);
      await Promise.all([worker(),worker()]);
      const ok=selection.filter(p=>p.sheet).length;
      el('status').textContent=(signal.aborted?'Vérification arrêtée. ':'')+
        ok+' / '+selection.length+' fiches lues.'+(ok<selection.length?' Les autres sont à vérifier.':'');
    }catch{
      el('status').textContent=signal.aborted?'Vérification arrêtée.':
        'Lecteur de fiches indisponible. Relance la vérification.';
    }finally{
      checking.abort();
      checking=null;
      // Les races et classes ont pu changer, même après un arrêt partiel.
      // L’export doit refléter la recherche sans recharger les cartes inchangées.
      list(true);
    }
  }

  el('prev').onclick=()=>load(page-1);
  el('next').onclick=()=>load(page+1);
  el('filter').onchange=el('search').oninput=()=>{el('status').textContent='';list()};
  el('scan').onclick=scan;
  el('download').onclick=()=>{
    const content=JSON.stringify({entries:selection},null,2), a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([content],{type:'application/json'}));
    a.download='Duralas-Joueurs-page-'+(page+1)+'.json';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
  load(0);
})();
