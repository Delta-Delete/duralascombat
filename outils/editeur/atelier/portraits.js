function profileHelp(){
  const kind=$('category').value;
  $('playerField').hidden=kind!=='joueur';
  $('sourceHint').textContent=kind==='bestiaire'?'L’aperçu cherche le nom et ses alias dans le bestiaire public.':
    kind==='joueur'?'L’aperçu peut lire la fiche publique du joueur. Son numéro est inclus dans le registre exporté.':
    'L’aperçu utilise le relevé disponible. Tu peux aussi coller une fiche pour essayer les valeurs d’un combat.';
}
$('category').onchange=profileHelp;
function profile(create,request){
  newIdentity=create;
  const previous=create?request:draft;
  $('identityHeader').textContent=create?'Nouvelle fiche':'Identité du combattant';
  $('name').value=previous?.name||'';
  $('category').value=previous?.category||$('filter').value||'joueur';
  $('race').value=previous?.race||'';
  $('playerId').value=previous?.forumId||'';
  $('playerId').placeholder=!create&&previous&&sheetFor(previous)?.url?.includes('rpgsheet')?sheetFor(previous).url:'Ex. 909 ou https://www.lemondededuralas.org/u909';
  profileHelp();
  $('aliases').value=previous?.aliases?.join('\n')||'';
  $('identityError').textContent='';$('remove').hidden=create||!data.portraits.some(p=>p.id===draft?.id);
  $('identityDialog').showModal();$('name').focus();
}
function newProfile(){
  return {id:'p-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10),
    src:'',ratio:1,x:50,y:50,zoom:100,mirror:false,paper:false,overflow:false};
}
$('identityForm').onsubmit=e=>{
  e.preventDefault();
  try{
    const p={...(newIdentity?newProfile():draft),name:$('name').value,race:$('race').value,
      category:$('category').value,forumId:$('playerId').value.trim(),aliases:$('aliases').value.split(/\r?\n/).map(R.clean).filter(Boolean)};
    draft=withRecord(p).portraits.find(r=>r.id===p.id);
    if(newIdentity)clearSteps();
    viewingSite=false;placing=false;
    $('identityDialog').close();if(narrow?.matches)$('library').open=false;
    paint();changed();warn();readSheet(false);
  }catch(e){$('identityError').textContent=e.message}
};
$('remove').onclick=()=>{
  const old=draft.id;
  ask('Supprimer cette fiche ?','Le portrait et les alias de « '+draft.name+' » seront retirés du registre local.','Supprimer',()=>{
    let next;
    try{next=versionWithOpacity(fusion.remove(data,old,R))}
    catch(error){$('identityError').textContent=error.message;return}
    $('identityDialog').close();
    commit(next,undefined,false,tracked(next,old));
  });
};
$('add').onclick=$('first').onclick=()=>leave(()=>profile(true));
$('rename').onclick=()=>profile(false);
$('save').onclick=()=>{
  try{return commit(working(),draft.id)}catch(e){warn(e.message)}
};
$('undo').onclick=()=>{opacityDraft=undefined;warn();select(selected?.id??null)};
$('filter').onchange=$('missing').onchange=$('onlyChanges').onchange=$('onlyCustom').onchange=$('searchBox').oninput=renderList;
function localImage(file){
  return new Promise((resolve,reject)=>{
    if(!file||file.size>R.maxBytes||!/^image\/(?:png|jpeg|webp)$/.test(file.type))
      return reject(Error('Choisis une image PNG, JPEG ou WebP de 8 Mo maximum.'));
    const reader=new FileReader();
    reader.onerror=()=>reject(Error('Impossible de lire ce fichier.'));
    reader.onload=()=>resolve(reader.result);
    reader.readAsDataURL(file);
  });
}
function inspect(src,signal){
  return new Promise((resolve,reject)=>{
    const img=new Image();
    const timeout=setTimeout(()=>{img.src='';reject(Error('L’image met trop de temps à charger.'))},18000);
    signal?.addEventListener('abort',()=>{
      clearTimeout(timeout);img.onload=img.onerror=null;img.removeAttribute('src');reject(Error('Chargement annulé.'));
    },{once:true});
    img.referrerPolicy='no-referrer';
    img.onload=()=>{
      clearTimeout(timeout);
      const ratio=img.naturalHeight/img.naturalWidth;
      if(!Number.isFinite(ratio)||ratio<.01||ratio>100)return reject(Error('Proportions incompatibles avec le HUD.'));
      resolve(ratio);
    };
    img.onerror=()=>{clearTimeout(timeout);reject(Error('Image illisible ou inaccessible. Vérifie le fichier ou le lien.'))};
    img.src=src;
  });
}
function assignImage(src,ratio){
  clearSteps();viewingSite=false;placing=false;
  Object.assign(draft,{src,ratio,x:50,y:50,zoom:100,mirror:false,paper:false,overflow:false});
  paint();changed();warn();
}
async function applyImage(file){
  if(busy)return;
  const token=new AbortController();request=token;
  lock(true);status('Vérification de l’image…');warn();
  const remote=!file;
  try{
    const src=file?R.source(await localImage(file)):R.url($('url').value.trim());
    const ratio=await inspect(src,token.signal);
    if(token.signal.aborted)return;
    request=null;
    if(remote)$('linkDialog').close();
    assignImage(src,ratio);
  }catch(e){
    changed(dirty);
    if(!token.signal.aborted){
      if(remote)$('linkError').textContent=e.message;else warn(e.message);
    }
  }finally{request=null;lock(false)}
}
$('loadFile').onclick=$('emptyImage').onclick=()=>$('pickImage').click();
$('pickImage').onchange=()=>{
  const file=$('pickImage').files[0];$('pickImage').value='';if(file)applyImage(file);
};
$('loadLink').onclick=()=>{
  $('linkError').textContent='';$('url').value=draft.src.startsWith('https:')?draft.src:'';
  $('linkDialog').showModal();
};
$('linkForm').onsubmit=e=>{e.preventDefault();applyImage(null)};
$('linkDialog').addEventListener('close',()=>request?.abort());
$('clearImage').onclick=()=>assignImage('',1);
const drop=$('drop');
drop.ondragover=e=>{e.preventDefault();drop.classList.add('drag')};
drop.ondragleave=()=>drop.classList.remove('drag');
drop.ondrop=e=>{e.preventDefault();drop.classList.remove('drag');const f=e.dataTransfer.files[0];if(f)applyImage(f)};
