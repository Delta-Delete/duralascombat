// Les fiches servent uniquement à l'aperçu. Le registre ne contient que les portraits.
let book;
const sessions=new Map(),pages=new Map(),pendingReads=new Map(),manual=new Set(),messages=new Map();
const sheetKey=p=>JSON.stringify([p.id,R.key(p.name),p.category,p.forumId||'',p.aliases]);
const forum='https://www.lemondededuralas.org/';
const isRegional=global.DuralasSources?.isRegional||(()=>false);
const canRefresh=p=>p.category==='joueur'||p.category==='bestiaire';
async function loadBook(){
  const c=new AbortController(),timer=setTimeout(()=>c.abort(),8000);
  try{
    const r=await fetch(new URL('../data/fiches.json',location.href),{credentials:'omit',cache:'no-cache',signal:c.signal});
    if(!r.ok)return;
    const b=await r.json();
    if(b.version===1&&b.fiches&&/^\d{4}-\d\d-\d\d$/.test(b.date))book=b;
  }catch{}finally{clearTimeout(timer)}
}
function sheetFor(p){
  const s=book&&Object.hasOwn(book.fiches,p.id)&&book.fiches[p.id];
  if(!s||typeof s.name!=='string'||R.key(s.name)!==R.key(p.name)||!Array.isArray(s.stats)||s.stats.length!==3||
    !Array.isArray(s.traits)||!s.traits.every(t=>Array.isArray(t)&&t.length>=2)||
    typeof s.url!=='string'||!s.url.startsWith(forum))return null;
  const path=s.url.slice(forum.length);
  // Les sources des renforts sont des références de lecture. Un ancien sujet
  // ou un compte PNJ ne doit pas être interprété comme une fiche de joueur.
  if(Object.hasOwn(global.HUDRenforts||{},p.id)){
    if(global.HUDRenforts[p.id]!==p.category||canRefresh(p))return null;
    return /^(?:u[1-9]\d*rpgsheet|t[1-9]\d*(?:p\d+)?-[a-zA-Z0-9_-]+(?:#\d+)?)$/.test(path)?s:null;
  }
  if(p.category==='joueur')return /^u[1-9]\d*rpgsheet$/.test(path)&&(!p.forumId||path==='u'+p.forumId+'rpgsheet')?s:null;
  return p.category==='bestiaire'&&(isRegional(s.url)||/^t556-bestiaire-de-duralas(?:#\d+)?$/.test(path))?s:null;
}
function sourceURL(p){
  if(p.category==='joueur'&&p.forumId)return forum+'u'+p.forumId+'rpgsheet';
  return sheetFor(p)?.url||(p.category==='bestiaire'?forum+'t556-bestiaire-de-duralas':'');
}
function describe(p,base,current){
  const link=$('sheetLink'),reset=$('resetSheet'),refresh=$('refreshSheet');
  const url=sourceURL(p),key=sheetKey(p);
  if(url)link.href=url;else link.removeAttribute('href');
  link.textContent=canRefresh(p)?'Fiche du forum ↗':'Source du forum ↗';
  link.hidden=!url;
  refresh.hidden=!url||!canRefresh(p)||isRegional(url);
  reset.hidden=!current;reset.textContent=base?'Revenir au relevé':'Revenir à l’exemple';
  refresh.disabled=refresh.hidden||pendingReads.has(key);
  const extra=count<0?'':' · Simulation à '+count+' capacité'+(count===1?'':'s');
  $('sheetOrigin').textContent=(current?current.origin:base?(isRegional(url)?'Relevé régional':'Relevé du '+book.date.split('-').reverse().join('/'))+
    (base.traits.length?' · Effets résumés':''):(url?'Sans relevé':'Sans fiche liée')+' · Valeurs d’exemple')+extra;
  const note=[p.category==='joueur'?(current?.classe||base?.classe):'',(current||base)?.note].filter(Boolean).join(' · ');
  $('sheetNote').hidden=!note;$('sheetNote').textContent=note;
  sheetMessage(pendingReads.has(key)?'Lecture de la fiche publique…':messages.get(key)||'');
}
function sheetMessage(message){
  $('sheetStatus').hidden=!message;$('sheetStatus').textContent=message;
}
function asModel(p){
  const source=sheetFor(p),current=sessions.get(sheetKey(p));
  return {...source,name:p.name,aliases:p.aliases,traits:current?.traits||source?.traits||[]};
}
const timeNow=()=>new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
function applySheet(values,method){
  const key=sheetKey(draft);
  manual.add(key);pendingReads.delete(key);messages.delete(key);
  sessions.set(key,{...values,origin:method+' à '+timeNow()+' · Cet onglet'});
  $('abilityCount').querySelector('[data-count="-1"]').click();
}
$('resetSheet').onclick=()=>{
  const key=sheetKey(draft);
  manual.add(key);pendingReads.delete(key);messages.delete(key);sessions.delete(key);
  $('abilityCount').querySelector('[data-count="-1"]').click();
};
// Une page commune à toutes les créatures. Seul Actualiser force une nouvelle lecture.
async function readSheet(force){
  if(!canRefresh(draft)||isRegional(sourceURL(draft)))return;
  const p=draft,key=sheetKey(p),url=sourceURL(p).split('#')[0],api=global.DuralasSources;
  if(!url||pendingReads.has(key)||(!force&&manual.has(key)))return;
  let page=pages.get(url);
  if(!page||force&&!page.loading){
    page={loading:true};
    page.result=api.readPage(url).then(html=>({doc:api.parsePage(html),time:timeNow()})).catch(error=>{
      // Une panne ne doit pas rester en mémoire pour les prochaines sélections.
      if(pages.get(url)===page)pages.delete(url);
      throw error;
    }).finally(()=>{page.loading=false});
    if(pages.size>=32&&!pages.has(url))pages.delete(pages.keys().next().value);
    pages.set(url,page);
  }
  if(!force&&sessions.get(key)?.source===page)return;
  const ticket={};
  pendingReads.set(key,ticket);messages.delete(key);
  describe(p,sheetFor(p),sessions.get(key));
  try{
    const {doc,time}=await page.result;
    if(pendingReads.get(key)!==ticket)return;
    const answer=doc.parse({...sheetFor(p),name:p.name,aliases:p.aliases,url});
    sessions.set(key,{...answer,origin:'Forum consulté à '+time,source:page});
    manual.delete(key);
  }catch(e){
    if(pendingReads.get(key)===ticket)messages.set(key,e.message);
  }finally{
    if(pendingReads.get(key)===ticket){
      pendingReads.delete(key);
      if(draft&&sheetKey(draft)===key)preview();
    }
  }
}
$('refreshSheet').onclick=()=>readSheet(true);
$('pasteSheet').onclick=()=>{
  $('pasteTitle').textContent='Aperçu de '+draft.name;
  $('pasteError').textContent='';$('sheetInput').value='';
  $('sheetDialog').showModal();$('sheetInput').focus();
};
$('pasteForm').onsubmit=e=>{
  e.preventDefault();
  try{
    const values=apercu.coller($('sheetInput').value,asModel(draft));
    applySheet(values,'Fiche collée');$('sheetDialog').close();$('sheetInput').value='';
  }catch(err){$('pasteError').textContent=err.message}
};
function preview(){
  hud=renderCombat($('preview'),visiblePortrait(),visibleOpacity());
}
function renderCombat(box,portrait,opacity){
  const p=draft;
  const example=shown[p.id]||{};
  const base=sheetFor(p),current=sessions.get(sheetKey(p)),sheet=current||base;
  if(box===$('preview'))describe(p,base,current);
  const fallback=sheet&&example.stats?.[0]||'créature';
  const tones={humain:'humain','géant':'géant','thérianthrope':'thérianthrope',dragon:'dragon',chevalier:'chevalier'};
  const tone=Object.hasOwn(tones,R.key(p.race))?tones[R.key(p.race)]:(canRefresh(p)?fallback:p.category);
  const abilities=count<0?(sheet?.traits||[]):[...(sheet?.traits||[]),...global.AtelierEffets].slice(0,count);
  return apercu.afficher(box,{portrait,nom:p.name,teinte:tone,opacity,fiche:sheet,traits:abilities});
}
