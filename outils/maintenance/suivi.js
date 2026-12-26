/* Suivi public, en lecture seule. La seule préférence enregistrée est le statut « vu ». */
(function(global){
'use strict';
const $=id=>document.getElementById(id);
const forum='https://www.lemondededuralas.org/',topic=forum+'t556-bestiaire-de-duralas';
const viewButtons=[...document.querySelectorAll('[data-view]')],size=12;
const sources=['P','B'],reference=global.ReleveHUD;
const types={new:'Hors registre',avatar:'Avatar différent',identity:'Identité à vérifier',missing:'Introuvable',changed:'Fiche modifiée',review:'À vérifier'};
const ranking=['identity','missing','review','new','avatar','changed'];
const labels={complete:'Vérifié',pending:'Lecture en cours',error:'Indisponible',partial:'Lecture partielle',cancel:'Interrompu'};
const normalize=v=>String(v||'').trim().normalize('NFD').toLowerCase().replace(/\p{M}/gu,'').replace(/œ/g,'oe').replace(/[’‘ʼ]/g,"'");
const number=(n,one,many=one+'s')=>n+' '+(n<2?one:many);
const player=p=>p.category==='joueur';
const allowed=id=>/^[1-9]\d{0,8}$/.test(String(id));
const nameOrder=new Intl.Collator('fr',{sensitivity:'base',numeric:true});
const visitsKey='duralascombat.maintenance.v1';
let marks=new Set(),records=new Map(),reports={},heading='',stamp='',view='open',page=0,busy=false,control;
function localOnly(){$('storage').textContent='Stockage local indisponible. Les écarts marqués comme vus resteront dans cet onglet seulement.'}
try{
  const saved=JSON.parse(global.localStorage.getItem(visitsKey)||'[]');
  if(Array.isArray(saved))marks=new Set(saved.filter(s=>typeof s==='string').slice(-500));
}catch{localOnly()}
function mark(token){
  if(marks.has(token))marks.delete(token);else marks.add(token);
  if(marks.size>500)marks.delete(marks.values().next().value);
  try{global.localStorage.setItem(visitsKey,JSON.stringify([...marks]))}catch{localOnly()}
  render();
}
function tag(parent,type,text,cls){
  const el=document.createElement(type);
  if(cls)el.className=cls;
  if(text!==undefined)el.textContent=text;
  parent.append(el);return el;
}
function link(box,text,url,css=''){
  const el=tag(box,'a',text,css);
  el.href=url;el.target='_blank';el.rel='noopener noreferrer';
}
function button(box,text,action,cls=''){
  const b=tag(box,'button',text,cls);
  b.onclick=action;return b;
}
function safeImage(raw){
  if(typeof raw!=='string')return '';
  if(/^(?:webp|art|uploads)\/[a-zA-Z0-9_-]+\.(?:webp|png|jpe?g)$/.test(raw))return '../'+raw;
  try{
    const u=new URL(raw);
    if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname)&&raw.length<=2048)return u.href;
  }catch{}
  return '';
}
function picture(box,src,alt,css=''){
  const image=tag(box,'img',undefined,css);
  image.alt=alt;image.loading='lazy';image.referrerPolicy='no-referrer';
  image.onerror=()=>{image.remove();if(alt)tag(box,'small','Image indisponible')};
  image.src=src;return image;
}
function editorLink(item,actions,row){
  if(!row.p&&row.kind!=='new')return;
  const links=global.LiensAtelier;
  if(!links){
    tag(item,'p','Lien vers l’atelier indisponible. Recharge la page.','caution');
    return;
  }
  // Conserver le signalement complet, même si le nom du forum dépasse
  // les limites de l’atelier. Ne jamais le tronquer pour créer une identité.
  try{
    if(row.p){
      link(actions,'Atelier ↗',links.url({portrait:row.p.id}));
      return;
    }
    const fields={nouveau:row.source==='P'?'joueur':'bestiaire',nom:row.name};
    if(row.source==='P'&&row.forumId)fields.profil=row.forumId;
    if(row.source==='B')fields.famille=row.details.find(d=>d.label==='Famille')?.after||'';
    link(actions,'Préparer la fiche ↗',links.url(fields));
  }catch(error){
    tag(item,'p','Ouverture impossible. '+error.message,'caution');
  }
}
function index(reg,fiches){
  records=new Map();
  for(const p of reg.portraits){
    if(!['joueur','bestiaire'].includes(p.category))continue;
    const source=player(p)?'P':'B',sheet=fiches[p.id]?.url||'';
    const forumId=player(p)?p.forumId||sheet.match(/^https:\/\/www\.lemondededuralas\.org\/u([1-9]\d{0,8})rpgsheet$/)?.[1]:'';
    const url=player(p)?(allowed(forumId)?forum+'u'+forumId:''):sheet.startsWith(topic)?sheet:topic;
    records.set(p.id,{p,id:p.id,name:p.name,source,forumId,url});
  }
}
function finding(row,source){
  const p=records.get(row.id)?.p;
  // La décision ne vaut que pour cette différence précise et ce portrait publié.
  const key=JSON.stringify([source,row.kind,row.id,row.forumId,row.name,row.details,row.image,p?.src]);
  return {...row,source,p,key};
}
function forumLink(url){
  if(!url?.startsWith(forum))return '';
  return /^(?:u[1-9]\d{0,8}|t556-bestiaire-de-duralas(?:#\d+)?)$/.test(url.slice(forum.length))?url:'';
}
function showDetails(article,row){
  const panel=tag(article,'details',undefined,'changes');
  const summary=tag(panel,'summary','Voir les différences');
  const body=tag(panel,'div',undefined,'comparison');
  const src=safeImage(row.image);
  const canCompare=src&&['avatar','changed','review','new'].includes(row.kind)&&
    (row.kind==='new'||row.details.some(d=>/avatar|illustration|portrait/i.test(d.label)));
  if(canCompare)summary.textContent=row.p?'Comparer les images':'Voir la fiche';
  if(row.kind==='changed'){
    const changed=row.details.map(field=>field.label).join(' · ');
    summary.textContent='Comparer · '+changed;
  }
  panel.ontoggle=()=>{
    if(!panel.open||body.childElementCount)return;
    if(canCompare){
      const pair=tag(body,'div',undefined,'pair');
      const old=safeImage(row.p?.src);
      for(const [label,url] of [['Portrait publié',old],['Image du forum',src]]){
        if(!url)continue;
        const figure=tag(pair,'figure');
        tag(figure,'figcaption',label);picture(figure,url,row.name);
      }
    }
    for(const d of row.details){
      const group=tag(body,'div',undefined,'field');
      tag(group,'h4',d.label);
      for(const [label,value] of [['Référence',d.before],['Forum',d.after]]){
        if(value==null||value==='')continue;
        const cell=tag(group,'div');tag(cell,'small',label);
        tag(cell,'p',String(value));
      }
    }
    if(row.kind==='identity')tag(body,'p','Un profil peut avoir changé de titulaire. Vérifie son identité avant toute retouche.','caution');
  };
}
function entry(row){
  const p=row.p,alert=!!row.kind,seen=marks.has(row.key);
  const item=tag($('list'),'article',undefined,alert?'finding':'record');
  const head=tag(item,'div',undefined,'head');
  const holder=tag(head,'div',undefined,'thumb');
  holder.setAttribute('aria-hidden','true');
  const url=safeImage(p?.src);
  holder.textContent=Array.from(row.name)[0]||'✧';
  if(url?.startsWith('../')){
    const img=picture(holder,url,'');
    img.style.objectPosition=(p.x??50)+'% '+(p.y??50)+'%';
    if(p.mirror)img.style.transform='scaleX(-1)';
  }
  const main=tag(head,'div',undefined,'who');
  tag(main,'h3',row.name);
  const sub=[row.source==='P'?'Joueur':'Bestiaire',p?.race,allowed(row.forumId)?'N° '+row.forumId:''];
  tag(main,'small',sub.filter(Boolean).join(' · '));
  if(alert){
    const status=tag(head,'span',(seen?'Vu · ':'')+types[row.kind],'badge '+(seen?'seen':row.kind));
    if(!seen)status.setAttribute('data-open','');
  }
  const actions=tag(head,'div',undefined,'links');
  const forumURL=forumLink(row.url);
  if(forumURL)link(actions,'Forum ↗',forumURL);
  editorLink(item,actions,row);
  if(alert){
    button(actions,seen?'Rouvrir':'Marquer comme vu',()=>mark(row.key),'mark');
    showDetails(item,row);
  }
}
function selectView(next){
  view=next;page=0;$('kind').value='';render();
}
function rowsForScope(){
  return sources.filter(k=>!$('scope').value||$('scope').value===k);
}
function render(){
  const target=$('list'),selected=rowsForScope();
  const term=normalize($('search').value),kind=$('kind').value;
  const matches=r=>selected.includes(r.source)&&(!term||normalize([r.name,r.forumId,r.p?.name,r.p?.race,...(r.p?.aliases||[])].join(' ')).includes(term));
  const all=sources.flatMap(k=>reports[k]?.rows||[]);
  const changes=all.filter(matches).sort((a,b)=>ranking.indexOf(a.kind)-ranking.indexOf(b.kind)||nameOrder.compare(a.name,b.name));
  const reviewed=changes.filter(r=>marks.has(r.key)),open=changes.filter(r=>!marks.has(r.key));
  const listed=new Set(changes.map(r=>r.id).filter(Boolean));
  const regular=[...records.values()].filter(r=>!listed.has(r.id)&&matches(r)).sort((a,b)=>nameOrder.compare(a.name,b.name));
  const count=regular.length+changes.length;
  $('nOpen').textContent=String(open.length);$('nSeen').textContent=String(reviewed.length);$('nAll').textContent=String(count);
  $('kind').options[0].textContent=view==='all'?'Tous les types':'Tous les écarts';
  for(const b of viewButtons)b.setAttribute('aria-pressed',String(b.dataset.view===view));
  const visible=(view==='open'?open:view==='seen'?reviewed:[...open,...reviewed,...regular]).filter(r=>!kind||r.kind===kind);
  page=Math.min(page,Math.max(0,Math.ceil(visible.length/size)-1));
  target.replaceChildren();
  target.setAttribute('aria-busy',String(busy));
  for(const row of visible.slice(page*size,(page+1)*size))entry(row);
  const complete=selected.every(k=>reports[k]?.state==='complete');
  const filters=!!term||!!kind;
  if(!visible.length){
    const box=tag(target,'div',undefined,'empty');
    const pending=selected.some(k=>reports[k]?.state==='pending');
    const empty=filters?'Aucun résultat pour cette sélection.':view==='seen'?'Aucun écart marqué comme vu.':
      pending?'Comparaison en cours…':!complete?'Vérification incomplète':reviewed.length?'Tous les écarts ont été examinés.':'Aucun écart relevé';
    tag(box,'h3',empty);
    if(filters)button(box,'Effacer les filtres',reset,'text');
    else if(view==='open'&&complete&&count)button(box,'Parcourir les '+count+' fiches',()=>selectView('all'),'text');
    else if(!pending&&!complete&&view==='open')tag(box,'p','Les données manquantes ne permettent pas de conclure. Relance la vérification.');
  }
  $('pages').hidden=visible.length<=size;
  $('page').textContent=(page*size+1)+' – '+Math.min(visible.length,(page+1)*size)+' sur '+visible.length;
  $('prev').disabled=!page;$('next').disabled=(page+1)*size>=visible.length;
  if(!busy){
    const remaining=all.filter(r=>!marks.has(r.key)).length;
    $('title').textContent=heading;
    $('summary').textContent=[stamp,all.length?number(remaining,'écart')+' à examiner sur '+all.length:''].filter(Boolean).join(' · ');
  }
}
function reset(){
  $('kind').value=$('search').value=$('scope').value='';
  filter();
}
function filter(){page=0;render()}
function move(by){page+=by;render();$('results').scrollIntoView({block:'start'})}
function state(k,key,text){
  reports[k].state=key;
  $(k==='P'?'players':'beasts').dataset.state=key;
  $('state'+k).textContent=labels[key];
  $('progress'+k).textContent=text;
}
async function request(path,signal,json=false){
  const token=new AbortController(),cancel=()=>token.abort();
  if(signal.aborted)throw Error();
  signal.addEventListener('abort',cancel,{once:true});
  const timer=setTimeout(cancel,18000);
  try{
    if(!json&&path!==topic&&!(path.startsWith(forum)&&/^(?:u[1-9]\d{0,8}|memberlist(?:\?mode=lastvisit&order=DESC&start=\d+&username)?)$/.test(path.slice(forum.length))))throw Error();
    const res=await global.fetch(path,{credentials:'omit',cache:'no-cache',redirect:'error',referrerPolicy:'no-referrer',signal:token.signal});
    if(!res.ok||Number(res.headers?.get?.('content-length'))>12*1024*1024)throw Error();
    const text=await res.text();
    if(signal.aborted||text.length>12*1024*1024)throw Error();
    return json?JSON.parse(text):text;
  }finally{clearTimeout(timer);signal.removeEventListener('abort',cancel)}
}
async function scan(k,portraits,fiches,signal){
  const engine=k==='P'?global.DuralasAnnuaire:global.DuralasCreatures;
  const total=[...records.values()].filter(r=>r.source===k).length;
  $('total'+k).textContent=String(total);
  try{
    const result=await engine.scan({portraits,fiches,base:k==='P'?reference.joueurs:reference.creatures,
      get:path=>request(path,signal),signal,progress:t=>state(k,'pending',t)});
    if(signal.aborted)throw Error();
    reports[k]={rows:result.rows.map(r=>finding(r,k)),note:result.note};
    const label=k==='P'?number(result.scanned,'profil retrouvé','profils retrouvés'):number(result.scanned,'créature lue','créatures lues');
    state(k,result.complete?'complete':'partial',label+' · '+number(result.rows.length,'écart'));
  }catch{
    state(k,signal.aborted?'cancel':'error',signal.aborted?'Lecture arrêtée':'Impossible de lire le forum');
    reports[k].note=signal.aborted?'':(k==='P'?'Annuaire':'Bestiaire')+' inaccessible. Les écarts de cette source restent inconnus.';
  }
  render();
}
async function start(){
  if(busy){control.abort();$('run').disabled=true;return}
  busy=true;control=new AbortController();const {signal}=control;
  stamp='';page=0;reports={P:{rows:[]},B:{rows:[]}};records.clear();
  for(const k of sources){
    $('total'+k).textContent='';
    state(k,'pending','Ouverture du registre…');
  }
  $('title').textContent='Comparaison avec le forum';
  $('summary').textContent='Lecture des publications et des fiches publiques…';
  $('notice').hidden=true;$('run').disabled=false;$('action').textContent='Arrêter';
  $('run').classList.add('stop');render();
  let errors=[];
  try{
    const cfg=await request('../config.json',signal,true);
    if(cfg.schema!==1||!/^[a-zA-Z0-9._-]{1,80}$/.test(cfg.revision||''))throw Error();
    const [reg,book]=await Promise.all(['portraits','fiches'].map(n=>request('../data/'+n+'.json?v='+cfg.revision,signal,true)));
    if(reg.version!==1||!Array.isArray(reg.portraits)||!reg.portraits.length||!book.fiches||book.version!==1||signal.aborted)throw Error();
    index(reg,book.fiches);
    await Promise.all(sources.map(k=>scan(k,reg.portraits,book.fiches,signal)));
    errors=sources.map(k=>reports[k].note).filter(Boolean);
    const ok=sources.every(k=>reports[k].state==='complete');
    heading=signal.aborted?'Vérification interrompue':ok?'Vérification terminée':'Vérification incomplète';
    stamp='Dernier contrôle à '+new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})+' · Registre publié';
  }catch{
    heading=signal.aborted?'Vérification interrompue':'Registre indisponible';
    for(const k of sources)state(k,signal.aborted?'cancel':'error','Comparaison non effectuée');
    if(!signal.aborted)errors.push('Le registre ou les fiches du site n’ont pas pu être lus. Réessaie dans un instant.');
  }finally{
    busy=false;$('run').disabled=false;$('action').textContent='Vérifier le forum';$('run').classList.remove('stop');
    $('notice').hidden=!errors.length;$('notice').textContent=errors.join(' ');
    render();
  }
}
$('run').onclick=start;
for(const b of viewButtons)b.onclick=()=>selectView(b.dataset.view);
$('search').oninput=$('scope').onchange=$('kind').onchange=filter;
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
$('date').textContent=reference.date.split('-').reverse().join('/');
global.DuralasSuiviPret=start();
})(window);
