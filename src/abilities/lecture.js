  // Ces variantes sont lues après un triplet valide en combat uniquement.
  // Un fragment de capacités ne constitue jamais une preuve de combat.
  function exposedContent(container,selector){
    return Array.from(container.querySelectorAll(selector)).filter(n=>!n.closest(reservedZones));
  }
  function combatDetail(label){
    const root=label.closest('.postbody');
    return archiveContext(root,true)&&active(label)&&!concealed(label,root)&&newFormatAllowed(label)&&
      !label.children.length&&label.attributes.length===1;
  }
  // Un même libellé peut introduire plusieurs listes ou puces natives. Seules les suites
  // contiguës rejoignent la carte. Ni une note, ni un spoiler ne sont franchis.
  function adjacentAbilities(label,last,formatted=false){
    const following=[],first=step(last);
    if(!is(first,'ul,ol,dl.codebox.spoiler,'+liSelector)||!combatDetail(label))return {};
    const native=n=>is(n,liSelector)&&!displayHidden(n)&&!n.matches(reservedZones)&&!unsafe([n])&&n.textContent.trim()&&
      !n.querySelector('li,ul,ol,.vitalité,.vitesse,.dégâts,.bestiaire-champ,.titre,.combat-séparation,'+reservedZones);
    const plain=n=>is(n,'ul')&&!n.attributes.length&&n.children.length&&
      Array.from(n.childNodes).every(v=>is(v,'br')||v.nodeType===3&&!v.data.trim()||native(v))&&!unsafe([n]);
    let cursor=first;
    if(formatted||plain(last)||native(last)){
      while(following.length<60&&(plain(cursor)||native(cursor))){
        following.push(cursor);
        cursor=step(cursor);
      }
    }
    // Une ligne laissée à part reste visible et son statut n'est jamais modifié.
    for(let i=0;i<8&&is(cursor,'dl.codebox.spoiler');i++)cursor=step(cursor);
    const partial=cursor?.nodeType===1&&!displayHidden(cursor)&&(is(cursor,liSelector)||
      is(cursor,'ul,ol')&&Array.from(cursor.children).some(n=>is(n,liSelector)&&!displayHidden(n)));
    return following.length?{following,last:following.at(-1),partial}:{partial};
  }
  function abilities(label,prior,combat=false){
    // Des invocations de tournoi enchaînent directement dégâts et capacités.
    if(is(label,header)&&/^butins?\s*[?:]?$/i.test(label.textContent.trim()))return {last:prior,none:true};
    const direct=(is(label,liSelector)||legacyPlainItem(label))&&range(prior,label).some(line);
    if(!direct&&!is(label,header)){
      if(untitledList(label)){
        const title=label.ownerDocument.createElement('span');
        title.className='bestiaire-champ';title.textContent='Capacités spéciales';
        return {label:title,last:label,list:label};
      }
      // Une liste de bonus sans titre suit parfois les dégâts. N'accepter
      // que des effets « intitulé : description » après un gain par tour.
      if(is(label,'ul')&&!label.attributes.length&&label.children.length&&
         Array.from(label.childNodes).every(n=>blank(n)||line(n)||(is(n,'li')&&
           simpleTitle(n.firstChild)&&description(n.firstChild.nextSibling)))&&
         !label.querySelector('.bestiaire-champ,.vitalité,.vitesse,.dégâts,.combat-séparation,.bestiaire-séparation,.titre,.titre2,.titrerace')){
        return {last:label,list:label,implicit:true};
      }
      if(is(label,'ul,ol,li')||stat(label))return;
      return {last:prior,none:true};
    }
    let first=direct?label:step(label);
    if(direct){
      label=first.ownerDocument.createElement('span');
      label.className='bestiaire-champ';label.textContent='Capacités spéciales';
    }
    let title=trim(label.textContent),ambiguousHeading=false;
    if(title==='capacités spéciales bloquée'&&exactTurn(label.closest('.postbody'),'titreBloque',true)){
      title='capacités spéciales';ambiguousHeading=true;
    }
    if(!/^(?:capacités?(?: spéciales?(?: active[s]?)?)?|bonus)$/.test(title))return;
    const empty=n=>is(n,'span,s,strike,del,em,i,b')&&!n.textContent.trim()&&
      Array.from(n.querySelectorAll('*')).every(v=>is(v,'span,s,strike,del,em,i,b')&&!v.attributes.length)&&!n.attributes.length;
    while(empty(first))first=step(first);
    let preface=null;
    if(!direct&&first?.nodeType===3&&/^\s*:\s*À chaque tour, une capacité différente s'active dans l'ordre suivant\s*:\s*$/i.test(first.data)&&
       is(step(first),liSelector)){preface=first;first=step(first)}
    let duplicates=0;
    while(!direct&&is(first,header)&&trim(first.textContent)===title&&!first.children.length&&
          first.attributes.length===1&&range(label,first).slice(1,-1).every(n=>blank(n)||line(n)||is(n,header))){
      duplicates++;first=step(first);
    }
    if(duplicates&&(!first||!is(first,'ul,ol,li')&&!marker(first.textContent)))return;
    if(duplicates)duplicateLabels.set(label,duplicates);
    if(!direct&&/^capacités?(?: spéciales?)?$/.test(title)&&
       (exactTurn(label.closest('.postbody'),'finAvantFiche',true)||
         combat&&bareName(first)&&line(first.previousSibling)&&!!legacyTriplet(step(first))&&combatDetail(label))&&
       bareName(first)&&stat(step(first))==='vitalité'&&range(label,first).slice(1,-1).every(n=>blank(n)||line(n)))
      return {last:first.previousSibling,none:true};
    if(combat&&!direct&&/^capacités?(?: spéciales?)?$/.test(title)&&first?.nodeType===3&&(!first.nextSibling||line(first.nextSibling))){
      const value=first.data.trim().replace(/^:\s*/,'');
      const merc=/^\/?\s*\(?n['’]utilise pas de dé\)?[.]?$/i.test(value);
      const ice=/^Disparaît si l['’]Abyssal est K\.?O\.?[.]?$/i.test(value);
      if((merc||ice)&&combatDetail(label))return {label,last:first,rows:[{text:value,note:true}],none:false};
    }
    if(combat&&!direct&&/^capacités?(?: spéciales?)?$/.test(title)&&first?.nodeType===3&&
       line(first.nextSibling)&&combatDetail(label)){
      const val=first.data.trim().replace(/^:\s*/,'');
      const next=step(first);
      if((val==='.'||val==='/['||val==='/.')&&(!next||boundary(next)||is(next,'.clear')||bareName(next)&&stat(step(next))==='vitalité'))
        return {last:first,none:true};
      if(/^Utilise le dé Thérianthrope[.]?$/i.test(val)&&is(next,header)&&
         !next.children.length&&trim(next.textContent)==='spécialisation'&&active(next)){
        const t=next.nextSibling;
        if(t?.nodeType===3&&/^\s*:\s*Maîtrise parfaite\s*:\s*\S/i.test(t.data)&&line(t.nextSibling))
          return {label,last:t,rows:[{text:val,note:true},{parts:[next.cloneNode(true),t.cloneNode(true)],unknown:true}],none:false};
      }
      if(/^Utilise le dé naga[.]?$/i.test(val)&&next?.nodeType===3&&
         /^Vitesse\s*:\s*attaque deux fois sur [^<>\n]{1,70}[.]?$/i.test(next.data.trim())&&(!next.nextSibling||line(next.nextSibling)))
        return {label,last:next,rows:[{text:val,note:true},{text:next.data.trim(),unknown:true}],none:false};
    }
    if(!first)return {last:label.nextSibling&&blank(label.nextSibling)?label.nextSibling:label,none:true};
    if(combat&&!direct&&/^capacités?(?: spéciales?)?$/.test(title)&&is(first,'strong.entomothrope')&&first.attributes.length===1&&!first.children.length&&
       /^entomothrope$/i.test(first.textContent.trim())&&combatDetail(label)&&active(first)&&!concealed(first,label.closest('.postbody'))&&
       line(first.nextSibling)&&is(step(first),liSelector)){
      const item=step(first);
      if(concealed(item,label.closest('.postbody'))||unsafe([item]))return;
      const a=abilities(item,first);
      if(a&&!a.partial&&!a.none)return {...a,label,preface:first};
    }
    if(is(first,'div.combat-séparation,div.titre2,div.bestiaire-séparation')&&simpleRule(first)&&
       (versus(first.textContent)||!first.textContent.trim())&&range(label,first).some(line))
      return {last:first.previousSibling,none:true,emptyBefore:first};
    // Certaines fiches indiquent Ralliement seul, sans liste ni état HTML.
    // Lire uniquement ce mot isolé ; une barre complète vaut « imblocable utilisée ».
    if(!direct&&/^capacités?(?: spéciales?)?$/.test(title)&&
       is(first,'i,em,span,s,strike,del')&&/^ralliement$/i.test(first.textContent.trim())&&newFormatAllowed(first)&&
       (!first.nextSibling||line(first.nextSibling)||boundary(first.nextSibling))){
      const chain=[first,...first.querySelectorAll('*')];
      const safe=chain.length<=5&&chain.every(n=>is(n,'i,em,span,s,strike,del')&&
        (!n.attributes.length||n.attributes.length===1&&/^text-decoration(?:-line)?\s*:\s*line-through;?$/i.test(n.getAttribute('style')||''))&&n.children.length<=1);
      if(safe&&!unsafe([first])){
        const used=chain.some(n=>is(n,strike)||/^text-decoration(?:-line)?\s*:\s*line-through;?$/i.test(n.getAttribute('style')||''));
        return {label,last:first,rows:[{parts:[first],imblocable:true,used}]};
      }
    }
    const written=archiveTextRows(label,first,title);
    if(written)return written;
    const old=oldList(label,first,title);
    if(old){
      if(combat&&title!=='bonus'&&old.rows&&!old.list&&!old.rows.some(r=>r.source))
        return {...old,...adjacentAbilities(label,old.last,true)};
      return old;
    }
    const mixed=archiveMixedRows(label,first,title);
    if(mixed)return mixed;
    const explicitArchive=archiveExplicitRows(label,first,title);
    if(explicitArchive)return explicitArchive;
    const extendedArchive=archiveExplicitRows(label,first,title,true);
    if(extendedArchive)return extendedArchive;
    const spoilerArchive=archiveSpoilerRows(label,first,title);
    if(spoilerArchive)return spoilerArchive;
    if(legacyTag(first))
      return {last:prior,none:true,partial:true};
    if(first?.nodeType===3&&marker(first.data)&&(!first.nextSibling||line(first.nextSibling)||boundary(first.nextSibling)))
      return {last:first,none:true};
    if(is(first,'em,i,b,span')&&!first.attributes.length&&!first.children.length&&
       (!first.nextSibling||line(first.nextSibling)||boundary(first.nextSibling))&&marker(first.textContent))
      return {last:first,none:true};
    if(is(first,'em,i')&&!first.attributes.length&&!first.children.length&&
       /^\s*(?:aucune?(?: capacité(?: spéciale)?)?|néant|\.{2,}|…|\/)\s*[(\[]/iu.test(first.textContent))
      return {last:prior,none:true,partial:true};
    if(is(first,'li')&&first.attributes.length===1&&/^[“”"']capacité_spéciale[“”"']$/u.test(first.className)&&
       marker(first.textContent)&&Array.from(first.querySelectorAll('*')).every(n=>is(n,'em,i,b,span,br')&&!n.attributes.length)&&
       !unsafe([first]))return {last:first,none:true};
    if(is(first,'div.sans_br')&&first.attributes.length===1&&newFormatAllowed(first)&&
       /^capacités?(?: spéciales?)?$/.test(title)){
      const list=Array.from(first.children).filter(n=>is(n,'ul,ol'));
      if(list.length===1&&Array.from(first.childNodes).every(n=>n===list[0]||line(n)||blank(n))&&
         !list[0].attributes.length&&Array.from(list[0].childNodes).every(n=>is(n,'li')||line(n)||blank(n))&&
         list[0].children.length&&Array.from(list[0].querySelectorAll('li')).every(n=>!n.querySelector('li,ul,ol,dl,div,blockquote,q,code,pre,.titre,.bestiaire-champ,.vitalité,.vitesse,.dégâts,.spoiler,.blur,[hidden],[inert]')&&
           !unsafe([n])&&(is(n,liSelector)||!n.attributes.length))){
        const copy=list[0].cloneNode(true);
        for(const n of copy.querySelectorAll('li'))if(!is(n,liSelector))n.dataset.fdcLegacyState='unknown';
        return {label,last:first,list:copy,none:false};
      }
    }
    if(is(first,'ul,ol')){
      // Une mise en forme BBCode peut envelopper les éléments de liste.
      // Les sous-listes et les citations n'établissent jamais une capacité.
      const items=Array.from(first.querySelectorAll('li')).filter(el=>{
        let parent=el.parentElement;
        while(parent!==first){
          if(!is(parent,'span,em,i,b,s,strike,del')||parent.attributes.length)return false;
          parent=parent.parentElement;
        }
        return true;
      });
      const hasMedia=first.querySelector('img,svg,video,audio,a,button,object,iframe,[role],[title],[aria-label],[style],i[class]');
      const none=!hasMedia&&(!first.textContent.trim() || (items.length===1&&marker(first.textContent)));
      if(!none && (!items.length||(!items.some(el=>el.matches(liSelector))&&title!=='bonus'&&!items.every(el=>!el.attributes.length&&el.textContent.trim()&&!el.querySelector('ul,ol,li,blockquote,q,code,pre,.spoiler,.bestiaire-champ,.vitalité,.vitesse,.dégâts')))))return;
      if(exposedContent(first,'.combat-séparation,.bestiaire-séparation,.titre2,.titrerace').length||
        exposedContent(first,vital).some(v=>bareName(v.previousElementSibling)&&step(v.previousElementSibling)===v)||
        [vital,fast,'strong.dégâts,span.dégâts'].every(q=>exposedContent(first,q).some(v=>/\d/.test(v.textContent))))return;
      const continuation=combat&&!none&&title!=='bonus'?adjacentAbilities(label,first):{};
      return {label,last:first,none,list:first,ambiguousHeading,...continuation};
    }
    if(is(first,liSelector)||legacyPlainItem(first)){
      const simple=n=>is(n,liSelector)||legacyPlainItem(n);
      let last=first;
      const blockedActor=n=>is(n,'li.bloquée')&&bareName(n.firstElementChild)&&
        is(step(n.firstElementChild),vital)&&n.querySelector(fast)&&n.querySelector('.dégâts');
      if(blockedActor(first))return {last:prior,none:true,partial:true};
      while(simple(step(last))&&!blockedActor(step(last)))last=step(last);
      const loose=range(first,last);
      if(loose.some(n=>n.nodeType===1&&(exposedContent(n,'.combat-séparation,.bestiaire-séparation,.titre2,.titrerace').length||
         exposedContent(n,vital).length&&exposedContent(n,fast).length)))return;
      if(direct&&loose.some(n=>is(n,liSelector)&&(!n.textContent.trim()||
         exposedContent(n,'.bestiaire-champ,.vitalité,.vitesse,.dégâts,li,.titre').length)))return;
      const end=step(last);
      if(is(end,'em,i')&&!end.attributes.length&&end.querySelector(liSelector)&&
         Array.from(end.childNodes).every(n=>is(n,liSelector)||line(n)||blank(n))&&
         !end.querySelector('.bestiaire-champ,.combat-séparation,.bestiaire-séparation,.titre2,.titrerace')){
        loose.push(...range(last.nextSibling,end));last=end;
      }
      const continuation=combat&&!direct&&title!=='bonus'?adjacentAbilities(label,last):{};
      return {label,last,loose,none:false,preface,...continuation};
    }
    // Une ancienne liste de texte ou de balises invalides reste à sa place, titre compris.
    // On ne redessine alors que les trois valeurs vérifiées.
    if((first?.nodeType===3 && first.data.trim() && !marker(first.data))||
       (is(first,'i,em')&&/^\s*[-–—]\s*\S/.test(first.textContent)&&!first.querySelector('.bestiaire-champ,.combat-séparation,.bestiaire-séparation')))
      return {last:prior,none:true,partial:true};
  }
  function legacyAbilityStart(n){
    // No reinterpretation of the state: retain old prose, stars and explicit used crosses.
    const crossedItem=is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&is(n.firstChild,strike)&&
      !n.firstChild.attributes.length&&n.firstChild.children.length===1&&is(n.firstChild.firstElementChild,liSelector)&&
      !n.querySelector('.bestiaire-champ,.vitalité,.vitesse,.dégâts,.titre,.combat-séparation,.bestiaire-séparation,ul,ol')&&!unsafe([n]);
    return crossedItem||n?.nodeType===3&&(/^\s*\*\s*$/.test(n.data)||/^\s*:\s*\S/.test(n.data))||
      is(n,'em,i')&&!n.attributes.length&&oldDescription(n,n.nextSibling)||
      is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&is(n.firstChild,strike)&&
      !n.querySelector('.bestiaire-champ,.vitalité,.vitesse,.dégâts,.titre,.combat-séparation,.bestiaire-séparation,li,ul,ol')&&
      !!n.firstChild.querySelector('i,em');
  }
