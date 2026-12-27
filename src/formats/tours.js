  // Les formes suivantes sont réservées au second passage. Aucun nom,
  // numéro de sujet ou identifiant de message n'intervient dans la lecture.
  function roundHead(hp,root){
    const name=hp.previousElementSibling,colon=hp.previousSibling;
    if(!name||name.children.length>1||colon?.nodeType!==3||!/^\s*:\s*$/.test(colon.data)||
       colon.previousSibling!==name||hp.children.length||!visibleMarker(hp,root))return;
    const bar=name.parentElement,shell=bar.parentElement;
    // Le nom et les PV sont barrés ensemble, le mot K.O. est hors de la barre.
    if(is(bar,strike)&&!bar.attributes.length&&is(shell,'span')&&!shell.attributes.length&&
       shell.childNodes.length===1&&bar.childNodes.length===3&&bareName(name)&&!name.children.length&&
       line(shell.previousSibling)&&!shell.closest('li,ul,ol,'+strike)&&hp.textContent.trim()==='0'&&
       shell.nextSibling?.nodeType===3&&/^\s*k\.?\s*o\.?\s*$/i.test(shell.nextSibling.data)&&
       line(shell.nextSibling.nextSibling)&&is(step(shell.nextSibling),header))
      return {name,start:shell,end:shell.nextSibling,parents:[shell,bar],out:true};
    // Un ancien nom d’invocation porte sa classe sur le span intérieur.
    if(is(name,'strong')&&!name.attributes.length&&name.childNodes.length===1&&
       is(name.firstChild,'span.invocation')&&name.firstChild.attributes.length===1&&!name.firstChild.children.length&&
       name.textContent.trim()&&name.textContent.length<=100&&line(name.previousSibling)&&
       !name.closest('li,ul,ol,'+strike)&&integer(hp.textContent)!==null)
      return {name,start:name,end:hp,parents:[],out:ko(hp.textContent)};
  }
  function roundHealth(root,head,health){
    const hp=health.val;
    if(head.end!==hp){
      if(head.out&&head.end.nodeType===3&&head.end.previousSibling===head.start)health.after=[head.end];
      return;
    }
    if(health.after.length||hp.children.length||integer(hp.textContent)===null)return;
    const tag=step(hp),a=hp.nextSibling,b=a?.nextSibling,c=b?.nextSibling;
    let end;
    if(is(tag,'font[color]')&&tag.attributes.length===1&&!tag.children.length&&visibleMarker(tag,root)&&
       /^(?:paralysée?|\[paralysée?\])$/i.test(tag.textContent.trim())&&
       range(hp,tag).slice(1,-1).every(n=>n.nodeType===3&&!n.data.trim()))end=tag;
    if(a?.nodeType===3&&/^\s*\([−-]\s*$/.test(a.data)&&is(b,'span.poison')&&
       b.attributes.length===1&&!b.children.length&&visibleMarker(b,root)&&integer(b.textContent)!==null&&
       c?.nodeType===3&&/^\s*\/\s*t(?:our)?\)\s*$/i.test(c.data))end=c;
    if(!end||!line(end.nextSibling)||!is(step(end),header)||trim(step(end).textContent)!=='vitesse')return;
    health.after=range(hp.nextSibling,end);health.end=end;
  }
  function roundAura(wrapper,root){
    if(!is(wrapper,'span')||wrapper.attributes.length||wrapper.childNodes.length!==1)return;
    const crossed=wrapper.firstChild;
    if(!is(crossed,strike)||crossed.attributes.length||crossed.childNodes.length!==3)return;
    const [label,colon,value]=crossed.childNodes;
    if(!is(label,header)||label.attributes.length!==1||label.children.length||trim(label.textContent)!=='aura exaltée'||
       colon.nodeType!==3||!/^\s*:\s*$/.test(colon.data)||!is(value,'font[color]')||value.attributes.length!==1||
       !/^(?:#0094de|#00b2ff|blue|dodgerblue|#0000ff)$/i.test(value.getAttribute('color'))||value.children.length||
       value.textContent.trim()!=='0'||!visibleMarker(wrapper,root)||!line(wrapper.nextSibling)||
       !is(step(wrapper),header)||trim(step(wrapper).textContent)!=='vitesse')return;
    const val=value.ownerDocument.createElement('strong');
    val.className='aura';val.append(value.cloneNode(true));
    return {kind:'aura',crossed,wrapper,val,label,end:wrapper,after:[]};
  }
  function roundDetails(root,head,label,prior,extra){
    const cap=n=>is(n,header)&&n.attributes.length===1&&!n.children.length&&
      /^capacités? spéciales?$/.test(trim(n.textContent))&&visibleMarker(n,root);
    const first=cap(label)?step(label):label;
    if(head.crossed&&cap(label)&&roundSpoiler(first)&&!step(first)&&line(first.previousSibling)&&
       range(prior,label).some(line)&&range(label,first).slice(1,-1).every(n=>blank(n)||line(n))){
      extra.push(...range(label,first));return {last:first,none:true};
    }
    if(!first||!range(prior,first).some(line)||unsafe([first])||concealed(first,root,true))return;
    const end=n=>!n||is(n,'div.combat-séparation,div.bestiaire-séparation')&&simpleRule(n)&&visibleMarker(n,root)&&
      (!n.textContent.trim()||versus(n.textContent));
    // Le spoiler entier reste un contrôle natif. Aucun contenu n'est lu à l'intérieur.
    if(is(label,'span.bestiaire-champ')&&label.attributes.length===1&&label.childNodes.length===1&&
       is(label.firstChild,'dl.codebox.spoiler')&&end(step(label))&&
       /^capacités? spéciales?\s*:?$/i.test(label.firstChild.querySelector(':scope > dt.spoiler_title')?.textContent.trim()||'')&&
       label.firstChild.querySelector(':scope > dd > .spoiler_content')){
      extra.push(label);return {last:label,none:true};
    }
    const make=()=>{const title=prior.ownerDocument.createElement('span');title.className='bestiaire-champ';title.textContent='Capacités spéciales';return title};
    // Guillemets parasites après le nom de classe, sans interpréter les attributs.
    if(is(first,'li')&&first.className==='capacité_spéciale"'){
      let li=first;const rows=[],items=[];
      while(is(li,'li')&&li.className==='capacité_spéciale"'&&rows.length<32){
        const title=li.firstChild,desc=title?.nextSibling;
        if(li.attributes.length!==1||!is(title,'em,i')||title.attributes.length||title.children.length||
           !title.textContent.trim()||desc?.nodeType!==3||!/^\s*:\s*\S/.test(desc.data)||
           !Array.from(li.childNodes).slice(2).every(line)||!visibleMarker(li,root)||unsafe([li]))return;
        rows.push({parts:Array.from(li.childNodes),...legacyStateFlags(li.textContent)});
        items.push(li);
        if(!is(step(li),'li'))break;
        li=step(li);
      }
      if(items.at(-1)===li&&end(step(li))){
        head.parents.push(...items);
        return {label:cap(label)?label:make(),last:li,rows};
      }
      return;
    }
    if(!cap(label)&&!(is(label,'u')&&!label.attributes.length&&!label.children.length&&
       trim(label.textContent)==='capacités spéciales'&&visibleMarker(label,root)))return;
    const item=step(label);
    if(item?.nodeType!==1||unsafe([item])||concealed(item,root,true)||!readableChildren(item))return;
    // Dans certaines fiches le libellé porte les deux-points et
    // l'unique capacité est un bonus barré, sans état explicite.
    if(is(item,'span')&&!item.attributes.length&&item.childNodes.length===1&&is(item.firstChild,strike)&&
       !item.firstChild.attributes.length&&!item.firstChild.children.length&&end(step(item))&&
       /:\s*$/.test(label.textContent)&&/^[+−-]\s*\d{1,3}% de dégâts\s+[^:\n]{1,140}$/i.test(item.textContent.trim()))
      return {label,last:item,rows:[{parts:[item],unknown:true}]};
    if(is(item,'i')&&!item.attributes.length&&item.childNodes.length===3&&item.firstChild.nodeType===3&&
       line(item.childNodes[1])&&!item.childNodes[1].attributes.length&&item.lastChild.nodeType===3&&
       /^de plus,\s*\S/i.test(item.lastChild.data.trim())&&line(item.nextSibling)&&
       trim(label.textContent)==='capacité spéciale'){
      const entry=legacyTextEntry(item.firstChild.data);
      if(entry)return {label,last:item,rows:[{parts:[item],...legacyStateFlags(item.firstChild.data)}]};
    }
    if(is(item,'i')&&!item.attributes.length&&!item.children.length&&item.nextSibling?.nodeType===3&&end(step(item.nextSibling))){
      const text=item.nextSibling,combined=item.textContent+text.textContent;
      if(/^\s*n['’]utilise pas de dé\.?\s*$/i.test(text.data)&&key(head.name.textContent).startsWith(key(item.textContent)+' - '))
        return {label,last:text,rows:[{parts:[item,text],note:true}]};
      if(is(label,'u')&&legacyTextEntry(combined)&&line(text.nextSibling))
        return {label:make(),last:text,rows:[{parts:[item,text],...legacyStateFlags(combined)}]};
    }
    if(is(item,'div')&&item.className==='capacité_spéciale utilisée'&&item.attributes.length===1&&item.childNodes.length===3&&
       item.firstChild.nodeType===3&&/^\s*\*\s*$/.test(item.firstChild.data)&&simpleTitle(item.childNodes[1])&&
       description(item.lastChild)&&end(step(item))){
      head.parents.push(item);
      return {label,last:item,rows:[{parts:Array.from(item.childNodes),used:true}]};
    }
  }
  function roundSpoiler(box){
    if(!is(box,'dl.codebox.spoiler')||displayHidden(box)||unsafe([box])||box.children.length!==2||
       !is(box.lastElementChild,'dd'))return false;
    const caption=box.firstElementChild,body=box.lastElementChild;
    if(is(caption,'dt.spoiler_title'))return is(body.firstElementChild,'.spoiler_content');
    // La correction des balises par le navigateur peut rouvrir le strike
    // autour du titre et ajouter une barre vide juste avant le contenu.
    return is(caption,'strike')&&!caption.attributes.length&&caption.childNodes.length===1&&
      is(caption.firstChild,'dt.spoiler_title')&&body.childNodes.length===2&&is(body.firstChild,'strike')&&
      !body.firstChild.attributes.length&&!body.firstChild.childNodes.length&&is(body.lastChild,'.spoiler_content');
  }
  function repairRoundLists(root){
    // Une carte barrée est suivie de son spoiler puis de l'opposition.
    // Ne jamais lire les éléments du spoiler ni englober le camp suivant.
    for(const box of root.querySelectorAll('span > strike + dl.codebox.spoiler')){
      const frame=box.parentElement,bar=box.previousSibling,sep=step(box);
      if(!roundSpoiler(box)||!is(bar,'strike')||frame.attributes.length||bar.attributes.length||
         frame.firstChild!==bar||frame.closest('li,ul,ol,'+strike)||!active(bar)||
         !is(sep,'div.combat-séparation')||!visibleMarker(sep,root)||!versus(sep.textContent)||!simpleRule(sep)||
         !abilityHeading(bar.lastElementChild.previousElementSibling)||!line(bar.lastChild)||
         !legacyTriplet(step(bar.firstChild),true)||unsafe([bar]))continue;
      rememberChildren(root,frame.parentNode,frame,bar);
      const tail=range(box.nextSibling,frame.lastChild);
      bar.append(box);frame.after(...tail);
    }
    // Une puce sans balise de fermeture peut englober une autre fiche
    // après un spoiler de partitions. Exiger le triplet entier en fin de puce.
    for(const box of root.querySelectorAll('li.capacité_spéciale > dl.codebox.spoiler,li.capacité_spéciale > strike > dl.codebox.spoiler')){
      const holder=box.parentElement,dead=is(holder,'strike'),li=dead?holder.parentElement:holder;
      if(!roundSpoiler(box)||!/^\s*(?:liste des )?partitions\b/i.test(box.firstElementChild.textContent)||
         li.attributes.length!==1||li.className!=='capacité_spéciale'||li.parentElement.closest('li,ul,ol,'+excluded+','+strike)||
         concealed(li,root,true)||unsafe([li])||!simpleTitle(holder.firstChild)||
         dead&&(holder.attributes.length||li.childNodes.length!==1))continue;
      const name=step(box),hp=step(name),triplet=legacyTriplet(hp);
      if(!triplet||name!==triplet.name||!line(name.previousSibling)||name.children.length||hp.children.length||
         !range(name,triplet.last).every(n=>n.nodeType===3||n.nodeType===1&&
          !concealed(n,root,true)&&readableChildren(n)&&!n.matches(excluded)))continue;
      const label=step(triplet.last);
      if(!dead&&!label){
        rememberChildren(root,li.parentNode,li);
        li.after(...range(name,li.lastChild));
      }else if(dead&&abilityHeading(label)&&!step(label)&&hp.textContent.trim()==='0'){
        const item=step(li),bar=item?.firstChild;
        if(!is(item,liSelector)||item.attributes.length!==1||item.childNodes.length!==1||!is(bar,'strike')||
           bar.attributes.length||bar.childNodes.length!==2||!simpleTitle(bar.firstChild)||!description(bar.lastChild)||
           !readableChildren(item)||unsafe([item])||concealed(item,root,true))continue;
        rememberChildren(root,li.parentNode,li,holder);
        const frame=root.ownerDocument.createElement('span'),copy=holder.cloneNode(false);
        copy.append(...range(name,holder.lastChild),item);frame.append(copy);li.after(frame);
      }
    }
    // Le navigateur a fermé la liste APRÈS le camp adverse. Exiger une
    // séparation et un second triplet, tous deux enfants directs de la liste.
    for(const sep of root.querySelectorAll('ul > div.combat-séparation')){
      const list=sep.parentElement,label=step(list,'previousSibling');
      if(list.attributes.length||list.parentElement.closest('li,ul,ol,'+strike)||!active(list)||unsafe([list])||
         !abilityHeading(label)||!visibleMarker(label,root)||!is(step(label,'previousSibling'),'strong.dégâts')||
         !visibleMarker(sep,root)||!simpleRule(sep)||!versus(sep.textContent))continue;
      const before=range(list.firstChild,sep).slice(0,-1),after=range(sep,list.lastChild);
      const heads=after.filter(n=>is(n,vital));
      if(!before.some(n=>is(n,liSelector))||!before.every(n=>line(n)||blank(n)||is(n,liSelector)&&
          !concealed(n,root,true)&&!n.querySelector('li,ul,ol,.vitalité,.combat-séparation'))||
         heads.length!==1||!legacyTriplet(heads[0])||!visibleMarker(heads[0],root)||
         !visibleMarker(heads[0].previousElementSibling,root))continue;
      rememberChildren(root,list.parentNode,list);
      list.after(...after);
    }
    // Une seule barre couvre plusieurs capacités, puis la liste continue
    // sans barre. La répartir à l'intérieur des seules puces concernées.
    for(const bar of root.querySelectorAll('span > strike')){
      const box=bar.parentElement,label=step(box,'previousSibling');
      if(box.attributes.length||bar.attributes.length||box.childNodes.length!==1||!active(bar)||
         box.closest('li,ul,ol,'+strike)||!abilityHeading(label)||!visibleMarker(label,root)||
         !is(step(label,'previousSibling'),'strong.dégâts')||!is(step(box),liSelector)||unsafe([box]))continue;
      const items=Array.from(bar.children).filter(n=>is(n,liSelector));
      if(!items.length||items.length>32||!Array.from(bar.childNodes).every(n=>blank(n)||line(n)||items.includes(n))||
         !items.every(n=>n.attributes.length===1&&n.className==='capacité_spéciale'&&n.childNodes.length===2&&
           simpleTitle(n.firstChild)&&description(n.lastChild)&&readableChildren(n)))continue;
      rememberChildren(root,box.parentNode,box,bar,...items);
      for(const item of items){
        const crossed=bar.cloneNode(false);
        crossed.append(...item.childNodes);item.append(crossed);
      }
      box.replaceWith(...bar.childNodes);
    }
  }
  function roundProtections(root){
    // Une protection sans vitesse ni dégâts a besoin de preuves propres.
    // Ne jamais franchir une séparation pour rechercher son invocation.
    for(const name of root.querySelectorAll('strong.bestiaire-nom')){
      if(!active(name)||!visibleMarker(name,root)||name.closest('li,ol,ul')||name.attributes.length!==1||
         name.children.length||!['mirage','image rémanente'].includes(key(name.textContent)))continue;
      const hp=step(name),bar=name.parentElement,dead=is(bar,strike),start=dead?bar.parentElement:name;
      if(name.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(name.nextSibling.data)||name.nextSibling.nextSibling!==hp||
         !is(hp,vital)||hp.attributes.length!==1||hp.children.length||!visibleMarker(hp,root)||integer(hp.textContent)===null||
         dead&&(bar.attributes.length||bar.firstChild!==name||!is(start,'span')||start.attributes.length||
           start.childNodes.length!==1||hp.textContent.trim()!=='0')||!line(start.previousSibling))continue;
      const actor=step(start,'previousSibling');
      if(!is(actor,'[data-fdc]')||!originals.has(actor)||actor.dataset.fdcEffect||
         !Array.from(actor.querySelectorAll('li')).some(li=>!li.closest(reservedZones)&&!displayHidden(li)&&
           readableChildren(li)&&/^(?:[*×]\s*){0,2}Mirage\s*:\s*:?\s*Crée une image rémanente/i.test(li.textContent.trim())))continue;
      let next=step(hp),last=hp,label,loose,rows;
      if(is(next,header)&&next.attributes.length===1&&trim(next.textContent)==='capacités spéciales'&&visibleMarker(next,root)){
        label=next;next=step(label);
      }
      if(is(next,liSelector)||is(next,'em')){
        const li=is(next,liSelector),title=li?next.firstChild:next,desc=title?.nextSibling;
        if(!simpleTitle(title)||title.attributes.length||key(title.textContent)!=='mirage'||desc?.nodeType!==3||
           li&&(next.attributes.length!==1||next.childNodes.length!==2)||!line(next.previousSibling)||
           concealed(next,root,true)||unsafe([next])||!readableChildren(next))continue;
        const target=/^\s*:\s*(?:Subit|Se prend) les dég[âê]ts à la place d(?:e |['’])([^.:\n]{1,90})\.?\s*$/i.exec(desc.data);
        if(!target||!(actor.dataset.personnage+' ').startsWith(key(target[1])+' '))continue;
        if(!label){
          label=name.ownerDocument.createElement('span');label.className='bestiaire-champ';label.textContent='Capacités spéciales';
        }
        if(li){loose=[next];last=next}
        else {rows=[{parts:[title,desc],unknown:true}];last=desc}
      }else if(label||dead||key(name.textContent)!=='mirage')continue;
      if(dead&&step(last))continue;
      const end=step(dead?start:last),nodes=dead?[start]:range(name,last);
      if(end&&!(is(end,'.combat-séparation')&&visibleMarker(end,root)&&versus(end.textContent))||unsafe(nodes))continue;
      build({name,nodes,parents:dead?[start,bar]:[],health:{kind:'vitalité',val:hp,after:[]},fields:[],auxiliary:true,
        noPortrait:true,healthOnly:true,out:hp.textContent.trim()==='0',label,loose,rows,none:!label});
    }
  }

  function allowPartialRound(root){
    return archiveContext(root)&&newFormatAllowed(root)&&!rawOpening.test(root.textContent);
  }
