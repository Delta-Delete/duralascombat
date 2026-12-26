function download(blob,name){
  const a=node('a'),address=URL.createObjectURL(blob);
  a.href=address;a.download=name;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(address),30000);
}
$('exporter').onclick=()=>{
  try{
    exportData=working();
    const n=exportData.portraits.length,local=exportData.portraits.filter(p=>p.src.startsWith('data:')).length;
    $('exportSummary').textContent=n+' fiche'+(n===1?'':'s')+' · '+local+' image'+(local===1?' intégrée':'s intégrées')+
      ' · Opacité globale '+currentOpacity()+' %'+(unsaved()?' · Retouches non enregistrées incluses.':'');
    const list=$('reviewList'),heading=$('reviewHeading');
    list.replaceChildren();
    const rows=reference?edits.compare(reference,exportData):[];
    heading.textContent=!reference?'Comparaison avec le site indisponible':hasOpacityEdit()?'Modifications par rapport au site':
      !rows.length?'Aucun écart avec le site':rows.length+' fiche'+(rows.length===1?' différente':'s différentes')+' du site';
    list.hidden=!rows.length&&!hasOpacityEdit();
    if(hasOpacityEdit()){
      const li=node('li'),name=node('strong'),detail=node('span');
      name.textContent='Opacité globale';
      detail.textContent=siteOpacity()+' % → '+currentOpacity()+' % · Hors réglages individuels';
      li.append(name,detail);list.append(li);
    }
    for(const entry of rows){
      const li=node('li'),name=node('strong'),detail=node('span');
      name.textContent=entry.name;
      const note=entry.kind==='added'?'Ajout':entry.kind==='removed'?'Suppression':entry.fields.map(label=>{
        if(label!=='Opacité')return label;
        const value=exportData.portraits.find(p=>p.id===entry.id)?.portraitOpacity;
        return value===undefined?'Retour à l’opacité globale':'Opacité '+value+' %';
      }).join(', ');
      detail.textContent=note+(dirty&&entry.id===draft?.id?' · Brouillon':'');
      li.dataset.kind=entry.kind;
      li.append(name,detail);list.append(li);
    }
    $('exportDialog').showModal();
  }catch(e){warn(e.message)}
};
function send(zip){
  try{
    const blob=zip?global.DuralasPack.zip(exportData):new Blob([JSON.stringify(exportData)],{type:'application/json'});
    download(blob,zip?'Duralas-Portraits-Site.zip':'Duralas-Portraits.json');
  }catch(e){warn(e.message)}
  $('exportDialog').close();exportData=null;
}
$('backup').onclick=()=>send(false);$('bundle').onclick=()=>send(true);
$('importer').onclick=()=>$('pickBackup').click();
$('pickBackup').onchange=async()=>{
  const file=$('pickBackup').files[0];$('pickBackup').value='';if(!file)return;
  lock(true);warn();status('Contrôle de la sauvegarde…');
  try{
    if(file.size>R.maxBackup)throw Error('Sauvegarde trop volumineuse. Maximum 96 Mo.');
    let next=validate(JSON.parse(await file.text()));
    if(global.migrerWebp)next=await global.migrerWebp(next);
    let message='';
    if(fusion?.pendingPlayers(next)){
      try{
        const merged=fusion.combine(next,await global.lireSite(true),R,true);
        next=merged.data;
        if(merged.added)message+=' Le site complète cette sauvegarde avec '+merged.added+' nouvelle'+(merged.added===1?' fiche.':'s fiches.');
        if(merged.tagged)message+=' Les profils et alias reconnus sont complétés sans remplacer tes réglages.';
        if(merged.conflicts.length)message+=' Les fiches locales sont prioritaires. Vérifie les noms et alias de '+merged.conflicts.join(', ')+'.';
      }catch{message=' Les ajouts du site seront à vérifier à la prochaine ouverture.'}
    }
    for(const p of next.portraits)if(p.src.startsWith('data:'))await inspect(p.src);
    const n=next.portraits.length,links=next.portraits.filter(p=>p.src.startsWith('https:')).length;
    ask('Remplacer le registre local ?',n+' fiche'+(n===1?' sera chargée':'s seront chargées')+
      ' à la place du registre actuel. Les retouches en cours seront perdues.'+
      message+(links?' Les images distantes seront chargées depuis les sites d’origine.':''),'Importer',()=>commit(next,undefined,true));
  }catch(e){warn(e instanceof SyntaxError?'JSON illisible. Choisis la sauvegarde de l’atelier.':e.message)}
  finally{lock(false);changed(dirty)}
};
