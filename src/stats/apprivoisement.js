  // Les anciens messages colorent aussi les compteurs de capture en rouge.
  // Une jauge a son propre libellé et ne reçoit ni la classe ni le picto des PV.
  function captureGauge(source,type,label,compact=false){
    const val=source.ownerDocument.createElement('b');
    val.dataset.fdcGauge=type;
    const text=label+' '+source.textContent;
    val.textContent=compact?source.textContent:text;
    if(compact)val.setAttribute('aria-label',text);
    return {val,kind:'jauge',after:[]};
  }
  // La capture au lasso publie les vies en toutes lettres. Le marqueur
  // « (Volée) » est frère de la puce annulée et ne change pas son état.
  function lassoGauge(root,name,health,fields,list){
    const hp=health.val,frame=hp.parentElement;
    if(!is(list,'ul')||list.attributes.length||step(list)||!is(hp,'strong.vitalité')||
       hp.attributes.length!==1||hp.children.length||health.after.length||!/^(?:1 vie|2 vies)$/.test(key(hp.textContent))||
       !is(name,'strong.bestiaire-nom')||name.attributes.length!==1||name.children.length||key(name.textContent)!=='panthère'||
       frame.parentElement!==root||!newFormatAllowed(hp)||!archiveContext(root,true)||publishedBefore2024(root)||
       !visibleMarker(hp,root)||concealed(list,root,true)||unsafe([list])||rawOpening.test(list.textContent))return;
    const title=frame.firstElementChild,lasso=step(title),divider=frame.querySelector(legacyRule);
    const player=frame.querySelector('[data-fdc]');
    if(!is(title,'div.titre')||title.children.length||!visibleMarker(title,root)||frame.querySelectorAll('.titre').length!==1||
       !is(lasso,'font[color]')||lasso.attributes.length!==1||lasso.children.length||!visibleMarker(lasso,root)||
       key(lasso.textContent)!=='utilisation du lasso amélioré'||!originals.has(player)||
       key(title.textContent).replace(/ t\d{1,3}$/,'')!==player.dataset.personnage+' - panthère'||
       !is(divider,'div.bestiaire-séparation')||!simpleRule(divider)||divider.textContent.trim()||
       !visibleMarker(divider,root)||frame.querySelectorAll(legacyRule).length!==1||
       !range(lasso,player).length||!range(player,divider).length||!range(divider,name).length)return;
    const damage=fields[1]?.val;
    if(fields.length!==2||fields[0].kind!=='vitesse'||fields[1].kind!=='dégâts'||
       fields.some(f=>!is(f.label,header)||f.label.children.length||f.label.attributes.length!==1||
         !is(f.val,'strong')||f.val.attributes.length!==1||f.val.className!==f.kind||!visibleMarker(f.val,root)||
         f.val.children.length||f.after.length||!/^\d{1,8}$/.test(f.val.textContent.trim()))||
       legacyTriplet(hp)?.last!==damage||!line(damage.nextSibling)||damage.nextSibling.attributes.length||
       damage.nextSibling.nextSibling!==list)return;
    const [item,mark]=list.childNodes;
    if(list.childNodes.length!==2||!is(item,'li.capacité_spéciale.annulée')||item.classList.length!==2||
       item.attributes.length!==1||item.childNodes.length!==2||!simpleTitle(item.firstChild)||item.firstChild.attributes.length||
       key(item.firstChild.textContent)!=='approche furtive'||!description(item.lastChild)||
       !is(mark,'font[color]')||mark.attributes.length!==1||mark.children.length||!visibleMarker(mark,root)||
       key(mark.textContent)!=='(volée)')return;
    return captureGauge(hp,'capture','Compteur de capture :',true);
  }
  // Un pourcentage en rouge est ambigu. Les trois preuves doivent concerner
  // la même créature : titre, camp opposé et capacité explicitement nommée.
  function tameRate(root,name,health,fields){
    const hp=health.val;
    if(!is(hp,'strong.vitalité')||hp.attributes.length!==1||hp.children.length||health.after.length||
       !/^(?:100|[1-9]?\d)\s*%$/.test(hp.textContent.trim())||!is(name,'strong.invocation')||
       name.parentElement!==hp.parentElement||!newFormatAllowed(hp)||!archiveContext(root,true))return;
    const block=hp.parentElement;
    if(block!==root&&block.parentElement!==root)return;
    const titles=Array.from(block.children).filter(n=>is(n,'div.titre')&&visibleMarker(n,root));
    const [title,divider]=titles;
    if(titles.length!==2||!/^\[apprivoisement\]\s/i.test(title.textContent.trim())||
       !versus(divider.textContent)||step(divider)!==name||fields.at(-1)?.kind!=='dégâts')return;
    const label=step(fields.at(-1).end),skill=step(label);
    if(!is(label,header)||trim(label.textContent)!=='capacités spéciales'||!is(skill,'em')||
       skill.children.length||skill.attributes.length||!visibleMarker(skill,root)||
       !/^capture\s*\/\s*apprivoisement\s*:?$/i.test(skill.textContent.trim()))return;
    return captureGauge(hp,'apprivoisement','Taux d’apprivoisement :');
  }
