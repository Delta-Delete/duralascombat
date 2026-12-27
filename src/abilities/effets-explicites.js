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
