  // Deux archives emploient des libellés STRONG non reconnus par le thème.
  // Valider les deux camps et tous les champs avant de toucher un libellé.
  function repairFieldNames(root,duel=false){
    if(!exactTurn(root,duel?'defiHildegarda':'libellesFiche')||!newFormatAllowed(root))return;
    const heads=Array.from(root.querySelectorAll(vital));
    const fighters=duel?['ragnör lüpusànghrën','hildegardä']:['sylhsilscesth','izzirszaaz',"élémentaire d'air"];
    if(heads.length!==fighters.length)return;
    const block=heads[0].parentElement,changes=[];
    if(block!==root&&block.parentElement!==root)return;
    const labels=duel?'strong':'strong.fiche-champ';
    const match=(n,kind)=>is(n,labels)&&!n.children.length&&n.attributes.length===(duel?0:1)&&
      trim(n.textContent)===kind&&visibleMarker(n,root);
    const rows=[];
    for(const [i,hp] of heads.entries()){
      const name=hp.previousElementSibling,sl=step(hp),speed=step(sl),dl=step(speed),damage=step(dl);
      if(hp.parentElement!==block||!bareName(name)||key(name.textContent)!==fighters[i]||
         !visibleMarker(name,root)||!line(name.previousSibling)||step(name)!==hp||
         !match(sl,'vitesse')||!match(dl,'dégâts')||!line(sl.previousSibling)||!line(dl.previousSibling)||
         stat(speed)!=='vitesse'||stat(damage)!=='dégâts'||
         [hp,speed,damage].some(n=>!visibleMarker(n,root)||n.children.length||!/^\d+$/.test(n.textContent)||
           n.previousSibling?.nodeType!==3||!/^\s*:\s*$/.test(n.previousSibling.data)))return;
      changes.push(sl,dl);
      if(!duel){
        const label=step(damage);
        if(!match(label,'capacités spéciales')||!is(step(label),liSelector))return;
        changes.push(label);
      }
      rows.push({name,hp,sl,speed,dl,damage});
    }
    if(duel){
      // Le séparateur vide appartient au récit. Les tirets et le texte du
      // défi restent à leur place, sans produire de titre ni de faux camp.
      const divider=step(rows[0].damage),prior=block.querySelectorAll('div.bestiaire-séparation');
      if(prior.length!==1||prior[0].parentElement!==block||prior[0].childNodes.length||!visibleMarker(prior[0],root)||
         !(prior[0].compareDocumentPosition(heads[0])&4)||divider?.nodeType!==3||divider.data.trim()!=='---'||
         !line(divider.previousSibling)||!line(divider.nextSibling)||step(divider)!==rows[1].name||
         step(rows[1].damage)||!is(rows[0].name,'strong.thérianthrope')||!is(rows[1].name,'strong.hybride')||
         rows.some(r=>unsafe(range(r.name,r.damage))||range(r.name,r.damage).length!==11))return;
      try{
        for(const label of changes){
          saveRepair(root,()=>label.removeAttribute('class'));
          label.className='bestiaire-champ';
        }
        const cards=rows.map(({name,hp,sl,speed,dl,damage})=>build({
          name,nodes:range(name,damage),parents:[],health:readField(hp,null,'vitalité'),
          fields:[readField(speed,sl,'vitesse'),readField(damage,dl,'dégâts')],none:true,out:ko(effective(hp))
        }));
        return finishArchive(root,cards);
      }catch(error){restore(root);throw error;}
    }
    const rules=block.querySelectorAll('div.bestiaire-séparation');
    if(rules.length!==1||!visibleMarker(rules[0],root)||!versus(rules[0].textContent)||
       !(heads[1].compareDocumentPosition(rules[0])&4)||!(rules[0].compareDocumentPosition(heads[2])&4))return;
    for(const label of changes){
      const old=label.getAttribute('class');
      saveRepair(root,()=>old===null?label.removeAttribute('class'):label.setAttribute('class',old));
      label.className='bestiaire-champ';
    }
  }
