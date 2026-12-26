// Les deux outils vérifient le même lien. Une fiche existante et une demande
// de création sont exclusives. Une requête sans cible ouvre l’atelier habituel.
(function(global){
  'use strict';
  const fields=['portrait','nouveau','nom','famille','profil'];
  const conflict='Ce lien désigne plusieurs fiches ou mélange des champs incompatibles.';
  function label(value,title,limit){
    const normalized=(value||'').normalize('NFC').trim().replace(/\s+/gu,' ');
    if(!normalized||normalized.length>limit||/[\u0000-\u001f\u007f\ufffd]/u.test(value))
      throw Error(title+' invalide. Saisis entre 1 et '+limit+' caractères.');
    return normalized;
  }

  function read(query){
    const used=fields.filter(key=>query.has(key));
    if(!used.length)return null;
    if(used.some(key=>query.getAll(key).length!==1))throw Error(conflict);
    if(query.has('portrait')){
      if(used.length!==1)throw Error(conflict);
      const portrait=query.get('portrait');
      if(!/^[a-zA-Z0-9_-]{1,80}$/.test(portrait))throw Error('Identifiant de portrait invalide.');
      return {portrait};
    }
    const nouveau=query.get('nouveau');
    if(!['joueur','bestiaire'].includes(nouveau))throw Error('Type de fiche absent ou inconnu.');
    const result={nouveau,nom:label(query.get('nom'),'Nom',150)};
    if(query.has('profil')){
      if(nouveau!=='joueur')throw Error(conflict);
      const profil=query.get('profil');
      if(!/^[1-9]\d{0,8}$/.test(profil))throw Error('Numéro de profil invalide.');
      result.profil=profil;
    }
    if(query.has('famille')){
      if(nouveau!=='bestiaire')throw Error(conflict);
      result.famille=label(query.get('famille'),'Famille',80);
    }
    return result;
  }

  function url(parameters){
    const target=read(new URLSearchParams(parameters));
    if(!target)throw Error('Fiche à ouvrir non précisée.');
    return '../editeur/?'+new URLSearchParams(target);
  }
  global.LiensAtelier=Object.freeze({read,url});
})(window);
