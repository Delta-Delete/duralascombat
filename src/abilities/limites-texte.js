
  // Les tirets constituent une liste quand chaque ligne a son propre
  // intitulé. Le trait et l'annonce du camp suivant restent dans le message.
  function dashedTeamEnd(label,box,entries,bar,notes){
    if((notes?bar!==notes:!abilityText(bar,/^_{3,}$/))||!line(bar.previousSibling)||!line(bar.nextSibling)||
       !is(box,'i,em')||box.attributes.length||!line(box.previousSibling)||!line(box.nextSibling)||
       !abilityHeading(label)||!combatDetail(label)||!entries.every(r=>r.legacy&&r.li))return false;
    if(!notes){
      const announcement=step(bar),opponent=step(announcement);
      if(!abilityText(announcement,/^contre (?:la |l['’])?(?:team|équipe) [\p{L} ’'-]{1,60}$/iu)||
         !line(announcement.nextSibling)||!bareName(opponent)||!legacyTriplet(step(opponent)))return false;
    }
    const lines=[''];
    for(const n of box.childNodes){
      if(line(n)&&!n.attributes.length)lines.push('');
      else if(n.nodeType===3||is(n,'font[color]')&&!n.children.length&&n.attributes.length===1)lines[lines.length-1]+=n.textContent;
      else return false;
    }
    return lines.length>=2&&lines.length===entries.length&&lines.every(s=>
      /^\s*[-–—]\s+[\p{Lu}][\p{L} ’'-]{0,88}\s*:\s*\S/u.test(s)&&
      !/^\s*[-–—]\s+(?:note|récit|butin|tour|condition|suite|exemple)\s*:/iu.test(s));
  }

  // Une liste de cibles colorées n'ouvre aucune fiche. Accepter uniquement
  // l'énoncé complet de Rapidité, entre son intitulé et le point final.
  function rapidityLine(label,heading){
    if(!is(heading,'i,em')||heading.attributes.length||heading.children.length||trim(heading.textContent)!=='rapidité'||
       !abilityText(heading.nextSibling,/^:\s*peut lancer deux attaques sur$/i)||
       !abilityHeading(label)||!combatDetail(label)||displayHidden(heading))return;
    const parts=[heading,heading.nextSibling];
    let actor=heading.nextSibling.nextSibling;
    while(parts.length<40&&is(actor,'strong[class]')&&actor.attributes.length===1&&!actor.children.length&&
          (scopeRaces.has(actor.className)||['bestiaire-nom','invocation'].includes(actor.className))&&
          /^[\p{L}][\p{L}\p{M}\d ’'{}-]{0,100}$/u.test(actor.textContent.trim())){
      const punctuation=actor.nextSibling;
      parts.push(actor,punctuation);
      if(abilityText(punctuation,/^\.$/)&&(!punctuation.nextSibling||line(punctuation.nextSibling)))return parts;
      if(!abilityText(punctuation,/^,$/))return;
      actor=punctuation.nextSibling;
    }
  }
