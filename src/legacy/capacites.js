  function oldTitle(n){
    return is(n,'em,i')&&!n.attributes.length&&n.textContent.trim().length>0&&n.textContent.trim().length<=180&&
      Array.from(n.querySelectorAll('*')).every(v=>is(v,'em,i,b,strong,u,span')&&!v.attributes.length);
  }
  function oldDescription(head,desc){
    return oldTitle(head)&&(description(desc)||/:\s*$/.test(head.textContent)&&desc?.nodeType===3&&/^\s*\S/.test(desc.data));
  }
  function oldRow(head){
    const first=head?.nextSibling;
    if(!oldDescription(head,first))return;
    const parts=[head,first];
    for(let n=first.nextSibling;n&&!line(n);n=n.nextSibling){
      if(parts.length>=20||n.nodeType!==3&&(!is(n,'i,em,b,strong,u,span')||n.attributes.length||
        n.querySelector('[class],br,div,ul,ol,li,blockquote,code,pre,dl,img,a')))return;
      if(n.nodeType===3&&n.data.includes('\n'))return;
      parts.push(n);
    }
    return parts;
  }
  // Un intitulé en italique ne doit pas masquer un état écrit en fin de ligne.
  // Garder les nœuds du forum et le comportement initial sans mention explicite.
  function oldFormattedRow(parts,unknown=false){
    const value=legacyTextEntry(parts.map(n=>n.textContent).join(''));
    if(!value||value.unknown||value.note)return {parts,unknown};
    const {text,...flags}=value;
    return {parts,...flags};
  }
  // Ne rattacher que des lignes complètes. Un spoiler, une autre fiche ou
  // une annotation libre reste en dehors de la liste et de son calcul.
  function oldList(label,first,title){
    const text=first?.nodeType===3?first.data.trim().replace(/^:\s*/,''):'';
    const rows=[];
    let last=label;
    if(title==='bonus'&&/^utilise le dé\s*[-–—]\s*[\p{L} ’'-]{1,60}$/iu.test(text)){
      const list=step(first);
      if(!is(list,'ul,ol')||!list.children.length||list.querySelector('.combat-séparation,.vitalité,.vitesse,.dégâts')||
         !Array.from(list.children).every(li=>is(li,'li')&&is(li.firstElementChild,'em')))return;
      return {label,last:list,list,rows:[{text}]};
    }
    if(star(first)){
      for(let mark=first;star(mark);mark=step(last)){
        const head=mark.nextSibling,desc=head?.nextSibling;
        const plain=oldRow(head);
        const struck=is(head,'span')&&head.childNodes.length===1&&is(head.firstChild,strike)&&
          head.firstChild.childNodes.length===2&&simpleTitle(head.firstChild.firstChild)&&
          description(head.firstChild.lastChild)&&desc?.nodeType===3&&/^\s*\[utilisé(?:e)?\]\s*[.;]?\s*$/i.test(desc.data);
        if((!plain&&!struck)||(struck&&desc.nextSibling&&!line(desc.nextSibling))||rows.length>=60)return;
        const parts=plain||[head,desc];
        last=parts.at(-1);
        rows.push(struck?{parts,used:true}:oldFormattedRow(parts,duelUnmarked.has(label)));
      }
      const next=step(last);
      if(next?.nodeType===3&&/^\s*\*\s*Livre magique\s*$/i.test(next.data)&&oldBonusSpoiler(step(next)))return;
      return {label,last,rows};
    }
    if(oldDescription(first,first?.nextSibling)){
      let tag=first;
      while(oldDescription(tag,tag?.nextSibling)&&rows.length<60){
        const parts=oldRow(tag);if(!parts)break;
        rows.push(oldFormattedRow(parts,duelUnmarked.has(label)));last=parts.at(-1);tag=step(last);
      }
      // Capture avec des libellés en italique jusqu'au séparateur textuel.
      // L'état de ces compétences n'est pas renseigné.
      if(rows.length&&tag?.nodeType===3&&/^\s*[-–—]{3,}\s*VERSUS\s*[-–—]{3,}\s*$/i.test(tag.data)&&
         line(tag.previousSibling)&&line(tag.nextSibling)&&captureProof(label.closest('.postbody'))&&
         rows.every(r=>r.parts.length===2&&r.parts[1]?.nodeType===3&&/^\s*:\s*\S/.test(r.parts[1].data))){
        return {label,last,rows:rows.map(r=>oldFormattedRow(r.parts,true))};
      }
      const nextActor=bareName(tag)&&stat(step(tag))==='vitalité';
      if(rows.length&&(!tag||nextActor||boundary(tag)||is(tag,header)&&lootHeading.test(tag.textContent)||is(tag,'.clear,.signature_div')))
        return {label,last,rows};
      rows.length=0;last=label;
    }
    if(is(first,'i,em')&&!first.attributes.length&&!first.children.length&&/^[^:]{1,90}:\s*\S/.test(first.textContent)){
      let n=first;
      while(is(n,'i,em')&&!n.attributes.length&&!n.children.length&&/^[^:]{1,90}:\s*\S/.test(n.textContent)&&
            (!n.nextSibling||line(n.nextSibling))&&rows.length<60){
        rows.push(oldFormattedRow([n]));last=n;n=step(n);
      }
      if(rows.length&&(!n||bareName(n)||boundary(n)||is(n,header)&&lootHeading.test(n.textContent)||is(n,'.clear,.signature_div')))
        return {label,last,rows};
      rows.length=0;last=label;
    }
    let tag=first;
    if(/^vitesse sur [\p{L} ’'-]{2,70}\.?$/iu.test(text)&&line(first.nextSibling)){
      rows.push({text});last=first;tag=step(first);
    }
    // Une fausse balise <li="capacité-spéciale"> peut aussi englober tous
    // les personnages suivants. Ne prélever que son début, jamais son contenu entier.
    if(legacyTag(tag))last=tag.previousSibling;
    while(legacyTag(tag)){
      const head=tag.firstChild,desc=head?.nextSibling;
      if(tag.closest(excluded)||!simpleTitle(head)||!description(desc)||unsafe([head])||
         (desc.nextSibling&&!line(desc.nextSibling))||rows.length>=60)return;
      const parts=[head,desc];
      let next=desc.nextSibling;
      while(line(next)){parts.push(next);next=next.nextSibling}
      rows.push({parts:parts.slice(0,2),source:tag,original:parts});
      tag=next;
    }
    if(rows.length)return {label,last,rows};
  }
  function untitledList(list){
    function allowed(n){
      if(is(n,liSelector)||line(n)||blank(n))return true;
      return is(n,'em,i,b,span')&&!n.attributes.length&&n.childNodes.length>0&&Array.from(n.childNodes).every(allowed);
    }
    return is(list,'ul,ol')&&!list.attributes.length&&list.children.length&&
      Array.from(list.childNodes).every(allowed)&&
      list.querySelector(liSelector)&&!list.querySelector('.bestiaire-champ,.vitalité,.vitesse,.dégâts,.combat-séparation,.bestiaire-séparation,.titre,.titre2,.titrerace')&&
      !unsafe([list]);
  }
  function legacyPlainItem(n){
    return is(n,'li')&&!n.attributes.length&&n.textContent.trim()&&
      !Array.from(n.querySelectorAll('li,ul,ol,.bestiaire-champ,.vitalité,.vitesse,.dégâts,.titre,.combat-séparation,blockquote,q,code,pre')).some(v=>!v.closest('dl.codebox.spoiler'))&&
      !unsafe([n]);
  }
  function legacyTextEntry(value){
    const text=value.trim().replace(/^:\s*/,''),placeholder=/^compétences?\s*:\s*(\/|\.{2,}|…|[-–—])\s*$/i.exec(text);
    if(placeholder)return {text,unknown:placeholder[1]!=='/',note:true,empty:placeholder[1]==='/'};
    if(!/^[\p{Lu}][\p{L}\p{N} ’'._,;()\[\]–—-]{0,88}\s*:\s*\S.{1,1500}$/u.test(text)||text.includes('\n')||/^[^:]*\b(?:vitalité|vitesse|dégâts?)\s*:/iu.test(text))return;
    return {text,...legacyStateFlags(text)};
  }
  function archiveTextRows(label,first,title){
    if(!/^capacités?(?: spéciales?)?$/.test(title)||!is(label,header)||!newFormatAllowed(label)||!line(label.previousSibling)||
       first?.nodeType!==3||first.previousSibling!==label)return;
    const rows=[];let last=label,tag=label;
    for(let i=0;i<60;i++){
      const value=tag.nextSibling;
      if(value?.nodeType!==3||!line(value.nextSibling)&&value.nextSibling)return;
      const a=legacyTextEntry(value.data);if(!a)return;
      rows.push(a);last=value;
      let next=step(last);
      if(next?.nodeType===3&&/^\s*compétences? débloquées?\s*:\s*(?:\.{2,}|…)?\s*$/i.test(next.data)&&line(next.nextSibling)&&is(step(next),header)&&trim(step(next).textContent)===title){
        rows.push({text:next.data.trim(),note:true});last=next;next=step(last);
      }
      if(is(next,header)&&trim(next.textContent)===title){tag=next;continue;}
      // Do not swallow RP, lists, hidden content or unrecognized headers.
      const peer=bareName(next)&&stat(step(next))==='vitalité';
      const end=!next||peer||boundary(next)||is(next,'.clear,.edited,.gensmall,.signature_div,.post-signature')||
        rows.length===1&&rows[0].note&&is(next,'dl.codebox')&&!is(next,'.spoiler')||is(next,header)&&lootHeading.test(next.textContent);
      if(!end||!rows.length)return;
      if(rows.length===1&&rows[0].empty)return {label,last,none:true};
      return {label,last,rows:rows.map(({empty,...r})=>r),none:false,legacyText:true};
    }
  }
  function archiveMixedRows(label,first,title,readNative){
    if(!/^capacités?(?: spéciales?)?$/.test(title)||!is(label,header)||!newFormatAllowed(label)||!line(label.previousSibling)||!first)return;
    function inline(n){
      if(n.nodeType===3)return !n.data.includes('\n');
      if(!is(n,'i,em,b,strong,span,font,s,strike,del,u')||n.closest('[hidden],[inert],.spoiler,.codebox,[data-fdc-ignore]')||
         !Array.from(n.attributes).every(a=>a.name==='color'&&n.localName==='font'&&/^(?:#[0-9a-f]{3,8}|[a-z]{3,24})$/i.test(a.value)||
           a.name==='style'&&/^\s*(?:color\s*:\s*(?:#[0-9a-f]{3,8}|[a-z]{3,24})|text-decoration(?:-line)?\s*:\s*line-through)\s*;?\s*$/i.test(a.value)))return false;
      return Array.from(n.childNodes).every(inline);
    }
    function row(start){
      const parts=[];for(let n=start;n&&!line(n);n=n.nextSibling){if(parts.length>=35||!inline(n))return;parts.push(n);}
      if(!parts.length)return;
      const plain=parts.map(n=>n.textContent).join('').trim(),clean=plain.replace(/^:\s*/,'').replace(/^(?:\*|[-–—])\s+/,'');
      const value=legacyTextEntry(clean);if(!value||value.empty)return;
      const copies=parts.map(n=>n.cloneNode(true));
      if(copies[0].nodeType===3){copies[0].data=copies[0].data.replace(/^\s*:\s*/,'').replace(/^\s*(?:\*|[-–—])\s+/,'');if(!copies[0].data.trim())copies.shift()}
      const {text,...entry}=value;entry.parts=copies;
      return {entry,last:parts.at(-1),formatted:parts.some(n=>n.nodeType===1)||/^(?:\*|[-–—])\s+/.test(plain)};
    }
    let next=first,last=label,formatted=false;const rows=[];
    for(let i=0;i<60&&next;i++){
      const r=row(next);if(!r)return;rows.push(r.entry);formatted=formatted||r.formatted;last=r.last;next=step(last);
      if(is(next,header)&&trim(next.textContent)===title){next=step(next);continue;}
      if(is(next,liSelector)&&formatted){
        const native=readNative(next,last);
        if(native&&!native.partial&&!native.none&&native.loose&&!native.rows&&!native.preface&&native.last&&
           Array.from(native.loose.filter(n=>is(n,liSelector))).every(n=>!n.querySelector(vital+','+fast+',.dégâts,.bestiaire-champ')))return {...native,label,rows};
        return;
      }
      const peer=bareName(next)&&stat(step(next))==='vitalité',end=!next||peer||boundary(next)||is(next,'.clear,.edited,.gensmall,.signature_div,.post-signature')||is(next,header)&&lootHeading.test(next.textContent);
      if(end)return formatted?{label,last,rows,none:false}:undefined;
    }
  }
  const retiredBoundaries=new WeakSet();
  function archiveExplicitRows(label,first,title,extended=false,notes=null){
    // Dans les fragments d’archives, une seule indentation peut être
    // répartie entre plusieurs nœuds de texte (espaces, &nbsp;, etc.).
    let before=label.previousSibling;
    if(extended)while(before?.nodeType===3&&!before.data.trim())before=before.previousSibling;
    const priorLine=line(before);
    if(!/^capacités?(?: spéciales?)?$/.test(title)||!is(label,header)||!newFormatAllowed(label)||!priorLine||!first)return;
    const doc=label.ownerDocument,ul=doc.createElement('ul');
    const textOf=ns=>ns.map(n=>n.textContent).join('').trim();
    const styleOK=n=>Array.from(n.attributes).every(a=>a.name==='color'&&n.localName==='font'&&/^(?:#[0-9a-f]{3,8}|[a-z]{3,24})$/i.test(a.value)||
      a.name==='style'&&/^\s*(?:color\s*:\s*(?:#[0-9a-f]{3,8}|[a-z]{3,24})|text-decoration(?:-line)?\s*:\s*line-through)\s*;?\s*$/i.test(a.value));
    const inline=n=>is(n,'i,em,b,strong,span,font,s,strike,del,u')&&(styleOK(n)||extended&&is(n,'strong[class],span[class]')&&n.attributes.length===1&&!!stat(n)&&/^\s*\([\d.,% PV+-]{1,50}\)\s*$/i.test(n.textContent)&&!n.children.length);
    const safeNative=n=>is(n,liSelector)&&!n.querySelector('li,ul,ol,dl,div,blockquote,q,code,pre,.titre,.bestiaire-champ,.combat-séparation,.bestiaire-séparation,.spoiler,.blur,[hidden],[inert]')&&
      !unsafe([n])&&Array.from(n.attributes).every(a=>a.name==='class')&&Array.from(n.querySelectorAll('*')).every(v=>inline(v)||line(v)&&!v.attributes.length||
        is(v,'strong[class],span[class]')&&v.attributes.length===1&&!!stat(v)&&/^\s*\([\d.,% PV+-]{1,50}\)\s*$/i.test(v.textContent)&&!v.children.length);
    function makeRow(parts,continuation=false){
      const raw=textOf(parts).replace(/^:\s*/,'');
      // Les puces rondes sont conservées dans le texte de la carte.
      // Exiger un intitulé en italique, même sous la rayure du juge.
      const round=/^•\s+/.test(raw);
      const clean=raw.replace(/^(?:[\*–—×-]\s*|[x•]\s+)/i,'').replace(/^(?:[×*]\s*|x\s+)/i,prefix=>extended?'':prefix).trim();
      if(!clean)return null;
      if(round){
        const first=parts.find(n=>n.nodeType===1);
        const heading=is(first,'i,em')?first:first?.querySelector('i,em');
        if(!heading||!clean.includes(':')||trim(heading.textContent)!==trim(clean.split(':',1)[0]))return null;
      }
      if(/^\/(?:\s*\.)?$/.test(clean))return {none:true};
      const note=/^(?:\/?\s*\(?n['’]utilise pas de dé\)?\.?|compétences? débloquées?\s*:\s*(?:\.{2,}|…)|grand instrument à corde\s*\(\d{1,2} partitions?\)\s*;?)$/i.test(clean);
      const roll=extended&&/^utilise le dé(?:\s*[-–—])?\s+[\p{L} ’'-]{1,60}[.]?$/iu.test(clean);
      const seal=extended&&/^Sceau (?:de l['’]aventurier|de (?:vitalité|vitesse|dégâts)(?: niveau [IVX]+)?)\s*\([+\d,v %/-]+\)\s*(?:\[Imblocable\]|\(activé\))?\s*$/iu.test(clean);
      const slash=extended&&/^[\p{Lu}][\p{L}\p{N} ’'._,;()\[\]–— /-]{0,88}\s*:\s*\S.{1,1500}$/u.test(clean)&&clean.includes('/')?legacyTextEntry(clean.replace(/^(.*?)\s*:\s*/u,(_,h)=>h.replace(/\//g,'–')+' : ')):null;
      const eau=extended&&/^Eau de Jouvence\s*\+\d{1,3}% de vitalité\/tour\s*\[Imblocable\]\s*\(\d{1,8}\)$/i.test(clean);
      const speedSkill=extended&&(/^Vitesse\s*:\s*(?:Peut (?:attaquer|lancer|taper)|Attaque|Tape)\s+(?:deux|2)\s+(?:fois|dés)\b/i.test(clean)||
        round&&/^Vitesse\s*:\s*Peut lancer un dé supplémentaire par tour\.?$/i.test(clean));
      const deckLine=extended&&/^Tour [1-9]\d?\s*:\s*(?:invoque|retour au tour)\b/i.test(clean);
      const lower=extended&&/^protecteur\s*:/i.test(clean)?legacyTextEntry(clean[0].toUpperCase()+clean.slice(1)):null;
      const entry=note||roll?{note:true}:eau?{imblocable:true}:speedSkill?{unknown:true}:deckLine?{unknown:true}:seal?{imblocable:/\[imblocable\]/i.test(clean),active:/\(activé\)/i.test(clean),unknown:!/(?:\[imblocable\]|\(activé\))/i.test(clean)}:legacyTextEntry(clean)||slash||lower;
      if(!entry||entry.empty)return null;
      const li=doc.createElement('li');
      if(entry.note)li.dataset.fdcLegacyNote='1';
      if(entry.unknown)li.dataset.fdcLegacyState='unknown';
      const classes=legacyStateClass(entry);
      if(classes)li.className=classes;
      li.append(...parts);
      return {li,legacy:true};
    }
    function scan(ns,wrapped=false){
      const rows=[];let parts=[],invalid=false;
      const flush=()=>{if(parts.length&&textOf(parts))rows.push({parts});parts=[];};
      function visit(n,chain=[]){
        if(invalid)return;
        if(n.nodeType===3){
          if(n.data.includes('\n')){invalid=true;return;}
          if(!n.data)return;
          let copy=n.cloneNode(true);
          for(let i=chain.length-1;i>=0;i--){const el=chain[i].cloneNode(false);el.append(copy);copy=el;}
          parts.push(copy);return;
        }
        if(line(n)&&!n.attributes.length){flush();return;}
        if(safeNative(n)&&chain.every(a=>is(a,extended?'i,em,b,span,s,strike,del':'i,em,b,span')&&!a.attributes.length)){
          flush();const copy=n.cloneNode(true);
          if(extended&&chain.some(a=>is(a,strike))){
            const strikeCopy=doc.createElement('s');strikeCopy.append(...copy.childNodes);copy.append(strikeCopy);
            // A historical strike without a native explicit state is ambiguous.
            const {action,shield}=explicitPower(copy.classList);
            if(!action&&!shield)copy.dataset.fdcLegacyState='unknown';
          }
          rows.push({native:copy});return;
        }
        if(!inline(n)||n.closest('.blur,[hidden],[inert],.spoiler,.codebox,[data-fdc-ignore]')||chain.length>(extended?40:8)){invalid=true;return;}
        for(const c of n.childNodes)visit(c,chain.concat(n));
      }
      for(const n of ns)visit(n);flush();if(invalid||rows.length>60)return;
      // Sur une ligne simple déjà validée, recopier toute la rayure d'un
      // seul tenant. Le parcours des balises peut l'avoir fragmentée.
      if(!wrapped&&rows.length===1&&rows[0].parts&&/^\s*:?\s*•\s+/.test(textOf(ns)))
        rows[0].parts=ns.map(archiveCopy);
      const out=[];
      for(const r of rows){
        if(r.native){out.push({li:r.native});continue;}
        const raw=textOf(r.parts);
        if(!raw||/^[:\s]+$/.test(raw))continue;
        if(wrapped&&(/^De plus,\s+\S/i.test(raw)||extended&&/^[-–—]\s*Augmente les stats de 10% en début de combat[.]?\s*\[Appliqué\]$/i.test(raw))&&out.at(-1)?.legacy&&out.at(-1)?.li){
          out.at(-1).li.append(doc.createElement('br'),...r.parts);continue;
        }
        const v=makeRow(r.parts);if(!v)return;out.push(v);
      }
      return out;
    }
    function terminal(n){
      if(extended&&retiredBoundaries.has(n)||is(n,'strong.bestiaire-nom')&&armyRoles.has(n.nextSibling?.nextSibling))return true;
      if(extended&&is(n,'i.icon')&&!n.children.length&&!n.textContent.trim()&&!displayHidden(n)&&bareName(step(n))&&stat(step(step(n)))==='vitalité')return true;
      if(!n||bareName(n)&&stat(step(n))==='vitalité'||extended&&bareName(n)&&is(step(n),'i.icon[class]')&&stat(step(step(n)))==='vitalité'||boundary(n)||is(n,'div[align="center"]')&&simpleRule(n)&&versus(n.textContent)||is(n,'.clear,.edited,.gensmall,.signature_div,.post-signature,.titre')||is(n,header)&&lootHeading.test(n.textContent))return true;
      // Une enveloppe erronée d'italique peut commencer par un séparateur ou une fiche complète.
      if(is(n,extended?'i,em,span,s,strike,del':'i,em')&&!n.attributes.length&&n.querySelector(vital)&&n.querySelector(fast)&&n.querySelector('.dégâts')){
        let q=n;for(let i=0;i<8;i++){const c=Array.from(q.childNodes).find(v=>!line(v)&&!blank(v));if(!c)return false;if(boundary(c)||bareName(c)&&stat(step(c))==='vitalité'||extended&&is(c,'i.icon')&&bareName(step(c))&&stat(step(step(c)))==='vitalité'||extended&&bareName(c)&&is(step(c),'i.icon[class]')&&stat(step(step(c)))==='vitalité')return true;if(!is(c,extended?'i,em,span,s,strike,del':'i,em')||c.attributes.length)return false;q=c;}
      }
      return false;
    }
    let at=first,last=label,rows=[],proof=false;
    for(let i=0;i<60&&at;i++){
      if(is(at,header)&&trim(at.textContent)===title){proof=true;at=step(at);continue;}
      if(is(at,'dl.codebox.spoiler')){
        // Le spoiler demeure à sa place. Ne jamais analyser le contenu masqué.
        if(rows.length&&terminal(step(at)))break;
        return;
      }
      if(safeNative(at)){rows.push({native:at});last=at;proof=true;at=step(at);if(terminal(at))break;continue;}
      const targets=rapidityLine(label,at);
      if(targets){
        const row=makeRow(targets.map(archiveCopy));
        if(!row)return;
        rows.push(row);last=targets.at(-1);at=step(last);proof=true;
        if(terminal(at))break;
        continue;
      }
      const ns=[];let n=at;
      while(n&&!line(n)){
        if(ns.length>40)return;
        if(n!==at&&(is(n,header)||safeNative(n)||extended&&terminal(n)))break;
        if(n.nodeType!==3&&!inline(n))return;
        ns.push(n);n=n.nextSibling;
      }
      if(!ns.length)return;
      const wrapped=ns.some(n=>n.nodeType===1&&n.querySelector('br,li'));
      const rawLine=textOf(ns);
      if(extended&&combatDetail(label)&&rows.at(-1)?.legacy&&/Deck d['’]invocation/i.test(rows.at(-1).li.textContent)&&
         /^(?:Tour [1-9]\d?\s*:\s*(?:invoque|retour au tour)\b|10 (?:Sous-fifres|Robots sournois) maximum en même temps\.(?: Les invocations disparaissent si l['’]Arlequin est K\.O\.\)?)?$)/i.test(rawLine)&&ns.every(v=>v.nodeType===3||inline(v)&&[...v.querySelectorAll('*')].every(inline))){
         rows.at(-1).li.append(doc.createElement('br'),...ns.map(n=>n.cloneNode(true)));last=ns.at(-1);at=step(last);if(terminal(at))break;continue;
      }
      if(extended&&/^[-–—]\s*Augmente les stats de 10% en début de combat[.]?\s*\[Appliqué\]$/i.test(rawLine)&&
         rows.at(-1)?.legacy&&/guide de l['’]apprenti alchimiste/i.test(rows.at(-1).li.textContent)&&ns.every(v=>v.nodeType===3||inline(v)&&[...v.querySelectorAll('*')].every(inline))){
        rows.at(-1).li.append(doc.createElement('br'),...ns.map(n=>n.cloneNode(true)));last=ns.at(-1);at=step(last);if(terminal(at))break;continue;
      }
      const r=scan(ns,wrapped);
      if(!r?.length)return;
      const raw=textOf(ns);
      if(wrapped||/^(?:\s*:\s*)?(?:\*|[-–—×•]|x)\s+/i.test(raw)||r.some(v=>v.none||v.li?.dataset.fdcLegacyNote)||extended&&ns.some(n=>is(n,'i,em')&&!n.attributes.length||is(n,'span,s,strike,del')&&!n.attributes.length&&n.querySelector('i,em'))&&r.every(v=>v.li))proof=true;
      rows.push(...r);last=ns.at(-1);at=step(last);
      if(terminal(at)||wrapped&&ns.length===1&&dashedTeamEnd(label,last,r,at,notes))break;
      // A clearly marked separate legacy note after an already bounded wrapper is not a new effect.
      if(wrapped&&is(at,'font[color]')&&!at.querySelector('br,li')&&!/^\s*[-–—*×x]\s+/i.test(at.textContent))break;
      if(!at)break;
    }
    if(!proof||!rows.length||rows.length>60||!last||rows.some(r=>r.none)&&rows.length!==1)return;
    if(rows[0].none)return {label,last,none:true};
    // Une suite de puces natives est lue plus bas, sans la limite de 60
    // lignes des archives. Ne pas cloner leurs liens et événements en cas de mélange.
    if(rows.every(r=>r.native))return;
    if(rows.some(r=>r.native))return {label,last,rows:rows.map(r=>({native:r.native||r.li})),none:false};
    ul.append(...rows.map(r=>r.li));
    return {label,last,list:ul,none:false};
  }
  function oldBonusEntry(text,allowEmpty=false){
    const t=text.trim().replace(/^:\s*/,'').replace(/^(?:[\*–—×-]\s*|x\s+)/i,'').trim();
    if(/^\/?\s*\(?n['’]utilise pas de dé\)?[.]?$|^utilise le dé(?:\s*[-–—])?\s+[\p{L} ’'-]{1,60}[.]?$/iu.test(t))return {note:true};
    if(allowEmpty&&/^(?:Livre magique|Litanies du sacrifice)\s*:?$/i.test(t))return {unknown:true};
    if(allowEmpty&&/^[\p{Lu}][\p{L}\p{N} ’'._,;()\[\]–—-]{0,88}\s*:\s*$/u.test(t))return {unknown:true};
    const speed=/^Vitesse\s*:\s*(?:Peut (?:attaquer|lancer|taper)|Attaque|Tape)\s+(?:deux|2)\s+(?:fois|dés)\b/i.test(t);
    const e=legacyTextEntry(t)|| (speed?{unknown:true}:null);if(!e||e.empty)return;
    if(e.unknown){
      if(/\(imblocable\)\s*[.]?$/i.test(t))return {imblocable:true};
      if(/\(utilisée?\)\s*[.]?$/i.test(t))return {used:true};
      if(/\[activée?\]\s*[.]?$/i.test(t))return {active:true};
      if(/Capacité bloquée[.]?$/i.test(t))return {blocked:true};
    }
    const {text:ignored,...flags}=e;return flags;
  }
  function oldBonusSpoiler(n){
    return is(n,'dl.codebox.spoiler')&&!n.closest('[hidden],[inert],blockquote,q,.quote,.spoiler_content,.signature_div')&&
      n.children.length===2&&is(n.firstElementChild,'dt')&&is(n.lastElementChild,'dd')&&
      /^(?:apparence(?: de [^:]{1,120})?|rapidité|(?:liste des )?partitions(?: de (?:Holy|Lune))?|(?:liste des )?effets?(?: du livre| des litanies)?|l['’]effet dépend du tour[.]?)\s*[:]*$/i.test(n.firstElementChild.textContent.trim());
  }
  function archiveSpoilerRows(label,first,title){
    if(!is(label,header)||!newFormatAllowed(label)||!/^capacités?(?: spéciales?)?$|^bonus$/.test(title)||!first||
       !line(label.previousSibling)&&!(label.previousSibling?.nodeType===3&&/^\s*$/.test(label.previousSibling.data)&&line(label.previousSibling.previousSibling)))return;
    const inline=n=>n.nodeType===3&&!n.data.includes('\n')||is(n,'i,em,b,strong,span,font,s,strike,del,u')&&
      (Array.from(n.attributes).every(a=>a.name==='color'&&n.localName==='font'&&/^(?:#[0-9a-f]{3,8}|[a-z]{3,24})$/i.test(a.value)||
         a.name==='style'&&/^\s*(?:color\s*:\s*(?:#[0-9a-f]{3,8}|[a-z]{3,24})|text-decoration(?:-line)?\s*:\s*line-through)\s*;?\s*$/i.test(a.value)))&&
      !n.closest('[hidden],[inert],.spoiler,.codebox,.quote,blockquote,q,[data-fdc-ignore]')&&Array.from(n.childNodes).every(inline);
    const end=n=>!n||boundary(n)||is(n,'.titre,.clear,.signature_div,.post-signature,.gensmall')||is(n,header)&&lootHeading.test(n.textContent)||
      bareName(n)&&stat(step(n))==='vitalité'||bareName(n)&&is(step(n),'i.icon[class]')&&stat(step(step(n)))==='vitalité';
    const validSpoiler=n=>is(n,'dl.codebox.spoiler')&&!displayHidden(n)&&!unsafe([n])&&
      (oldBonusSpoiler(n)||n.children.length===2&&is(n.firstElementChild,'dt')&&/^spoiler\s*:?$/i.test(n.firstElementChild.textContent.trim())&&is(n.lastElementChild,'dd')&&!n.closest('[hidden],[inert],.spoiler_content,.quote,blockquote,q'));
    let last=label,cursor=first,proof=false;const rows=[];
    for(let i=0;i<60&&cursor;i++){
      if(validSpoiler(cursor)){
        if(/^apparence/i.test(cursor.firstElementChild.textContent.trim()))return;
        if(!rows.length){
          if(!/^(?:partitions(?: de (?:Holy|Lune))?|liste des partitions)\s*:?$/i.test(cursor.firstElementChild.textContent.trim()))return;
          rows.push({note:true,parts:[cursor]});last=cursor;proof=true;cursor=step(last);if(end(cursor))break;continue;
        }
        if(/^rapidité/i.test(cursor.firstElementChild.textContent.trim()))rows.push({note:true,parts:[cursor]});
        else if(rows.at(-1).parts)rows.at(-1).parts.push(cursor);
        else rows.push({note:true,parts:[cursor]});
        last=cursor;proof=true;cursor=step(last);if(end(cursor))break;continue;
      }
      if(proof&&is(cursor,liSelector)&&cursor.attributes.length===1&&!unsafe([cursor])&&!cursor.querySelector('li,ul,ol,.vitalité,.vitesse,.dégâts,.bestiaire-champ,.titre,.combat-séparation,blockquote,code')){
        rows.push({native:cursor});last=cursor;cursor=step(last);if(end(cursor))break;continue;
      }
      const targets=rapidityLine(label,cursor),parts=targets||[];
      if(!targets)for(let n=cursor;n&&!line(n)&&!validSpoiler(n);n=n.nextSibling){if(!inline(n)||parts.length>=40)return;parts.push(n);}
      if(!parts.length)return;
      const raw=parts.map(n=>n.textContent).join('').trim(),following=step(parts.at(-1)),hasSpoiler=validSpoiler(following);
      // A real label or bullet is mandatory; do not capture narrative adjacent to a spoiler.
      if(!/^[:\s]*(?:(?:[\*–—-]|x|×)\s+|[x×]:\s+)/i.test(raw)&&!(hasSpoiler&&/^(?::\s*)?\*Livre magique\s*$/i.test(raw))&&!parts.some(n=>is(n,'i,em')&&!n.attributes.length||is(n,'span,s,strike,del')&&!n.attributes.length&&n.querySelector('i,em')))return;
      if(/^[-–—]\s*Augmente les stats de 10% en début de combat[.]?\s*\[Appliqué\]$/i.test(raw)&&rows.at(-1)?.parts&&/guide de l['’]apprenti alchimiste/i.test(rows.at(-1).parts.map(n=>n.textContent).join(''))){
        rows.at(-1).parts.push(label.ownerDocument.createElement('br'),...parts.map(n=>n.cloneNode(true)));last=parts.at(-1);cursor=following;if(end(cursor))break;continue;
      }
      const flags=oldBonusEntry(raw,hasSpoiler);if(!flags)return;
      rows.push({...flags,parts:parts.map(n=>n.cloneNode(true))});last=parts.at(-1);cursor=following;
      if(end(cursor))break;
    }
    if(!proof||!rows.length||!end(cursor))return;
    return {label,last,rows,none:false};
  }

  function oldDuelProof(root,heads){
    if(heads.length!==2||!exactTurn(root,'duelVs')||!newFormatAllowed(root))return false;
    const [a,b]=heads;
    return range(a,b).some(n=>oldDuelDivider(n,root));
  }
  function oldDuelDivider(n,root){
    return is(n,'div[align="center"]')&&n.attributes.length===1&&n.childNodes.length===1&&
      is(n.firstChild,'strong')&&!n.firstChild.attributes.length&&!n.firstChild.children.length&&
      trim(n.textContent)==='vs'&&visibleMarker(n,root);
  }

  // Les cinq effets avant le VS n'ont pas de classe d'état. Ne pas
  // extraire leur texte des barres ni assimiler « Vitesse » à une mesure.
  function oldDuelEffects(root,label){
    if(!is(label,header)||trim(label.textContent)!=='capacités spéciales'||!exactTurn(root,'duelVs',true)||
       !newFormatAllowed(label)||!visibleMarker(label,root))return;
    const rows=[];
    let next=step(label),last;
    while(star(next)&&rows.length<12){
      const title=next.nextSibling,desc=title?.nextSibling;
      if(!simpleTitle(title)||title.attributes.length||!visibleMarker(title,root)||
         desc?.nodeType!==3||!/^\s*:/.test(desc.data))return;
      const parts=[title,desc];
      for(let n=desc.nextSibling;n&&!line(n);n=n.nextSibling){
        if(parts.length>6||n.nodeType!==3&&!(is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&
           is(n.firstChild,'strike')&&!n.firstChild.attributes.length&&!n.firstChild.children.length))return;
        parts.push(n);
      }
      if(!/^\s*:\s*\S/.test(parts.slice(1).map(n=>n.textContent).join('')))return;
      rows.push({parts,unknown:true});
      last=parts.at(-1);next=step(last);
    }
    if(rows.length&&oldDuelDivider(next,root))return {label,rows,last};
  }

  // Les tirets constituent une liste quand chaque ligne a son propre
  // intitulé. Le trait et l'annonce du camp suivant restent dans le message.
  function dashedTeamEnd(label,box,entries,bar,notes){
    if((notes?bar!==notes:!abilityText(bar,/^_{3,}$/))||!line(bar.previousSibling)||!line(bar.nextSibling)||
       !is(box,'i,em')||box.attributes.length||!line(box.previousSibling)||!line(box.nextSibling)||
       !abilityHeading(label)||!combatDetail(label)||!entries.every(r=>r.legacy&&r.li))return false;
    if(!notes){
      const announcement=step(bar),opponent=step(announcement);
      if(!abilityText(announcement,/^contre (?:la |l['’])?(?:team|équipe) [\p{L} ’'-]{1,60}$/iu)||
         !line(announcement.nextSibling)||!bareName(opponent)||!legacyTriplet(step(opponent)))return false;
    }
    const lines=[''];
    for(const n of box.childNodes){
      if(line(n)&&!n.attributes.length)lines.push('');
      else if(n.nodeType===3||is(n,'font[color]')&&!n.children.length&&n.attributes.length===1)lines[lines.length-1]+=n.textContent;
      else return false;
    }
    return lines.length>=2&&lines.length===entries.length&&lines.every(s=>
      /^\s*[-–—]\s+[\p{Lu}][\p{L} ’'-]{0,88}\s*:\s*\S/u.test(s)&&
      !/^\s*[-–—]\s+(?:note|récit|butin|tour|condition|suite|exemple)\s*:/iu.test(s));
  }

  // Une liste de cibles colorées n'ouvre aucune fiche. Accepter uniquement
  // l'énoncé complet de Rapidité, entre son intitulé et le point final.
  function rapidityLine(label,heading){
    if(!is(heading,'i,em')||heading.attributes.length||heading.children.length||trim(heading.textContent)!=='rapidité'||
       !abilityText(heading.nextSibling,/^:\s*peut lancer deux attaques sur$/i)||
       !abilityHeading(label)||!combatDetail(label)||displayHidden(heading))return;
    const parts=[heading,heading.nextSibling];
    let actor=heading.nextSibling.nextSibling;
    while(parts.length<40&&is(actor,'strong[class]')&&actor.attributes.length===1&&!actor.children.length&&
          (scopeRaces.has(actor.className)||['bestiaire-nom','invocation'].includes(actor.className))&&
          /^[\p{L}][\p{L}\p{M}\d ’'{}-]{0,100}$/u.test(actor.textContent.trim())){
      const punctuation=actor.nextSibling;
      parts.push(actor,punctuation);
      if(abilityText(punctuation,/^\.$/)&&(!punctuation.nextSibling||line(punctuation.nextSibling)))return parts;
      if(!abilityText(punctuation,/^,$/))return;
      actor=punctuation.nextSibling;
    }
  }
