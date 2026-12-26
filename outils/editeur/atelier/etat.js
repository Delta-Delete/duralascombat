const $=id=>document.getElementById(id), node=tag=>document.createElement(tag);
const R=global.Registre, flags=['mirror','paper','overflow'], coords=['x','y','zoom'];
const fusion=global.DuralasFusion;
const edits=global.DuralasRetouches,steps=edits.history(40);
const pub=global.DuralasPublication;
let origins=new Map();
let reference=null,siteMap=new Map(),deltas=new Map(),viewingSite=false,placing=false;
let gesture=null,drag=null,rangeOwner=null,filtered=[];
const originalOf=p=>p&&siteMap.get(p.id);
const edited=()=>!!draft&&(!selected||draft.id!==selected.id||edits.changes(selected,draft).length>0);
function rememberSite(site){
  reference=site;
  siteMap=new Map(site.portraits.map(p=>[p.id,p]));
  return site;
}
function compareRegistry(){
  deltas=new Map(reference?edits.compare(reference,data).map(d=>[d.id,d]):[]);
}
const validate=raw=>fusion?fusion.validate(raw,R):R.validate(raw);
const shown=global.AtelierExemples;
let apercu,data,store,selected=null,draft=null,dirty=false,temporary=false,hud,count=-1,busy=false;
// Le brouillon global suit le registre. Seules les exceptions appartiennent aux fiches.
let opacityDraft;
const siteOpacity=()=>R.opacity(reference);
const localOpacity=()=>R.opacity(data,siteOpacity());
const currentOpacity=()=>opacityDraft??localOpacity();
const opacityChanged=()=>currentOpacity()!==localOpacity();
const hasOpacityEdit=()=>!!reference&&currentOpacity()!==siteOpacity();
const unsaved=()=>dirty||opacityChanged();
const visibleOpacity=()=>viewingSite?siteOpacity():currentOpacity();
const visiblePortrait=()=>viewingSite&&originalOf(draft)||draft;
function inheritOpacity(next){
  if(!reference)return next;
  const copy={...next};
  if(reference.opacity===undefined)delete copy.opacity;
  else copy.opacity=siteOpacity();
  return copy;
}
function versionWithOpacity(next){
  if(reference&&currentOpacity()===siteOpacity())return inheritOpacity(next);
  return opacityChanged()?{...next,opacity:currentOpacity()}:next;
}
function tracked(next,id){
  const marks=pub.track(origins,reference,data,next,id);
  return opacityChanged()?pub.track(marks,reference,data,next,'@opacity'):marks;
}
let confirmAction=null,exportData=null,newIdentity=false,request=null;
const failed=new Set(),missing=p=>!p.src||failed.has(p.src);
const narrow=global.matchMedia?.('(max-width:934px)');
const status=s=>$('status').textContent=s;
let warning='',linkWarning='';
function warn(s=''){
  warning=s;
  $('alert').hidden=!warning&&!linkWarning;
  $('alert').textContent=[warning,linkWarning].filter(Boolean).join(' ');
}
function lock(on){
  busy=on;
  $('workspace').toggleAttribute('inert',on);
  $('changeStorage').disabled=on;
  for(const id of ['importer','exporter','loadURL','publish','reloadSite'])$(id).disabled=on;
}
function ask(title,detail,go,action){
  $('saveLeave').hidden=true;$('proceed').classList.add('primary');
  $('question').textContent=title;$('description').textContent=detail;$('proceed').textContent=go;
  confirmAction=action;$('confirmation').showModal();
}
$('proceed').onclick=()=>{
  const action=confirmAction;confirmAction=null;$('confirmation').close();action?.();
};
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
const stateText=()=>temporary?'Copie temporaire · Pense à exporter le JSON.':'Registre local · '+data.portraits.length+' fiche'+(data.portraits.length===1?'':'s');
function changed(value=true){
  dirty=value&&edited();
  $('save').disabled=!unsaved();$('undo').disabled=!unsaved();
  status(unsaved()?'Brouillon · Enregistre tes réglages ici ou exporte le registre.':stateText());
  refreshControls();
}
function leave(action){
  if(!dirty)return action();
  ask('Garder les retouches ?','Les modifications de « '+draft.name+' » sont en attente. L’enregistrement reste dans ce navigateur.','Abandonner',action);
  $('proceed').classList.remove('primary');$('saveLeave').hidden=false;
  $('saveLeave').onclick=async()=>{
    confirmAction=null;$('confirmation').close();
    try{if(await commit(working(),draft.id))action()}catch(e){warn(e.message)}
  };
}
function withRecord(record){
  const next=data.portraits.slice(),i=next.findIndex(p=>p.id===record.id);
  if(i<0)next.push(record);else next[i]=record;
  return validate({...data,portraits:next});
}
const working=()=>versionWithOpacity(dirty&&draft?withRecord(draft):data);
async function commit(next,id,resetFilters=false,marks){
  lock(true);warn();
  origins=marks??(resetFilters?new Map():tracked(next,id));
  const follow=reference?R.opacity(next,siteOpacity())===siteOpacity():store.followOpacity&&!opacityChanged()&&!resetFilters;
  if(follow&&reference){
    next=inheritOpacity(next);
    origins.delete('@opacity');
  }
  try{
    await store.write(next,[...origins],follow);temporary=false;
  }catch(e){temporary=true;warn(e.message+' Ta copie reste ouverte ici.')}
  if(resetFilters||id&&!data.portraits.some(p=>p.id===id))clearFilters();
  data=next;opacityDraft=undefined;compareRegistry();select(id);lock(false);
  if(!temporary)status('Enregistré dans ce navigateur · '+stateText().split(' · ')[1]);
  return !temporary;
}
