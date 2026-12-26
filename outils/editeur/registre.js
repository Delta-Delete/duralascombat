/* Validation commune aux sauvegardes des MJ et au fichier d'essai. */
(function (global) {
  'use strict';
  const categories = {joueur:'Joueurs', bestiaire:'Bestiaire', pnj:'PNJ', invocation:'Invocations', familier:'Familiers', compagnon:'Compagnons'};
  const maxBytes = 8 * 1024 * 1024;
  const maxBackup = 96 * 1024 * 1024;
  const clean = s => s.normalize('NFC').trim().replace(/\s+/g,' ');
  const key = s => clean(s).replace(/[’‘ʼ]/g,"'").toLocaleLowerCase('fr');
  const search = s => key(s).normalize('NFD').replace(/\p{M}/gu,'').replace(/œ/g,'oe').replace(/æ/g,'ae');
  function playerId(value) {
    if(value===undefined||value==='')return '';
    const m=/^(?:(?:https:\/\/www\.lemondededuralas\.org\/)?u)?([1-9]\d{0,8})(?:rpgsheet)?\/?$/i.exec(String(value).trim());
    if(!m)throw Error('Indique le numéro du joueur ou son lien de profil public sur Dùralas.');
    return m[1];
  }
  function label(s,description,max=150,empty=false) {
    if(typeof s!=='string'||(!empty&&!clean(s))||clean(s).length>max||/[\u0000-\u001f\u007f]/.test(s))
      throw Error(description+' invalide. Saisis '+(empty?'au plus ':'entre 1 et ')+max+' caractères.');
    return clean(s);
  }
  function url(s) {
    try {
      if(typeof s==='string' && /^https:\/\/[^\s\\]+$/i.test(s) && s.length<=2048) {
        const u=new URL(s);
        if(u.hostname&&!u.username&&!u.password&&u.protocol==='https:'&&u.href.length<=2048)return u.href;
      }
    } catch {}
    throw Error('Indique le lien HTTPS direct de l’image, sans identifiants.');
  }
  const header = /^data:image\/(jpeg|png|webp);base64,/;
  const checked = new Set();
  function source(s) {
    if(s==='')return '';
    if(typeof s!=='string')throw Error('Source de l’image invalide.');
    if(!s.startsWith('data:'))return url(s);
    if(checked.has(s))return s;
    const match=header.exec(s);
    if(!match)throw Error('Format d’image non pris en charge. Utilise JPEG, PNG ou WebP.');
    const data=s.slice(match[0].length);
    if(!data.length || data.length>Math.ceil(maxBytes/3)*4 || data.length%4 ||
       /[^A-Za-z0-9+/=]/.test(data)||/=/.test(data.slice(0,-2)))throw Error('Image trop lourde ou illisible.');
    let bin;
    try{bin=atob(data)}catch{throw Error('Image illisible dans le registre.')}
    if(bin.length>maxBytes)throw Error('Le fichier dépasse 8 Mo.');
    const valid={jpeg:bin.startsWith('\xff\xd8\xff'), png:bin.startsWith('\x89PNG\r\n\x1a\n'),
      webp:bin.startsWith('RIFF')&&bin.slice(8,12)==='WEBP'};
    if(!valid[match[1]])throw Error('Le format annoncé ne correspond pas à l’image.');
    if(checked.size>=32)checked.clear();
    checked.add(s);return s;
  }
  const validOpacity = value => Number.isInteger(value) && value>=0 && value<=100;
  function opacity(data,fallback=38) {
    const value=data?.opacity;
    return validOpacity(value)?value:fallback;
  }
  function validate(data) {
    if(!data||data.version!==1||!Array.isArray(data.portraits)||data.portraits.length>5000)
      throw Error('Choisis une sauvegarde JSON de l’atelier contenant au plus 5 000 fiches.');
    if(Object.hasOwn(data,'opacity')&&!validOpacity(data.opacity))
      throw Error('Opacité globale invalide. Saisis un nombre entier de 0 à 100.');
    const ids=new Set(),names=new Map();
    const portraits=data.portraits.map((p,i)=>{
      if(!p||typeof p.id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(p.id)||ids.has(p.id.toLowerCase()))
        throw Error('Identifiant manquant ou en double sur la fiche '+(i+1)+'.');
      ids.add(p.id.toLowerCase());
      const name=label(p.name,'Nom');
      if(!Array.isArray(p.aliases)||p.aliases.length>40)throw Error('Limite chaque fiche à 40 alias.');
      const aliases=p.aliases.map(s=>label(s,'Alias'));
      for(const token of [name,...aliases]) {
        const k=key(token);
        if(names.has(k))throw Error('« '+token+' » figure déjà sur la fiche « '+names.get(k)+' ». Choisis un autre nom ou alias.');
        names.set(k,name);
      }
      if(typeof p.category!=='string'||!Object.hasOwn(categories,p.category))throw Error('Catégorie inconnue pour '+name+'.');
      const race=label(p.race,'Race ou type',80,true);
      for(const [k,min,max] of [['x',0,100],['y',0,100],['zoom',45,230],['ratio',.01,100]])
        if(!Number.isFinite(p[k])||p[k]<min||p[k]>max)throw Error('Cadrage invalide pour '+name+' ('+k+').');
      for(const k of ['mirror','paper','overflow'])
        if(typeof p[k]!=='boolean')throw Error('Option invalide pour '+name+'.');
      const personalized=Object.hasOwn(p,'portraitOpacity');
      if(personalized&&!validOpacity(p.portraitOpacity))
        throw Error('Opacité personnalisée invalide pour '+name+'. Saisis un nombre entier de 0 à 100.');
      const {id,category,ratio,x,y,zoom,mirror,paper,overflow,lot}=p;
      if(lot!==undefined&&(!Number.isSafeInteger(lot)||lot<1))
        throw Error('Numéro de lot invalide pour '+name+'.');
      const forumId=category==='joueur'?playerId(p.forumId):'';
      return {id,name,category,race,aliases,src:source(p.src),ratio,x,y,zoom,mirror,paper,overflow,
        ...(lot===undefined?{}:{lot}),...(forumId?{forumId}:{}),
        ...(personalized?{portraitOpacity:p.portraitOpacity}:{})};
    });
    const result={version:1,portraits};
    if(Object.hasOwn(data,'opacity'))result.opacity=data.opacity;
    if(new Blob([JSON.stringify(result)]).size>maxBackup)
      throw Error('Sauvegarde supérieure à 96 Mo. Allège les images ou utilise des liens HTTPS.');
    return result;
  }
  global.Registre=Object.freeze({categories,maxBytes,maxBackup,clean,key,search,url,source,playerId,opacity,validate});
})(window);
