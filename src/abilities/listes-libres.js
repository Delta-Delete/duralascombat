  // Sans classe d'état explicite, ces rubriques conservent leurs effets indéterminés.
  const duelUnmarked=new WeakSet();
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
