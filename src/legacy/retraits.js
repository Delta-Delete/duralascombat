  // Chez les Guêpes, le bandeau de vitesse précède les deux reines
  // et leurs huit ouvrières. Les noms blancs seuls ne prouvent rien.
  function swarmGroup(root,shell,bar){
    const frame=shell.parentElement,speed=step(shell,'previousSibling'),team=speed?.previousSibling;
    const divider=step(team,'previousSibling'),title=frame.querySelector('.titre');
    if(frame.parentElement!==root||!is(title,'div.titre')||title.parentElement!==frame||title.children.length||
       frame.querySelectorAll('.titre').length!==1||!visibleMarker(title,root)||
       !/^\[combat pve\] le duo naga contre essaim de guêpes \[t\d{1,3}\]$/.test(key(title.textContent))||
       !is(divider,'div.combat-séparation')||!visibleMarker(divider,root)||!versus(divider.textContent)||
       divider.children.length||frame.querySelectorAll('.combat-séparation').length!==1||
       !abilityText(team,/^vitesse des ennemis\s*:$/i)||!line(team.previousSibling)||
       !is(speed,'strong.vitesse')||!visibleMarker(speed,root)||speed.children.length||
       !/^\d{1,8}$/.test(speed.textContent.trim())||!line(speed.nextSibling))return;
    const actor=legacyTriplet(frame.querySelector(vital));
    if(!actor||!is(actor.name,'strong.naga')||!visibleMarker(actor.name,root)||
       !range(title,actor.name).length||!range(actor.last,divider).length)return;
    const heads=Array.from(bar.querySelectorAll(vital));
    const all=heads.concat(range(shell,frame.lastChild).filter(n=>is(n,vital)));
    if(all.length!==10||heads.length<2)return;
    for(const [i,hp] of all.entries()){
      const font=hp.previousElementSibling,name=font?.firstChild;
      if(hp.parentElement!==(i<heads.length?bar:frame)||!visibleMarker(hp,root)||
         !is(font,'font[color="white"]')||font.attributes.length!==1||font.childNodes.length!==1||
         !is(name,'strong')||name.attributes.length||name.children.length||!visibleMarker(name,root)||
         key(name.textContent)!==(i<2?'reine des guêpes géante':'guêpe géante')||
         !abilityText(font.nextSibling,/^:$/)||font.nextSibling.nextSibling!==hp||
         i<2&&hp.textContent.trim()!=='0')return;
    }
    return heads;
  }
  function dartiqueGroup(root,shell,bar){
    const frame=shell.parentElement,divider=step(shell,'previousSibling');
    if(!is(divider,'div.bestiaire-séparation')||!simpleRule(divider)||
       divider.textContent.trim()||!visibleMarker(divider,root))return;
    const title=frame.querySelector('.titre'),heads=Array.from(frame.querySelectorAll(vital));
    if(!title||title.parentElement!==frame||title.children.length||!visibleMarker(title,root)||heads.length!==10||
       frame.querySelectorAll('.titre').length!==1||frame.querySelectorAll(legacyRule).length!==1||
       !(title.compareDocumentPosition(divider)&4))return;
    const duel=/^\[auto-duel\] reines dartique et dartiques - (.{1,80}) t\d{1,3}$/.exec(key(title.textContent));
    const actor=legacyTriplet(heads.shift());
    if(!duel||!actor||actor.name.parentElement!==frame||!visibleMarker(actor.name,root)||
       !range(title,actor.name).length||!range(actor.last,divider).length||key(actor.name.textContent)!==duel[1])return;
    // Trois reines, puis six Dartiques. Le nombre de fiches rayées varie
    // avec le tour, sans changement des noms ou de l'ordre des survivants.
    for(const [i,hp] of heads.entries()){
      const name=hp.previousElementSibling;
      if(hp.parentElement!==bar&&hp.parentElement!==frame||!visibleMarker(hp,root)||
         !is(name,'strong')||name.attributes.length||name.children.length||!visibleMarker(name,root)||
         key(name.textContent)!==(i<3?'reine dartique':'dartique'))return;
    }
    return heads;
  }

  // Une seule rayure couvre plusieurs fiches homonymes. Le lecteur
  // ordinaire distingue déjà les retraits à PV positifs des vrais K.O.
  // Vérifier toute la plage avant de donner sa propre barre à chaque fiche.
  function splitRetiredGroup(root,shell,bar,swarm){
    if(bar!==shell.lastChild||publishedBefore2024(root)||rawOpening.test(bar.textContent))return;
    const heads=swarm?swarmGroup(root,shell,bar):dartiqueGroup(root,shell,bar);
    if(!heads)return;
    const colon=n=>n?.nodeType===3&&/^\s*:\s*$/.test(n.data);
    const label=(n,kind,empty=false)=>is(n,'span.bestiaire-champ')&&n.attributes.length===1&&n.classList.length===1&&
      !n.children.length&&key(n.textContent)===kind&&(empty?abilityText(n.nextSibling,/^:\s*\/$/):colon(n.nextSibling));
    const value=(n,kind)=>is(n,'strong')&&n.attributes.length===1&&n.className===kind&&
      !n.children.length&&/^\d{1,8}$/.test(n.textContent.trim())&&line(n.nextSibling)&&!n.nextSibling.attributes.length;
    const rows=[];
    let name=bar.firstChild;
    while(name){
      if(!colon(name.nextSibling)||name.nextSibling.nextSibling!==heads[rows.length])return;
      let field=name.nextSibling.nextSibling;
      if(!value(field,'vitalité'))return;
      for(const kind of ['vitesse','dégâts']){
        const caption=field.nextSibling.nextSibling;
        if(!label(caption,kind)||!value(caption.nextSibling.nextSibling,kind))return;
        field=caption.nextSibling.nextSibling;
      }
      const powers=field.nextSibling.nextSibling;
      const count=swarm?(rows.length<2?1:0):(rows.length<3?2:1);
      if(!label(powers,'capacités spéciales',count===0))return;
      let end=powers.nextSibling;
      for(let i=0;i<count;i++){
        if(!line(end.nextSibling)||end.nextSibling.attributes.length)return;
        end=end.nextSibling.nextSibling;
        if(!is(end,'li')||end.attributes.length!==1||end.className!==(swarm?'capacité_spéciale bloquée':'capacité_spéciale')||
           !is(end.firstChild,'em')||end.firstChild.attributes.length||end.firstChild.children.length||
           !end.firstChild.textContent.trim()||end.childNodes.length!==2||end.lastChild.nodeType!==3||
           !/^\s*:\s*\S/.test(end.lastChild.data)||swarm&&key(end.firstChild.textContent)!==key(name.textContent))return;
      }
      const gap=[];
      for(let n=end.nextSibling;neutralBreak(n);n=n.nextSibling)gap.push(n);
      rows.push({nodes:range(name,end),gap});
      name=gap.length?gap.at(-1).nextSibling:end.nextSibling;
      if(name&&!gap.some(line))return;
    }
    if(rows.length<2)return;
    const parts=[];
    rememberChildren(root,shell.parentElement,bar);
    for(const {nodes,gap} of rows){
      const name=nodes[0],box=root.ownerDocument.createElement('span'),cross=root.ownerDocument.createElement('strike');
      if(!swarm){
        saveRepair(root,()=>name.removeAttribute('class'));
        name.className='bestiaire-nom';
      }
      cross.append(...nodes);box.append(cross);parts.push(box,...gap);
    }
    shell.replaceWith(...parts);
    return true;
  }

  // La Ruche contient deux formes différentes dans un même tour. Garder
  // les nœuds du juge, y compris le O littéral de la Reine et l’insigne.
  function repairHive(root){
    const title=root.querySelector('div.titre'),frame=title?.parentElement;
    if(!frame||frame.parentElement!==root||root.querySelectorAll('.titre').length!==1||
       !visibleMarker(title,root)||title.children.length||key(title.textContent)!=='les explorateurs contre la ruche t.3')return;
    const field=(n,tag,kind,text)=>is(n,tag)&&n.className===kind&&n.attributes.length===1&&
      !n.children.length&&n.textContent.trim()===text;
    const head=(name,colon,hp,label,value)=>field(name,'strong','bestiaire-nom',label)&&
      abilityText(colon,/^:$/)&&field(hp,'strong','vitalité',value);
    const shell=n=>is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&
      is(n.firstChild,'strike')&&!n.firstChild.attributes.length;
    const br=n=>line(n)&&!n.attributes.length;
    const tail=([a,s,b,v,c,d,e,w,f,l,g,...extra])=>!extra.length&&[a,c,f].every(br)&&
      field(s,'span','bestiaire-champ','Vitesse')&&abilityText(b,/^:$/)&&field(v,'strong','vitesse','200')&&
      field(d,'span','bestiaire-champ','Dégâts')&&abilityText(e,/^:$/)&&field(w,'strong','dégâts','200')&&
      field(l,'span','bestiaire-champ','Capacités spéciales')&&abilityText(g,/^:\s*\/$/);
    for(const box of frame.querySelectorAll(':scope > span,:scope > em > span')){
      const parent=box.parentElement;
      if(parent!==frame&&parent.attributes.length||!shell(box)||!visibleMarker(box,root)||unsafe([box])||
         !range(title,parent===frame?box:parent).length)continue;
      const bar=box.firstChild,parts=Array.from(bar.childNodes);
      const [icon,name,colon,hp]=parts;
      if(parts.length===4&&is(icon,'i.icon')&&icon.className==='icon boss'&&icon.attributes.length===2&&
         icon.title==='{BOSS}'&&!icon.childNodes.length&&!concealed(icon,root,true)&&
         head(name,colon,hp,'Brötleksia, Reine de la Ruche','O')&&br(box.nextSibling)&&
         field(box.nextSibling.nextSibling,'span','bestiaire-champ','Vitesse')){
        // À côté du couple nom/PV, le lecteur habituel sait lire l’insigne.
        rememberChildren(root,parent,bar);
        box.before(icon);
        continue;
      }
      const inner=parts[16];
      if(parts.length!==28||!head(parts[0],parts[1],parts[2],'1. Mimic','0')||!tail(parts.slice(3,14))||
         !br(parts[14])||!br(parts[15])||!shell(inner)||inner.firstChild.childNodes.length!==3||
         !head(...inner.firstChild.childNodes,'2. Mimic','0')||!tail(parts.slice(17)))continue;
      // Répartir la barre commune entre les deux fiches à zéro, en
      // réutilisant la barre intérieure pour tout le second triplet.
      rememberChildren(root,parent,bar,inner.firstChild);
      inner.firstChild.append(...parts.slice(17));
      box.after(parts[14],parts[15],inner);
    }
  }

  // Un juge peut barrer le couple nom/PV, la fiche entière ou seulement
  // l'aura. Aucun retrait ne doit être déduit d'un nombre positif isolé.
  function repairStrikeForms(root){
    if(!root.querySelector('strike,s,del')||!archiveContext(root)||!archiveProof(root)||!newFormatAllowed(root))return;
    if(archiveHas(root,'rucheMimics')&&!publishedBefore2024(root))repairHive(root);
    for(const bar of root.querySelectorAll(strike)){
      const shell=bar.parentElement;
      if(bar.attributes.length||!is(shell,'span')||shell.attributes.length||shell.closest('li,ol,ul,s,strike,del')||
         !active(bar)||concealed(bar,root,true)||unsafe([bar])||shell.firstChild!==bar)continue;
      const name=bar.firstChild,sep=name?.nextSibling;
      const swarm=is(name,'font[color="white"]')&&key(name.textContent)==='reine des guêpes géante';
      if((swarm||is(name,'strong')&&!name.attributes.length&&key(name.textContent)==='reine dartique')&&
         splitRetiredGroup(root,shell,bar,swarm))continue;
      let hp=sep?.nextSibling;
      if(!is(name,'strong,span')||name.children.length||!visibleMarker(name,root)||!name.textContent.trim()||
         name.textContent.length>100||siegeEngine(name.textContent)||sep?.nodeType!==3||!hp||hp!==bar.lastChild&&!is(hp,vital))continue;
      // Deux fautes de fermeture courantes. Ne pas interpréter le contenu
      // d'un attribut. Exiger zéro puis un triplet strict dans la même barre.
      const wrongTag=hp.localName==='strongclass="vitalité"'&&!hp.attributes.length;
      // Un parseur peut séparer l'entité &gt; en un deuxième nœud texte.
      const first=hp.firstChild,second=first?.nextSibling;
      const split=first?.data==='0/strong'&&second?.nodeType===3&&second.data==='>';
      const badZero=is(hp,vital)&&hp.attributes.length===1&&(first?.data==='0/strong>'||split);
      const end=split?second:first;
      if((wrongTag&&hp.firstChild?.data==='0'||badZero)&&bareName(name)&&/^\s*:\s*$/.test(sep.data)&&
         hp===bar.lastChild&&shell.lastChild===bar&&line(end.nextSibling)&&visibleMarker(hp.firstElementChild,root)){
        const sl=step(end),speed=step(sl),dl=step(speed),damage=step(dl);
        if(!is(sl,header)||trim(sl.textContent)!=='vitesse'||stat(speed)!=='vitesse'||
           !is(dl,header)||trim(dl.textContent)!=='dégâts'||stat(damage)!=='dégâts'||
           ![sl,speed,dl,damage].every(n=>visibleMarker(n,root))||!/^\d+$/.test(speed.textContent)||!/^\d+$/.test(damage.textContent))continue;
        const zero=root.ownerDocument.createElement('strong');zero.className='vitalité';zero.textContent='0';
        const children=Array.from(hp.childNodes),source=hp;
        const undo=()=>{source.replaceChildren(...children);zero.replaceWith(source)};
        source.replaceWith(zero,...children.slice(split?2:1));
        try{
          const checked=parse(zero,root);
          if(!checked?.crossed||!checked.out||checked.partial){undo();continue}
          saveRepair(root,undo);hp=zero;
        }catch(error){undo();throw error}
      }
      if(!is(hp,vital)||!visibleMarker(hp,root)||hp.children.length)continue;
      // Seul le nom et ses PV ont été barrés. La valeur de base ou la
      // variation reste dans l'annotation, jamais dans le total de vitesse.
      if(bareName(name)&&ko(hp.textContent)&&/^\s*:\s*$/.test(sep.data)&&hp.nextSibling===bar.lastChild&&
         hp.nextSibling?.nodeType===3&&hp.nextSibling.data.trim().startsWith('(')&&ko(hp.textContent+hp.nextSibling.data)&&
         shell.lastChild===bar&&line(shell.nextSibling)&&is(step(shell),header)&&trim(step(shell).textContent)==='vitesse'&&stat(step(step(shell)))==='vitesse'){
        rememberChildren(root,hp,bar);hp.append(hp.nextSibling);continue;
      }
      if(!bar.querySelector(fast))continue;
      // La mise en forme d'un Rédempteur se ferme au début du bloc sans_br
      // et reprend indépendamment sur le titre et les puces.
      const box=bar.nextSibling;
      if(box&&is(box,'div.sans_br')&&box.attributes.length===1&&box.childNodes.length===2&&
         is(box.firstChild,strike)&&!box.firstChild.attributes.length&&is(box.lastChild,'ul')&&!box.lastChild.attributes.length&&
         is(box.lastChild.firstChild,strike)&&!box.lastChild.firstChild.attributes.length&&
         is(box.firstChild.firstChild,header)&&trim(box.firstChild.firstChild.textContent)==='capacités spéciales'&&
         box.firstChild.children.length===1&&is(name,'.bestiaire-nom')&&hp.textContent.trim()==='0'&&
         !box.querySelector('.vitalité,.vitesse,.dégâts,.combat-séparation')&&!unsafe([box])&&!concealed(box,root,true)){
        const title=box.firstChild,list=box.lastChild,items=list.firstChild;
        const skills=Array.from(items.childNodes),rest=Array.from(list.childNodes).slice(1);
        if(!skills.some(n=>is(n,liSelector))||!skills.every(n=>is(n,liSelector)||line(n)||blank(n))||
           !rest.every(n=>line(n)||blank(n)||is(n,'li')&&/^butin\b/i.test(n.textContent.trim())))continue;
        rememberChildren(root,shell,bar,title,items,box,list);
        const block=root.ownerDocument.createElement('span'),ul=root.ownerDocument.createElement('ul');
        ul.append(...skills,...rest);bar.append(...title.childNodes,ul);block.append(bar);box.replaceWith(block);
      }
      if(shell.childNodes.length===1&&is(name,'strong')&&!name.attributes.length&&!sep.data.trim()&&
         /^ombre\s*\(\d+\)$/i.test(name.textContent.trim())&&is(step(hp),header)&&stat(step(step(hp)))==='vitesse'){
        saveRepair(root,()=>name.removeAttribute('class'));name.className='invocation';
      }
      if(is(name,'span.bestiaire-name')&&name.attributes.length===1&&key(name.textContent)==='mirage'&&/^\s*:\s*$/.test(sep.data)){
        const alias=root.ownerDocument.createElement('strong');alias.className='bestiaire-nom';alias.textContent=name.textContent;
        saveRepair(root,()=>alias.replaceWith(name));name.replaceWith(alias);
      }
      const last=bar.lastChild;
      if(is(last,'em')&&is(last.previousSibling,liSelector)&&hp.textContent.trim()==='0'&&
         /^\s*\[[^\[\]]{1,160}\]\s*Butin\s*[?:]/i.test(last.textContent)&&
         Array.from(last.querySelectorAll('*')).every(n=>is(n,'em,br,u')&&!n.attributes.length)&&!last.attributes.length&&
         shell.lastChild===bar){
        const note=root.ownerDocument.createElement('strike');
        saveRepair(root,()=>{bar.append(last);note.remove()});note.append(last);shell.after(note);
      }
    }
  }
