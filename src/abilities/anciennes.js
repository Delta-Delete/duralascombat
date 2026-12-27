  // Un ancien effet peut précéder une fiche déjà barrée, ou une image
  // rémanente à une seule mesure. Ne jamais absorber cette seconde fiche.
  function endOfOldPowers(n){
    if(archivedAbilityEnd(n)||is(n,'[data-fdc]')&&originals.has(n))return true;
    if(is(n,'div.combat-vaincu')&&n.attributes.length===1)n=firstAfterBreaks(n);
    else if(is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&is(n.firstChild,strike)&&
            !n.firstChild.attributes.length)n=firstAfterBreaks(n.firstChild);
    return is(n,'strong[class],span.bestiaire-nom')&&!stat(n)&&!n.children.length&&
      !!n.textContent.trim()&&!displayHidden(n)&&stat(step(n))==='vitalité';
  }
  // Les effets isolés sans puce suivent un triplet complet. Le combattant
  // suivant ou la séparation des camps délimite la fin de la rubrique.
  function isolatedItalicPowers(root,head,label,fields){
    const first=step(label),name=head.name;
    const infected=is(first,'em')&&first.className==='hardcore'&&first.attributes.length===1;
    if(!infected&&(!is(first,'i')||first.attributes.length))return;
    if(!line(label.previousSibling)||!abilityText(label.nextSibling,/^:$/)||
       !combatDetail(label)||!visibleMarker(first,root)||publishedBefore2024(root)||label.closest('li,ul,ol')||
       name.parentElement!==label.parentElement||name.children.length||name.attributes.length!==1||
       fields.length!==2||fields[0].kind!=='vitesse'||fields[1].kind!=='dégâts'||
       legacyTriplet(step(name),true)?.last!==fields[1].val)return;
    function nextActor(after){
      if(!line(after.nextSibling))return;
      const actor=step(after),row=legacyTriplet(step(actor));
      if(row&&row.name===actor&&!actor.children.length&&actor.attributes.length===1&&
         range(actor,row.last).every(n=>n.nodeType!==1||visibleMarker(n,root)))return actor;
    }
    // Le marqueur autonome des Korbal n'est pas une puce active. Le
    // point est un nœud distinct et la rayure porte sur la fiche entière.
    if(infected){
      const dot=first.nextSibling,bar=head.crossed,after=bar?bar.parentElement:dot,hp=step(name);
      if(!is(name,'strong.bestiaire-nom')||name.classList.length!==1||!bar&&integer(hp.textContent)===0||
         ![hp,fields[0].val,fields[1].val].every(n=>!n.children.length&&integer(n.textContent)!==null)||
         label.className!=='bestiaire-champ'||trim(label.textContent)!=='capacités spéciales'||
         label.nextSibling.nextSibling!==first||first.childNodes.length!==1||!abilityText(first.firstChild,/^infecté$/i)||
         !abilityText(dot,/^[.]$/)||rawProtected?.has(dot)||bar&&bar.lastChild!==dot)return;
      const next=profileNext(after);
      const divider=is(next,'div.combat-séparation')&&next.attributes.length===1&&!next.childNodes.length&&visibleMarker(next,root);
      if(!divider&&!(is(next,'strong.bestiaire-nom')&&nextActor(after)===next))return;
      return {label,last:dot,rows:[{parts:[first,dot],unknown:true}]};
    }
    // Charge est publiée sans deux-points. La barre éventuelle concerne
    // le combattant, elle ne donne aucun état à sa capacité.
    if(is(name,'strong.bestiaire-nom')&&key(name.textContent)==='phacochère'){
      const desc=first.nextSibling,bar=head.crossed,after=bar?bar.parentElement:desc;
      if(label.nextSibling.nextSibling!==first||first.children.length||key(first.textContent)!=='charge'||
         desc?.nodeType!==3||rawProtected?.has(desc))return;
      const sentence=/^ +La première attaque inflige \d{1,8} de dégâts\.([\s\S]*)$/i.exec(desc.data);
      if(!sentence)return;
      // Un « Butin : … » sur la même ligne n'est pas le titre de la capacité.
      if(sentence[1].trim()||desc.nextSibling&&!line(desc.nextSibling))
        return {none:true,last:fields[1].val,partial:true};
      if(bar&&bar.lastChild!==desc||!is(nextActor(after),'strong.bestiaire-nom'))return;
      return {label,last:desc,rows:[{parts:[first,desc],unknown:true}]};
    }
    // Le Seigneur de guerre donne un ordre de ciblage après ses deux
    // effets. Vérifier la cible déjà lue et le renfort annoncé juste après.
    if(!is(name,'strong.humain')||key(name.textContent)!=="seigneur de guerre swen'jah"||head.crossed||
       !line(first.previousSibling)||!line(first.nextSibling)||
       !abilityText(first.firstChild,/^[-–—]\s+Ralliement Swen['’]gah\s*:\s*\S/iu)||
       !abilityText(first.querySelector('br')?.nextSibling,/^[-–—]\s+Pluie de flèches\s*:\s*\S/iu))return;
    const target=first.nextSibling.nextSibling,frame=name.parentElement;
    if(!abilityText(target,/^Cible [\p{L} ’'-]{1,60}$/iu)||rawProtected?.has(target))return;
    const foe=key(target.data.trim().slice(6)),reinforcement=nextActor(target);
    if(!is(reinforcement,'strong.humain')||!/^pillard swen'jah \d+ \(ralliement\)$/.test(key(reinforcement.textContent))||
       !Array.from(frame.children).some(n=>is(n,'[data-fdc]')&&originals.has(n)&&n.dataset.personnage===foe))return;
    const result=archiveExplicitRows(label,first,trim(label.textContent),false,target);
    if(result?.last!==first||result.list?.children.length!==2)return;
    // Vérifier la ligne entière, même si une balise sépare le titre ajouté
    // de sa ponctuation. Seul le triplet du renfort comporte des deux-points.
    const [rally,arrows]=result.list.children;
    const stats=/\(vie\s*:\s*\d{1,8}\s*;\s*dégâts\s*:\s*\d{1,8}\s*;\s*vitesse\s*:\s*\d{1,8}\)/i;
    const single=text=>/^[^:]+:[^:]+$/.test(text)&&!/\s[-–—]\s/.test(text.trim());
    if(single(rally.textContent.replace(stats,''))&&single(arrows.textContent))return result;
  }

  // Dans ces tours, les rubriques en italique finissent sur trois tirets
  // isolés, juste avant le combattant suivant. Le bloc barré se termine
  // avant les tirets. Son état de combat ne donne aucun état à sa capacité.
  function italicArchiveRows(label,first){
    if(!archiveHas(label.closest('.postbody'),'capacitesItaliques')||!combatDetail(label)||
       !line(label.previousSibling)||!abilityText(label.nextSibling,/^:$/)||label.nextSibling.nextSibling!==first)return;
    function afterLine(n){
      let next=n.nextSibling;
      if(!line(next))return;
      while(neutralBreak(next))next=next.nextSibling;
      return next;
    }
    const bar=label.parentElement,crossed=is(bar,strike),rows=[];
    let title=first,last;
    while(plainEmphasis(title)&&rows.length<60){
      const desc=title.nextSibling;
      if(title.children.length||title.textContent.includes(':')||!description(desc)||
         rawProtected?.has(desc)||desc.data.includes('\n'))return;
      const parts=[title,desc],tag=desc.nextSibling;
      if(is(tag,'font[color]')){
        if(tag.attributes.length!==1||tag.children.length||!active(tag)||
           !/^\[activée?\]$/iu.test(tag.textContent.trim()))return;
        parts.push(tag);
      }
      // Normaliser la mention historique uniquement pour le lecteur commun.
      // Le texte et les balises d'origine sont déplacés tels quels.
      const value=legacyTextEntry(parts.map(n=>n.textContent).join('').replace(/\[activée?\]\s*$/iu,'[active]'));
      if(!value||value.note)return;
      const {text,...flags}=value;
      rows.push({parts,crossed,...flags});
      last=parts.at(-1);
      title=afterLine(last);
    }
    if(crossed){
      const shell=bar.parentElement;
      if(last.nextSibling||bar.attributes.length||!is(shell,'span')||shell.attributes.length||shell.childNodes.length!==1)return;
      title=afterLine(shell);
    }
    if(!abilityText(title,/^---$/)||rawProtected?.has(title))return;
    const next=afterLine(title);
    if(!bareName(next)||!legacyTriplet(step(next)))return;
    return {label,last,rows};
  }
  // Ces indications n'existent que juste après un intitulé de capacités.
  // Une mention de vitesse dans un effet ne fournit jamais une statistique.
  function oldPowerNote(label,first){
    // Le type en italique et la phrase qui le suit forment une seule note.
    // Les deux fermetures orphelines restent dans le message, avant la copie.
    if(is(first,'i')){
      const root=label.closest('.postbody'),text=first.nextSibling;
      if(!root||publishedBefore2024(root)||trim(label.textContent)!=='capacités spéciales'||
         !abilityText(label.nextSibling,/^:$/)||label.nextSibling.nextSibling!==first||
         !visibleMarker(first,root)||first.attributes.length||first.children.length||
         !/^[\p{L}][\p{L} ’'-]{0,59}$/u.test(first.textContent.trim())||
         !abilityText(text,/^n['’]utilise pas de dé\.?$/i)||rawProtected?.has(text))return;
      const end=profileNext(text);
      if(!abilityText(end,/^\[\/i\]\[\/i\]$/i)||rawProtected?.has(end))return;
      const box=profileNext(end);
      if(!profileCode(box)||displayHidden(box.lastElementChild)||!box.lastElementChild.textContent.trim()||
         !/^code\b/i.test(box.firstElementChild.textContent.trim())||
         Array.from(box.querySelectorAll('code')).some(displayHidden))return;
      const peers=Array.from(label.parentElement.children);
      if(!peers.some(divider=>opposition(divider)&&simpleRule(divider)&&visibleMarker(divider,root)&&
         (versus(divider.textContent)||is(divider,'div.bestiaire-séparation')&&!divider.childNodes.length)&&
         peers.some(n=>originals.has(n)&&n.compareDocumentPosition(divider)&4)&&
         peers.some(n=>is(n,vital)&&divider.compareDocumentPosition(n)&4&&n.compareDocumentPosition(label)&4)))return;
      return {label,last:text,rows:[{parts:[first,text],note:true}],partial:true};
    }
    if(first.nodeType!==3||rawProtected?.has(first)||first.previousSibling!==label||first.nextSibling&&!line(first.nextSibling))return;
    const value=first.data.trim().replace(/^:\s*/,'');
    const next=step(first);
    if(/^(?:non\.?|\/\/)$/i.test(value)){
      const initiative=abilityText(next,/^[^:\n]{1,125}\b(?:démarre le combat|encha[iî]ne),? étant (?:le|la) plus rapide\.$/i)&&
        !step(next)&&range(first,next).filter(line).length>1;
      if(initiative||archivedAbilityEnd(next))return {last:first,none:true};
    }
    if(/^vitesse\s*:\s*attaque deux fois sur [\p{L} ,’'-]{1,80}\.?$/iu.test(value)&&archivedAbilityEnd(next))
      return {label,last:first,rows:[{text:value,unknown:true}]};
    if(/^utilise les partitions magiques\.?$/i.test(value)){
      const heading=detailBlock(next);
      if(heading&&/^(?:liste des )?partitions magiques$/i.test(trim(heading.textContent))&&archivedAbilityEnd(step(next)))
        return {label,last:next,rows:[{parts:[value,next],note:true}]};
    }
    if(/^le corrompu gagne \d{1,3}% de vitalité par tour\. en contrepartie, il perd \d{1,3}% de vitesse\/tour\.$/i.test(value)&&
       abilityText(next,/^vitesse macabre\s*:\s*\S[^\n]{1,400}$/i)&&(!next.nextSibling||line(next.nextSibling))&&archivedAbilityEnd(step(next)))
      return {label,last:next,rows:[{text:value,note:true},{parts:[next],unknown:true}]};
  }
  // Les anciennes puces utilisent une étoile ou une croix, puis un titre en
  // italique et une description. Toute la série doit être reconnue. Conserver
  // les nœuds du forum, notamment les images de lames et les volets repliables.
  const oldEquipment=/^(?:\([\p{L}0-9 ’'-]{1,72}\)|\[panoplie\])\s*:/iu;
  function markedOldPowers(label,first){
    const bullet=n=>(abilityText(n,/^:?\s*[×*]$/u)||abilityText(n,/^:?\s*x$/u)&&
      plainEmphasis(n.nextSibling)&&abilityText(n.nextSibling.nextSibling,oldEquipment))&&!rawProtected?.has(n);
    const text=nodes=>nodes.map(n=>n.textContent).join('').trim();
    const crossed=n=>is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&
      is(n.firstChild,strike)&&!n.firstChild.attributes.length;
    function simple(n){
      if(n.nodeType===3)return !n.data.includes('\n')&&!rawProtected?.has(n);
      if(rawProtected?.has(n))return false;
      if(suitImage(n)&&n.classList.length===1&&/^https:\/\//i.test(n.getAttribute('src')||''))return true;
      if(is(n,'span.poison')&&n.attributes.length===1&&!n.children.length&&/^\d{1,8}$/.test(n.textContent))return true;
      if(is(n,'font[color]')&&n.attributes.length===1&&/^\d{1,8}$/.test(n.textContent)&&!n.children.length&&
         /^(?:red|green|#[0-9a-f]{6})$/i.test(n.getAttribute('color')))return true;
      return is(n,'strong,b,span,i,em,s,strike,del')&&!n.attributes.length&&n.textContent.trim()&&
        Array.from(n.querySelectorAll('*')).every(e=>is(e,'strong,b,span,i,em,s,strike,del')&&!e.attributes.length);
    }
    function run(start){
      const parts=[];
      for(let n=start;n&&!line(n)&&!is(n,'dl');n=n.nextSibling){
        if(!simple(n)||parts.length>=32)return;
        parts.push(n);
      }
      if(parts.length&&text(parts).length<=1800)return parts;
    }
    // Une série de tours ou des pertes parallèles appartiennent à la ligne
    // annoncée. Aucune autre phrase ne rejoint l’effet par simple proximité.
    function continuation(parts,patterns){
      for(const pattern of patterns){
        const br=parts.at(-1).nextSibling;
        if(!line(br)||br.attributes.length)return false;
        const lineParts=run(br.nextSibling);
        if(!lineParts||!pattern.test(suitLine(lineParts)))return false;
        parts.push(br,...lineParts);
      }
      return true;
    }
    const rows=[],marked=!plainEmphasis(first);
    let cursor=first,last,source=false;
    while(rows.length<60){
      if(marked&&crossed(cursor)){
        const bar=cursor.firstChild;
        const tag=cursor.nextSibling;
        const used=abilityText(tag,/^\[utilisée?\]$/iu)&&!rawProtected?.has(tag)&&line(tag.nextSibling);
        if(!bullet(bar.firstChild)||bar.childNodes.length!==3||bar.children.length!==1||!oldDescription(bar.children[0],bar.lastChild)||
           bar.children[0].children.length||!used&&!line(tag)||!simple(cursor))return;
        rows.push(used?{parts:[cursor,tag],used:true}:{parts:[cursor],unknown:true});
        last=used?tag:cursor;cursor=step(last);continue;
      }
      if(marked?!bullet(cursor):!plainEmphasis(cursor))break;
      const head=marked?cursor.nextSibling:cursor;
      // Une puce HTML peut avoir conservé son étoile de liste.
      if(legacyPlainItem(head)&&head.childNodes.length===2&&oldDescription(head.firstChild,head.lastChild)&&
         !head.firstChild.children.length&&(!head.nextSibling||line(head.nextSibling))){
        rows.push({native:head});last=head;cursor=step(last);continue;
      }
      const full=crossed(head),title=full?head.firstChild.firstChild:head;
      if(!is(title,'em,i')||title.attributes.length||!title.textContent.trim()||title.textContent.length>180)return;
      const parts=run(head);
      if(!parts)return;
      const content=text(parts),rest=content.slice(title.textContent.trim().length).trim();
      const whole=title.childNodes.length===1&&crossed(title.firstChild)&&/^(?:\[appliquée?\]|\{(?:appliquée?|dissipée?)\})$/iu.test(rest);
      const colon=/:\s*$/.test(title.textContent),origin=oldEquipment.test(rest);
      if(!whole&&(title.children.length||!colon&&!rest.startsWith(':')&&!origin))return;
      if(origin)source=true;
      const body=rest.replace(oldEquipment,'').replace(/^:\s*/,'').trim();
      if(!body&&!whole){
        const next=step(parts.at(-1)),heading=detailBlock(next);
        if(heading&&/^(?:spoiler|effet)$/i.test(trim(heading.textContent))){
          parts.push(...range(parts.at(-1).nextSibling,next));
        }else if(!continuation(parts,[/^-?\s*[♠♥♦♣]\s*:\s*\S.+$/u]))return;
        if(abilityText(step(parts.at(-1)),/^\[dispara[iî]t si l['’]arlequin est k\.?o\.?\]$/i)&&
           !continuation(parts,[/^\[dispara[iî]t si l['’]arlequin est k\.?o\.?\]$/i]))return;
      }else if(/^tour 1\s*:\s*invoque\b/i.test(body)&&/deck d['’]invocation/i.test(title.textContent)){
        if(!continuation(parts,[2,3,4].map(i=>new RegExp('^Tour '+i+' *: *invoque .+$','i')).concat(
          /^\d{1,2} [\p{L} -]{1,36} maximum en même temps\.(?: Les invocations disparaissent si l['’]Arlequin est K\.O\.\)?)?$/iu)))return;
      }else if(/enlèvent\s*:\s*$/i.test(body)){
        if(!continuation(parts,['vitalité','vitesse','dégâts'].map(k=>new RegExp('^- *[0-9]{1,8}/tour en '+k+' [(]max [0-9]{1,8}[)][.]$','i'))
          .concat(/^De plus les effets des potions .{1,140}\.$/i)))return;
      }
      // Garder le volet de partitions entier avec la ligne qui l'annonce.
      // Les balises [break] littérales restent visibles et ne donnent aucun état.
      const following=step(parts.at(-1)),heading=detailBlock(following);
      if(marked&&/\bpartitions?\b/i.test(body)&&heading&&/^partitions?\s*:?$/i.test(heading.textContent.trim())){
        parts.push(...range(parts.at(-1).nextSibling,following));
      }
      // Une valeur corrigée dans une partie de la phrase ne consomme pas
      // toute la capacité. N’appliquer « utilisé » qu’à l’effet barré entier.
      const suffix=/^\.?\s*(?:\[appliquée?\]|\{(?:appliquée?|utilisée?|bloquée?)\})$/i;
      const prefix=head.nextSibling;
      const struck=whole||full&&suffix.test(text(parts.slice(1)))||
        (abilityText(prefix,colon?/^$/:/^:$/)||origin&&abilityText(prefix,oldEquipment)&&/:\s*$/.test(prefix.data))&&
        crossed(prefix.nextSibling)&&suffix.test(text(parts.slice(3)));
      const flags=legacyStateFlags(content);
      if(struck&&/\{bloquée?\}$/i.test(content))rows.push({parts,blocked:true});
      else if(struck&&/(?:\[appliquée?\]|\{(?:appliquée?|utilisée?)\})$/i.test(content))rows.push({parts,used:true});
      else rows.push({parts,...flags});
      last=parts.at(-1);cursor=step(last);
      if(last===following&&heading&&abilityText(cursor,/^\[break\]\s*\*$/i)){
        const name=cursor.nextSibling,desc=name?.nextSibling;
        if(!plainEmphasis(name)||!oldDescription(name,desc)||!abilityText(desc,/^:\s*[^\[\]\n]{1,600}\[\/break\]$/iu)||
           !line(desc.nextSibling)||![cursor,name,desc].every(simple)||rows.length>=60)return;
        rows.push({parts:[cursor,name,desc],unknown:true});
        last=desc;cursor=step(last);
      }
    }
    // Sans puce, exiger la borne d’une fiche barrée ou le nom d’un
    // équipement et une seconde capacité. Une phrase isolée reste intacte.
    if(!marked&&!is(cursor,'span,div.combat-vaincu')&&!(source&&rows.length>=2))return;
    if(rows.length&&endOfOldPowers(cursor))return {label,last,rows};
  }
  // Forumactif peut rouvrir les rayures à l'intérieur des puces. Déplacer
  // les puces elles-mêmes conserve les événements et les volets du forum.
  function spanAbilities(label,box){
    if(!is(box,'span')||box.attributes.length||!abilityHeading(label)||!combatDetail(label)||
       !line(box.previousSibling)||!endOfOldPowers(step(box))||unsafe([box])||
       box.querySelector('.bestiaire-champ,.vitalité,.vitesse,.dégâts,.titre,.combat-séparation,.bestiaire-séparation,ul,ol,blockquote,code,pre,q'))return;
    const loose=[];
    for(const n of box.childNodes){
      if(neutralBreak(n)||is(n,'strike')&&!n.attributes.length&&!n.childNodes.length)continue;
      if(!is(n,liSelector)||n.attributes.length!==1||displayHidden(n)||n.querySelector('li')||
         !Array.from(n.querySelectorAll('dl')).every(roundSpoiler))return;
      const title=is(n.firstChild,'strike')?n.firstChild.firstChild:n.firstChild;
      if(!simpleTitle(title)||displayHidden(title)||!description(title.nextSibling))return;
      loose.push(n);
    }
    if(loose.length)return {label,last:box,listWrapper:box,loose};
  }
