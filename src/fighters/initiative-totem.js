  // Une annonce d’initiative est une limite, sans faire partie des pouvoirs
  // du totem. La fiche du tour suivant doit déjà avoir été reconnue.
  function totemInitiative(mention,root){
    if(!forumMention(mention,root)||!line(mention.previousSibling)||
       !archiveContext(root,true)||!newFormatAllowed(mention)||!archiveProof(root))return false;
    const text=mention.nextSibling;
    if(text?.nodeType!==3||rawProtected?.has(text)||!/^(?:reprend la main et commence le tour\s*!|commence le tour\.)$/i.test(text.data.trim())||
       !line(text.nextSibling))return false;
    let card=step(text);
    if(card?.nodeType===3&&/^vitesse de l['’]équipe\s*:\s*$/i.test(card.data.trim())){
      const value=card.nextSibling;
      if(!is(value,fast)||!visibleMarker(value,root)||value.children.length||value.attributes.length!==1||
         !/^\d{1,8}$/.test(value.textContent.trim())||!line(value.nextSibling))return false;
      card=step(value);
    }
    return is(card,'[data-fdc]')&&originals.has(card)&&!!card.querySelector('.fdc-head .fdc-stats > .vitesse');
  }
