  // @include parser/fiches.js
  function parse(hp,root,hunt,fiche=false){
    if(stat(hp)!=='vitalité'||hp.closest(excluded))return;
    if(concealed(hp,root))return;
    const head=heading(hp,root,hunt);
    if(!head||!visibleMarker(head.name,root)||siegeEngine(head.name.textContent))return;
    if(head.role&&!visibleMarker(head.role,root))return;
    const health=readField(hp,null,'vitalité',fiche);
    if(!fiche&&attestedDefeat(hp,head.name,root)){head.out=true;head.retired=false;}
    // Un zéro suivi d’un modificateur reste actif sauf si la fiche entière
    // est barrée ou si le juge a écrit explicitement un état de défaite.
    if(head.crossed&&zeroEffect.test(effective(hp))){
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
      }
    }
    if(is(label,'dl.codebox.spoiler')&&label.parentNode===prior.parentNode&&
       /^apparence\s*:?$/i.test(label.querySelector(':scope > dt')?.textContent.trim()||'')&&
       !unsafe([label])&&is(step(label),header)&&/^(?:vitesse|aura)$/.test(trim(step(label).textContent))){
      interstitial.push(label);prior=label;label=step(prior);
    }
    // Une aura épuisée peut être barrée indépendamment du combattant.
    function crossedAura(){
      if(is(label,'span')&&!label.attributes.length&&label.childNodes.length===1){
        const crossed=label.firstElementChild;
        if(is(crossed,strike)&&!crossed.attributes.length&&crossed.children.length===2&&
           is(crossed.firstElementChild,header)&&(trim(crossed.firstElementChild.textContent)==='aura'||
             trim(crossed.firstElementChild.textContent)==='aura solaire'&&newFormatAllowed(crossed.firstElementChild))&&
           stat(crossed.lastElementChild)==='aura'&&step(crossed.firstElementChild)===crossed.lastElementChild&&
           crossed.firstChild===crossed.firstElementChild&&crossed.lastChild===crossed.lastElementChild){
          fields.push({kind:'aura',crossed,val:crossed.lastElementChild,label:crossed.firstElementChild,after:[]});
          prior=label;label=step(prior);
        }
      }
    }
    if(!fiche&&is(label,header)&&trim(label.textContent)==='aura'&&visibleMarker(label,root)){
      const shell=step(label),bar=shell?.firstChild,value=bar?.firstElementChild;
      if(is(shell,'span')&&!shell.attributes.length&&shell.childNodes.length===1&&is(bar,strike)&&!bar.attributes.length&&
         bar.children.length===1&&stat(value)==='aura'&&visibleMarker(value,root)&&!value.children.length&&integer(value.textContent)!==null&&
         Array.from(bar.childNodes).every(n=>n===value||n.nodeType===3&&!n.data.trim())&&
         label.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(label.nextSibling.data)&&label.nextSibling.nextSibling===shell&&
         line(shell.nextSibling)&&is(step(shell),header)&&trim(step(shell).textContent)==='vitesse'){
        fields.push({kind:'aura',crossed:bar,val:value,label,after:[]});
        prior=shell;label=step(shell);
      }
    }
    crossedAura();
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
    while(is(label,header)||hunt?.contains(label)&&label?.nodeType===3&&/^\s*(vitesse|dégâts?)\s*:\s*$/i.test(label.data)){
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
      if((!labels[kind]?.test(captionText)&&!(fiche&&kind==='aura'&&captionText==='aura solaire'))||fields.some(f=>f.kind===kind))return;
      let caption=label;
      if(label.nodeType===3){
        caption=hp.ownerDocument.createElement('span');
        caption.className='bestiaire-champ';caption.textContent=label.textContent.trim();
      }
      const f=readField(val,caption,kind,fiche);
      fields.push(f);prior=f.end;label=step(prior);
    }
    if(!fields.some(f=>f.kind==='aura'))crossedAura();
    // Les libellés sont remplacés par des pictogrammes. Une valeur masquée
    // ou un libellé illisible doit conserver sa présentation d'origine.
    if(fields.some(f=>!active(f.val)||f.label?.nodeType===1&&!visibleMarker(f.label,root)))return;
    const core=fields.filter(f=>f.kind==='vitesse'||f.kind==='dégâts'||f.kind==='absorption'&&!fields.some(x=>x.kind==='dégâts')||f.kind==='soin'&&!fields.some(x=>['dégâts','absorption'].includes(x.kind)));
    if(core.length!==2||core[0].kind!=='vitesse')return;
    let note=null;
    if(is(label,'i,em')&&!label.attributes.length&&!label.children.length&&
       /^\s*\([^()]{1,150}\)\s*$/.test(label.textContent)&&is(step(label),header)){
      note=prior=label;label=step(prior);
    }
    let tail=abilities(label,prior,!fiche);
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
    if(!tail&&!fiche)tail=actorDetails(root,label,prior,interstitial);
    // Dans le répertoire, une liste trop mal structurée peut rester native sous
    // une fiche de statistiques valide. Ne jamais absorber la liste de force.
    if(!tail&&is(label,header)&&/^(?:capacités?(?: spéciales?(?: active[s]?)?)?|bonus)$/.test(trim(label.textContent))&&(fiche||legacyAbilityStart(step(label))))
      tail={last:prior,none:true,partial:true};
    if(!tail||tail.label?.nodeType===1&&!visibleMarker(tail.label,root))return;
    if([...fields.map(f=>f.label),tail.label].some(n=>n?.querySelector?.('a,img,svg,i.icon,button')))return;
    if(tail.implicit){
      if(![health,...fields].some(f=>f.after.some(n=>is(n,'span.récompense'))))return;
      tail.label=hp.ownerDocument.createElement('span');
      tail.label.className='bestiaire-champ';tail.label.textContent='Bonus';
    }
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
    return {...head,...tail,health,fields,nodes,note,interstitial,legacyMirage};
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
