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
