
  // Correction de mise en forme propre au duel VS du registre.
  function oldDuelProof(root,heads){
    if(heads.length!==2||!exactTurn(root,'duelVs')||!newFormatAllowed(root))return false;
    const [a,b]=heads;
    return range(a,b).some(n=>oldDuelDivider(n,root));
  }
  function oldDuelDivider(n,root){
    return is(n,'div[align="center"]')&&n.attributes.length===1&&n.childNodes.length===1&&
      is(n.firstChild,'strong')&&!n.firstChild.attributes.length&&!n.firstChild.children.length&&
      trim(n.textContent)==='vs'&&visibleMarker(n,root);
  }

  // Les cinq effets avant le VS n'ont pas de classe d'état. Ne pas
  // extraire leur texte des barres ni assimiler « Vitesse » à une mesure.
  function oldDuelEffects(root,label){
    if(!is(label,header)||trim(label.textContent)!=='capacités spéciales'||!exactTurn(root,'duelVs',true)||
       !newFormatAllowed(label)||!visibleMarker(label,root))return;
    const rows=[];
    let next=step(label),last;
    while(star(next)&&rows.length<12){
      const title=next.nextSibling,desc=title?.nextSibling;
      if(!simpleTitle(title)||title.attributes.length||!visibleMarker(title,root)||
         desc?.nodeType!==3||!/^\s*:/.test(desc.data))return;
      const parts=[title,desc];
      for(let n=desc.nextSibling;n&&!line(n);n=n.nextSibling){
        if(parts.length>6||n.nodeType!==3&&!(is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&
           is(n.firstChild,'strike')&&!n.firstChild.attributes.length&&!n.firstChild.children.length))return;
        parts.push(n);
      }
      if(!/^\s*:\s*\S/.test(parts.slice(1).map(n=>n.textContent).join('')))return;
      rows.push({parts,unknown:true});
      last=parts.at(-1);next=step(last);
    }
    if(rows.length&&oldDuelDivider(next,root))return {label,rows,last};
  }
