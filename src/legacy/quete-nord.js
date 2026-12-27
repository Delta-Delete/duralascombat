  // Un titre de quête seul ne suffit pas. Ces tours ont un séparateur
  // explicite et un compagnon désigné entre le nom et les PV.
  function frostQuest(root,title){
    if(!is(title,'div.titre')||title.children.length||title.textContent.trim()!=='[Quête]Une contrée glaciale'||
       !exactTurn(root,'queteGlaciale')||!newFormatAllowed(root))return false;
    return Array.from(title.parentElement.children).some(n=>is(n,'div.bestiaire-séparation')&&
      !n.children.length&&visibleMarker(n,root)&&versus(n.textContent));
  }
  function frostCompanion(name,hp,root){
    const tag=name.nextSibling;
    return is(name,'strong.hybride')&&name.textContent.trim()==='Diagoras'&&!name.children.length&&
      tag?.nodeType===3&&/^\s*\{Compagnon\}\s*:\s*$/.test(tag.data)&&tag.nextSibling===hp&&
      line(name.previousSibling)&&exactTurn(root,'queteGlaciale',true)&&newFormatAllowed(name);
  }
  // Conserver les deux précisions, dans leur texte d'origine, comme
  // annotations de la même valeur. Ne pas additionner le malus de terrain.
  function consecutiveNotes(val,kind){
    const n=val.nextSibling;
    if(n?.nodeType!==3||!line(n.nextSibling)||n.data.length>90||!n.data.includes(')'))return;
    const s=n.data.trim();
    let rule;
    if(kind==='vitalité'&&/^\(\+\d{1,8}\/t\) \(base : \d{1,8}\)$/.test(s))rule='baseEtBonus';
    if(kind==='vitalité'&&/^\(Avec les 10%\) \(\+\d{1,8}\/tour\)$/.test(s)||
       kind==='vitesse'&&/^\(Avec les 10%\) \(-\d{1,8}\/tour\)$/.test(s))rule='bonusUrua';
    if(kind==='vitalité'&&s==='[Invisible T1] (-400/t)'||
       kind==='dégâts'&&/^\(\d{1,8} T1(?: - puis \d{1,8} à la fin du T1)?\) \(-400\/t\)$/.test(s))rule='queteGlaciale';
    if(rule&&exactTurn(val.closest('.postbody'),rule,true)&&newFormatAllowed(val))return [n];
  }
