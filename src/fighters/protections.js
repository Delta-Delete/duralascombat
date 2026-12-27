  // Un double ou une protection peut être décrit par son seul nom et ses PV.
  // N'accepter que des lignes isolées à la suite d'une vraie fiche, jusqu'à la
  // prochaine fiche ou à la fin du camp. Une vitesse isolée reste une erreur.
  const effect=n=>ornaments.get(n)?.attr==='data-fdc-effect'||
    (originals.has(n)&&n.dataset?.fdcEffect==='auxiliaire');
  function hasMirage(card){
    for(const li of card.querySelectorAll(liSelector)){
      if(li.parentElement?.parentElement===card&&is(li.parentElement,'ol,ul')&&mirageAbility(li))return true;
    }
    return false;
  }
  // Un double nommé appartient au combattant immédiatement précédent.
  // Une liste sous ses PV ne peut contenir que son propre effet Mirage.
  function namedMirage(card,name,hp,owner){
    if(owner!==card.dataset.personnage||!hasMirage(card))return;
    const value=hp.textContent.trim(),list=step(hp);
    const shield={auxiliary:true,name,health:{kind:'vitalité',val:hp,after:[]},fields:[],parents:[]};
    if(!list||boundary(list)||(is(list,'[data-fdc]')&&originals.has(list))){
      if(integer(value)!==null)build({...shield,nodes:range(name,hp),none:true});
      return;
    }
    if(!/^\d+(?:\s*\(\d+[-−+]\d+\))?$/.test(value)||!untitledList(list)||
       list.children.length!==1||!mirageAbility(list.firstElementChild)||
       list.querySelector('ul,ol,blockquote,q,.quote,.spoiler,.spoiler_content,[hidden],[inert]'))return;
    const sep=step(list),rival=step(sep);
    const ruled=sep?.nodeType===3&&/^_{8,}$/.test(sep.data.trim())&&
      is(rival,'[data-fdc]')&&originals.has(rival);
    if(!ruled&&!boundary(sep))return;
    const copy=build({...shield,nodes:range(name,list),...abilities(list,hp)});
    // Seule la ligne de soulignés validée entre l'image et le rival borne la vitesse.
    if(ruled)originals.get(copy).mirageEnd=sep;
  }
  // Les bandeaux sont créés après les protections. Lire la seule annonce
  // chiffrée, sur sa propre ligne, sans déplacer le texte ni la vitesse.
  function mirageTeamSpeed(label,root){
    if(label?.nodeType!==3||!line(label.previousSibling)||!/^\s*vitesse des [^:]+:\s*$/i.test(label.data)||
       !root?.querySelector('.titre')||publishedBefore2024(root)||!groupLabel(label.data,false,root))return;
    const speed=label.nextSibling;
    if(!is(speed,'strong.vitesse')||speed.attributes.length!==1||speed.classList.length!==1||
       speed.children.length||speed.textContent.length>48||integer(speed.textContent)===null||
       !visibleMarker(speed,root)||!line(speed.nextSibling))return;
    return speed;
  }
  function mirageDivider(sep,root){
    if(sep.nodeType===3)return !rawProtected?.has(sep)&&/^_{8,}$/.test(sep.data.trim());
    return is(sep,'div.combat-séparation')&&sep.attributes.length===1&&!sep.children.length&&
      visibleMarker(sep,root)&&versus(sep.textContent);
  }
  const mirageOwner=name=>/^(?:mirage|image) d(?:e |')(.+)$/.exec(key(name.textContent))?.[1];
  const mirageDescription=/^Mirage\s*:\s*subit (?:toutes )?les attaques à l['’]encontre de son porteur\b/i;
  function strictMirageLine(li){
    if(!is(li,liSelector)||!mirageAbility(li)||displayHidden(li)||!readableChildren(li)||
       li.querySelector('li,ul,ol,.bestiaire-champ,.vitalité,.vitesse,.dégâts,'+untouched))return false;
    const br=li.querySelector('br');
    return (!br||br.parentElement===li&&range(br,li.lastChild).every(neutralBreak))&&
      mirageDescription.test(li.textContent.trim())&&li.textContent.indexOf(':')===li.textContent.lastIndexOf(':');
  }
  function lastMirageLine(li,root){
    const frame=li.parentElement,clear=step(frame);
    return is(frame,'div')&&!frame.attributes.length&&frame.parentElement===root&&
      (!clear||is(clear,'div.clear')&&!clear.childNodes.length&&!step(clear));
  }
  function directNamedMirage(card,vulture){
    const name=step(card),colon=name?.nextSibling,hp=colon?.nextSibling;
    if(!is(name,'strong.invocation')||name.attributes.length!==1||!active(name)||!newFormatAllowed(name)||!hasMirage(card)||
       !line(name.previousSibling)||colon?.nodeType!==3||!/^\s*:\s*$/.test(colon.data)||!is(hp,vital)||hp.attributes.length!==1||hp.children.length||
       !active(hp))return false;
    if(mirageOwner(name)!==card.dataset.personnage)return false;
    // Le premier nombre est la valeur publiée. Une soustraction annotée ne
    // remplace jamais le résultat et ne prouve pas à elle seule une défaite.
    const value=hp.textContent.trim(),loss=/^(\d{1,8})\s*\(\s*\d{1,8}\s*[-−]\s*\d{1,8}\s*\)$/.exec(value);
    if(!loss&&!healthOnlyValue(value))return false;
    const zero=(loss?.[1]||value)==='0';
    const crossed=name.children.length>0;
    if(crossed&&!(name.childNodes.length===1&&is(name.firstChild,'span')&&!name.firstChild.attributes.length&&
       name.firstChild.childNodes.length===1&&is(name.firstChild.firstChild,strike)&&!name.firstChild.firstChild.attributes.length&&
       !name.firstChild.firstChild.children.length&&zero))return false;
    let end=hp,out=ko(value);
    const root=card.closest('.postbody'),suffix=hp.nextSibling;
    // Le K.O. en gras doit appartenir à la ligne du zéro barré.
    const marker=neutralBreak(suffix)&&!line(suffix)?suffix.nextSibling:suffix;
    const strongKO=crossed&&value==='0'&&is(marker,'strong')&&!marker.attributes.length&&!marker.children.length&&
      /^k\.?\s*o\.?$/i.test(marker.textContent.trim())&&visibleMarker(marker,root)&&!publishedBefore2024(root);
    if(strongKO){end=marker;out=true}
    if(suffix?.nodeType===3&&/^\s*k\.?\s*o\.?\s*$/i.test(suffix.data)&&zero&&line(suffix.nextSibling)){end=suffix;out=true;}
    if(!line(end.nextSibling)||loss&&zero&&!out&&!crossed)return false;
    const li=step(end);
    // Ce double n'a pas de capacité propre. Les deux combattants et les
    // bornes ont été contrôlés avant le déplacement des nœuds de la fiche.
    if(vulture?.mirror===hp&&vulture.divider===li){
      const rival=step(li),nodes=range(name,end);
      if(!originals.has(rival)||effect(rival)||!rival.querySelector('[data-fdc-gauge="vies"]')||!nodes.length||unsafe(nodes))return false;
      const copy=build({name,healthOnly:true,auxiliary:true,noPortrait:true,out:out||crossed,
        health:{kind:'vitalité',val:hp,after:end===hp?[]:[end]},fields:[],parents:[],nodes,none:true});
      originals.get(copy).mirageEnd=li;
      return true;
    }
    if(!is(li,liSelector)||!mirageAbility(li)||li.querySelector('ul,ol,li,blockquote,q,.quote,.spoiler,.spoiler_content,[hidden],[inert],.bestiaire-champ,.vitalité,.vitesse,.dégâts')||!line(li.nextSibling)&&li.nextSibling)return false;
    const sep=step(li),next=step(sep);
    // Le séparateur du forum peut être centré. N'en faire une frontière
    // qu'entre le Mirage prouvé et une véritable carte adverse.
    const centered=is(sep,'div[align="center"]')&&sep.attributes.length===1&&!sep.children.length&&
      visibleMarker(sep,root);
    const ruled=(sep?.nodeType===3||centered)&&/^_{8,}$/.test(sep.textContent.trim());
    const team=ruled&&!centered&&mirageTeamSpeed(next,root);
    const rival=team?step(team):next;
    const rule=ruled&&is(rival,'[data-fdc]')&&originals.has(rival)&&
      (!team||rival.querySelector('.fdc-head > .fdc-stats > .vitesse'));
    // Un calcul positif peut terminer le dernier camp. Une annotation
    // suivie d’un récit ou une séparation sans rival restent ambiguës.
    const terminal=loss&&!zero&&!sep&&!publishedBefore2024(root)&&li.classList.contains('active')&&
      lastMirageLine(li,root);
    if(strongKO||terminal){
      if(strongKO&&(!rule||effect(rival)))return false;
      if(!archiveContext(root,true)||name.classList.length!==1||hp.classList.length!==1||
         !visibleMarker(name,root)||!visibleMarker(hp,root)||rawOpening.test(li.textContent)||!strictMirageLine(li))return false;
    }else if((centered||loss||team)&&(!rule||effect(rival)||name.classList.length!==1||hp.classList.length!==1||
       !readableChildren(li)||displayHidden(li)||
       !mirageDescription.test(li.textContent.trim())))return false;
    const peer=is(sep,'[data-fdc]')&&originals.has(sep);
    if(sep&&!boundary(sep)&&!rule&&!peer)return false;
    const tail=abilities(li,end);if(!tail||tail.partial||tail.last!==li)return false;
    const nodes=range(name,li);if(!nodes.length||unsafe(nodes))return false;
    const copy=build({name,healthOnly:true,auxiliary:true,noPortrait:true,out:out||crossed,health:{kind:'vitalité',val:hp,after:range(hp,end).slice(1)},fields:[],parents:[],nodes,...tail});
    if(rule)originals.get(copy).mirageEnd=sep;
    return true;
  }
  function archiveMirage(card){
    const root=card.closest('.postbody');
    const owner=card.dataset.personnage;
    const rule=owner==='dame ara'?'mirageAra':owner==='ehawee'?'mirageEhawee':null;
    const lune=owner==='lune'&&archiveContext(root,true)&&hasMirage(card);
    if(!lune&&(!rule||!exactTurn(root,rule,true))||!newFormatAllowed(card,true))return false;
    const abyss=owner==='dame ara'&&idSujet(root.ownerDocument.location?.pathname)==='5912';
    let n=step(card);
    if(lune&&is(n,'i,em')&&!n.attributes.length){
      const first=Array.from(n.childNodes).find(v=>!line(v)&&!blank(v));
      if(is(first,'strong.bestiaire-nom')&&key(first.textContent)==='mirage'||
         is(first,'span')&&!first.attributes.length&&/^Mirage\s*:\s*0$/i.test(first.textContent.trim()))n=first;
    }
    if(owner==='ehawee'&&is(n,'dl.codebox.spoiler')){
      let q=step(n);for(const label of ['mirage','rapidité']){
        if(q?.nodeType!==3||!/^\s*\*\s*$/.test(q.data)||!is(q.nextSibling,'em')||trim(q.nextSibling.textContent)!==label||q.nextSibling.nextSibling?.nodeType!==3||!/^\s*:\s*\S/.test(q.nextSibling.nextSibling.data)||!line(q.nextSibling.nextSibling.nextSibling))return false;
        q=step(q.nextSibling.nextSibling);
      }n=q;
    }
    const crossed=is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&is(n.firstChild,strike)&&!n.firstChild.attributes.length;
    const bar=crossed?n.firstChild:null,name=crossed?bar.firstChild:n,colon=name?.nextSibling,hp=colon?.nextSibling;
    const writtenKO=abyss&&is(hp,'strong.vitalité')&&hp.textContent.trim()==='K.O';
    if(!is(name,'strong.bestiaire-nom,strong.invocation')||name.attributes.length!==1||name.children.length||
       !/^(?:Mirage(?: d['’]Ehawee)?|Image rémanente)$/i.test(name.textContent.trim())||colon?.nodeType!==3||!/^\s*:\s*$/.test(colon.data)||
       !is(hp,vital)||hp.attributes.length!==1||hp.children.length||integer(hp.textContent)===null&&!writtenKO||
       crossed&&(bar.childNodes.length!==3||hp.textContent.trim()!=='0'))return false;
    // Les deux libellés historiques peuvent citer Ehawee, y compris dans
    // la ligne de description. L'adresse seule ne désigne pas le propriétaire.
    if(owner!=='ehawee'&&/^Mirage d['’]Ehawee$/i.test(name.textContent.trim()))return false;
    let last=crossed?n:hp,rows=null,next=step(last);
    if(!crossed&&/^Image rémanente$/i.test(name.textContent.trim())){
      if(owner!=='ehawee'||next?.nodeType!==3||!/^\s*\*\s*$/.test(next.data)||!is(next.nextSibling,'em')||next.nextSibling.attributes.length||
         trim(next.nextSibling.textContent)!=='mirage'||next.nextSibling.nextSibling?.nodeType!==3||
         !/^\s*:\s*Subit les dégâts à la place d['’]Ehawee\.\s*$/i.test(next.nextSibling.nextSibling.data))return false;
      last=next.nextSibling.nextSibling;rows=[{parts:range(next,last).map(v=>v.cloneNode(true)),unknown:true}];next=step(last);
    }
    if(next&&!boundary(next)&&!is(next,'[data-fdc]')&&!(is(next,'div[align="center"]')&&/^[-–—]{3,}$/.test(next.textContent.trim())&&!next.children.length))return false;
    // L’Avatar appartient à Dame Ara. Dans les abysses, Urua suit
    // directement le double. À l’Est, une séparation précède le Naga.
    if(owner==='dame ara'&&(abyss||nagaTopics.has(idSujet(root.ownerDocument.location?.pathname)))){
      const rival=abyss?next:step(next);
      if(publishedBefore2024(root)||crossed||!is(name,'strong.bestiaire-nom')||name.classList.length!==1||
         key(name.textContent)!=='mirage'||!visibleMarker(name,root)||!visibleMarker(hp,root)||
         hp.className!=='vitalité'||hp.textContent.trim()!=='1000'&&!writtenKO||
         abyss&&(!is(hp,'strong.vitalité')||!is(next,'[data-fdc]')||!next.querySelector('.fdc-stats .vitesse')||
           !next.querySelector('.fdc-stats .dégâts'))||
         !abyss&&(!is(next,'div.combat-séparation')||!mirageDivider(next,root))||!originals.has(rival)||
         rival.dataset.personnage!==(abyss?'urua':'naga primitif')||!Array.from(card.querySelectorAll(':scope > ul > li')).some(li=>
           !displayHidden(li)&&readableChildren(li)&&is(li.firstElementChild,'em')&&
           trim(li.firstElementChild.textContent)==='avatar de la guerrière de magnésie'&&
           /:\s*Crée une image rémanente du personnage qui possède 50% de la vitalité \(maximum 1000\) de son porteur\./i.test(li.textContent)))return false;
    }
    const nodes=crossed?[n]:range(name,last);if(!nodes.length||unsafe(nodes))return false;
    const label=name.ownerDocument.createElement('span');label.className='bestiaire-champ';label.textContent='Capacités spéciales';
    build({auxiliary:true,healthOnly:true,noPortrait:true,name,out:crossed||hp.textContent.trim()==='0'||writtenKO,health:{kind:'vitalité',val:hp,after:[]},fields:[],parents:crossed?[n,bar]:[],nodes,none:!rows,label,rows});
    return true;
  }
  function readProtections(card,vulture){
    if(!originals.has(card)||card.closest('[hidden],[inert],li,ul,ol,s,del,strike'))return;
    if(card.dataset.personnage==='gealbhan'&&hasMirage(card)&&sandMirror(card))return;
    if(directNamedMirage(card,vulture)||partyMirage(card))return;
    if(archiveMirage(card)||explorerMirage(card))return;
    const rows=[];
    let name=step(card);
    if(is(name,'span')&&!name.attributes.length&&name.childNodes.length===1&&is(name.firstChild,strike)&&
       !name.firstChild.attributes.length&&name.firstChild.childNodes.length===3&&hasMirage(card)){
      const bar=name.firstChild,actor=bar.firstChild,hp=bar.lastChild;
      const after=step(name);
      if(bareName(actor)&&active(actor)&&readableChildren(actor)&&is(actor,'.bestiaire-nom,.invocation')&&actor.textContent.trim().match(/^(?:image rémanente|mirage)$/i)&&
         bar.childNodes[1].nodeType===3&&/^\s*:\s*$/.test(bar.childNodes[1].data)&&
         is(hp,vital)&&active(hp)&&!hp.children.length&&zeroEffect.test(hp.textContent.trim())&&
         (!after||boundary(after)||is(after,'[data-fdc]'))){
        build({auxiliary:true,name:actor,out:true,healthOnly:true,health:{kind:'vitalité',val:hp,after:[]},
          fields:[],parents:[name,bar],nodes:[name],none:true});return;
      }
    }
    while(is(name,'strong')&&line(name.previousSibling)){
      const label=key(name.textContent),colon=name.nextSibling,hp=colon?.nextSibling;
      if(!active(name)||!label||siegeEngine(label)||label.length>100||name.children.length||
         (name.attributes.length&&!bareName(name))||name.hasAttribute('data-fdc-effect')||
         !/^\s*:\s*$/.test(colon?.data||'')||colon.nodeType!==3||
         !is(hp,vital)||!active(hp)||hp.children.length||stat(hp)!=='vitalité'||
         (hp.nextSibling&&!line(hp.nextSibling))||hp.hasAttribute('data-fdc-effect'))return;
      const named=label.match(/^(?:mirage|image) d(?:e |')(.+)$/);
      if(named&&is(name,'.invocation')){
        if(!rows.length)namedMirage(card,name,hp,named[1]);
        return;
      }
      if(integer(hp.textContent)===null)return;
      const next=step(hp),between=is(next,'[data-fdc]')&&originals.has(next);
      // Le Mirage conserve sa vérification particulière et sa ligne d'effet.
      if(label==='mirage'){
        if(rows.length||!is(name,'.bestiaire-nom')||!hasMirage(card)||
           (next&&!boundary(next)&&!between))return;
        decorate(name,'data-fdc-effect','mirage');
        decorate(hp,'data-fdc-effect','mirage');
        return;
      }
      rows.push({auxiliary:true,name,health:{kind:'vitalité',val:hp,after:[]},
        fields:[],parents:[],nodes:[name,colon,hp],none:true});
      name=next;
      if(!name||boundary(name)||between){
        // Entre deux fiches, le libellé est libre. En bout de camp, conserver
        // les contrôles d'appartenance des images et des mirages.
        if(!between&&(hasMirage(card)||rows.some(row=>{
          const id=key(row.name.textContent);
          return id.startsWith('image de ')&&id.slice(9)!==card.dataset.personnage;
        })))return;
        for(const row of rows)build(row);
        return;
      }
    }
  }
