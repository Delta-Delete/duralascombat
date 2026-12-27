  // Sur les débuts de combat colorés, les deux totaux restent des nœuds
  // du forum. Vérifier la délimitation complète avant de signaler un écart.
  function archiveEnemyGap(root,cards){
    if(cards.length<3||partialArchives.has(root))return;
    const block=cards[0].parentElement;
    if(!block||!block.querySelector('div[align="center"][data-fdc-versus]')||
       cards.some(c=>c.parentElement!==block||!originals.has(c)||c.dataset.partial||c.dataset.ko||
         c.dataset.retired||c.dataset.fdcEffect||c.dataset.healthOnly))return;
    const spacing=n=>line(n)||n.nodeType===3&&!n.data.trim();
    const outside=n=>spacing(n)||is(n,'.signature_div,.post-signature,.signature')||
      is(n,'div.clear')&&!n.children.length&&!n.textContent.trim();
    if(block!==root&&(block.parentElement!==root||block.attributes.length||
       Array.from(root.childNodes).some(n=>n!==block&&!outside(n))))return;
    const seq=Array.from(block.childNodes).filter(n=>!spacing(n));
    const masked=themeMask(root);
    const visible=n=>visibleMarker(n,root)&&!n.children.length&&!maskedField(n,masked);
    const text=(n,re)=>n?.nodeType===3&&!rawProtected?.has(n)&&re.test(n.data.trim());
    const centered=(n,attr)=>is(n,'div[align="center"]')&&ornaments.get(n)?.attr===attr&&visible(n);
    const colored=(n,kind)=>is(n,'font[color]')&&n.attributes.length===1&&!n.children.length&&
      archiveMarkers.hasColor(kind,n.getAttribute('color').toLowerCase())&&integer(n.textContent)!==null;
    let i=0;
    function manual(label){
      const caption=seq[i++],value=seq[i++];
      if(!text(caption,label)||!line(caption.previousSibling)||caption.nextSibling!==value||
         !colored(value,'vitesse')||!visible(value))return null;
      return integer(value.textContent);
    }
    const turn=/^\(\s*(\d[\d \u00a0\u202f]*) au premier tour\s*\)$/i;
    const names=new Set();
    function member(card,enemy){
      if(seq[i++]!==card)return;
      const name=card.querySelector('.fdc-head > strong'),stats=card.querySelector('.fdc-head > .fdc-stats');
      if(!name||!stats||maskedField(name,masked)||names.has(card.dataset.personnage)||
         card.querySelector('.fdc-role')||extras.has(getProfile(card.dataset.personnage)?.category)||
         /\b(?:invocation|compagnon|familier|pnj)\b/i.test(name.textContent))return;
      names.add(card.dataset.personnage);
      // Le lecteur d’archives peut accepter une couleur discordante ou
      // une valeur en texte brut. L'affichage seul ne valide pas la somme.
      const fields=originals.get(card).nodes.filter(n=>is(n,'font[color]'));
      // Les libellés de la grille sont masqués par le HUD. Seuls les
      // nombres et leurs éventuelles notes doivent être effectivement visibles.
      const values=['vitalité','vitesse','dégâts'].map((kind,k)=>{
        const value=stats.querySelector('.'+kind);
        if(value&&colored(fields[k],kind)&&!maskedField(value,masked))return value;
      });
      if(!values.every(Boolean)||!integer(values[0].textContent)||integer(values[2].textContent)===null)return;
      const speed=values[1],base=integer(fields[1].textContent),note=speed.querySelector('.fdc-note');
      if(enemy&&(!card.dataset.empty||card.dataset.annotated||card.querySelector('li')))return;
      // Un effet sur la vitesse adverse rendrait le rapprochement incertain.
      // Seule la variation personnelle et chiffrée du premier tour est admise.
      for(const effect of card.querySelectorAll('li')){
        if(/\bvitesses?\b/i.test(effect.textContent)&&(!note||
           !/^[^:]{1,60}:\s*[+−-]\d+%? de vitesse au premier tour(?:\s*\[activé\])?$/i.test(effect.textContent.trim())))return;
      }
      if(!note)return simpleSpeed(speed)&&integer(speed.textContent)===base?{base,first:base}:null;
      const match=turn.exec(note.textContent.trim()),first=match&&integer(match[1]);
      if(first===null||speed.textContent.trim()!==fields[1].textContent.trim()+note.textContent)return;
      return {base,first};
    }

    const title=seq[i++];
    if(!centered(title,'data-fdc-title')||!/^début du combat\b/i.test(title.textContent.trim()))return;
    if(text(seq[i],/^les (?:joueurs|ennemis) (?:débutent|commencent) le (?:tour(?:\/combat)?|combat)\.?$/i))i++;
    const group=manual(/^vitesse du groupe\s*:$/i);
    if(group===null)return;
    const variant=text(seq[i],turn)?integer(turn.exec(seq[i++].data.trim())[1]):group;
    if(variant===null||!line(seq[i-1].nextSibling))return;
    // Un éventuel chiffre du premier tour doit lui aussi correspondre.
    // Ne jamais l'additionner à la vitesse de base du même joueur.
    let j=0,base=0,first=0;
    while(j<cards.length&&seq[i]===cards[j]){
      const ally=member(cards[j++],false);
      if(!ally)return;
      base+=ally.base;first+=ally.first;
    }
    const sep=seq[i++],heading=seq[i++],colon=seq[i++];
    if(!j||cards.length-j<2||base!==group||first!==variant||!centered(sep,'data-fdc-versus')||
       !/^[-–—]*\s*versus\s*[-–—]*$/i.test(sep.textContent.trim())||
       !is(heading,'u')||!visible(heading)||key(heading.textContent)!=='ennemis'||
       heading.nextSibling!==colon||!text(colon,/^:$/)||!line(colon.nextSibling))return;
    const published=manual(/^vitesse des ennemis\s*:$/i);
    if(published===null||!line(seq[i-1].nextSibling))return;
    let total=0;
    for(;j<cards.length;j++){
      const enemy=member(cards[j],true);
      if(!enemy)return;
      total+=enemy.base;
      const loot=seq[i];
      // Un butin peut contenir une liste entre parenthèses. Ne jamais
      // franchir un autre champ ou une condition de tour avec cette règle.
      if(text(loot,/^butin\s*:\s*[^:()\n]{1,160}(?:\([^()\n]{1,160}\)[^:()\n]{0,100})?$/i)&&line(loot.previousSibling)&&
         !/\b(?:vitesse|bonus|malus|tour)\b/i.test(loot.data))i++;
    }
    if(i===seq.length&&Number.isSafeInteger(total)&&published!==total)return {published,total};
  }
