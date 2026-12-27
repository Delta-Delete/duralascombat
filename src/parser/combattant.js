  // @include parser/aura.js
  // @include parser/fiches.js
  function parse(hp,root,hunt,fiche=false,round=false){
    if(stat(hp)!=='vitalité'||hp.closest(excluded))return;
    if(concealed(hp,root))return;
    const head=heading(hp,root,hunt)||(!fiche&&(dungeonHeading(hp,root)||specializationHeading(hp,root)))||(round&&roundHead(hp,root));
    if(!head||!visibleMarker(head.name,root))return previewField(root,hp,'name');
    if(siegeEngine(head.name.textContent))return;
    if(head.role&&!visibleMarker(head.role,root))return;
    const health=readField(hp,null,'vitalité',fiche);
    const conditional=health.after.length&&conditionalDefeat(health.after,root);
    if(!fiche&&!conditional&&oldProtectionNotes.has(hp)&&hp.textContent==='0'&&key(head.name.textContent)==='mirage'){
      head.out=true;head.retired=false;head.auxiliary=true;
    }
    if(head.out&&conditional){
      head.out=false;
      head.retired=!!head.crossed;
    }
    if(!fiche&&attestedDefeat(hp,head.name,root)){head.out=true;head.retired=false;}
    // Un zéro suivi d’un modificateur reste actif sauf si la fiche entière
    // est barrée ou si le juge a écrit explicitement un état de défaite.
    if(head.crossed&&!conditional&&zeroEffect.test(effective(hp))){
      head.out=true;head.retired=false;
    }
    if(head.end===hp&&/^0(?:\s*pv|\s*\(\d{1,8}\s*[-−+]\s*\d{1,8}\))?$/i.test(effective(hp))){
      const tail=[];
      let n=hp.nextSibling;
      while(n&&tail.length<5&&(n.nodeType===3||
          (is(n,'em,i,b,strong,span,font')&&!n.children.length&&!n.attributes.length))){
        tail.push(n);n=n.nextSibling;
      }
      if(line(n)&&tail.length&&ko(tail.map(v=>v.textContent).join(''))){
        health.after=tail;health.end=tail.at(-1);head.out=true;head.retired=false;
      }
    }
    if(!fiche&&head.end===hp&&health.end===hp&&newFormatAllowed(hp)){
      const a=hp.nextSibling,b=a?.nextSibling,c=b?.nextSibling,notice=step(hp);
      if(a?.nodeType===3&&/^\s*\([−-]\s*$/.test(a.data)&&is(b,'strong.dégâts')&&b.attributes.length===1&&
         !b.children.length&&/^\d+$/.test(b.textContent)&&visibleMarker(b,root)&&c?.nodeType===3&&
         /^\s*\/\s*t(?:our)?\s*\(non concerné(?:e)? T\d+ [^()\n]{1,60}\)\)\s*$/i.test(c.data)&&
         line(c.nextSibling)&&is(step(c),header)){
        health.after=[a,b,c];health.end=c;
      }else if(head.crossed&&is(notice,'i')&&!notice.attributes.length&&!notice.children.length&&
         /^décédé(?:e)?$/i.test(notice.textContent.trim())&&visibleMarker(notice,root)&&
         !range(hp,notice).some(line)&&line(notice.nextSibling)&&is(step(notice),header)){
        health.end=notice;health.after=range(a,health.end);head.out=true;head.retired=false;
      }
    }
    if(round)roundHealth(root,head,health);
    // Le juge remplace les PV d'une tourelle arrêtée par son statut.
    // Ni une condition à côté du champ ni une ancienne valeur ne suffisent.
    if(!fiche&&!head.out&&!hp.children.length&&!health.after.length&&offlineStatus.test(hp.textContent.trim())&&
       is(head.name,'.invocation,.pnj,.bestiaire-nom,.bestiaire,.bestiaire-créature')&&
       /^(?:tourelle\b|[^()]+\(tourelle\b[^()]*\)$)/i.test(head.name.textContent.trim())){
      health.offline=true;
      head.retired=true;
    }
    let prior=head.end===hp?health.end:head.end;
    const fields=[];
    let label=step(prior);
    const interstitial=[];
    let legacyMirage=null;
    if(is(label,header)&&trim(label.textContent)==='mirage'){
      const value=step(label),next=step(value);
      if(is(value,'font[color]')&&value.attributes.length===1&&!value.children.length&&integer(value.textContent)!==null&&
         label.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(label.nextSibling.data)&&label.nextSibling.nextSibling===value&&
         line(value.nextSibling)&&is(next,header)&&trim(next.textContent)==='vitesse'&&stat(step(next))==='vitesse'){
        legacyMirage=range(label,value);prior=value;label=next;
      }else if(!fiche){
        const note=numericMirage(label,root,hp);
        if(note){legacyMirage=[label,note];prior=note;label=step(note)}
      }
    }
    if(is(label,'dl.codebox.spoiler')&&label.parentNode===prior.parentNode&&
       /^apparence\s*:?$/i.test(label.querySelector(':scope > dt')?.textContent.trim()||'')&&
       !unsafe([label])&&is(step(label),header)&&/^(?:vitesse|aura)$/.test(trim(step(label).textContent))){
      interstitial.push(label);prior=label;label=step(prior);
    }
    if(is(label,'strong.aura,span.aura')&&stat(label)==='aura'&&/^\d[\d\s]*$/.test(label.textContent.trim())&&
       !label.children.length&&label.previousSibling?.nodeType===3&&!label.previousSibling.data.trim()&&
       label.previousSibling.previousSibling===prior){
      const field=readField(label,label.ownerDocument.createTextNode('Aura'),'aura');
      fields.push(field);prior=field.end;label=step(prior);
    }
    if(label?.nodeType===3 && /^\s*[-–—]?\s*(?:aura(?: exaltée)?|absorption)\s*:\s*$/i.test(label.data)){
      const val=step(label),kind=stat(val);
      if(!['aura','absorption'].includes(kind)||!key(label.data).includes(kind))return;
      const field=readField(val,label,kind);
      fields.push(field);prior=field.end;label=step(prior);
    }
    let adjacent=false;
    while(label){
      // Les en-têtes bestiaire-champ peuvent aussi porter le nom du suivant.
      if(round&&is(label,'strong.bestiaire-champ')&&bareName(label)&&legacyTriplet(step(label))&&
         visibleMarker(label,root)&&visibleMarker(step(label),root)){
        adjacent=true;break;
      }
      const aura=crossedAura(label,root,fiche)||(round&&roundAura(label,root));
      if(aura){
        if(fields.some(f=>f.kind==='aura'))return;
        fields.push(aura);prior=aura.end;label=step(prior);continue;
      }
      if(!is(label,header)&&!(hunt?.contains(label)&&label.nodeType===3&&/^\s*(vitesse|dégâts?)\s*:\s*$/i.test(label.data)))break;
      const val=step(label),captionText=trim(label.textContent);let kind=stat(val);
      if((captionText==='aura exlatée'||captionText==='aura solaire'&&!fiche)&&!newFormatAllowed(label))return;
      // D’anciennes fiches utilisent la couleur des dégâts pour une autre action.
      if(kind==='dégâts'&&labels.absorption.test(captionText))kind='absorption';
      if(kind==='dégâts'&&labels.soin.test(captionText))kind='soin';
      if(!kind&&labels.aura.test(captionText)&&is(val,'font[color]')&&val.attributes.length===1&&
         /^(?:blue|dodgerblue|#0094de|#00b2ff|#0000ff)$/i.test(val.getAttribute('color'))&&
         !val.children.length&&integer(val.textContent)!==null&&newFormatAllowed(label)&&
         label.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(label.nextSibling.data)&&
         label.nextSibling.nextSibling===val&&line(val.nextSibling)&&is(step(val),header)&&trim(step(val).textContent)==='vitesse'){
        const f=readField(val,label,'aura',fiche),copy=val.ownerDocument.createElement('strong');
        copy.className='aura';copy.append(val.cloneNode(true));f.val=copy;
        fields.push(f);prior=f.end;label=step(prior);continue;
      }
      if(!kind)break;
      if(!labels[kind]?.test(captionText)&&!(fiche&&kind==='aura'&&captionText==='aura solaire'))return previewField(root,hp,'mismatch');
      if(fields.some(f=>f.kind===kind))return previewField(root,hp,'duplicate');
      let caption=label;
      if(label.nodeType===3){
        caption=hp.ownerDocument.createElement('span');
        caption.className='bestiaire-champ';caption.textContent=label.textContent.trim();
      }
      const f=readField(val,caption,kind,fiche);
      fields.push(f);prior=f.end;label=step(prior);
    }
    // Les libellés sont remplacés par des pictogrammes. Une valeur masquée
    // ou un libellé illisible doit conserver sa présentation d'origine.
    if(fields.some(f=>!active(f.val)||f.label?.nodeType===1&&!visibleMarker(f.label,root)))return previewField(root,hp,'hidden');
    const core=fields.filter(f=>f.kind==='vitesse'||f.kind==='dégâts'||f.kind==='absorption'&&!fields.some(x=>x.kind==='dégâts')||f.kind==='soin'&&!fields.some(x=>['dégâts','absorption'].includes(x.kind)));
    if(core.length!==2)return previewField(root,hp,!core.some(f=>f.kind==='vitesse')?'speed':'action');
    if(core[0].kind!=='vitesse'){
      if(fiche||fields.length!==2||core[0].kind!=='dégâts'||core[1].kind!=='vitesse'||
         !newFormatAllowed(hp)||!exactTurn(root,'degatsAvantVitesse',true))return previewField(root,hp,'order');
      // Inverser les champs complets. Les notes et les modificateurs restent liés à leur valeur.
      fields.reverse();
    }
    let note=null;
    if(is(label,'i,em')&&!label.attributes.length&&!label.children.length&&
       /^\s*\([^()]{1,150}\)\s*$/.test(label.textContent)&&is(step(label),header)){
      note=prior=label;label=step(prior);
    }
    let tail=adjacent?{none:true,last:prior}:
      (!fiche&&(armyRoles.get(hp)?.powers||sharkGaps.get(label)||skarnEffects(root,hp,prior,label)||oldDuelEffects(root,label)||
        partyPowers(root,head,label,fields)||enclosedDeck(root,head,label)||
        abilityHeading(label)&&isolatedItalicPowers(root,head,label,fields)))||abilities(label,prior,!fiche);
    if(!fiche&&tail?.partial)tail=dashedDuelRows(root,head,label,fields)||tail;
    if(fiche&&(!tail||tail.partial))tail=profileAbilities(root,label,head.parents)||tail;
    if(!tail&&!fiche&&is(label,'li[class="capacité_spéciale_"]')&&label.attributes.length===1&&
       simpleTitle(label.firstChild)&&description(label.firstChild.nextSibling)&&!step(label.firstChild.nextSibling)&&
       visibleMarker(label,root)&&line(label.previousSibling)&&is(step(label),'.combat-séparation')&&
       simpleRule(step(label))&&versus(step(label).textContent)&&newFormatAllowed(label)&&archiveContext(root,true)){
      const heading=hp.ownerDocument.createElement('span');
      heading.className='bestiaire-champ';heading.textContent='Capacités spéciales';
      head.parents.push(label);
      tail={label:heading,last:label,rows:[{unknown:true,parts:Array.from(label.childNodes)}]};
    }
    const capture=!tail&&!fiche&&lassoGauge(root,head.name,health,fields,label);
    if(capture)tail={last:label,list:label};
    if(!tail&&!fiche)tail=actorDetails(root,label,prior,interstitial);
    if(round&&(!tail||tail.none&&is(label,'u')))tail=roundDetails(root,head,label,prior,interstitial)||tail;
    // Dans le répertoire, une liste trop mal structurée peut rester native sous
    // une fiche de statistiques valide. Ne jamais absorber la liste de force.
    if(!tail&&is(label,header)&&/^(?:capacités?(?: spéciales?(?: active[s]?)?)?|bonus)$/.test(trim(label.textContent))&&(fiche||legacyAbilityStart(step(label))))
      tail={last:prior,none:true,partial:true};
    if(!tail||tail.label?.nodeType===1&&!visibleMarker(tail.label,root))return previewField(root,hp,'tail');
    if([...fields.map(f=>f.label),tail.label].some(n=>n?.querySelector?.('a,img,svg,i.icon,button')))return;
    if(tail.implicit){
      if(![health,...fields].some(f=>f.after.some(n=>is(n,'span.récompense'))))return;
      tail.label=hp.ownerDocument.createElement('span');
      tail.label.className='bestiaire-champ';tail.label.textContent='Bonus';
    }
    if(!fiche&&tail.rows&&clanLabels.has(tail.label))tail.rows=clanStatuses(tail.rows);
    if(!fiche&&key(head.name.textContent)==='vynotyx primaire'&&tail.rows&&
       exactTurn(root,'vynotyx',true)){
      // A recovered historical line has no native state unless the text explicitly says so.
      tail.rows=tail.rows.map(row=>{
        if(row.note||row.unknown||row.used||row.inactive||row.blocked||row.stolen||row.active||row.imblocable)return row;
        const text=(row.text||row.parts?.map(n=>n.textContent).join('')||'').trim();
        const flags=legacyTextEntry(text);
        if(flags){const {text:ignored,...state}=flags;return {...row,...state};}
        return {...row,unknown:true};
      });
    }
    let nodes=range(head.start,tail.last);
    if(!nodes.length||unsafe(nodes))return;
    if(head.crossed){
      // Ne sortir du texte barré que si les deux enveloppes contiennent une
      // seule fiche entière. Un autre texte ou une autre fiche reste intact.
      const content=new Set(nodes),outer=head.crossed.parentElement;
      const rest=Array.from(head.crossed.childNodes).filter(n=>!content.has(n)&&!line(n)&&!blank(n));
      if(rest.length){
        // Les decks d'une fiche barrée sont parfois placés après les capacités.
        // Déplacer uniquement les spoilers entiers qui suivent la dernière ligne.
        if(!rest.every(n=>is(n,'dl.codebox.spoiler')&&(tail.last.compareDocumentPosition(n)&4)&&
          !n.querySelector('form,script,style,[data-fdc]')))return;
        head.trailingSpoilers=rest;
      }
      head.parents.push(outer,head.crossed);
      nodes=[outer];
      // Les statistiques seules sont barrées, la liste reste hors de la barre.
      const next=step(outer);
      if(tail.none&&!tail.partial&&untitledList(next)){
        nodes=range(outer,next);
        tail=abilities(next,outer,!fiche);
      }
    }
    const rate=capture||!fiche&&tameRate(root,head.name,health,fields);
    return {...head,...tail,health:rate||health,fields,nodes,note,interstitial,legacyMirage};
  }

  // Variantes conservées à la suite d'un triplet confirmé. Le libellé,
  // les descriptions et les spoilers restent des nœuds du message.
  function actorDetails(root,label,prior,extra){
    if(!is(label,header)||!newFormatAllowed(label)||!active(label)||!archiveContext(root,true)||
       unsafe([label])||label.attributes.length!==1)return;
    const topic=n=>is(n,header)&&combatDetail(n)&&trim(n.textContent)==='capacités spéciales';
    const next=step(label);
    if(trim(label.textContent)==='stockage danselame'&&combatDetail(label)){
      const defense=next?.nextElementSibling,end=defense?.nextSibling;
      if(!is(next,'i')||!is(defense,'i')||next.attributes.length||defense.attributes.length||
         next.children.length||defense.children.length||!visibleMarker(next,root)||!visibleMarker(defense,root)||
         !/^offensive$/i.test(next.textContent)||!/^défensive$/i.test(defense.textContent)||
         next.nextSibling?.nextSibling!==defense||next.nextSibling.nodeType!==3||end?.nodeType!==3||
         !/^\s*:\s*-?\d+%\s*\(\d+%? Max\)\s*\/\s*$/i.test(next.nextSibling.data)||
         !/^\s*:\s*-?\d+%\s*\(-?\d+%? Max\)\.?$/i.test(end.data)||!line(end.nextSibling)||!topic(step(end)))return;
      const tail=abilities(step(end),end,true);
      if(!tail?.list)return;
      extra.push(...range(label,end));return tail;
    }
    const box=label.firstChild;
    if(label.childNodes.length===1&&is(box,'dl.codebox.spoiler')&&!concealed(label,root,true)&&
       is(box.firstElementChild,'dt.spoiler_title')&&trim(box.firstElementChild.textContent)==='capacités spéciales'&&
       box.querySelector(':scope > dd > .spoiler_content')&&is(next,'.bestiaire-séparation')&&simpleRule(next)){
      extra.push(label);return {last:label,none:true};
    }
    if(!topic(label))return;
    if(is(next,'div[align="center"]')&&next.attributes.length===1&&next.childNodes.length===1&&
       is(next.firstChild,'div.titre2')&&versus(next.textContent)&&simpleRule(next.firstChild)&&
       visibleMarker(next,root)&&range(label,next).some(line)&&legacyTriplet(step(step(next))))
      return {last:prior,none:true};
    if(is(next,'ul')&&!next.attributes.length&&next.childNodes.length===1&&next.firstChild.nodeType===3&&
       /^utilise le dé naga\.?$/i.test(next.textContent.trim())&&visibleMarker(next,root))
      return {label,last:next,rows:[{text:next.textContent,note:true}]};
    const potion=is(next,'span[style]')&&next.attributes.length===1&&/^potion [^:\n]{1,70}:/i.test(next.textContent.trim())&&
      /^font-size:\s*13px;\s*line-height:\s*normal;?$/i.test(next.getAttribute('style'));
    if(!potion&&!is(next,'i'))return;
    const rows=[];let n=next,last;
    while(rows.length<30&&(potion?n===next:is(n,'i')&&!n.attributes.length)&&!n.children.length&&visibleMarker(n,root)){
      const entry=legacyTextEntry(n.textContent);
      if(!entry||!n.textContent.includes(':')||n.nextSibling&&!line(n.nextSibling))return;
      const {text,...flags}=entry;
      rows.push({...flags,parts:[n]});last=n;n=step(last);
    }
    const nextBar=is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&is(n.firstChild,strike)&&
      !n.firstChild.attributes.length&&bareName(n.firstChild.firstChild)&&is(step(n.firstChild.firstChild),vital);
    if(!rows.length||n&&!boundary(n)&&!nextBar)return;
    return {label,last,rows};
  }

  // Deux listes à tirets d'un duel. La première s'arrête aux notes
  // d'équipement, la seconde décrit le cumul des dégâts dans l'aura.
  function dashedDuelRows(root,head,label,fields){
    if(!abilityHeading(label)||!line(label.previousSibling)||!abilityText(label.nextSibling,/^:$/)||label.closest('li,ul,ol')||
       !combatDetail(label)||publishedBefore2024(root)||head.name.parentElement!==label.parentElement)return;
    const block=label.parentElement,first=step(label),title=block.querySelector('div.titre');
    const sep=block.querySelector('div.bestiaire-séparation');
    if(!title||title.parentElement!==block||!visibleMarker(title,root)||!/^\[duel\].+\bT\d{1,3}$/i.test(title.textContent.trim())||
       !sep||sep.parentElement!==block||sep.childNodes.length||!visibleMarker(sep,root)||
       !line(first?.previousSibling)||!range(title,head.name).length)return;
    if(is(first,'i,em')&&visibleMarker(first,root)){
      const notes=step(first),equipment=step(notes),potion=step(equipment);
      if(!abilityText(notes,/^[aà] noter\s*:$/i)||!abilityText(equipment,/^[eé]quipement\s*:\s*\S/i)||
         !line(equipment.nextSibling)||!abilityText(potion,/^consommable\s*:\s*\S/i)||
         !line(sep.previousSibling)||!range(potion,sep).length||[notes,equipment,potion].some(n=>rawProtected?.has(n)))return;
      const other=legacyTriplet(step(step(sep)));
      if(!other||step(sep)!==other.name||range(other.name,other.last).some(n=>n.nodeType===1&&!visibleMarker(n,root)))return;
      let end=potion;
      if(is(end.nextSibling,'font[color]')){
        const color=end.nextSibling;
        if(color.attributes.length!==1||color.childNodes.length!==1||!is(color.firstChild,'strong')||
           color.firstChild.attributes.length||color.firstChild.children.length||!visibleMarker(color,root)||
           color.nextSibling?.nodeType!==3)return;
        end=color.nextSibling;
      }
      if(step(end)!==sep)return;
      return archiveExplicitRows(label,first,trim(label.textContent),false,notes);
    }
    // « Cumul de dégâts » se termine comme une statistique. Ne lever
    // cette ambiguïté que sur la ligne décrivant explicitement l'aura.
    if(step(sep)!==head.name||!fields.some(f=>f.kind==='aura')||
       !range(title,sep).some(n=>is(n,'[data-fdc]')&&originals.has(n))||
       !abilityText(first,/^[-–—]\s+Affaiblissement\s*:\s*\S/i))return;
    const middle=step(first),last=step(middle),bar=step(last);
    if(!abilityText(middle,/^[-–—]\s+Cumul de dégâts\s*:\s*Les dégâts .+dans l['’]aura\b/i)||
       !abilityText(last,/^[-–—]\s+Compte à rebours\s*:\s*\S/i)||
       ![first,middle,last].every(n=>line(n.previousSibling)&&!n.previousSibling.attributes.length&&
         !rawProtected?.has(n)&&n.data.length<=1600&&!n.data.includes('\n'))||
       bar&&(!abilityText(bar,/^_{3,}$/)||!line(bar.previousSibling)||step(bar)))return;
    return {label,last,rows:[first,middle,last].map(n=>({parts:[n],...legacyStateFlags(n.data)}))};
  }
