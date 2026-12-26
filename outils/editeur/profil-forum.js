/* Lecture explicite du profil public. Aucun média n’est chargé par ce module. */
(function(global){
  'use strict';
  const forum='https://www.lemondededuralas.org/',limit=8*1024*1024;
  const compact=s=>String(s||'').normalize('NFC').replace(/\s+/g,' ').trim();
  const key=s=>compact(s).replace(/[’‘ʼ]/g,"'").toLocaleLowerCase('fr');
  function fail(message){throw Error(message)}
  function player(p){
    if(p?.category!=='joueur'||!compact(p.name)||!/^[1-9]\d{0,8}$/.test(String(p.forumId)))
      fail('Renseigne le nom et le numéro de profil du joueur dans « Identité ».');
    return {name:compact(p.name),id:String(p.forumId),url:forum+'u'+p.forumId};
  }
  function imageURL(raw,id){
    const invalid='Adresse de l’avatar inutilisable. Choisis un fichier ou un lien HTTPS direct.';
    if(!raw||raw.length>2048||!/^(?:https:\/\/|\/\/)/i.test(raw)||/[\s\\\u0000-\u001f\u007f]/.test(raw))fail(invalid);
    let url;
    try{url=new URL(raw,forum)}catch{fail(invalid)}
    if(url.protocol!=='https:'||url.port||url.username||url.password||url.href.length>2048||
       !/^[a-z0-9.-]+\.[a-z][a-z0-9-]*$/i.test(url.hostname)||
       /\.(?:local|localhost|internal|lan|home|invalid|test)$/i.test(url.hostname))fail(invalid);
    // Pour les images stockées par Forumactif, le chemin comporte lui aussi le numéro de compte.
    const hosted=url.hostname==='2img.net'&&/\/avatars\/(\d+)-/.exec(url.pathname);
    if(hosted&&hosted[1]!==id)fail('Le numéro de l’avatar ne correspond pas au profil demandé.');
    url.hash='';
    return url.href;
  }
  function parse(html,p){
    const {name,id,url}=player(p);
    if(typeof html!=='string'||!html.trim()||html.length>limit)fail('Page de profil vide ou trop volumineuse.');
    const template=global.document.createElement('template');
    template.innerHTML=html;
    const doc=template.content;
    const titles=[...doc.querySelectorAll('title')].filter(el=>!el.closest('svg,math,template'));
    const profile=titles.length===1&&/^Profil\s*-\s*(.+)$/i.exec(compact(titles[0].textContent));
    if(!profile)fail('Profil public introuvable. Vérifie le numéro du joueur.');
    // Un numéro peut avoir été réattribué. Un alias ne valide jamais le titulaire actuel.
    const current=compact(profile[1]);
    if(key(current)!==key(name))fail('Le profil n° '+id+' appartient à « '+current.slice(0,150)+' ». Vérifie l’identité avant de changer le portrait.');
    const tab=new RegExp('^(?:/|https://www\\.lemondededuralas\\.org/)u'+id+'(?:wall|attachments|friends|awards|contact|rpg)/?$');
    if(![...doc.querySelectorAll('a[href]')].some(a=>tab.test(a.getAttribute('href'))))
      fail('Le numéro de ce profil n’a pas pu être confirmé.');
    const images=doc.querySelectorAll('table.forumline td.row1.gensmall[align="center" i] > img:first-child');
    if(images.length!==1)fail('Impossible d’identifier un avatar unique. Vérifie le profil ou importe un fichier.');
    const img=images[0],label=img.closest('table.forumline').querySelector('.catLeft .module-title');
    if(key(img.getAttribute('alt'))!==key(current)||label&&key(label.textContent)!==key(current))
      fail('Le nom affiché sur l’avatar diffère de celui du profil. Vérifie l’identité du joueur.');
    return {name:current,url,src:imageURL(img.getAttribute('src'),id)};
  }
  async function read(p,signal){
    const {url}=player(p);
    const controller=new AbortController(),cancel=()=>controller.abort();
    const cancelled='Lecture de l’avatar annulée.';
    if(signal?.aborted)fail(cancelled);
    signal?.addEventListener('abort',cancel,{once:true});
    const timeout=setTimeout(cancel,10000);
    let html;
    try{
      const response=await global.fetch(url,{mode:'cors',credentials:'omit',cache:'no-store',
        redirect:'error',referrerPolicy:'no-referrer',signal:controller.signal});
      if(!response.ok||response.redirected||response.url&&response.url!==url||
         Number(response.headers?.get('content-length'))>limit)throw Error();
      if(response.arrayBuffer){
        const bytes=await response.arrayBuffer();
        if(bytes.byteLength>limit)throw Error();
        const type=response.headers?.get('content-type')||'';
        const encoding=/charset\s*=\s*["']?(?:iso-8859-1|windows-1252)/i.test(type)?'windows-1252':'utf-8';
        html=new TextDecoder(encoding).decode(bytes);
      }else html=await response.text();
      if(controller.signal.aborted)throw Error();
    }catch{
      if(signal?.aborted)fail(cancelled);
      if(controller.signal.aborted)fail('Le forum met trop de temps à répondre. Réessaie dans un instant.');
      fail('Profil public inaccessible. Réessaie ou importe l’avatar depuis un fichier ou un lien HTTPS.');
    }finally{
      clearTimeout(timeout);
      signal?.removeEventListener('abort',cancel);
    }
    return parse(html,p);
  }
  global.DuralasAvatar=Object.freeze({read,parse});
})(window);
