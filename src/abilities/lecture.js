  // @include abilities/archives.js
  // @include abilities/anciennes.js
  // Ces variantes sont lues après un triplet valide en combat uniquement.
  // Un fragment de capacités ne constitue jamais une preuve de combat.
  function exposedContent(container,selector){
    return Array.from(container.querySelectorAll(selector)).filter(n=>!n.closest(reservedZones));
  }
  // Un même libellé peut introduire plusieurs listes ou puces natives. Seules les suites
  // contiguës rejoignent la carte. Ni une note, ni un spoiler ne sont franchis.
  function adjacentAbilities(label,last,formatted=false){
    const following=[],first=step(last);
    const same=n=>is(n,header)&&trim(n.textContent)===trim(label.textContent);
    if((!is(first,'ul,ol,dl.codebox.spoiler,'+liSelector)&&!same(first))||!combatDetail(label))return {};
    const native=n=>is(n,liSelector)&&!displayHidden(n)&&!n.matches(reservedZones)&&!unsafe([n])&&n.textContent.trim()&&
      !n.querySelector('li,ul,ol,.vitalité,.vitesse,.dégâts,.bestiaire-champ,.titre,.combat-séparation,'+reservedZones);
    const plain=n=>is(n,'ul')&&!n.attributes.length&&n.children.length&&
      Array.from(n.childNodes).every(v=>is(v,'br')||v.nodeType===3&&!v.data.trim()||native(v))&&!unsafe([n]);
    let cursor=first,repeated=false;
    if(is(last,liSelector)&&blockedSummon(first))return {following:[first],last:first};
    if(formatted||plain(last)||native(last)){
      while(following.length<60){
        // Un doublon n'est absorbé qu'avec la puce native qui le suit.
        const duplicate=same(cursor)&&combatDetail(cursor);
        const next=duplicate?step(cursor):cursor;
        if(!plain(next)&&!native(next))break;
        if(duplicate)repeated=true;
        following.push(next);
        cursor=step(next);
      }
    }
    // Une ligne laissée à part reste visible et son statut n'est jamais modifié.
    if(same(cursor)&&!displayHidden(cursor))cursor=step(cursor);
    for(let i=0;i<8&&is(cursor,'dl.codebox.spoiler');i++)cursor=step(cursor);
    const partial=cursor?.nodeType===1&&!displayHidden(cursor)&&(is(cursor,liSelector)||
      is(cursor,'ul,ol')&&Array.from(cursor.children).some(n=>is(n,liSelector)&&!displayHidden(n)));
    return following.length?{following,last:following.at(-1),partial,repeated}:{partial};
  }
  // Un effet peut citer trois montants « (PV | vitesse | dégâts) ». Les
  // accepter uniquement dans la même puce, sans autre statistique libre.
  function wrappedAmounts(list){
    const amounts=exposedContent(list,'.vitalité,.vitesse,.dégâts');
    // Le Prophète-gris annonce deux gains par tour dans une même phrase,
    // sans libellé de fiche. Vérifier les unités des deux valeurs.
    if(amounts.length===2){
      const [damage,speed]=amounts,item=damage.parentElement,join=damage.nextSibling;
      return is(item,liSelector)&&item.parentElement===list&&!displayHidden(item)&&
        is(item.firstElementChild,'em')&&trim(item.firstElementChild.textContent)==='seigneur et maître'&&
        item.children.length===3&&is(damage,'span.dégâts')&&is(speed,'span.vitesse')&&
        [damage,speed].every(n=>!n.children.length&&n.attributes.length===1&&!displayHidden(n)&&/^\d{1,6}$/.test(n.textContent))&&
        damage.previousSibling?.nodeType===3&&/\bgagne\s*$/i.test(damage.previousSibling.data)&&
        join?.nodeType===3&&join.nextSibling===speed&&/^\s*dégâts\/tour et\s*$/i.test(join.data)&&
        speed.nextSibling?.nodeType===3&&/^\s*vitesse\/tour\b/i.test(speed.nextSibling.data);
    }
    if(amounts.length%3)return false;
    const pipe=n=>n?.nodeType===3&&/^\s*\|\s*$/.test(n.data);
    for(let i=0;i<amounts.length;i+=3){
      const [hp,speed,damage]=amounts.slice(i,i+3);
      if(!is(hp.parentElement,liSelector)||displayHidden(hp.parentElement)||
         ![hp,speed,damage].every((n,j)=>is(n,'span')&&n.className===['vitalité','vitesse','dégâts'][j]&&
           n.attributes.length===1&&!n.children.length&&/^\s*\d{1,8}\s*$/.test(n.textContent))||
         hp.previousSibling?.nodeType!==3||!/\(\s*$/.test(hp.previousSibling.data)||
         !pipe(hp.nextSibling)||hp.nextSibling.nextSibling!==speed||
         !pipe(speed.nextSibling)||speed.nextSibling.nextSibling!==damage||
         damage.nextSibling?.nodeType!==3||!/^\s*\)/.test(damage.nextSibling.data))return false;
    }
    return true;
  }
  function readAbilityList(label,first,title,{combat,ambiguousHeading,wrapped}){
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
       exposedContent(first,vital).some(v=>bareName(v.previousElementSibling)&&step(v.previousElementSibling)===v))return;
    if(wrapped){
      if(exposedContent(first,'.bestiaire-champ,.titre').length||!wrappedAmounts(first))return;
    }else if([vital,fast,'strong.dégâts,span.dégâts'].every(q=>exposedContent(first,q).some(v=>/\d/.test(v.textContent)))){
      // Le forum peut ouvrir la boîte sans_br avant cette passe. Un
      // triplet chiffré entre parenthèses dans la même capacité reste
      // descriptif. Une fiche, une liste imbriquée ou un champ libre refuse la reprise.
      if(!combat||title!=='capacités spéciales'||first.attributes.length||
         first.querySelector('.bestiaire-champ,.titre,ul,ol,'+reservedZones)||
         !Array.from(first.childNodes).every(n=>neutralBreak(n)||is(n,liSelector))||
         !wrappedAmounts(first))return;
    }
    const continuation=combat&&!none&&title!=='bonus'?adjacentAbilities(label,first):{};
    return {label,last:first,none,list:first,ambiguousHeading,...continuation};
  }
  // Dans certaines archives, la même boîte contient le titre et sa liste.
  // Une rubrique « Capture » ou « Malus » finale peut suivre, sans devenir une capacité.
  function wrappedAbilities(box,prior){
    const heading=box.firstElementChild,root=box.closest('.postbody');
    if(!is(heading,header)||!/^(?:capacités? spéciales?|capacités spéciales et malus)$/.test(trim(heading.textContent))||
       !combatDetail(heading)||!visibleMarker(heading,root))return {last:prior,none:true};
    const partial={last:prior,none:true,partial:true};
    const list=step(heading);
    // Le juge laisse la rubrique vide et range le butin dans la même
    // boîte. Laisser le bloc entier visible après les statistiques.
    if(abilityText(list,/^:\s*\/$/)&&!unsafe([box])){
      const reward=step(list),title=reward?.firstChild;
      if(is(reward,'li')&&!reward.attributes.length&&reward.childNodes.length===2&&!step(reward)&&
         is(title,'u')&&!title.attributes.length&&!title.children.length&&/^butin\s*\?$/i.test(title.textContent.trim())&&
         reward.lastChild.nodeType===3&&/^\s*x\d+\s+\S/.test(reward.lastChild.data)&&visibleMarker(reward,root))
        return {last:prior,none:true};
    }
    if(!is(list,'ul,ol')||list.attributes.length||unsafe([box])||
       !range(box.firstChild,heading).every(n=>n===heading||line(n)||blank(n)))return partial;
    // Dans le libellé combiné du forum, les classes des puces attestent
    // le rattachement. Une liste libre de malus reste hors de la carte.
    if(trim(heading.textContent)==='capacités spéciales et malus'&&
       (!list.querySelector(liSelector)||!Array.from(list.childNodes).every(n=>neutralBreak(n)||is(n,liSelector))))return partial;
    const field=step(list);
    let appendix;
    if(field&&is(field,header)&&trim(field.textContent)==='malus'){
      const value=step(field);
      if(field.className!=='bestiaire-champ'||!combatDetail(field)||!is(value,'ul')||value.attributes.length||step(value)||
         !abilityText(field.nextSibling,/^:$/)||field.nextSibling.nextSibling!==value||unsafe([value])||
         !value.querySelector(liSelector)||!Array.from(value.childNodes).every(n=>neutralBreak(n)||
          is(n,liSelector)&&n.attributes.length===1&&!displayHidden(n)&&n.textContent.trim()&&
          !n.querySelector('ul,ol,li,.bestiaire-champ,.vitalité,.vitesse,.dégâts,.titre,.combat-séparation,'+reservedZones)))return partial;
      appendix=range(field,value);
    }else if(field){
      const value=step(field);
      if(!is(field,header)||field.className!=='bestiaire-champ'||trim(field.textContent)!=='capture'||
         field.children.length||field.attributes.length!==1||!is(value,'span')||value.className!=='capture'||
         value.attributes.length!==1||value.children.length||!value.textContent.trim()||
         !visibleMarker(field,root)||!visibleMarker(value,root)||step(value)||
         !range(list,field).some(line)||!/^\s*:\s*$/.test(range(field,value).slice(1,-1).map(n=>n.textContent).join('')))return partial;
      appendix=range(field,value);
    }
    const tail=readAbilityList(heading,list,trim(heading.textContent),{wrapped:true});
    if(!tail||tail.none&&appendix)return partial;
    return {...tail,last:box,listWrapper:box,appendix};
  }
  // Le thème place la copie dans un DIV. Les exemples simples utilisent CODE.
  // Une citation ou un spoiler peut reprendre la même enveloppe DL.
  function pointBeforeCode(label,point){
    if(!is(label,'span')||label.className!=='bestiaire-champ'||key(label.textContent)!=='capacités spéciales'||
       label.closest('li,ul,ol')||point.previousSibling!==label||!abilityText(point,/^:\s*\.$/)||
       rawProtected?.has(point)||publishedBefore2024(label.closest('.postbody')))return false;
    const box=profileNext(point);
    if(!profileCode(box)||box.children.length!==2||box.querySelector('blockquote,q,.quote,.quotecontent,.spoiler,.spoiler_content'))return false;
    const [title,body]=box.children,copy=body.firstElementChild;
    return /^code(?:\s*:|$)/i.test(title.textContent.trim())&&!displayHidden(title)&&readableChildren(title)&&
      body.children.length===1&&is(copy,'code,div.cont_code')&&!displayHidden(copy)&&readableChildren(copy)&&
      copy.textContent.trim()!=='';
  }
  function abilities(label,prior,combat=false){
    if(combat&&is(label,'div.sans_br')&&label.attributes.length===1)return wrappedAbilities(label,prior);
    // Des invocations de tournoi enchaînent directement dégâts et capacités.
    if(combat&&captureOutcome(label,prior))return {last:prior,none:true};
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
    if(preparedAbilityRows.has(label))return preparedAbilityRows.get(label);
    let first=direct?label:step(label);
    if(!direct&&combat&&is(label,header)&&/^capacités? spéciales?$/.test(trim(label.textContent))&&is(first,"div[style]")&&inlineRule(first)&&versus(first.textContent)&&simpleRule(first)&&line(first.previousSibling)&&combatDetail(label))return {last:first.previousSibling,none:true};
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
    if(!direct&&combat&&title==='capacités spéciales'&&first?.nodeType===3){
      const effect=effectsAfterSlash(label,first);
      if(effect)return effect;
    }
    if(!direct&&first?.nodeType===3&&/^\s*:\s*À chaque tour, une capacité différente s'active dans l'ordre suivant\s*:\s*$/i.test(first.data)&&
       is(step(first),liSelector)){preface=first;first=step(first)}
    let duplicates=0;
    while(!direct&&is(first,header)&&trim(first.textContent)===title&&!first.children.length&&
          first.attributes.length===1&&range(label,first).slice(1,-1).every(n=>blank(n)||line(n)||is(n,header))){
      duplicates++;first=step(first);
    }
    if(duplicates&&(!first||!is(first,'ul,ol,li')&&!marker(first.textContent)))return;
    if(duplicates)duplicateLabels.set(label,duplicates);
    // Une rubrique vide se termine devant une fiche complète, même après
    // avoir dégagé les renforts d'une puce. Le nom et les PV seuls ne suffisent pas.
    if(combat&&!direct&&/^capacités?(?: spéciales?)?$/.test(title)&&bareName(first)&&stat(step(first))==='vitalité'&&
       legacyTriplet(step(first))&&combatDetail(label)&&range(label,first).slice(1,-1).every(n=>blank(n)||line(n)))
      return {last:first.previousSibling,none:true};
    if(combat&&!direct&&/^capacités?(?: spéciales?)?$/.test(title)&&first?.nodeType===3&&(!first.nextSibling||line(first.nextSibling))){
      const value=first.data.trim().replace(/^:\s*/,'');
      const merc=/^\/?\s*\(?n['’]utilise pas de dé\)?[.]?$/i.test(value);
      const ice=/^Disparaît si l['’]Abyssal est K\.?O\.?[.]?$/i.test(value);
      const remark=/^aime (?:les? |la |l[’']|des |un[e]? )[\p{L} ’'-]{2,100}[.]$/iu.test(value)&&archivedAbilityEnd(step(first));
      if((merc||ice||remark)&&combatDetail(label))return {label,last:first,rows:[{text:value,note:true}],none:false};
    }
    if(combat&&!direct&&/^capacités?(?: spéciales?)?$/.test(title)&&first?.nodeType===3&&
       (!first.nextSibling||line(first.nextSibling))){
      const val=first.data.trim().replace(/^:\s*/,'');
      const next=step(first);
      // Laisser le libellé et le point à leur place, sans créer de ligne d’effet.
      if(val==='.'&&combatDetail(label)&&pointBeforeCode(label,first))return {last:prior,none:true};
      if((val==='.'||val==='/['||val==='/.')&&combatDetail(label)&&(!next||boundary(next)||is(next,'.clear')||bareName(next)&&stat(step(next))==='vitalité'))
        return {last:first,none:true};
      if(/^Utilise le dé Thérianthrope[.]?$/i.test(val)&&is(next,header)&&combatDetail(label)&&
         !next.children.length&&trim(next.textContent)==='spécialisation'&&active(next)){
        const t=next.nextSibling;
        if(t?.nodeType===3&&/^\s*:\s*Maîtrise parfaite\s*:\s*\S/i.test(t.data)&&line(t.nextSibling))
          return {label,last:t,rows:[{text:val,note:true},{parts:[next.cloneNode(true),t.cloneNode(true)],unknown:true}],none:false};
      }
      if(/^Utilise le dé naga[.]?$/i.test(val)&&combatDetail(label)&&is(next,'li')&&!next.children.length&&
         /^vitesse\s*:\s*joue en premier[.]?$/i.test(next.textContent.trim())&&line(next.previousSibling)&&
         line(next.nextSibling)&&visibleMarker(next,label.closest('.postbody'))&&
         is(step(next),'div.combat-séparation')&&versus(step(next).textContent)&&simpleRule(step(next))){
        // Dans le dernier tour, les deux mots de la classe sont devenus
        // deux attributs vides. Une puce sans indication reste indéterminée.
        const used=next.attributes.length===2&&next.getAttribute('capacité_spéciale')===''&&next.getAttribute('utilisée')==='';
        if(!next.attributes.length||used)return {label,last:next,rows:[
          {text:val,note:true},{text:next.textContent.trim(),used,unknown:!used}
        ]};
      }
      if(/^Utilise le dé naga[.]?$/i.test(val)&&combatDetail(label)&&next?.nodeType===3&&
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
    if(combat&&!direct&&plainEmphasis(first)&&abilityHeading(label)){
      const italic=italicArchiveRows(label,first);
      if(italic)return italic;
    }
    if(combat&&!direct&&star(first)&&(exactTurn(label.closest('.postbody'),'gnomesFjords',true)||
       exactTurn(label.closest('.postbody'),'mirageTexte',true))){
      const rows=archiveExplicitRows(label,first,title,true);
      if(rows)return rows;
    }
    if(combat&&!direct&&/^capacités? spéciales?$/.test(title)){
      const answer=spanAbilities(label,first)||archiveAnswer(label,first);
      if(answer)return answer;
    }
    const written=archiveTextRows(label,first,title);
    if(written)return written;
    const old=oldList(label,first,title);
    if(old){
      if(combat&&title!=='bonus'&&old.rows&&!old.list&&!old.rows.some(r=>r.source))
        return {...old,...adjacentAbilities(label,old.last,true)};
      return old;
    }
    // Les croix et les équipements peuvent porter un état explicite entre
    // accolades. Lire la portée du texte barré avant d’aplatir ces lignes.
    if(combat&&!direct&&/^capacités?(?: spéciales?)?$/.test(title)&&
       (abilityText(first,/^:?\s*×$/u)||plainEmphasis(first)&&abilityText(first.nextSibling,oldEquipment))&&combatDetail(label)){
      const equipped=markedOldPowers(label,first);
      if(equipped)return equipped;
    }
    const mixed=archiveMixedRows(label,first,title,abilities);
    if(mixed)return mixed;
    const explicitArchive=archiveExplicitRows(label,first,title)||archiveExplicitRows(label,first,title,true);
    if(explicitArchive){
      // Une lame en texte passe aussi par le lecteur générique. Pour ce tirage,
      // conserver la portée de l’effet barré et sa validation comme avec l’image.
      if(combat&&!direct&&star(first)&&plainEmphasis(first.nextSibling)&&/^lame\s/i.test(trim(first.nextSibling.textContent))&&
         /Tarot Toro\s*:\s*[♠♥♦♣]\s*:/iu.test(explicitArchive.list?.textContent)&&combatDetail(label))
        return markedOldPowers(label,first)||explicitArchive;
      return explicitArchive;
    }
    const spoilerArchive=archiveSpoilerRows(label,first,title);
    if(spoilerArchive)return spoilerArchive;
    if(combat&&!direct&&(first?.nodeType===3||plainEmphasis(first)||is(first,'span')&&is(first.firstChild,strike))&&combatDetail(label)){
      if(first.nodeType===3&&abilityHeading(label)){
        const grouped=repeatedArchiveRows(label,first)||starredArchiveRows(label,first);
        if(grouped)return grouped;
      }
      if(/^capacités?(?: spéciales?)?$/.test(title)){
        const legacy=oldPowerNote(label,first)||markedOldPowers(label,first);
        if(legacy)return legacy;
      }
    }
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
        return {label,last:first,list:list[0],listWrapper:first,unclassifiedItems:true,none:false};
      }
    }
    if(is(first,'ul,ol'))return readAbilityList(label,first,title,{combat,ambiguousHeading});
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
