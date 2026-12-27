function clearFilters(){
  $('filter').value='';$('missing').checked=false;$('onlyChanges').checked=false;$('onlyCustom').checked=false;$('searchBox').value='';
}
function thumb(p){
  const holder=node('span');holder.className='portrait';holder.setAttribute('aria-hidden','true');
  const empty=()=>holder.textContent=Array.from(p.name)[0]||'—';
  if(!p.src){empty();return holder}
  const img=node('img');img.alt='';img.loading='lazy';img.onerror=empty;
  const scale=Math.max(125,p.zoom,115/p.ratio);
  const x=Math.max(5000/scale,Math.min(100-5000/scale,p.mirror?100-p.x:p.x));
  const y=Math.max(5000/(scale*p.ratio),Math.min(100-5000/(scale*p.ratio),p.y));
  img.style.width=scale+'%';
  img.style.transform='translate('+(-x)+'%,'+(-y)+'%) scaleX('+(p.mirror?-1:1)+')';
  if(p.paper)img.style.filter='invert(1) hue-rotate(180deg)';
  img.referrerPolicy='no-referrer';
  img.src=p.src;holder.append(img);return holder;
}
function markOpacity(button,p){
  let mark=button.querySelector('.opacityMark');
  if(p.portraitOpacity===undefined){mark?.remove();return}
  if(!mark){
    mark=node('span');mark.className='opacityMark';
    button.querySelector('small').append(mark);
  }
  mark.textContent=' · Opacité '+p.portraitOpacity+' %';
}
const custom=p=>p?.portraitOpacity!==undefined;
function listFilter(){
  const term=R.search($('searchBox').value),cat=$('filter').value;
  const local=$('onlyChanges').checked&&reference,exceptions=$('onlyCustom').checked,unavailable=$('missing').checked;
  return p=>(!cat||cat===p.category)&&(!unavailable||missing(p))&&(!local||hasChange(p.id))&&
    (!exceptions||custom(p))&&(!term||R.search([p.name,p.race,R.categories[p.category],...p.aliases].join(' ')).includes(term));
}
function renderList(){
  const target=$('list'),local=$('onlyChanges').checked&&reference,exceptions=$('onlyCustom').checked;
  const pool=(local||exceptions)&&dirty?(data.portraits.some(p=>p.id===draft.id)?data.portraits.map(p=>p.id===draft.id?draft:p):[...data.portraits,draft]):data.portraits;
  const list=pool.filter(listFilter());
  filtered=list.map(p=>p.id);
  browseState();
  $('tally').textContent=String(list.length)+(list.length===data.portraits.length?'':' / '+data.portraits.length);
  $('missingCount').textContent=data.portraits.filter(missing).length;
  target.replaceChildren();
  if(!list.length){const none=node('p');none.textContent=exceptions?'Aucune opacité personnalisée dans cette sélection.':local?'Aucune retouche dans cette sélection.':'Aucune fiche trouvée.';target.append(none)}
  for(const p of list){
    const button=node('button'),words=node('span'),name=node('b'),detail=node('small');
    button.className='entry';button.dataset.id=p.id;
    button.toggleAttribute('data-edited',hasChange(p.id));
    button.setAttribute('aria-current',String(p.id===draft?.id));
    name.textContent=p.name;detail.textContent=missing(p)?(p.src?'Image indisponible':'Sans image'):(p.race||R.categories[p.category]);
    words.append(name,detail);button.append(thumb(p),words);
    const active=p.id===draft?.id?draft:p;
    if(active.portraitOpacity!==undefined)markOpacity(button,active);
    button.onclick=()=>{
      if(draft?.id===p.id){if(narrow?.matches)$('library').open=false;return}
      leave(()=>{select(p.id);if(narrow?.matches)$('library').open=false});
    };
    target.append(button);
  }
  const current=target.querySelector('[aria-current=true]');
  if(current&&target.clientHeight&&target.scrollHeight>target.clientHeight){
    const item=current.getBoundingClientRect(),box=target.getBoundingClientRect();
    if(item.top<box.top||item.bottom>box.bottom)target.scrollTop+=item.top-box.top-(box.height-item.height)/2;
  }
}
function browseState(){
  const i=filtered.indexOf(draft?.id);
  $('previousCard').disabled=i<=0;
  $('nextCard').disabled=!filtered.length||i===filtered.length-1;
}
function browse(direction){
  const id=filtered[filtered.indexOf(draft?.id)+direction];
  if(id)leave(()=>select(id));
}
$('previousCard').onclick=()=>browse(-1);
$('nextCard').onclick=()=>browse(1);
function select(id){
  clearSteps();viewingSite=false;placing=false;dirty=false;
  // Seule l’ouverture sans cible autorise le choix de la première fiche.
  selected=(id===undefined?data.portraits[0]:data.portraits.find(p=>p.id===id))||null;
  draft=selected?{...selected}:null;
  paint();changed(false);if(draft)readSheet(false);
}
function paint(){
  if(draft&&linkWarning){linkWarning='';warn(warning)}
  renderList();
  $('editor').hidden=!draft;$('emptyRegistry').hidden=!!draft;
  if(!draft){
    const available=data.portraits.length>0,empty=$('emptyRegistry');
    empty.querySelector('h2').textContent=available?'Aucune fiche sélectionnée':'Le registre est vide';
    empty.querySelector('p').textContent=available?'Choisis un portrait dans la liste ou crée une fiche.':'Ajoute une fiche ou importe une sauvegarde JSON.';
    $('current').textContent='';$('preview').replaceChildren();$('source').removeAttribute('src');
    if(available)$('library').open=true;
    return;
  }
  $('current').textContent=draft.name;
  $('subtitle').textContent=[R.categories[draft.category],draft.race].filter(Boolean).join('  ·  ');
  const src=$('source'),withImage=!!draft.src;
  $('plane').hidden=!withImage;$('emptyImage').hidden=withImage;
  for(const k of ['sliders','reset','clearImage'])$(k).disabled=!withImage;
  $('dimensions').textContent='';
  src.onload=()=>{
    $('dimensions').textContent=src.naturalWidth+' × '+src.naturalHeight;
    if(failed.delete(draft?.src)){renderList();refreshControls()}
  };
  src.onerror=()=>{
    if(!draft?.src)return;
    $('plane').hidden=true;$('emptyImage').hidden=false;
    $('dimensions').textContent='Image indisponible';
    $('sliders').disabled=$('reset').disabled=true;
    failed.add(draft.src);placing=false;renderList();refreshControls();
  };
  src.referrerPolicy='no-referrer';
  if(withImage)src.src=draft.src;else src.removeAttribute('src');
  controls();preview();
}
function controls(){
  for(const k of coords){
    const r=$(k);r.value=String(draft[k]);
    r.style.setProperty('--level',100*(draft[k]-Number(r.min))/(Number(r.max)-Number(r.min))+'%');
    $(k+'Val').textContent=String(draft[k]).replace('.',',')+' %';
  }
  for(const k of flags)$(k).checked=draft[k];
  $('point').style.left=draft.x+'%';$('point').style.top=draft.y+'%';
}
function hasChange(id){
  if(!reference||!id)return false;
  if(draft?.id===id){
    const before=originalOf(draft);
    return !before||edits.changes(before,draft).length>0;
  }
  return deltas.has(id)&&deltas.get(id).kind!=='removed';
}
function opacitySlider(id,value,disabled){
  const input=$(id);
  input.value=String(value);
  input.setAttribute('aria-valuetext',value+' %');
  input.style.setProperty('--level',value+'%');
  input.disabled=disabled;
  $(id+'Val').textContent=value+' %';
}
function refreshOpacity(){
  const value=visibleOpacity(),site=siteOpacity(),portrait=visiblePortrait();
  const inherited=portrait.portraitOpacity===undefined;
  opacitySlider('opacity',value,viewingSite);
  $('opacityReset').disabled=viewingSite||value===R.opacity();
  $('opacitySite').hidden=!reference||site===R.opacity();
  $('opacitySite').disabled=viewingSite||value===site;
  $('opacitySite').textContent='Site · '+site+' %';
  $('opacitySite').setAttribute('aria-label','Reprendre l’opacité du site à '+site+' %');
  $('opacityScope').textContent='Par défaut'+(viewingSite?' · Site':
    opacityChanged()?' · Brouillon':hasOpacityEdit()?' · Local':'');
  $('opacity').closest('.opacityBar').toggleAttribute('data-edited',!viewingSite&&(opacityChanged()||hasOpacityEdit()));
  $('useGlobalOpacity').checked=inherited;
  $('useGlobalOpacity').disabled=viewingSite||(inherited&&missing(portrait));
  $('opacityChoice').toggleAttribute('data-custom',!inherited);
  $('portraitControl').hidden=inherited;
  opacitySlider('portraitOpacity',portrait.portraitOpacity??value,viewingSite||inherited||missing(portrait));
  $('opacityMode').textContent=missing(portrait)?'Sans image':inherited?portrait.name+' · '+value+' %':'Personnalisée';
}
function refreshControls(){
  const before=originalOf(draft),different=hasChange(draft?.id);
  const count=[...deltas.values()].filter(d=>d.kind!=='removed'&&d.id!==draft?.id).length+Number(different);
  $('changesCount').textContent=reference?String(count):'—';
  $('customCount').textContent=String(data.portraits.filter(p=>p.id!==draft?.id&&custom(p)).length+Number(custom(draft)));
  $('onlyChanges').disabled=!reference;
  if(!draft)return;
  $('loadAvatar').hidden=draft.category!=='joueur';
  $('loadAvatar').disabled=viewingSite;
  $('history').disabled=viewingSite||missing(draft);
  refreshOpacity();
  const row=$('list').querySelector('[aria-current=true]');
  if(($('onlyChanges').checked||$('onlyCustom').checked)&&!!row!==listFilter()(draft))renderList();
  else if(row){row.toggleAttribute('data-edited',different);markOpacity(row,draft)}
  const badge=$('versionState');
  badge.textContent=dirty?'Brouillon':temporary?'Temporaire':!reference?'Site indisponible':different?'Copie locale':'Identique au site';
  badge.dataset.mode=dirty?'draft':different?'local':'same';
  $('backStep').disabled=!steps.canUndo||viewingSite;
  $('forwardStep').disabled=!steps.canRedo||viewingSite;
  $('compareView').disabled=!before||(!different&&!hasOpacityEdit());
  $('compareView').setAttribute('aria-pressed',String(viewingSite));
  $('compareLabel').textContent=viewingSite?'Voir ma version':'Voir l’original';
  $('place').hidden=missing(draft)||viewingSite;
  $('place').setAttribute('aria-pressed',String(placing));
  $('restoreOne').hidden=!before||!different;
  $('scene').classList.toggle('placing',placing);
  $('scene').classList.toggle('comparing',viewingSite);
  $('scene').tabIndex=placing?0:-1;
  $('scene').setAttribute('aria-label',placing?'Déplace le portrait avec les flèches. Échap pour terminer.':'Aperçu du portrait');
  $('sliders').disabled=$('reset').disabled=missing(draft)||viewingSite;
  $('plane').classList.toggle('readOnly',viewingSite);
  $('cropHint').textContent=viewingSite?'Les réglages de ta version sont en pause.':!draft.src?'Ajoute une image pour commencer.':'Place la cible sur le détail à garder visible.';
  $('previewState').textContent=viewingSite?'Portrait du site · '+before.name:
    placing?'Fais glisser l’image dans le cadre ou utilise les flèches.':
    !reference?'Comparaison indisponible. Tes retouches restent ici.':
    !before?'Nouvelle fiche locale':different||hasOpacityEdit()?'Ma version · '+[...edits.changes(before,draft),...(hasOpacityEdit()?['Opacité globale']:[])].join(', '):
    'Cadrage du site';
}
$('compareView').onclick=()=>{
  if(!originalOf(draft)||(!hasChange(draft.id)&&!hasOpacityEdit()))return;
  viewingSite=!viewingSite;placing=false;
  preview();refreshControls();
};
$('restoreOne').onclick=()=>{
  const before=originalOf(draft);
  if(!before)return;
  ask('Reprendre cette fiche ?','Le portrait, le cadrage et l’identité de « '+before.name+' » remplaceront le brouillon. Tu pourras vérifier le résultat avant de l’enregistrer.','Reprendre',()=>{
    try{
      draft=withRecord(before).portraits.find(p=>p.id===before.id);
      clearSteps();viewingSite=false;placing=false;
      paint();changed();warn();readSheet(false);
    }catch(e){warn(e.message)}
  });
};
