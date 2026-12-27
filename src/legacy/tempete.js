  // La seconde moitié du donjon utilise des FONT sans classe. Exiger les
  // trois couleurs dans l'ordre et un libellé par ligne. Le nombre barré
  // peut précéder sa correction, jamais la remplacer.
  function dungeonField(node,kind,color,root){
    const source=kind==='vitalité'?node:node?.nextSibling;
    if(source!==node&&(node?.nodeType!==3||trim(node.data)!==kind)||
       !is(source,'font')||source.attributes.length!==1||source.getAttribute('color')!==color||
       !active(source)||concealed(source,root,true))return;
    if(source.children.length){
      const [old,current]=source.childNodes;
      if(source.childNodes.length!==2||!is(old,'span')||old.attributes.length||old.childNodes.length!==1||
         !is(old.firstChild,'strike')||old.firstChild.attributes.length||old.firstChild.children.length||
         !/^\d+$/.test(old.textContent)||current.nodeType!==3||!/^\s+\d+\s*$/.test(current.data))return;
    }else if(!/^\d+$/.test(source.textContent))return;
    // Certains lecteurs HTML isolent les espaces insécables dans des nœuds texte.
    const after=[];
    let br=source.nextSibling;
    while(br?.nodeType===3&&after.length<8){after.push(br);br=br.nextSibling;}
    const note=after.map(n=>n.data).join('').trim();
    if(!line(br)||note&&!/^(?:\(-\d+\/t\)\s*)?(?:\(\d+ de base\))?$/.test(note)&&
       !(kind==='vitalité'&&/^\(-\d+\/t\) \[Disparaît si Abyssal [AB] est K\.O\]$/.test(note)))return;
    const doc=root.ownerDocument,val=doc.createElement('span'),label=doc.createElement('span');
    val.className=kind;label.className='bestiaire-champ';label.textContent=node.textContent.trim();
    return {source,kind,val,label,after,next:br.nextSibling};
  }

  // Arrêter chaque groupe de bonus au butin. Un spoiler de calcul qui le
  // suit reste extérieur à la carte, même lorsque deux adversaires ont le même nom.
  function dungeonBonus(start,root){
    if(start?.nodeType!==3||!/^\s*Bonus\s*:\s*\/?\s*$/i.test(start.data))return;
    const empty=start.data.includes('/'),rows=[];
    let next=start.nextSibling,last=start;
    if(empty){
      if(!line(next))return;
      next=next.nextSibling;
    }
    while(!empty&&rows.length<8&&is(next,'i,span')){
      const parts=[];
      let stop=next;
      while(stop&&!line(stop)&&!is(stop,'dl.codebox.spoiler')){
        const n=stop;stop=n.nextSibling;
        if(parts.length>=10||n.nodeType!==3&&(!is(n,'i,span')||displayHidden(n)||
          [n,...n.querySelectorAll('*')].some(child=>child.attributes.length||!is(child,'span,i,strike'))))return;
        parts.push(n);
      }
      const text=parts.map(n=>n.textContent).join('').trim();
      if(!/^(?:Abyssal|Télépathie|Rapidité|Pugiliste|Célérité aqueuse)\s*:\s*\S/.test(text))return;
      // Une marque rayée fait partie de l’historique, jamais de l’état courant.
      const suffix=parts.at(-1).nodeType===3?parts.at(-1).data.trimEnd():'';
      const blocked=/\[Bloqué par (?:Equinoxe|Arhiann)\]$/.test(suffix);
      const shield=/\[Imblocable\]$/.test(suffix);
      if(is(stop,'dl.codebox.spoiler')){
        if(!text.startsWith('Pugiliste :')||stop.querySelector('form,script,style,[data-fdc]')||
           trim(stop.querySelector('dt.spoiler_title')?.textContent||'')!=='les postures'||
           !is(stop.nextSibling,'i')||trim(stop.nextSibling.textContent)!=='célérité aqueuse')return;
        parts.push(stop);
      }
      rows.push({parts,blocked,imblocable:shield,unknown:!blocked&&!shield});
      last=parts.at(-1);next=stop?.nextSibling;
    }
    if(next?.nodeType!==3||!/^\s*Butin\s*:\s*(?:\/|x1 Os doré)\s*$/i.test(next.data)||!line(next.nextSibling))return;
    if(empty)return {none:true,last};
    if(!rows.length)return;
    const label=root.ownerDocument.createElement('span');
    label.className='bestiaire-champ';label.textContent='Bonus';
    return {rows,label,last};
  }

  function dungeonOpponent(name,root){
    const colon=name.nextSibling;
    if(name.children.length||name.attributes.length||!line(name.previousSibling)||!visibleMarker(name,root)||
       colon?.nodeType!==3)return;
    const id=name.textContent.trim();
    const qualifier=id==='Pugiliste Abyssal de la Tempête'?'Classe magique':id==='Petit requin marteau'?'Invocation':'';
    if(qualifier?colon.data.trim()!=='{'+qualifier+'} :':
       !/^(?:Homme-requin [A-D]|Abyssal de la Tempête [AB]|Requin renard(?: \{Invocation\})?)$/.test(id)||
       !/^\s*:\s*$/.test(colon.data))return;
    const health=dungeonField(colon.nextSibling,'vitalité','green',root);
    const speed=health&&dungeonField(health.next,'vitesse','orange',root);
    const damage=speed&&dungeonField(speed.next,'dégâts','red',root);
    const bonus=damage&&dungeonBonus(damage.next,root);
    if(!bonus||unsafe(range(name,bonus.last)))return;
    // Déplacer les trois nœuds originaux après validation de la fiche entière.
    for(const {source,val} of [health,speed,damage]){
      source.before(val);val.append(source);
      saveRepair(root,()=>val.replaceWith(source));
    }
    const archiveKey=key(id.replace(/ \{Invocation\}$/, ''));
    return build({name,archiveKey,nodes:range(name,bonus.last),health,fields:[speed,damage],parents:[],noPortrait:true,
      out:ko(effective(health.source)),qualifier:qualifier?colon:null,...bonus});
  }

  // Un requin vaincu a son triplet entier barré. Les trois zéros et
  // le rôle explicite sont nécessaires. Le butin commence hors de la barre.
  function dungeonLoss(shell,root){
    const bar=shell.firstChild;
    if(shell.attributes.length||shell.childNodes.length!==1||!is(bar,'strike')||bar.attributes.length||
       bar.childNodes.length!==11||!line(shell.previousSibling)||!line(shell.nextSibling)||
       concealed(shell,root)||unsafe([shell]))return;
    const [name,role,hp,b1,s,speed,b2,d,damage,b3,empty]=bar.childNodes;
    if(!is(name,'strong')||name.attributes.length||name.children.length||name.textContent!=='Petit requin marteau'||
       role.nodeType!==3||role.data.trim()!=='{Invocation} :'||![b1,b2,b3].every(n=>line(n)&&!n.attributes.length)||
       s.nodeType!==3||trim(s.data)!=='vitesse'||d.nodeType!==3||trim(d.data)!=='dégâts'||
       empty.nodeType!==3||empty.data.trim()!=='Bonus : /'||
       ![hp,speed,damage].every((v,i)=>is(v,'font')&&v.attributes.length===1&&!v.children.length&&
         v.getAttribute('color')===['green','orange','red'][i]&&v.textContent==='0'))return;
    rememberChildren(root,bar);
    const fields=[hp,speed,damage].map((v,i)=>{
      const kind=['vitalité','vitesse','dégâts'][i];
      const val=root.ownerDocument.createElement('span'),label=root.ownerDocument.createElement('span');
      label.className='bestiaire-champ';label.textContent=['Vitalité','Vitesse','Dégâts'][i];
      val.className=kind;val.append(v);
      return {kind,val,label,after:[]};
    });
    const [health,...actions]=fields;
    return build({name,nodes:[shell],health,fields:actions,parents:[bar],out:true,
      noPortrait:true,none:true,qualifier:role});
  }

  function completeDungeon(root){
    const section=expeditions.get(root);
    if(!section||section.skarn||!ownedCards(root).length)return;
    const {actors,divider,loot}=section;
    for(const hp of actors){
      if(hp.closest('[data-fdc]'))continue;
      const head=dungeonHeading(hp,root),prev=head&&step(head.name,'previousSibling');
      if(!head||!is(head.name,'strong.invocation')||key(head.name.textContent)!=="mirage d'ehawee"||
         trim(head.qualifier.data)!=='(invocation)'||!originals.has(prev)||prev.dataset.personnage!=='ehawee'||
         !/^\d+$/.test(hp.textContent)||hp.children.length||step(hp)!==divider){
        partialArchives.add(root);continue;
      }
      build({...head,nodes:range(head.name,hp),health:{kind:'vitalité',val:hp,after:[]},fields:[],
        healthOnly:true,auxiliary:true,noPortrait:true,none:true});
    }
    const group=range(divider,loot);
    const names=new Map();
    for(const name of group.filter(n=>is(n,'strong'))){
      const card=dungeonOpponent(name,root);
      if(!card){partialArchives.add(root);continue;}
      // Plusieurs ennemis peuvent porter exactement le même intitulé.
      // Signaler la répétition une seule fois sans renommer ni dédupliquer.
      const id=key(name.textContent),first=names.get(id);
      if(first)first.dataset.fdcRepeatedName='1';
      else names.set(id,card);
    }
    // Une fiche barrée ou incomplète peut rester dans une enveloppe.
    const colors='font[color="green"],font[color="red"]';
    for(const n of group)if(is(n,'span')&&n.querySelector(colors))dungeonLoss(n,root);
    if(range(divider,loot).some(n=>n.nodeType===1&&!is(n,'[data-fdc],dl.codebox')&&
       (is(n,colors)||n.querySelector(colors))))partialArchives.add(root);
  }
