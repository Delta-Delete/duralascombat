  // L'invocation barrée est à zéro avant les pertes rouges publiées à part.
  // Une mention de soin, une condition ou un nom partiellement barré ne suffit pas.
  function crossedZeroLosses(name,hp){
    if(!is(name,'.invocation'))return false;
    const bar=name.querySelector(strike);
    if(!bar||bar.children.length||concealed(bar,name.parentElement,true)||
       !bar.textContent.trim()||name.textContent.trim()!==bar.textContent.trim())return false;
    return reportedLosses(hp);
  }
  // Ces pertes sont des annotations du juge séparées du zéro d’origine.
  // Une soustraction écrite directement dans les PV ne leur est pas équivalente.
  function reportedLosses(hp){
    const value=hp.querySelector(':scope > .fdc-reading'),note=value?.lastChild;
    if(!is(note,'.fdc-note')||!note.children.length||value.childNodes.length!==2||
       value.firstChild.nodeType!==3||value.firstChild.data.trim()!=='0'||concealed(value,hp.parentElement,true))return false;
    return Array.from(note.childNodes).every(n=>n.nodeType===3?!n.data.trim():
      is(n,'font[color]')&&!n.children.length&&/^(?:red|#ff0000)$/i.test(n.getAttribute('color'))&&
      /^\s*[-−]\d{1,8}\s*$/.test(n.textContent)&&!concealed(n,value,true));
  }
  // Un libellé de remplacement ajouté par le HUD (« Soin 0 ») ne change
  // pas la valeur de l'action. Ne retirer ce libellé que sur une copie.
  function zeroAction(value){
    if(is(value.firstChild,'.fdc-absorption-label')){
      value=value.cloneNode(true);
      value.firstChild.remove();
    }
    return effective(value)==='0';
  }
  // Les unités de vitalité et le maximum explicite font partie de la
  // mesure. Un maximum nul, incomplet ou ambigu ne valide pas un zéro.
  function zeroHealth(text){
    if(/^0(?:[.,]0+)?(?:\s*(?:pv|points?\s+de\s+vie|vies?))?\s*✟?$/i.test(text))return true;
    const ratio=/^0(?:[.,]0+)?(?:\s*(?:pv|points?\s+de\s+vie))?\s*\/\s*(\d[\d \u00a0\u202f]{0,20})(?:\s*(?:pv|points?\s+de\s+vie))?\s*✟?$/i.exec(text);
    return !!ratio&&integer(ratio[1])>0;
  }
  function recognizeZeroKO(cards,fiche){
    if(fiche)return;
    for(const card of cards){
      if(card.dataset.ko||card.closest(tradingCards))continue;
      const name=card.querySelector('.fdc-head > strong'),hp=card.querySelector('.fdc-stats > .vitalité');
      if(!name||!hp)continue;
      const losses=crossedZeroLosses(name,hp);
      if(!losses&&hp.querySelector('.fdc-note')?.textContent.trim())continue;
      if(!losses&&!zeroHealth(effective(hp)))continue;
      const explicit=!!name.querySelector(strike)||card.dataset.retired==='1';
      const action=Array.from(card.querySelectorAll('.fdc-stats > :is(.vitesse,.dégâts,.absorption,.soin,.soins)'));
      const full=action.length>=2;
      const allZero=full&&action.every(zeroAction);
      const profile=getProfile(card.dataset.personnage);
      const invocation=name.matches('.invocation')||profile?.category==='invocation';
      // Une épée magique intouchable peut avoir 0 à toutes les statistiques sans être K.O.
      const invulnerable=invocation&&allZero&&(/^(?:abigaël|abigael)$/.test(key(name.textContent))||
        /(?:arme|épée|entité) (?:magique )?intouchable/i.test(card.textContent));
      const creature=card.dataset.healthOnly==='1'&&(name.matches('.bestiaire-nom,.créature,.creature,.monstre,.boss,.dragon,.animal')||profile?.category==='bestiaire');
      if(losses&&(!full||invulnerable))continue;
      if(!explicit&&(invulnerable||!full&&!creature))continue;
      card.dataset.ko='1';delete card.dataset.retired;
    }
  }
