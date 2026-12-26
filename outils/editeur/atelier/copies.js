// Ne comparer ni les numéros de révision ni les dates de deux stockages
// indépendants. L'utilisateur garde la main sur le registre à poursuivre.
function validCopy(record){
  return fusion.validate(record.data,R,pub.deletedLots(pub.origins(record.bases),record.data));
}
let changeConfirmed=false;
function switchCopy(){
  if(publication.sending())return warn('Attends la fin de la publication avant de changer de copie.');
  try{
    store.reconsider();
    changeConfirmed=true;
    global.location.reload();
  }catch{
    changeConfirmed=false;
    warn('Impossible de modifier le choix de stockage.');
  }
}
function showStorage(){
  const names={primary:'Copie principale · IndexedDB',backup:'Copie de secours · localStorage',temporary:'Mémoire temporaire · Exporte en JSON'};
  $('storageName').textContent=names[store.selected];
  const notice=$('storageNotice');
  const explain=text=>{const p=node('p');p.textContent=text;notice.append(p)};
  if(store.notice)explain(store.notice);
  for(const [name,raw] of Object.entries(store.damaged)){
    const label=name==='primary'?'principale':'de secours';
    explain('La copie '+label+' est illisible. Son contenu reste intact dans le navigateur.');
    const button=node('button');
    button.textContent='Exporter la copie '+label+' brute';
    button.id=name+'Recover';
    button.onclick=()=>download(new Blob([raw],{type:'application/json'}),'Duralas-Recuperation-'+name+'.json');
    notice.append(button);
  }
  notice.hidden=!notice.childElementCount;
  $('changeStorage').hidden=!store.alternative;
  $('changeStorage').onclick=()=>{
    if(!unsaved()&&!temporary)return switchCopy();
    ask('Abandonner les retouches non enregistrées ?',
      'Le changement de copie fermera ce brouillon. Pour le garder, annule et utilise Exporter → Sauvegarde JSON. Si tu as déjà exporté, vérifie le fichier avant de continuer.',
      'Abandonner et comparer',switchCopy);
    $('proceed').classList.remove('primary');
  };
}
function chooseCopy(pending){
  const copies=store.choices;
  $('storageChoice').hidden=false;
  $('workspace').hidden=true;
  $('copiesTitle').focus();
  status('Choisis la copie à ouvrir.');
  // Comparer la même fiche des deux côtés, en priorité celle du lien direct.
  const primary=validCopy(copies.primary),backup=validCopy(copies.backup);
  const differences=edits.compare(primary,backup);
  const requested=new URLSearchParams(global.location.search).get('portrait');
  const sample=differences.find(row=>row.id===requested)||differences[0];
  const describe=(name,record)=>{
    const text=[];
    if(Number.isFinite(record.savedAt))text.push('Enregistrement du '+new Date(record.savedAt).toLocaleString('fr-FR'));
    const data=name==='primary'?primary:backup;
    text.push(data.portraits.length+' fiches · Opacité '+R.opacity(data)+' %');
    if(sample){
      const p=data.portraits.find(p=>p.id===sample.id);
      if(differences.length>1)text.push(differences.length+' fiches différentes');
      if(!p)text.push(sample.name+' · Fiche absente');
      else{
        text.push(p.name+' · X '+p.x+' · Y '+p.y+' · Zoom '+p.zoom+' %');
        const details={
          Miroir:p.mirror?'oui':'non',Fond:p.paper?'inversé':'normal',Débordement:p.overflow?'oui':'non',
          Opacité:p.portraitOpacity===undefined?'globale':p.portraitOpacity+' %',
          Alias:p.aliases.join(', ')||'aucun',Identité:[p.category,p.race,p.forumId].filter(Boolean).join(' · ')
        };
        for(const field of sample.fields){
          if(field==='Image')text.push('Illustration différente');
          else if(details[field])text.push(field+' · '+details[field]);
        }
      }
    }
    $(name+'Info').textContent=text.join('\n');
  };
  for(const name of ['primary','backup']){
    const record=copies[name];
    describe(name,record);
    $(name+'Export').onclick=()=>{
      const file=name==='primary'?'Principale':'Secours';
      download(new Blob([JSON.stringify(record.data)],{type:'application/json'}),'Duralas-Portraits-'+file+'.json');
    };
    $(name+'Use').onclick=async()=>{
      if($('storageChoice').inert)return;
      $('storageChoice').inert=true;
      try{
        const saved=await store.choose(name);
        $('storageChoice').hidden=true;
        $('workspace').hidden=false;
        $('primaryExport').onclick=$('backupExport').onclick=null;
        $('primaryUse').onclick=$('backupUse').onclick=null;
        global.AtelierPret=resume(saved,pending);
        await global.AtelierPret;
      }catch(e){
        $('storageChoice').inert=false;
        $('choiceError').textContent=e.message;
        warn(e.message);
      }
    };
  }
}
