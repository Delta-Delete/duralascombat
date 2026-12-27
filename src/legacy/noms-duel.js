  // Ces duels n'ont ni un balisage commun du nom ni une classe de race
  // fiable. Vérifier les deux identités et les deux triplets avant lecture.
  const duelMentions=new WeakMap(),duelUnmarked=new WeakSet();
  function repairDuelNames(root){
    const rule=['duelRabclawSobek','duelRabclawLonann','duelMelas','duelLonann','duelHoly','duelGarran','duelAeden']
      .find(name=>archiveHas(root,name));
    if(!rule||!archiveContext(root)||!newFormatAllowed(root))return;
    if(rule==='duelGarran')return repairTeamNames(root);
    const robot='G.L.A.D.I.A.T.O.R',merc='Mercenaire Rabclaw',lonann='Lonann Alhazred';
    const [left,right,pattern]={
      duelRabclawSobek:[merc,'Sobek Elpoemer',/^\[PNJ\] Mercenaire Rabclaw CONTRE Sobek Elpoemer$/],
      duelRabclawLonann:[merc,lonann,/^Mercenaire Rabclaw CONTRE Lonann Alhazred$/],
      duelMelas:['Mélaskholés',robot,/^(?:Début du combat|Combat) Mélaskholés vs G\.L\.A\.D\.I\.A\.T\.O\.R$/],
      duelLonann:[lonann,robot,/^\[Joueur vs PNJ\] Lonann Alhazred vs G\.L\.A\.D\.I\.A\.T\.O\.R$/],
      duelHoly:['@Holy',merc,/^Combat Holy - Mercenaire Rabclaw - T[1-5]$/],
      duelAeden:[robot,'Aeden',/^\[PNJ\] G\.L\.A\.D\.I\.A\.T\.O\.R vs Aeden$/]
    }[rule];
    const hp=Array.from(root.querySelectorAll(vital));
    if(hp.length!==2)return;
    const block=hp[0].parentElement,doc=root.ownerDocument;
    if(hp[1].parentElement!==block||block!==root&&(!is(block,'div')||block.attributes.length||block.parentElement!==root))return;
    const divs=Array.from(block.children).filter(n=>is(n,'div'));
    const titles=divs.filter(n=>pattern.test(n.textContent.trim()));
    const seps=divs.filter(n=>n.textContent.trim()===(rule==='duelMelas'?'--VERSUS--':'Contre'));
    const title=titles[0],sep=seps[0];
    if(titles.length!==1||seps.length!==1||title.children.length||!is(title,'.titre,[align="center"]')||
       !visibleMarker(title,root)||!visibleMarker(sep,root)||!readableChildren(sep)||
       (rule==='duelMelas'?(!is(sep,'div[align="center"]')||sep.childNodes.length!==1||!is(sep.firstChild,'strong')||
          sep.firstChild.children.length||sep.firstChild.attributes.length):sep.children.length!==0)||
       !(title.compareDocumentPosition(hp[0])&4)||!(hp[0].compareDocumentPosition(sep)&4)||
       !(sep.compareDocumentPosition(hp[1])&4))return;
    const raw=rule==='duelMelas'||rule==='duelLonann',heads=[];
    for(const [i,pv] of hp.entries()){
      const text=pv.previousSibling,label=i?right:left;
      if(text?.nodeType!==3||rawProtected?.has(text)||!visibleMarker(pv,root))return;
      const name=raw?text:text.previousSibling;
      if(!line(name?.previousSibling))return;
      if(raw){
        if(!/\s*:\s*$/.test(text.data)||text.data.replace(/\s*:\s*$/,'').trim()!==label)return;
      }else{
        if(!/^\s*:\s*$/.test(text.data)||!visibleMarker(name,root)||!readableChildren(name)||name.textContent.trim()!==label)return;
        if(!i){
          if(name.children.length)return;
          if(rule==='duelAeden'){
            if(!is(name,'a[href="bestiaire-nom"]')||name.attributes.length!==1)return;
          }else if(rule==='duelHoly'){
            if(!is(name,'a.mentiontag[href="/u406"][data-id="406"]')||
               Array.from(name.attributes).some(a=>!/^(?:href|rel|title|class|data-id)$/.test(a.name)))return;
          }else if(!is(name,'strong')||name.attributes.length)return;
        }else if(!bareName(name))return;
      }
      heads.push(name);
    }
    const original=Array.from(block.childNodes);
    const undo=()=>block.replaceChildren(...original);
    const wrap=(tag,cls)=>{const n=doc.createElement(tag);n.className=cls;return n};
    if(raw){
      heads.forEach((head,i)=>{
        const strong=wrap('strong',i?'pnj':'joueur');
        strong.textContent=i?right:left;
        head.replaceWith(strong,doc.createTextNode(head.data.slice(head.data.lastIndexOf(':'))));
      });
    }else{
      const strong=wrap('strong',rule==='duelHoly'?'joueur':'pnj');
      heads[0].replaceWith(strong);
      if(rule==='duelHoly')duelMentions.set(strong,'holy');
      if(is(heads[0],'a'))strong.append(heads[0]);
      else strong.textContent=left;
    }
    let divider=sep;
    if(!sep.classList.contains('combat-séparation')){
      divider=sep.cloneNode(true);divider.classList.add('combat-séparation');sep.replaceWith(divider);
    }
    if(rule==='duelHoly'){
      const token=hp[0].nextElementSibling;
      if(is(token,'span.bonus-stat')&&token.attributes.length===1&&!token.children.length&&/^\d+$/.test(token.textContent)){
        const val=wrap('span','stat-bonus');val.textContent=token.textContent;token.replaceWith(val);
      }
    }
    for(const pv of hp){
      const row=legacyTriplet(pv);
      if(!row||pv===hp[0]&&!(row.last.compareDocumentPosition(divider)&4)||!range(pv,row.last).every(n=>n.nodeType===3?!rawProtected?.has(n):visibleMarker(n,root))){undo();return}
      const bonus=step(row.last);
      if(rule==='duelAeden'&&pv===hp[1]&&is(bonus,header)){
        duelUnmarked.add(bonus);
        saveRepair(root,()=>duelUnmarked.delete(bonus));
      }
      if(rule==='duelHoly'&&pv===hp[0]&&is(bonus,'span.bestiaire-champ')&&visibleMarker(bonus,root)&&
         !bonus.children.length&&bonus.textContent==='Bonus'&&is(step(bonus),'em')&&step(bonus).textContent==='Virtuose'){
        const label=wrap('span','bestiaire-champ');label.textContent='Capacités spéciales';duelUnmarked.add(label);bonus.replaceWith(label);
      }
    }
    saveRepair(root,undo);
  }
  // Dans ce duel seulement, les deux titres d'équipe portent les noms.
  // Les garder sur place, avec leurs couleurs, et recopier le nom dans la
  // fiche uniquement si les six valeurs et les deux rubriques sont présentes.
  function repairTeamNames(root){
    const teams=Array.from(root.querySelectorAll('u')).filter(n=>visibleMarker(n,root));
    if(teams.length!==4||root.querySelector(vital))return;
    const block=teams[0].parentElement,doc=root.ownerDocument;
    if(block!==root&&(!is(block,'div')||block.parentElement!==root||block.attributes.length))return;
    const title=block.firstChild,names=['Garràn','Songe Syrzyal'];
    if(!is(title,'div[align="center"]')||!visibleMarker(title,root)||!readableChildren(title)||
       title.textContent.trim()!=='Combat Garràn VS Songe Syrzyal')return;
    const bar=step(teams[2],'previousSibling');
    if(!is(bar,'strong')||bar.attributes.length||bar.children.length||!/^[-]{10,50}$/.test(bar.textContent)||
       !visibleMarker(bar,root)||!line(bar.nextSibling))return;
    const rows=[];
    for(const [i,name] of names.entries()){
      const team=teams[2*i],powers=teams[2*i+1];
      if([team,powers].some(n=>n.parentElement!==block||n.children.length||n.attributes.length||!visibleMarker(n,root))||
         team.textContent.trim()!=='Equipe '+(i?'B':'A')+' : '+name||trim(powers.textContent)!=='capacités spéciales')return;
      const pv=step(team),speed=pv?.nextSibling?.nextSibling;
      const velocity=speed?.nextSibling,damage=velocity?.nextSibling?.nextSibling;
      const hit=damage?.nextSibling;
      if(speed?.nodeType!==3||damage?.nodeType!==3||rawProtected?.has(speed)||rawProtected?.has(damage)||speed.data.trim()!=='Vitesse :'||damage.data.trim()!=='Dégâts :'||
         ![pv,velocity,hit].every((v,k)=>is(v,'font')&&v.attributes.length===1&&v.getAttribute('color')===['green','orange','red'][k]&&
           !v.children.length&&/^\d+$/.test(v.textContent)&&line(v.nextSibling)&&visibleMarker(v,root))||
         step(hit)!==powers||!is(step(powers),'i')||!visibleMarker(step(powers),root))return;
      rows.push({name,pv,speed,velocity,damage,hit,powers});
    }
    const make=(tag,cls,text)=>{const n=doc.createElement(tag);n.className=cls;n.textContent=text;return n};
    rememberChildren(root,block);
    bar.replaceWith(make('div','combat-séparation',bar.textContent));
    for(const {name,pv,speed,velocity,damage,hit,powers} of rows){
      pv.replaceWith(make('strong','joueur',name),doc.createTextNode(' : '),make('strong','vitalité',pv.textContent));
      for(const [caption,value,kind] of [[speed,velocity,'Vitesse'],[damage,hit,'Dégâts']]){
        caption.replaceWith(make('span','bestiaire-champ',kind),doc.createTextNode(' : '));
        value.replaceWith(make('strong',key(kind),value.textContent));
      }
      const label=make('span','bestiaire-champ','Capacités spéciales');
      duelUnmarked.add(label);
      if(powers.textContent.trim().endsWith(':'))powers.replaceWith(label,doc.createTextNode(' : '));
      else powers.replaceWith(label);
    }
  }
