/* Étape de relecture et autorisation. Le jeton ne fait jamais partie d'une fiche. */
(function(global){
'use strict';
const $=id=>document.getElementById(id);
const app='https://delta-delete.github.io/duralascombat/editeur/';
const repo='https://github.com/Delta-Delete/duralascombat/commit/';
function permitted(){
  const url=global.location;
  return global.isSecureContext===true&&global.top===global.self&&global.self===global&&
    url?.origin==='https://delta-delete.github.io'&&[app,app+'index.html'].includes(url.origin+url.pathname);
}
const plural=(n,one,many=one+'s')=>n+' '+(n>1?many:one);
const hasOpacity=rows=>rows.some(d=>d.kind==='opacity');
function outcome(lot){
  if(!lot)return 'Branches synchronisées';
  const {rows}=lot;
  if(!hasOpacity(rows))return plural(rows.length,'fiche publiée','fiches publiées')+' sur GitHub';
  if(rows.length===1)return 'Opacité globale publiée sur GitHub';
  return plural(rows.length,'modification publiée','modifications publiées')+' sur GitHub';
}
const write=(id,value)=>{$(id).textContent=value};
const show=(id,on)=>{$(id).hidden=!on};
const field=(parent,tag,text)=>{
  const e=document.createElement(tag);e.textContent=text;parent.append(e);return e;
};
const human=p=>'Zoom '+p.zoom+' % · X '+p.x+' % · Y '+p.y+' %';
const portraitOpacity=p=>p.portraitOpacity===undefined?'réglage global':p.portraitOpacity+' %';
const feature=p=>[p.mirror?'miroir':'',p.paper?'fond inversé':'',p.overflow?'débordement':''].filter(Boolean).join(', ')||'aucune option';
function describe(d){
  const a=d.before,b=d.after;
  if(d.kind==='opacity')return [a+' % → '+b+' % · Tous les portraits sans opacité personnalisée'];
  if(d.kind==='removed')return ['Retirer la fiche du registre public. Le fichier image restera dans le dépôt.'];
  const list=[];
  if(!a)list.push('Nouvelle fiche · '+global.Registre.categories[b.category]);
  if(!a||d.fields.includes('Identité')){
    if(a&&a.name!==b.name)list.push('Ancien nom · '+a.name);
    list.push([global.Registre.categories[b.category],b.race,b.forumId?'Profil n° '+b.forumId:''].filter(Boolean).join(' · '));
  }
  if((!a&&b.aliases.length)||d.fields.includes('Alias'))list.push('Alias · '+(b.aliases.join(', ')||'aucun'));
  if(!a||d.fields.includes('Cadrage'))list.push((a?human(a)+' → ':'')+human(b));
  if(!a||d.fields.includes('Opacité'))list.push('Opacité · '+(a?portraitOpacity(a)+' → ':'')+portraitOpacity(b));
  if(!a||d.fields.some(k=>['Miroir','Fond','Débordement'].includes(k)))list.push((a?feature(a)+' → ':'')+feature(b));
  if(d.upload)list.push('Nouveau fichier public · '+Math.ceil(b.src.length*.75/1024)+' Ko environ');
  else if(d.external)list.push('Lien public · '+b.src);
  else if(!a||d.fields.includes('Image'))list.push(b.src?'Nouvelle image':'Sans image');
  return list;
}
function install(api){
  const pub=global.DuralasPublication,vault=global.DuralasCoffre,dialog=$('publishDialog');
  let task=null,rows=[],selection=new Set(),busy=false,writing=false,unlock=false;
  let client=null,snapshot=null,lot=null,interrupted=null;
  const status=text=>write('pubStatus',text);
  const error=text=>write('pubError',text);
  function clean(){
    for(const id of ['githubKey','keyPass','keyPassRepeat'])$(id).value='';
  }
  function block(on){
    busy=on;
    for(const id of ['githubAccess','closePublication','verifyGit','sendGit','selectDefaults','changeSelection'])$(id).disabled=on;
    $('pubRows').toggleAttribute('inert',on);
  }
  function access(stored){
    clean();unlock=stored&&vault.exists()&&vault.available();
    $('keepKey').checked=false;
    const can=vault.available();
    $('keepKey').disabled=!can;
    show('unlockKey',unlock);show('newPass',false);show('newKey',!unlock);
    show('switchKey',can&&vault.exists());show('forgetBar',vault.exists());
    write('switchKey',unlock?'Autre jeton':'Utiliser le coffre');
    write('keyPassLabel',unlock?'Mot de passe du coffre local':'Choisis un mot de passe pour ce coffre');
    write('keyHint',unlock?'Le jeton sera déverrouillé pour cette publication.':
      !can?'Coffre indisponible. Le jeton sera oublié à la fermeture de cette fenêtre.':
      'Par défaut, le jeton est oublié à la fermeture de cette fenêtre.');
  }
  $('switchKey').onclick=()=>{error('');access(!unlock)};
  $('keepKey').onchange=()=>{
    const keep=$('keepKey').checked;
    $('keyPass').value=$('keyPassRepeat').value='';
    show('unlockKey',keep);show('newPass',keep);
    write('keyHint',keep?(vault.exists()?'La vérification remplacera le jeton mémorisé sur cet appareil.':'Le jeton sera mémorisé après vérification sur GitHub.'):'Le jeton est oublié à la fermeture de cette fenêtre.');
  };
  $('forgetKey').onclick=()=>{
    try{vault.forget();access(false);error('');status('Copie locale supprimée. Le jeton reste valide sur GitHub.')}
    catch(e){error(e.message)}
  };
  function summary(){
    const n=selection.size;
    write('publishSummary',!rows.length?'Aucune différence avec le site':n+' sur '+plural(rows.length,hasOpacity(rows)?'modification':'fiche')+' à publier');
    const chosen=rows.filter(d=>selection.has(d.id));
    const uploads=chosen.filter(d=>d.upload).length,removed=chosen.filter(d=>d.kind==='removed').length;
    const parts=[];
    if(removed)parts.push(plural(removed,'suppression'));
    if(uploads)parts.push(plural(uploads,'image à envoyer','images à envoyer'));
    if(n&&!uploads)parts.push('Aucune image à renvoyer');
    write('pubHelp',!rows.length?'Tu peux vérifier ton accès ou terminer une publication interrompue.':
      (parts.length?parts.join(' · ')+'. ':'')+'Seule ta sélection sera publique. Les autres modifications restent locales.');
    show('selectDefaults',!!rows.length);
  }
  function render(locked=false){
    const target=$('pubRows');
    target.replaceChildren();
    for(const d of rows){
      if(locked&&!selection.has(d.id))continue;
      const li=document.createElement('li'),label=document.createElement('label');
      const box=document.createElement('input'),body=document.createElement('span');
      box.type='checkbox';box.checked=selection.has(d.id);box.disabled=locked;
      box.setAttribute('aria-label','Publier '+d.name);
      box.onchange=()=>{if(box.checked)selection.add(d.id);else selection.delete(d.id);summary()};
      label.append(box,body);li.append(label);target.append(li);
      field(body,'strong',d.name+(task.dirty&&d.id===task.id?' · Brouillon':''));
      for(const line of describe(d))field(body,'small',line);
      if(d.conflict)field(body,'em','Le site a changé depuis ta première retouche. Cocher cette ligne remplace la version en ligne.');
      else if(!d.known)field(body,'em','Version de départ inconnue. Vérifie cette ligne avant de la cocher.');
      if(d.kind==='removed')li.className='delete';
    }
    show('pubRows',!!target.childElementCount);
    summary();show('selectDefaults',!locked&&!!rows.length);
  }
  function defaults(){
    selection=new Set(rows.filter(d=>d.recommended).map(d=>d.id));render();
  }
  $('selectDefaults').onclick=defaults;
  function reset(){
    client=null;snapshot=null;lot=null;
    show('pubSuccess',false);show('pubReview',false);show('pubChanges',true);
    show('githubAccess',true);show('sendGit',false);show('verifyGit',true);
    error('');status('');access(true);render();
  }
  $('changeSelection').onclick=reset;
  $('publish').onclick=()=>{
    if(busy||dialog.open)return;
    const enabled=permitted();
    show('lockedFrame',!enabled);show('publishBody',enabled);
    show('verifyGit',enabled);show('sendGit',false);
    error('');status('');
    if(enabled){
      try{
        task=api.capture();
        rows=pub.review(task.reference,task.local,task.origins);
        reset();defaults();
      }catch(e){show('publishBody',false);show('verifyGit',false);error(e.message)}
    }
    dialog.showModal();
  };
  dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
  $('closePublication').onclick=()=>{if(!busy)dialog.close()};
  function close(){
    clean();client=null;task=null;snapshot=null;lot=null;interrupted=null;rows=[];selection.clear();
    $('pubRows').replaceChildren();$('keepKey').checked=false;
  }
  dialog.addEventListener('close',close);
  global.addEventListener('pagehide',()=>{if(dialog.open&&!busy)dialog.close();clean()});
  $('verifyGit').onclick=async()=>{
    if(busy||!dialog.open||!permitted()||!task||$('verifyGit').hidden)return;
    error('');status('');block(true);
    let key=$('githubKey').value.trim(),password=$('keyPass').value,repeat=$('keyPassRepeat').value;
    const keep=!unlock&&$('keepKey').checked;
    clean();
    try{
      if(keep&&(Array.from(password.trim()).length<12||password!==repeat))throw Error('Saisis deux fois le même mot de passe de 12 caractères minimum.');
      if(unlock)key=await vault.unlock(password);
      client=global.DuralasGit.connect(key);
      status('Lecture de main et gh-pages…');
      snapshot=await client.read();
      if(snapshot.pending){
        pub.checkedPublic(snapshot.registry);
        lot=null;
      }else{
        pub.verify(task.reference,snapshot);
        if(selection.size)lot=pub.build(task.reference,task.local,task.origins,snapshot,selection);
      }
      if(keep)await vault.save(key,password);
      const note=keep?'Jeton chiffré sur cet appareil. ':'';
      if(!selection.size&&!snapshot.pending){
        client=null;snapshot=null;access(true);
        status(note+'Lecture GitHub réussie. Aucune modification sélectionnée, aucune écriture.');return;
      }
      const pending=snapshot.pending;
      show('pubChanges',!pending);show('githubAccess',false);show('verifyGit',false);
      show('pubReview',true);show('reviewCommit',pending);show('sendGit',true);
      if(pending){
        write('reviewTitle','Publication à terminer');
        write('reviewText','Un lot de portraits est déjà enregistré sur main. Vérifie ce commit avant de l’activer sur gh-pages. Tes autres retouches resteront ici.');
        $('reviewCommit').href=repo+snapshot.head;
        write('sendGit','Terminer sur gh-pages');
      }else{
        render(true);
        write('reviewTitle','Confirmer la publication publique');
        write('reviewText','Un seul commit mettra à jour main et gh-pages. Le mode « '+snapshot.config.mode+' » et ses sujets resteront inchangés. Ta copie locale sera enregistrée, y compris les modifications décochées.');
        const opacity=hasOpacity(lot.rows);
        write('sendGit',opacity&&selection.size===1?'Publier l’opacité':'Publier '+plural(selection.size,opacity?'modification':'fiche'));
      }
      status(note+'Dépôt vérifié en lecture · '+snapshot.head.slice(0,8));
    }catch(e){client=null;snapshot=null;lot=null;status('');error(e.message)}
    finally{key=password=repeat='';block(false)}
  };
  $('sendGit').onclick=async()=>{
    if(busy||!permitted()||!dialog.open||!client||!snapshot||$('sendGit').hidden)return;
    block(true);writing=true;error('');
    try{
      let result;
      if(snapshot.pending){
        status('Vérification de la reprise…');
        result=await client.finish(snapshot);
        const same=interrupted&&JSON.stringify(snapshot.registry)===JSON.stringify(interrupted.lot.registry)&&
          snapshot.config.revision===interrupted.lot.config.revision&&interrupted.local===task.local;
        lot=same?interrupted.lot:null;
      }else{
        if(!lot)throw Error('Vérifie de nouveau le lot avant de publier.');
        interrupted={lot,local:task.local};
        result=await client.publish(snapshot,lot.files,lot.message,status);
      }
      client=null;interrupted=null;
      let saved=false;
      if(lot){try{saved=await api.done(lot,task.id)}catch{}}
      show('pubChanges',false);show('pubReview',false);show('sendGit',false);show('pubSuccess',true);
      $('pubCommit').href=repo+result.sha;
      write('pubOutcome',outcome(lot));
      write('pubDetail','La mise à jour de GitHub Pages peut prendre quelques minutes. '+(!lot?
        'Rouvre l’atelier après le déploiement pour comparer tes retouches.':saved?'Ta copie locale est enregistrée.':
        'La copie locale n’a pas pu être enregistrée. Exporte le JSON avant de quitter.'));
      status('Commit '+result.sha.slice(0,8)+' · main et gh-pages');
      snapshot=null;lot=null;
    }catch(e){reset();error(e.message)}
    finally{writing=false;block(false)}
  };
  return {sending:()=>writing};
}
global.DuralasEnvoi=Object.freeze({install});
})(window);
