  // Les anciens messages colorent aussi les compteurs de capture en rouge.
  // Une jauge a son propre libellé et ne reçoit ni la classe ni le picto des PV.
  function captureGauge(source,type,label){
    const val=source.ownerDocument.createElement('b');
    val.dataset.fdcGauge=type;
    val.textContent=label+' '+source.textContent;
    return {val,kind:'jauge',after:[]};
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
