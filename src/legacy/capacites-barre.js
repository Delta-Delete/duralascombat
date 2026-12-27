  // Un « / » est imprimé devant de vraies capacités. Conserver ce repère
  // sans confondre le pouvoir Vitesse et la statistique de même nom.
  function effectsAfterSlash(label,first){
    if(first?.nodeType!==3||!/^\s*:\s*\/\s*$/.test(first.data)||!line(first.nextSibling))return;
    const root=label.closest('.postbody'),row=step(first),next=step(row);
    if(!exactTurn(root,'effetsApresBarre',true)||!combatDetail(label)||!is(row,'ul,li')||
       row.closest(untouched)||unsafe([row])||row.querySelector(reservedZones)||
       [row,...row.querySelectorAll('*')].some(n=>concealed(n,root,true)))return;
    let hp=label.previousElementSibling;
    while(hp&&!is(hp,vital)&&is(hp,'strong,span,br'))hp=hp.previousElementSibling;
    if(!is(hp,vital)||!visibleMarker(hp,root))return;
    const name=hp.previousElementSibling,actor=key(name?.textContent||'');
    if(is(row,'li.capacité_spéciale')){
      if(!is(name,'strong.naga')||actor!=='le paria'||!/^capacité_spéciale (?:active|inactive)$/.test(row.className)||
         row.attributes.length!==1||!oldTitle(row.firstChild)||row.firstChild!==row.lastChild||
         row.textContent.trim()!=='Vitesse : Peut lancer deux dé contre Le Conservateur'||
         !is(next,'em')||!is(next.querySelector('.combat-séparation'),'div'))return;
      return {label,last:row,loose:[row],preface:first,none:false};
    }
    const spider=actor==='dévoreur {sauteuse de basalte}',raven=actor==="le corbeau {guerrier d'opale}";
    if(!is(row,'ul')||row.attributes.length||!spider&&!raven||
       Array.from(row.childNodes).some(n=>!line(n)&&!blank(n)&&!is(n,'li.capacité_spéciale'))||
       row.querySelector('ul,ol,li li,div,'+vital+',.vitesse,.dégâts,.bestiaire-champ'))return;
    const items=Array.from(row.querySelectorAll('li'));
    if(items.length!==(spider?1:2)||!items[0].classList.contains('imblocable')||
       items[0].firstChild?.textContent!=='Dé inné'||
       (spider?!is(next,'div.combat-séparation')||!versus(next.textContent):
          items[1].firstChild?.textContent!=='Aura glaciale'||is(next,'li,ul,ol')))return;
    return {label,last:row,list:row,preface:first,none:false};
  }
