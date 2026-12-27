  const labels={
    vitesse:/^vitesse$/, 'dégâts':/^dégâts?$/, aura:/^aura(?: exaltée| exlatée| gardienne| solaire)?$/, absorption:/^absorption(?: de dégâts)?$/, soin:/^soins?$/
  };
  // Rattacher uniquement une annotation complète, immédiatement après la statistique.
  function statAside(n){
    if(!is(n,'span')||n.hasAttribute('class')||n.textContent.length>90)return false;
    if(!n.children.length&&/^\s*\([+\-−]\s*\d+[^()]*\)\s*$/.test(n.textContent))return true;
    // Libellé de l'effet, p. ex. -{Intoxication}-. Le simulateur neutralise le lien.
    return /^\s*-\{\s*[^{}]{1,70}\s*\}-\s*$/.test(n.textContent)&&n.children.length<=1&&
      (!n.children.length||(is(n.firstElementChild,'a,span')&&!n.firstElementChild.children.length));
  }
  function notes(value){
    const nodes=[];
    for(let n=value.nextSibling;n&&nodes.length<7;n=n.nextSibling){
      if(n.nodeType!==3 && !is(n,'font,.stat-bonus,.stat-malus,em,i,b')&&
         !(is(n,'span.récompense')&&!n.children.length&&/^\s*\d[\d\s]*%?\s*$/.test(n.textContent))&&!statAside(n))break;
      const coloredDelta=is(n,'i,em')&&!n.attributes.length&&n.children.length===1&&
        is(n.firstElementChild,'strong.dégâts,strong.vitalité,strong.vitesse')&&n.firstElementChild.attributes.length===1&&
        !n.firstElementChild.children.length&&/^\d+$/.test(n.firstElementChild.textContent.trim())&&
        /^\s*\([+−-]\s*\d+\s*\/\s*t(?:our)?\)\s*$/i.test(n.textContent);
      if(!coloredDelta&&(is(n,'i.icon')||is(n,'*')&&n.querySelector('.vitalité,.vitesse,.dégâts,.aura,.absorption,.soin,.soins,.bestiaire-champ,br,hr,ul,li,div')))break;
      nodes.push(n);
      const s=nodes.map(t=>t.textContent).join('').trim();
      if(s.length>100)break;
      if(/^(?:[+\-−]\s*[\d .,]+%?(?:\s*\/\s*t(?:our)?)?|\([^()]{1,85}\)|\{[^{}]{1,65}\})$/i.test(s)||statAside(n)){
        const space=n.nextSibling,tag=space?.nodeType===3&&!space.data.trim()?space.nextSibling:space;
        if(statAside(tag)&&/^\s*-\{/.test(tag.textContent))nodes.push(...range(space,tag));
        return nodes;
      }
    }
    return [];
  }
  // Deux notes se partagent un nœud texte « /tour) (- ». Conserver les
  // cinq nœuds, notamment le style de la brûlure, sans refaire le calcul.
  function pairedStatNotes(val){
    const open=val.nextSibling;
    if(open?.nodeType!==3||!/^\s*\(\s*\+/.test(open.data))return;
    if(line(open.nextSibling)&&/^\s*\(\+\d{1,8}\/tour\s*\(\d{1,8}\s*[-−]\s*\d{1,8}\)\)\s*$/i.test(open.data))return [open];
    const gain=open.nextSibling,join=gain?.nextSibling,second=join?.nextSibling,end=second?.nextSibling;
    const value=(n,selector)=>is(n,selector)&&n.attributes.length===1&&n.classList.length===1&&!n.children.length&&
      /^\d{1,8}$/.test(n.textContent)&&!displayHidden(n);
    if(!/^\s*\(\s*\+\s*$/.test(open.data)||!value(gain,'span.stat-bonus')||join?.nodeType!==3||
       !/^\s*\/tour\)\s*\(\s*[+−-]\s*$/i.test(join.data)||
       !value(second,join.data.includes('+')?'span.stat-bonus':'span.stat-malus,span.feu')||
       end?.nodeType!==3||!/^\s*\/tour\)\s*$/i.test(end.data)||!line(end.nextSibling))return;
    return [open,gain,join,second,end];
  }

  const oldProtectionNotes=new WeakMap();
  function readField(val,label,kind,fiche=false){
    if(!fiche&&oldProtectionNotes.has(val)){
      const after=oldProtectionNotes.get(val);
      return {val,label,kind,after,end:after.at(-1)};
    }
    // Seule la lecture de cette valeur partage la vérification du contexte.
    // Les réparations ultérieures peuvent déplacer la valeur ou son parent.
    let allowed;
    const allowedHere=()=>allowed??=newFormatAllowed(val);
    const after=notes(val);
    if(!fiche&&!after.length&&['vitalité','vitesse','dégâts'].includes(kind)){
      const extra=pairedStatNotes(val)||consecutiveNotes(val,kind);
      if(extra)after.push(...extra);
    }
    if(!fiche&&!after.length){
      const details=partitionVariation(val,kind)||discipleNote(val,kind)||(kind==='vitalité'&&captureAnnotation(val));
      if(details)after.push(...details);
    }
    // Les pertes reprennent parfois la classe de la mesure principale,
    // les gains des anciennes expéditions utilisent « stats-bonus ».
    // Ne lire que la note complète sans y ouvrir une deuxième statistique.
    if(!fiche&&!after.length&&['vitalité','vitesse','dégâts'].includes(kind)){
      const open=val.nextSibling,amount=open?.nextSibling,end=amount?.nextSibling;
      if(open?.nodeType===3&&end?.nodeType===3&&line(end.nextSibling)&&
         amount?.nodeType===1&&amount.attributes.length===1&&!amount.children.length&&/^\d{1,8}$/.test(amount.textContent)){
        const loss=is(amount,'strong')&&amount.className===kind&&/^\s*\(\s*[-−]\s*$/.test(open.data)&&
          /^\s+par\s+tour\s*\)\s*$/i.test(end.data);
        const gain=kind!=='vitalité'&&is(amount,'span')&&amount.className==='stats-bonus'&&
          /^\s*\(\s*\+\s*$/.test(open.data)&&/^\s*\/\s*tour\s*\)\s*$/i.test(end.data);
        if((loss||gain)&&visibleMarker(amount,val.closest('.postbody'))&&allowedHere())after.push(open,amount,end);
      }
    }
    // Certaines archives utilisent le nom inversé de la classe du bonus.
    // Ne rattacher qu'une variation chiffrée, fermée avant la ligne de vitesse.
    if(!after.length&&kind==='vitalité'&&!fiche){
      const open=val.nextSibling,amount=open?.nextSibling,end=amount?.nextSibling;
      if(open?.nodeType===3&&/^\s*\(\s*\+\s*$/.test(open.data)&&is(amount,'span.bonus-stat')&&
         amount.attributes.length===1&&!amount.children.length&&/^\d{1,8}$/.test(amount.textContent)&&
         end?.nodeType===3&&/^\s*\/\s*t(?:our)?\)\s*$/i.test(end.data)&&line(end.nextSibling)&&
         is(step(end),header)&&trim(step(end).textContent)==='vitesse'&&stat(step(step(end)))==='vitesse'&&
         visibleMarker(amount,val.closest('.postbody'))&&allowedHere())after.push(open,amount,end);
    }
    // Un ancien bonus par tour peut se terminer par une deuxième parenthèse.
    // Conserver les trois nœuds, seulement devant le libellé de dégâts.
    if(!after.length&&kind==='vitesse'&&!fiche){
      const open=val.nextSibling,amount=open?.nextSibling,end=amount?.nextSibling;
      if(open?.nodeType===3&&/^\s*\(\s*\+\s*$/.test(open.data)&&is(amount,'span.stat-bonus')&&
         amount.attributes.length===1&&!amount.children.length&&/^\d{1,8}$/.test(amount.textContent)&&
         end?.nodeType===3&&/^\s*\/\s*t(?:our)?\)\)\s*$/i.test(end.data)&&line(end.nextSibling)&&
         is(step(end),header)&&labels['dégâts'].test(trim(step(end).textContent))&&stat(step(step(end)))==='dégâts')
        after.push(open,amount,end);
    }
    // Deux variations par tour sous la même couleur, parfois temporaires.
    if(!fiche&&!after.length&&kind==='vitalité'){
      const fx=step(val);
      if(is(fx,'font[color]')&&fx.attributes.length===1&&!fx.children.length&&!displayHidden(fx)&&
         line(fx.nextSibling)&&range(val,fx).slice(1,-1).every(n=>n.nodeType===3&&!n.data.trim())&&
         /^(?:\([+−-]\d{1,8}\/tour(?: jusqu['’]au T\d{1,3})?\)\s*){2}$/i.test(fx.textContent.trim()))
        after.push(...range(val.nextSibling,fx));
    }
    if(!fiche&&!after.length&&kind==='vitesse'&&val.nextSibling?.nodeType===3&&
       /^\s*\(\d{1,8} au T\d{1,3}\]\s*$/i.test(val.nextSibling.data)&&line(val.nextSibling.nextSibling)&&
       is(step(val.nextSibling),header)&&trim(step(val.nextSibling).textContent)==='dégâts')after.push(val.nextSibling);
    if(!fiche&&allowedHere()){
      const end=after.at(-1)||val,tag=step(end);
      if(tag&&line(tag.nextSibling)&&range(end,tag).slice(1,-1).every(n=>n.nodeType===3&&!n.data.trim())&&
         (kind==='vitalité'&&(is(tag,'font[color]')&&tag.attributes.length===1&&!tag.children.length&&
           /^non paralysée?$/i.test(tag.textContent.trim())&&visibleMarker(tag,val.closest('.postbody'))||
           tag.nodeType===3&&/^\s*\[paralysée?\]\s*$/i.test(tag.data))||
          !after.length&&is(tag,'strong[class]')&&tag.attributes.length===1&&!tag.children.length&&!stat(tag)&&
           /^[+−-]\d{1,6}\/tour$/i.test(tag.textContent.trim())&&visibleMarker(tag,val.closest('.postbody'))))
        after.push(...range(end.nextSibling,tag));
    }
    if(!after.length&&kind==='vitalité'){
      const fx=step(val);
      if(is(fx,'font,span')&&!fx.children.length&&line(fx.nextSibling)&&
         /^[+−-]\s*\d{1,8}\s*\{\s*[\p{L} !?'-]{2,45}\}$/u.test(fx.textContent.trim())&&
         !range(val,fx).some(line)&&!concealed(fx,val.parentElement))
        after.push(...range(val.nextSibling,fx));
    }
    if(kind==='vitalité'&&!after.length){
      // Certains parseurs fragmentent les espaces insécables précédant [Paralysé].
      let tag=val.nextSibling;
      while(tag?.nodeType===3&&!tag.data.trim())tag=tag.nextSibling;
      if(tag?.nodeType===3&&/^\s*\[[^\[\]\n]{1,70}\]\s*$/.test(tag.data)&&!separator(tag)&&
         line(tag.nextSibling))after.push(...range(val.nextSibling,tag));
    }
    if(fiche&&!after.length){
      const n=val.nextSibling,tag=n?.nodeType===3&&!n.data.trim()?n.nextSibling:n;
      if(is(tag,'strong.stat-bonus')&&tag.attributes.length===1&&!tag.children.length&&
         !tag.textContent.trim()&&line(tag.nextSibling))after.push(...range(n,tag));
      else if(n?.nodeType===3&&line(n.nextSibling)&&
         /^\s*[àa] partir du t(?:our)?\s*\d{1,3}\s*\([^()]{1,60}\)\s*\d[\d\s]*$/iu.test(n.data))after.push(n);
    }
    if(kind==='vitalité'&&after.length){
      const end=after.at(-1),tag=step(end);
      // Old arena notes: a linked condition followed by an explicit stance with its weapon.
      const quote=is(tag,'span[style]')&&!tag.hasAttribute('class')&&tag.children.length===1&&is(tag.firstElementChild,'a[href]')&&
        /^\s*\([^()]{1,60}\)\s*$/.test(tag.textContent)&&range(end,tag).slice(1,-1).every(n=>n.nodeType===3&&!n.data.trim());
      const posture=step(quote?tag:end),weapon=posture?.nextSibling,close=weapon?.nextSibling;
      if(posture?.nodeType===3&&/^\s*(?:corps à corps|à distance)\s*\(\s*$/i.test(posture.data)&&
         is(weapon,'font[color]')&&weapon.attributes.length===1&&!weapon.children.length&&weapon.textContent.length<=100&&
         close?.nodeType===3&&/^\s*\)\s*$/.test(close.data)&&line(close.nextSibling)&&is(step(close),header)&&trim(step(close).textContent)==='vitesse')
        after.push(...range(end.nextSibling,close));
    }
    if(!after.length&&['vitalité','vitesse','dégâts'].includes(kind)){
      const a=val.nextSibling,b=a?.nextSibling,c=b?.nextSibling;
      if(a?.nodeType===3&&/^\s*\([+−-]\s*$/.test(a.data)&&is(b,'strong.vitalité,strong.vitesse,strong.dégâts')&&b.attributes.length===1&&!b.children.length&&/^\d+$/.test(b.textContent.trim())&&c?.nodeType===3&&/^\s*\/\s*t(?:our)?\s*\)\s*$/i.test(c.data)&&(!c.nextSibling||line(c.nextSibling)))
        after.push(a,b,c);
    }
    if(['vitalité','vitesse','dégâts','absorption','soin','aura'].includes(kind)){
      for(let i=0;i<3;i++){
        const end=after.at(-1)||val,tag=step(end);
        const adjacent=range(end,tag).slice(1,-1).every(n=>n.nodeType===3&&!n.data.trim());
        const linked=is(tag,'span[style]')&&!tag.hasAttribute('class')&&tag.attributes.length===1&&tag.children.length===1&&
          is(tag.firstElementChild,'a[href]')&&!tag.firstElementChild.children.length&&/^https:\/\/www\.lemondededuralas\.org\//i.test(tag.firstElementChild.getAttribute('href')||'')&&
          /^\s*\([\p{L} ’'-]{1,60}\)\s*$/u.test(tag.textContent);
        const plain=(is(tag,'span[style]')&&!tag.hasAttribute('class')&&tag.attributes.length===1||is(tag,'font[color]')&&tag.attributes.length===1)&&!tag.children.length&&
          /^\s*\([+−-]\s*\d[^()]{0,60}\)\s*$/u.test(tag.textContent);
        const text=tag?.nodeType===3&&/^\s*(?:\((?:[+−-]\s*\d[^()]{0,50}|\d{1,8} au T\d{1,3})\)\s*){1,3}$/iu.test(tag.data);
        if(!adjacent||!(linked||plain||text)||!tag||concealed(tag,val.parentElement))break;
        after.push(...range(end.nextSibling,tag));
      }
    }
    if(!after.length&&['vitalité','vitesse','dégâts'].includes(kind)&&allowedHere()){
      const tag=step(val);
      if(is(tag,'strong.elfe,strong.vampire')&&tag.attributes.length===1&&!tag.children.length&&
         /^\s*\([+−-]\s*\d{1,8}%?\s*\/\s*t(?:our)?\)\s*$/i.test(tag.textContent)&&
         range(val,tag).slice(1,-1).every(n=>n.nodeType===3&&!n.data.trim())&&((line(tag.nextSibling)&&is(step(tag),header))||kind==='dégâts'&&!fiche&&active(val)&&(!step(tag)||boundary(step(tag)))))
        after.push(...range(val.nextSibling,tag));
    }
    if(['vitalité','vitesse','dégâts'].includes(kind)){
      const end=after.at(-1)||val,delta=step(end);
      if(stat(delta)===kind&&delta.attributes.length===1&&!delta.children.length&&
         /^[+−-]\d+[\d .,]*%?\s*\/\s*t(?:our)?\s*$/i.test(delta.textContent.trim())&&
         range(end,delta).slice(1,-1).every(n=>n.nodeType===3&&!n.data.trim())&&
         is(step(delta),header))after.push(...range(end.nextSibling,delta));
    }
    if(['vitesse','dégâts','absorption','soin','vitalité'].includes(kind)){
      const end=after.at(-1)||val;
      const n=end.nextSibling;
      if(n?.nodeType===3&&/^\s*(?:\{(?:Swap|[+−-]\d{1,8}%?)\}\s*){1,3}$/i.test(n.data)&&line(n.nextSibling))
        after.push(n);
    }
    if(!fiche&&['vitalité','vitesse','dégâts'].includes(kind)&&allowedHere()){
      const end=after.at(-1)||val,n=end.nextSibling;
      if(kind==='vitalité'&&n?.nodeType===3&&/^\s*\[Archi-boss\]\s*$/i.test(n.data)&&line(n.nextSibling)&&
         is(step(n),header)&&trim(step(n).textContent)==='vitesse')after.push(n);
      // Des valeurs vertes/rouges additionnelles sont des annotations, pas des PV.
      const suffix=[];let cursor=after.at(-1)||val;
      for(let j=0;j<4;j++){
        const a=step(cursor);
        if(!a||!range(cursor,a).slice(1,-1).every(n=>n.nodeType===3&&!n.data.trim())||
           !is(a,'font[color]')||a.attributes.length!==1||
           !/^(?:green|red|#009900|#00ff00|#ff0000)$/i.test(a.getAttribute('color'))||
           !/^\s*[+−-]\s*\d{1,8}%?\s*$/u.test(a.textContent)||
           !Array.from(a.childNodes).every(n=>n.nodeType===3||line(n)&&n===a.lastChild&&!n.attributes.length))break;
        suffix.push(...range(cursor.nextSibling,a));cursor=a;
      }
      if(suffix.length&&(line(cursor.nextSibling)||line(cursor.lastChild))&&is(step(cursor),header)&&
         /^(?:vitesse|dégâts?|capacités?(?: spéciales?)?)$/.test(trim(step(cursor).textContent)))after.push(...suffix);
      if(!after.length&&kind==='vitalité'){
        const a=val.nextSibling,b=a?.nextSibling,c=b?.nextSibling;
        if(a?.nodeType===3&&/^\s*\([+−-]\s*$/.test(a.data)&&is(b,'strong.vitalité,strong.dégâts')&&b.attributes.length===1&&
           !b.children.length&&/^\d+$/.test(b.textContent.trim())&&c?.nodeType===3&&/^\s*\)\s*$/.test(c.data)&&
           line(c.nextSibling)&&is(step(c),header)&&trim(step(c).textContent)==='vitesse')after.push(a,b,c);
      }
    }
    if(!fiche&&['vitalité','vitesse','dégâts'].includes(kind)&&allowedHere()){
      const end=after.at(-1)||val,n=end.nextSibling;
      if(n?.nodeType===3&&line(n.nextSibling)&&is(step(n),header)&&
         /^(?:vitesse|dégâts?|capacités?(?: spéciales?)?)$/.test(trim(step(n).textContent))&&
         (/^\s*[+−-]\d{1,8}\s*\/\s*t(?:our)?\s*\(ronces\)\s*$/i.test(n.data)||
          kind==='vitalité'&&/^\s*\([+−-]\d{1,8}\s*\/\s*t(?:our)?\)\s*\[Archi-boss\]\s*$/i.test(n.data)))after.push(n);
    }
    return {val,label,kind,after,end:after[after.length-1]||val};
  }

  // Garder les quantités temporaires sur la ligne de la statistique.
  // La valeur de remplacement et sa date de fin ne forment pas un autre acteur.
  function partitionVariation(value,kind){
    if(kind!=='vitesse'&&kind!=='dégâts')return;
    const open=value.nextSibling,amount=open?.nextSibling,end=amount?.nextSibling;
    if(open?.nodeType!==3||open.data.trim()!=='('||stat(amount)!==kind||amount.attributes.length!==1||amount.children.length||
       !/^\d+$/.test(amount.textContent)||end?.nodeType!==3||!/^jusqu'au T[59](?: inclut)?\)$/i.test(end.data.trim())||!line(end.nextSibling))return;
    const root=value.closest('.postbody');
    if(exactTurn(root,'partitionsHoly',true)&&visibleMarker(amount,root)&&newFormatAllowed(amount))
      return [open,amount,end];
  }

  // Les notes de calcul imbriquées sont du texte publié, jamais des
  // expressions à évaluer. Le signe + introduit une aura autonome.
  function discipleNote(value,kind){
    const text=value.nextSibling;
    if(text?.nodeType!==3||!/^\s*[+(]/.test(text.data)||!exactTurn(value.closest('.postbody'),'auraNeivin',true)||!newFormatAllowed(value))return;
    if(kind==='vitalité'&&text.data.trim()==='+'&&is(text.nextSibling,header)&&
       trim(text.nextSibling.textContent)==='aura'&&stat(step(text.nextSibling))==='aura')return [text];
    if(!line(text.nextSibling))return;
    if(kind==='vitalité'&&/^\(\d+\+\d+\*\(\d+\+\d+\)\)$/.test(text.data.trim())||
       kind==='vitesse'&&/^\(1\+moyenne\(\d+,\d+\), \*2 avec la posture du serpent\)$/.test(text.data.trim()))
      return [text];
  }
