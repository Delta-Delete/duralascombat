  function bareName(n){
    const oldName=is(n,'strong.bestiaire-champ')&&n.attributes.length===1&&!n.children.length&&
      n.textContent.trim().length<=100&&!/^(?:vitalité|vitesse|dégâts?|aura|absorption|soin|capacités? spéciales?|bonus|butins?)$/i.test(trim(n.textContent))&&
      n.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(n.nextSibling.data)&&stat(step(n))==='vitalité'&&
      is(step(readField(step(n),null,'vitalité').end),header)&&trim(step(readField(step(n),null,'vitalité').end).textContent)==='vitesse';
    return is(n,'strong[class]') && key(n.textContent) && !stats.some(s=>n.classList.contains(s)) && !is(n,'.equipe')&&(!is(n,'.bestiaire-champ')||oldName);
  }
  // Tournois : le nom et son portrait sont centrés au-dessus du libellé Vitalité.
  // Le simulateur neutralise les liens et transforme le BBCode [center] en div.
  function tournamentHeading(hp,label){
    if(trim(label.textContent)!=='vitalité'||label.children.length||!active(hp)||!active(label)||
       label.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(label.nextSibling.data)||label.nextSibling.nextSibling!==hp)return;
    const center=step(label,'previousSibling');
    if(!is(center,'div,center')||!active(center)||center.closest('li,ul,ol,s,del,strike')||
       (center.attributes.length&&!(is(center,'div[align="center"]')&&center.attributes.length===1))||
       !range(center,label).slice(1,-1).every(n=>line(n)||(n.nodeType===3&&!n.data.trim())))return;
    const block=center.parentElement;
    if(!Array.from(block.children).some(n=>is(n,'.titre')&&active(n))||
       !Array.from(block.children).some(n=>is(n,'.bestiaire-séparation,.combat-séparation')&&active(n)&&
         simpleRule(n)&&versus(n.textContent)))return;
    const entries=Array.from(center.childNodes).filter(n=>!line(n)&&!(n.nodeType===3&&!n.data.trim()));
    if(entries[0]?.nodeType===3&&/^\s*[-–—]{3,}\s*$/.test(entries[0].data))entries.shift();
    const [name,media]=entries;
    if(entries.length!==2||!bareName(name)||name.children.length||!active(name)||!is(media,'a,span,img')||!active(media))return;
    const image=is(media,'a,span')&&media.childNodes.length===1?media.firstChild:media;
    if(!is(image,'img')||!active(image)||!/^https:\/\//i.test(image.getAttribute('src')||'')||
       (is(media,'a')&&!/^https:\/\//i.test(media.getAttribute('href')||''))||
       [media,image].some(n=>Array.from(n.attributes).some(a=>/^on/i.test(a.name))))return;
    return {start:center,end:hp,name,media,out:ko(effective(hp)),parents:[center,name]};
  }
  function newFormatAllowed(n,rendered=false){
    if(n?.nodeType!==1||n.closest('.ny-carte-tcg,.ny-carte-front,.ny-carte-back,.CV56,.dr56,.bestiaire-fiche,.blur,[data-fdc-ignore]')||!rendered&&n.closest('.FdCBase,.FdCVahresh'))return false;
    const paths=currentForums?.document===n.ownerDocument?currentForums.paths:filsAriane(n.ownerDocument);
    return !paths.some(fil=>fil.some(id=>/^(?:309|31[0-7]|337)$/.test(id)));
  }
  // Les balises d'un K.O. peuvent englober le nom seul ou le couple nom + PV.
  function heading(hp,root,hunt){
    let start=hp.previousElementSibling, end=hp, name=start, role=null,ownership=null,nameMark=null;
    if(!start)return;
    if(is(start,header)&&!bareName(start))return tournamentHeading(hp,start);
    // Un retour Forumactif entre le nom et les PV ne doit pas masquer le nom.
    // N'accepter qu'un seul retour neutre et un seul deux-points.
    if(line(start)){
      const prev=start.previousElementSibling;
      if(start.attributes.length||!bareName(prev)||step(prev)!==hp||
         !/^\s*:\s*$/.test(range(prev,hp).slice(1,-1).map(n=>n.textContent).join('')))return;
      name=start=prev;
    }
    // Une étoile de couleur identifie le destinataire d'une valeur alternative.
    // Elle reste au nom affiché, mais ne participe jamais à l'identification du portrait.
    if(is(start,'font[color]')&&start.attributes.length===1&&!start.children.length&&
       /^(?:blue|yellow|#0000ff|#ffff00)$/i.test(start.getAttribute('color'))&&/^\*+$/.test(start.textContent.trim())&&newFormatAllowed(start)&&
       bareName(start.previousElementSibling)&&start.previousElementSibling.nextSibling===start&&
       start.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(start.nextSibling.data)&&start.nextSibling.nextSibling===hp){
      nameMark=start;name=start=start.previousElementSibling;
    }
    if(is(start,'i.icon.alt-sprst')&&!start.children.length&&!start.textContent.trim()&&start.attributes.length===2&&
       /^\{créature superstitieuse\}$/i.test(start.getAttribute('title')||'')&&bareName(start.previousElementSibling)&&
       range(start.previousElementSibling,start).slice(1,-1).every(n=>n.nodeType===3&&!n.data.trim())&&
       start.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(start.nextSibling.data)&&start.nextSibling.nextSibling===hp&&newFormatAllowed(start)){
      nameMark=start;name=start=start.previousElementSibling;
    }
    // Dans certaines anciennes fiches le rôle est entre le nom et les PV.
    if(is(start,'strong,em')&&!start.children.length&&/^(PNJ|Invocation)$/i.test(start.textContent.trim())&&
       start.previousSibling?.nodeType===3&&/^\s*\{\s*$/.test(start.previousSibling.data)&&
       start.nextSibling?.nodeType===3&&/^\s*\}\s*:\s*$/.test(start.nextSibling.data)&&
       start.previousSibling.previousSibling===start.previousElementSibling&&start.nextSibling.nextSibling===hp){
      role=start;
      name=start=start.previousElementSibling;
      if(!is(name,'strong')||!key(name.textContent)||stat(name)||is(name,'.equipe,.bestiaire-champ'))return;
    }else if(!nameMark&&step(start)!==hp){
      const owner=start.nextSibling;
      if(!bareName(start)||owner?.nodeType!==3||owner.nextSibling!==hp||
         !/^\s*(?:compagnon|invocation)\s+d(?:e |['’])[^:<>\n]{1,60}\s*:\s*$/iu.test(owner.data)||
         !(line(start.previousSibling)||is(start.parentElement,strike)&&start.parentElement.firstChild===start&&start.parentElement.querySelector(fast)))return;
      ownership=owner;
    }
    // Un nom libre sans classe peut ouvrir une fiche complète dans un combat attesté.
    // Un nom en gras ne suffit jamais à lui seul à déclencher le HUD.
    const plain=!role&&is(name,'strong')&&!name.attributes.length&&!name.children.length&&
      name.textContent.trim().length>0&&name.textContent.length<=100&&
      name.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(name.nextSibling.data)&&name.nextSibling.nextSibling===hp&&
      (hunt?.contains(name)||Array.from(root.querySelectorAll('.combat-séparation,.vitesse-equipe')).some(n=>visibleMarker(n,root))||
       Array.from(name.parentElement.querySelectorAll('div.titrerace')).filter(n=>visibleMarker(n,root)).length>=2&&
       Array.from(name.parentElement.querySelectorAll('.titre')).some(n=>visibleMarker(n,root)&&combatTitle.test(n.textContent)));
    const out=ko(effective(hp));
    const parents=[];
    const colored=is(name,'font[color]')&&name.attributes.length===1&&
      /^(?:#[0-9a-f]{3,8}|[a-z]{3,24})$/i.test(name.getAttribute('color'))&&
      name.children.length===1&&is(name.firstElementChild,'strong')&&
      !name.firstElementChild.attributes.length&&!name.firstElementChild.children.length&&
      key(name.firstElementChild.textContent)&&name.textContent.length<=100&&
      Array.from(name.childNodes).every(n=>n===name.firstElementChild||blank(n));
    if(colored){parents.push(name);name=name.firstElementChild;}

    if(!role&&!plain&&!colored&&!bareName(name)){
      if(!out)return;
      while(is(name,'span,strike,s,del') && name.children.length===1 &&
          Array.from(name.childNodes).every(n=>n.nodeType===1||blank(n))){
        parents.push(name);name=name.firstElementChild;
      }
    }
    if((!role&&!plain&&!colored&&!bareName(name))||name.closest(excluded))return;
    const crossed=start.parentElement;
    if(is(crossed,strike)&&is(crossed.parentElement,'span')&&!crossed.attributes.length&&!crossed.parentElement.attributes.length&&
       !crossed.parentElement.closest(strike)&&crossed.parentElement.children.length===1&&crossed.firstElementChild!==start&&
       is(crossed.firstElementChild,'i.icon.archi-boss')&&crossed.firstElementChild.attributes.length===2&&
       /^\{archi-boss\}$/i.test(crossed.firstElementChild.getAttribute('title')||'')&&!crossed.firstElementChild.children.length&&
       crossed.firstElementChild.nextElementSibling===start&&range(crossed.firstElementChild,start).slice(1,-1).every(n=>n.nodeType===3&&!n.data.trim())&&
       crossed.querySelector(fast)&&newFormatAllowed(name)){
      const down=out||zeroEffect.test(effective(hp));return {start:crossed.firstElementChild,end,name,out:down,retired:!down,role,ownership,parents,crossed,nameMark:crossed.firstElementChild};
    }
    if(is(crossed,strike)&&is(crossed.parentElement,'span')&&!crossed.attributes.length&&
       !crossed.parentElement.attributes.length&&crossed.parentElement!==root&&
       !crossed.parentElement.closest(strike)&&crossed.firstElementChild===start&&
       crossed.parentElement.children.length===1&&
       Array.from(crossed.parentElement.childNodes).every(n=>n===crossed||blank(n))&&
       crossed.querySelector(fast)){
      const down=out||zeroEffect.test(effective(hp));
      return {start,end,name,out:down,retired:!down,role,ownership,parents,crossed,nameMark};
    }
    while(end.parentElement && end.parentElement!==root &&
      is(end.parentElement,'s,strike,del,span') &&
      end.parentElement.firstElementChild===start && end.parentElement.lastElementChild===end &&
      Array.from(end.parentElement.childNodes).every(n=>n===start||n===end||blank(n))){
      start=end=end.parentElement;
      parents.push(start);
    }
    const partialStrike=!out&&start===end&&parents.some(el=>is(el,strike))&&
      is(start,'span')&&!start.attributes.length&&start.childNodes.length===1&&is(start.firstChild,strike)&&
      !start.firstChild.attributes.length&&start.firstChild.childNodes.length===3&&
      bareName(start.firstChild.firstChild)&&start.firstChild.lastChild===hp&&
      is(step(start),header)&&trim(step(start).textContent)==='vitesse';
    if(start.parentElement?.closest(strike)||(!out&&parents.some(el=>is(el,strike))&&!partialStrike))return;
    return {start,end,name,out,parents,role,ownership,colored:colored?start:null,partialStrike,nameMark};
  }
