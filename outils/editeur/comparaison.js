/* Comparaisons à la demande. Seuls les boutons de validation modifient le brouillon. */
(function(global){
'use strict';
const $=id=>document.getElementById(id);
const fields=['x','y','zoom','mirror','paper','overflow'];
const signature=p=>JSON.stringify(fields.map(key=>p[key]));
const format=new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeStyle:'short'});
const commitURL='https://github.com/Delta-Delete/duralascombat/commit/';
function install({current,forumId,sample,crop,image,inspect,localImage}){
  const H=global.DuralasHistorique,R=global.Registre;
  const history=$('historyDialog'),select=$('historySelect'),more=$('historyMore');
  const bundled=new Set((global.HUDCadrages||[]).map(v=>v.sha));
  let session;
  const valid=s=>s===session&&history.open&&s.p===current()&&!s.controller.signal.aborted;
  function compare(old=true){
    if(!valid(session))return;
    const s=session,choice=s.options.get(select.value);
    s.old=old;
    $('historyPanel').hidden=!choice;
    $('restoreCrop').disabled=!choice||!old;
    if(!choice)return;
    $('showCurrent').setAttribute('aria-pressed',String(!old));
    $('showHistory').setAttribute('aria-pressed',String(old));
    const p=old?{...s.p,...choice.frame}:s.p;
    sample($('historyPreview'),p);
    $('historyDetail').textContent=['Zoom '+p.zoom+' %','Horizontal '+p.x+' %','Vertical '+p.y+' %',
      p.mirror&&'Miroir',p.paper&&'Fond inversé',p.overflow&&'Débordement'].filter(Boolean).join(' · ');
    $('historyCommit').href=commitURL+choice.version.sha;
  }
  function choices(s,note){
    const was=select.value,seen=new Set([signature(s.p)]);
    s.options.clear();select.replaceChildren();
    for(const entry of [...s.live,...s.cached]){
      const {version,frame}=entry,key=signature(frame);
      if(seen.has(key))continue;
      seen.add(key);s.options.set(version.sha,entry);
      const option=document.createElement('option');
      option.value=version.sha;
      option.textContent=format.format(new Date(version.date))+' · Zoom '+frame.zoom+' % · '+version.sha.slice(0,7);
      select.append(option);
    }
    const size=s.options.size,retain=s.interacted&&s.options.has(was);
    if(size)select.value=retain?was:s.options.keys().next().value;
    select.hidden=!size;
    $('historyStatus').textContent=[size?'':s.loading?'':'Aucun autre cadrage publié pour cette fiche.',note].filter(Boolean).join(' ');
    compare(retain?s.old:true);
  }
  async function recent(s){
    if(!valid(s)||s.loading)return;
    s.loading=true;
    more.hidden=true;
    choices(s,'Vérification des dernières publications…');
    const signal=s.controller.signal;
    let note='';
    try{
      const data=await H.list(signal,s.page);
      if(!valid(s))return;
      // Les versions antérieures à l’atelier sont déjà disponibles hors ligne.
      const end=data.items.findIndex(v=>bundled.has(v.sha));
      const items=end<0?data.items:data.items.slice(0,end);
      let missed=false;
      for(const version of items){
        if(!valid(s))return;
        try{
          const frame=await H.read(version,s.p,signal);
          s.live.push({version,frame});
        }catch(e){
          if(!valid(s))return;
          if(!/n’existait pas|identité|sans image/.test(e.message))missed=true;
        }
      }
      if(!valid(s))return;
      s.page++;
      more.hidden=!data.more||end>=0;
      if(missed)note='Certaines publications n’ont pas pu être lues.';
    }catch{
      note='GitHub indisponible. Seules les versions déjà chargées sont visibles.';
    }
    if(!valid(s))return;
    s.loading=false;choices(s,note);
  }
  $('history').onclick=()=>{
    const p=current();
    if(!p?.src||history.open)return;
    session?.controller.abort();
    session={p,controller:new AbortController(),live:[],cached:H.archive(p),options:new Map(),page:1,old:true};
    $('historyName').textContent=p.name;
    select.replaceChildren();$('historyPanel').hidden=true;$('restoreCrop').disabled=true;
    history.showModal();recent(session);
  };
  select.onchange=()=>{session.interacted=true;compare()};
  more.onclick=()=>recent(session);
  $('showCurrent').onclick=()=>{session.interacted=true;compare(false)};
  $('showHistory').onclick=()=>{session.interacted=true;compare()};
  $('restoreCrop').onclick=()=>{
    if(!valid(session)||!session.old)return;
    const choice=session.options.get(select.value);
    if(choice){history.close();crop(choice.frame)}
  };
  history.addEventListener('close',()=>{
    if(history.open)return;
    session?.controller.abort();session=null;
    $('historyPreview').replaceChildren();
  });
  const modal=$('avatarDialog'),keep=$('keepCrop'),choose=$('avatarFile'),picker=$('pickAvatar');
  const message=text=>$('avatarStatus').textContent=text;
  let active;
  const alive=s=>s===active&&modal.open&&s.p===current()&&!s.controller.signal.aborted;
  function showSource(id,src){
    const img=$(id);
    img.hidden=!src;
    if(src)img.src=src;else img.removeAttribute('src');
  }
  function wait(text){
    $('avatarWaiting').hidden=!text;
    $('avatarWaiting').textContent=text;
    $('useAvatar').disabled=!!text;
    $('avatarSample').hidden=$('keepCropLabel').hidden=!!text;
    if(text)showSource('avatarAfter','');
  }
  function proposal(s){
    const reset={x:50,y:50,zoom:100,mirror:false,paper:false,overflow:false};
    return {...s.p,...(keep.checked?{}:reset),...s.photo};
  }
  function paintAvatar(){
    if(!alive(active)||!active.photo)return;
    sample($('avatarPreview'),proposal(active));
  }
  keep.onchange=paintAvatar;
  async function prepare(s,file){
    const signal=s.controller.signal;
    let src,note;
    if(file){
      src=R.source(await localImage(file));note='Fichier local. Vérifie le résultat avant de l’utiliser.';
    }else{
      const answer=await global.DuralasAvatar.read({...s.p,forumId:forumId(s.p)},signal);
      if(!alive(s))return;
      const link=R.url(answer.src);
      $('avatarImage').href=link;$('avatarImage').hidden=false;
      try{
        src=R.source(await copy(link,signal,R.maxBytes));
        note='Copie fixe de l’avatar. Un changement sur le forum ne modifiera pas ce portrait.';
      }catch{
        if(!alive(s))return;
        src=link;
        note='L’hébergeur ne permet pas la copie automatique. Le lien peut changer. Pour figer le portrait, ouvre l’avatar, enregistre-le puis choisis le fichier.';
      }
    }
    if(!alive(s))return;
    const ratio=await inspect(src,signal);
    if(!alive(s))return;
    s.photo={src,ratio};
    showSource('avatarAfter',src);wait('');message(note);
    paintAvatar();
  }
  function load(p,file){
    active?.controller.abort();
    const s=active={p,controller:new AbortController()};
    choose.hidden=true;wait('Chargement…');
    message(file?'Vérification du fichier…':'Lecture du profil public…');
    prepare(s,file).catch(e=>{
      if(!alive(s))return;
      s.photo=null;wait('Indisponible');message(e.message);
    }).finally(()=>{if(alive(s))choose.hidden=false});
  }
  $('loadAvatar').onclick=()=>{
    const p=current();
    if(p?.category!=='joueur'||modal.open)return;
    const id=forumId(p),profile=$('avatarProfile');
    profile.hidden=!id;
    if(id)profile.href='https://www.lemondededuralas.org/u'+id;else profile.removeAttribute('href');
    $('avatarName').textContent=p.name;
    $('avatarImage').hidden=true;$('avatarImage').removeAttribute('href');
    $('avatarEmpty').hidden=!!p.src;
    showSource('avatarBefore',p.src);
    keep.checked=true;
    modal.showModal();load(p);
  };
  choose.onclick=()=>picker.click();
  picker.onchange=()=>{
    const file=picker.files[0];picker.value='';
    if(file&&alive(active))load(active.p,file);
  };
  $('useAvatar').onclick=()=>{
    if(!alive(active)||!active.photo)return;
    const p=proposal(active);
    modal.close();image(p);
  };
  modal.addEventListener('close',()=>{
    if(modal.open)return;
    active?.controller.abort();active=null;
    showSource('avatarBefore','');showSource('avatarAfter','');
    $('avatarPreview').replaceChildren();
  });
}
// La copie reste dans le navigateur. Les hébergeurs qui refusent la lecture
// depuis l’atelier peuvent encore autoriser l’affichage direct de l’image.
async function copy(src,signal,max){
  if(!global.createImageBitmap)throw Error();
  const controller=new AbortController(),cancel=()=>controller.abort();
  const timer=setTimeout(cancel,9000);
  signal.addEventListener('abort',cancel,{once:true});
  let bitmap;
  try{
    const response=await global.fetch(src,{mode:'cors',credentials:'omit',cache:'no-store',
      referrerPolicy:'no-referrer',signal:controller.signal});
    if(!response.ok||Number(response.headers.get('content-length'))>max||
      !/^image\/(?:png|webp|jpeg|gif)(?:;|$)/i.test(response.headers.get('content-type')))throw Error();
    const reader=response.body.getReader(),chunks=[];
    let size=0;
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>max){cancel();throw Error()}
      chunks.push(value);
    }
    bitmap=await global.createImageBitmap(new Blob(chunks));
    if(controller.signal.aborted)throw Error();
    const canvas=global.document.createElement('canvas'),scale=Math.min(1,768/bitmap.width,1024/bitmap.height);
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));
    canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
    return canvas.toDataURL('image/webp',.88);
  }finally{
    bitmap?.close();clearTimeout(timer);
    signal.removeEventListener('abort',cancel);
  }
}
global.DuralasOutils=Object.freeze({install});
})(window);
