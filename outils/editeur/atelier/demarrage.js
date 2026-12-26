async function start(){
  lock(true);
  if(!global.ApercuPortrait)throw Error('Aperçu de combat indisponible. Recharge la page.');
  apercu=global.ApercuPortrait.ouvrir(document);
  const pending=loadBook();
  for(const id of ['filter','category'])for(const [key,title] of Object.entries(R.categories)){
    const o=node('option');o.value=key;o.textContent=title;$(id).append(o);
  }
  if(narrow?.matches)$('library').open=false;
  narrow?.addEventListener?.('change',e=>$('library').open=!e.matches);
  store=await global.AtelierLocal.open();
  const saved=await store.read(validCopy);
  if(!store.selected)return chooseCopy(pending);
  return resume(saved,pending);
}
async function resume(saved,pending){
  showStorage();
  try{
    origins=pub.origins(store.origins);
    if(saved)data=await global.migrerWebp(fusion.validate(saved,R,pub.deletedLots(origins,saved)));
  }
  catch(e){warn('La copie locale est illisible. Le registre du site sera chargé.')}
  if(data){
    try{
      const online=rememberSite(await global.lireSite());
      if(fusion.pending(data,online)){
        const merged=fusion.combine(data,online,R);
        data=merged.data;
        if(merged.conflicts.length)warn('Les retouches sont conservées. Certaines fiches restent à ajouter. Vérifie les noms et alias de '+merged.conflicts.join(', ')+'.');
      }
    }catch{warn('La copie locale est intacte. Les nouveaux portraits n’ont pas pu être ajoutés.')}
  }
  if(!data){
    try{data=rememberSite(await global.lireSite())}
    catch(e){data={version:1,portraits:[]};warn('Registre du site indisponible. Réessaie avec « Recharger le site » ou importe une sauvegarde JSON.')}
  }
  $('reloadSite').onclick=()=>ask('Reprendre les portraits du site ?',
    'Le registre publié remplacera la copie locale et toutes les retouches en cours. Exporte une sauvegarde JSON si tu souhaites les conserver.',
    'Recharger',async()=>{
      lock(true);status('Lecture du registre publié…');
      try{const next=await global.lireSite();rememberSite(next);await commit(next,draft?.id,true)}
      catch(e){warn('Registre du site indisponible. Ta copie locale est conservée.');changed(dirty)}
      finally{lock(false)}
    });
  if(reference&&(store.followOpacity||data.opacity===undefined))data=inheritOpacity(data);
  if(reference&&localOpacity()===siteOpacity())origins.delete('@opacity');
  if(!store.available){temporary=true;warn('Stockage local bloqué. Exporte ta sauvegarde JSON avant de quitter.')}
  await pending;
  compareRegistry();
  let target,problem;
  try{
    const query=new URLSearchParams(global.location?.search||'');
    if(!global.LiensAtelier&&query.size)throw Error('Lecture du lien indisponible. Recharge la page.');
    target=global.LiensAtelier?.read(query);
    if(target?.portrait&&!data.portraits.some(p=>p.id===target.portrait))
      throw Error('Cette fiche est absente de ta copie locale. Vérifie le registre avant toute retouche.');
    if(target?.nouveau&&!reference)throw Error('Le registre du site doit être disponible pour préparer cette fiche.');
  }catch(error){problem=error.message}
  // Une création annulée et un lien invalide laissent la sélection vide.
  select(problem||target?.nouveau?null:target?.portrait);
  lock(false);
  if(problem){
    linkWarning=problem;
    warn(warning);
  }else if(target?.nouveau){
    // L’utilisateur confirme le formulaire avant toute création de brouillon.
    profile(true,{name:target.nom,category:target.nouveau,forumId:target.profil,race:target.famille});
  }
  global.addEventListener('beforeunload',event=>{
    if(changeConfirmed){changeConfirmed=false;return}
    if(unsaved()||temporary||publication.sending()){event.preventDefault();event.returnValue=true}
  });
}
const publication=global.DuralasEnvoi.install({
  capture(){
    const local=working(),id=draft?.id;
    return {reference,local,id,dirty,origins:unsaved()?tracked(local,id):origins};
  },
  async done(lot,id){
    global.DuralasHistorique.clear();
    rememberSite(lot.reference);
    return commit(lot.local,id,true,lot.origins);
  }
});
global.DuralasOutils.install({
  current:()=>draft,
  forumId:p=>p.forumId||sourceURL(p).match(/\/u([1-9]\d{0,8})rpgsheet$/)?.[1],
  crop:changes=>{placing=false;gesture=null;tune(changes)},
  sample:(target,p)=>renderCombat(target,p,currentOpacity()),
  image:p=>{clearSteps();viewingSite=false;placing=false;draft=p;paint();changed();warn()},
  inspect,localImage
});
global.AtelierPret=start().catch(e=>{
  status('Atelier indisponible');
  warn('Ouverture impossible. '+e.message);
});
