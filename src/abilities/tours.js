  // Dans les anciennes listes à étoiles, le détail d'un sort pouvait séparer
  // deux pouvoirs. Attendre la conversion des deux fiches avant de décider
  // si toutes les lignes intermédiaires appartiennent à la première.
  function turnDetails(root,cards){
    if(!archiveContext(root,true))return;
    for(const card of cards){
      const list=card.lastElementChild,last=list?.lastElementChild;
      if(card.dataset.partial||card.dataset.empty||card.dataset.fdcEffect||
         !is(list,'ul')||!abilityHeading(list.previousElementSibling)||!is(last,'li')||
         !is(last.firstChild,'em,i')||last.firstChild.attributes.length||last.firstChild.children.length||
         last.querySelector('a,img,dl,ul,ol,li'))continue;
      const title=key(last.firstChild.textContent);
      const choice=title==='appel de la nature'&&/compétences au choix\s*:\s*$/i.test(last.textContent);
      const guide=title==="petit guide de l'apprenti alchimiste"&&/effets des potions doublés?\.?\s*$/i.test(last.textContent);
      const deck=title==="légions - deck d'invocation"&&/effet varie selon le tour\.?\s*$/i.test(last.textContent);
      const speed=title==='rapidité'&&star(step(card));
      if(!(choice||guide||deck||speed)||!newFormatAllowed(card,true)||displayHidden(card)||!readableChildren(last))continue;
      const groups=readTurnDetails(card,{choice,guide,deck,speed});
      if(!groups)continue;
      const nodes=range(card.nextSibling,groups.at(-1).parts.at(-1));
      if(!nodes.length||unsafe(nodes)||nodes.some(node=>rawProtected?.has(node)))continue;
      originals.get(card).nodes.push(...nodes);
      for(const node of nodes)node.remove();
      const ul=card.ownerDocument.createElement('ul');
      for(const {parts,note,used} of groups){
        const li=card.ownerDocument.createElement('li');
        if(note)li.dataset.fdcLegacyNote='1';
        else if(used)li.className='capacité_spéciale utilisée';
        else li.dataset.fdcLegacyState='unknown';
        li.append(...parts);ul.append(li);
      }
      card.append(ul);
    }
  }
  function readTurnDetails(card,{choice,guide,deck,speed}){
    const groups=[];
    let next=card.nextSibling;
    // Un spoiler de détail reste entier. Son contenu caché ne sert jamais à
    // reconnaître un sort, un combattant ou un état.
    function skipLines(){
      while(line(next)&&!next.attributes.length||next?.nodeType===3&&!next.data.trim())next=next.nextSibling;
    }
    function spoiler(caption){
      const title=detailBlock(next);
      if(!title||trim(title.textContent)!==caption||next.querySelector('a,img,button,table'))return false;
      groups.push({parts:[next],note:true});
      next=next.nextSibling;skipLines();return true;
    }
    function take(pattern,bullet=false){
      if(bullet){
        if(!star(next)||!simpleTitle(next.nextSibling)||next.nextSibling.attributes.length||
           !abilityText(next.nextSibling.nextSibling,/^[:(]/))return;
        next=next.nextSibling;
      }
      const parts=[];
      for(;next&&!line(next);next=next.nextSibling){
        if(parts.length>=10||rawProtected?.has(next))return;
        if(next.nodeType!==3){
          const color=is(next,'font[color]')&&next.attributes.length===1&&!next.children.length&&
            /^(?:blue|green)$/i.test(next.getAttribute('color'));
          const bold=is(next,'strong')&&!next.attributes.length&&!next.children.length;
          const crossed=is(next,'span')&&!next.attributes.length&&next.childNodes.length===1&&
            is(next.firstChild,strike)&&!next.firstChild.attributes.length&&!next.firstChild.children.length;
          const suit=is(next,'img.emojione')&&/^[♠♥♦♣]$/u.test(next.alt)&&
            Array.from(next.attributes).every(a=>/^(?:src|alt|width|height|title|class|loading)$/.test(a.name));
          if(!(bullet&&!parts.length||color||bold||crossed||suit)||displayHidden(next)||!readableChildren(next))return;
        }
        parts.push(next);
      }
      const text=parts.map(n=>n.textContent).join('').trim();
      if(!next||text.length>1200||!pattern.test(text))return;
      skipLines();
      return parts;
    }
    function add(pattern,used=false){
      const parts=take(pattern,true);
      if(!parts||used&&!parts.some(n=>is(n,'span')&&is(n.firstChild,strike)))return false;
      groups.push({parts,used});return true;
    }
    function series(kind){
      const start=next;
      let end;
      for(let i=1;i<=4;i++){
        const prefix=kind==='deck'?'Tour '+i+' *: *invoque ':'T'+i+' *: *';
        end=take(new RegExp('^'+prefix+'\\S.+$','iu'))?.at(-1);
        if(!end)return false;
      }
      if(kind==='deck')end=take(/^10 Sous-fifres maximum en même temps\..+$/iu)?.at(-1);
      if(!end)return false;
      groups.push({parts:range(start,end),note:true});return true;
    }
    skipLines();
    if(choice){
      if(!spoiler('spoiler')||!add(/^Mirage\s*:\s*Crée une image rémanente .+$/iu)||
         !add(/^Rapidité\s*:\s*Peut attaquer deux fois .+$/iu))return;
    }else if(guide){
      const detail=take(/^-\s*Augmente les stats de \d+% en début de combat\.\s*\[Appliqué\]$/iu);
      if(!detail)return;
      groups.push({parts:detail,note:true});
      const book=take(/^Livre magique\s*:\s*- Tour 1\s*:\s*Bouclier\s*:\s*\S.+$/iu,true);
      if(!book)return;
      let end;
      for(let i=2;i<=5;i++){
        const row=take(new RegExp('^- Tour '+i+' *: *[^:]{1,60}: *\\S.+$','iu'));
        if(!row)return;
        end=row.at(-1);
      }
      groups.push({parts:range(book[0],end)});
    }else{
      const hidden=speed||is(next,'dl');
      if(speed&&(!add(/^Bluff\s*:\s*L['’]Arlequin .+$/iu)||
         !add(/^Légions - Oracle Naturel\s*:\s*Invoque .+$/iu)||
         !add(/^Légions - Deck d['’]invocation\s*:\s*L['’]effet varie selon le tour\.$/iu)))return;
      if(!(hidden?spoiler('effet'):series('deck')))return;
      if(deck&&!add(/^Légions - Tarot Toro(?: \(Trèfles\))?\s*:\s*(?:carte à tirer|-?\s*L['’]arlequin invoque .+)$/iu))return;
      if(!add(/^Deckecleon\s*:\s*L['’]effet dépend du tour\.$/iu)||!(hidden?spoiler('effet'):series('turn')))return;
      if(star(next)){
        if(!add(/^Vive le Roi\s*:\s*\+\d+% de dégâts\.\s*\[Appliqué\]$/iu,true)||
           !add(/^Longue vie au Roi\s*:\s*\+\d+% dégâts\/tour .+$/iu))return;
      }
    }
    // Le consommable reste une rubrique indépendante et ne rejoint pas la carte.
    const end=speed&&nativeContinuation(next)&&trim(next.firstChild.textContent)==='consommable utilisé'?step(next):next;
    if(is(end,'[data-fdc]')&&originals.has(end)||
       is(end,'.combat-séparation')&&simpleRule(end)&&versus(end.textContent)&&!displayHidden(end))return groups;
  }
