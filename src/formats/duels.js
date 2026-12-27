  // La seconde identité est imprimée en texte nu, juste après un trait
  // vide. Le titre la confirme. La consigne des dés reste hors des cartes.
  function unmarkedOpponent(title,heading,[a,b]){
    const left=turnFighter(a),right=turnFighter(b,{plain:true,health:/^(?:\d{1,8}|0\. k\.o\.)$/});
    if(!left||!right||title.previousSibling||turnNext(title)!==left.first)return;
    const player=key(left.name.textContent),opponent=key(right.name.textContent);
    if(player===opponent||heading!=='[duel] '+player+' contre '+opponent)return;
    for(const row of [left,right]){
      const label=turnNext(row.last),end=label?.nextSibling;
      if(!turnLabel(label,'capacités spéciales')||!abilityText(end,row===left?/^:\s*-?$/:/^:$/))return;
      row.last=end;row.nodes=range(row.first,end);
    }
    const divider=turnNext(left.last),note=turnNext(right.last);
    if(!turnRule(divider)||turnNext(divider)!==right.first)return;
    if(right.last.nextSibling&&!(note?.nodeType===3&&!note.nextSibling&&opponent.startsWith('la fée ')&&
       key(note.data)==='le 1er dé est pour '+player+' et le 2eme pour la fée'))return;
    right.out=key(b.textContent)==='0. k.o.';
    return {rows:[left,right],divider};
  }

  // La faute sur la vitesse ne vaut indice qu'entre deux listes complètes.
  // Les deux annonces doivent confirmer noms et valeurs dans le même ordre.
  function misspelledSpeed(title,heading,[a,b]){
    const before=title.previousSibling,start=turnNext(title),speedA=turnNext(start);
    if(!is(before,'hr')||before.attributes.length||!turnElement(start,'em'))return;
    const one=turnFighter(a),two=turnFighter(b,{typo:true,health:/^\d{1,8} \(\+\d{1,3}%\)$/,damage:/^\d{1,8}(?: \(\+\d{1,3}%\))?$/});
    const left=one&&turnSkills(one,1),right=two&&turnSkills(two,2);
    if(!left||!right||right.last.nextSibling)return;
    const player=key(left.name.textContent),opponent=key(right.name.textContent);
    const divider=turnNext(left.last),speedB=turnNext(divider);
    if(player===opponent||heading.replace(/ \[t\d{1,3}\]$/,'')!==player+' contre '+opponent||
       key(start.textContent)!==player+' commence le combat'||!turnRule(divider,'contre'))return;
    for(const [row,speed] of [[left,speedA],[right,speedB]]){
      if(speed?.nodeType!==3||!plainTeam.test(speed.data.trim())||turnNext(speed)!==row.first||
         key(speed.data)!=='vitesse de '+key(row.name.textContent)+' : '+row.fields[0].val.textContent.trim())return;
    }
    return {rows:[left,right],divider,teams:[speedA,speedB]};
  }

  // La fiche copiée conserve les accolades et les vies. Un lasso utilisé
  // et une fin de combat ne sont pas une déclaration de K.O.
  function bracedCapture(title,heading,[a,b]){
    if(title.previousSibling||!/^\[auto-duel\] .+ vs panthère t\d{1,3}(?: - fin du combat)?$/.test(heading))return;
    const left=turnFighter(a,{damage:/^\d{1,8}\(\d{1,3}%\)$/}),right=turnFighter(b,{profile:true,health:/^\{[0-9] vies?\}$/});
    if(!left||!right||right.name.className!=='droïde'||key(right.name.textContent)!=='panthère'||
       heading.replace(/ t\d{1,3}(?: - fin du combat)?$/,'')!=='[auto-duel] '+key(left.name.textContent)+' vs panthère')return;
    const intro=turnNext(title),result=turnNext(left.last),lasso=abilityText(result,/^x1 Lasso utilisé$/);
    const divider=lasso?turnNext(result):result,note=turnNext(divider);
    if(intro!==left.first&&!(abilityText(intro,/^La Panthère commence, avantage vitesse$/)&&turnNext(intro)===left.first)||
       !turnRule(divider)||note!==right.first&&!(abilityText(note,/^Ne prend aucun dommage ce tour-ci grâce [aà] "Approche furtive"$/)&&
       turnNext(note)===right.first))return;
    const label=turnNext(right.last),skill=label?.nextSibling,tail=turnNext(skill);
    if(!turnLabel(label,'capacités spéciales','fiche-champ')||
       !abilityText(skill,/^Approche furtive\s*:\s*[^:]{1,260}\(capture ou apprivoisement\)[^:]{0,260}$/i))return;
    const final=heading.endsWith(' - fin du combat');
    if(final!==lasso||final!==/^\{0 vies?\}$/.test(key(b.textContent))||
       (final?skill.nextSibling:!turnRule(tail)||!is(turnNext(tail),'link[rel="stylesheet"],div.BDY')))return;
    right.none=false;right.label=label;right.nodes=range(right.first,skill);
    right.rows=[{unknown:true,parts:[skill]}];
    right.health=captureGauge(b,'capture','Compteur de capture :',true);
    right.gauge={source:b,prefix:[]};
    return {rows:[left,right],divider};
  }
