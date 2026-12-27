  function readCaptureGauges(root){
    const counter=exactTurn(root,'captureCompteur');
    const block=root.firstElementChild,doc=root.ownerDocument;
    let first=block?.firstChild;
    while(neutralBreak(first))first=first.nextSibling;
    const bear=!counter&&is(first,'div[align="center"]')&&first.firstChild?.nodeType===3&&
      /^\[capture\] ([\p{L} '-]{1,60}) - baloo, tour ([1-4])$/u.exec(key(first.firstChild.data));
    if((!counter&&!bear&&!exactTurn(root,'apprivoisement'))||!newFormatAllowed(root))return 0;
    if(bear&&(publishedBefore2024(root)||!archiveContext(root)))return 0;
    if(!is(block,'div')||block.attributes.length||unsafe([block])||rawOpening.test(block.textContent)||
       block.querySelector('blockquote,q,code,pre,form,iframe,.quote,.signature,[data-fdc]')||
       block.querySelectorAll(vital).length!==2||block.querySelectorAll(fast).length!==2)return 0;
    const show=n=>visibleMarker(n,root)&&!n.children.length&&n.attributes.length<=1;
    const box=n=>is(n,'div[align="center"]')&&n.attributes.length===1&&!displayHidden(n);
    const cap=n=>is(n,header)&&show(n)&&trim(n.textContent)==='capacités spéciales';
    const skill=n=>is(n,liSelector)&&n.attributes.length===1&&n.textContent.trim()&&!concealed(n,root,true)&&
      !n.querySelector('ul,li,ol,.vitalité,.dégâts,.vitesse,.bestiaire-champ,.titre,.combat-séparation,'+reservedZones);
    const list=n=>is(n,'ul')&&!n.attributes.length&&n.querySelector(liSelector)&&
      Array.from(n.childNodes).every(child=>neutralBreak(child)||skill(child));
    function measure(prior,kind,plain=false){
      const label=step(prior),value=step(label);
      if(!label||stat(value)!==kind||!show(value)||trim(label.textContent)!==kind||
         !range(prior,label).some(line)||!(plain?(label.nodeType===3||is(label,'u')&&show(label)):is(label,header)&&show(label))||
         integer(value.textContent)===null&&!(counter&&kind==='dégâts'&&key(value.textContent)==='irrelevants'))return;
      let caption=label;
      if(plain){
        caption=doc.createElement('span');caption.className='bestiaire-champ';
        caption.textContent=label.textContent;
      }
      return readField(value,caption,kind);
    }
    // La capture de l’ours conserve les opérations du joueur et la
    // comparaison de vitesse publiée. Seul le libellé de vitesse manque.
    function bearFields(frame,animal,name,hp,abilities){
      const [actor,afterName,healthValue,afterHealth,...measures]=frame.childNodes;
      // Seul le joueur a une étiquette et deux-points devant la vitesse.
      const speedLabel=animal?doc.createElement('span'):measures.shift();
      const speedColon=animal?null:measures.shift();
      const [speed,afterSpeed,damageLabel,colon,damage]=measures;
      const value=(n,kind)=>is(n,'strong')&&n.className===kind&&show(n);
      const caption=(n,kind,sep)=>is(n,'span')&&n.className==='bestiaire-champ'&&show(n)&&
        trim(n.textContent)===kind&&abilityText(sep,/^:$/);
      const rows=Array.from(abilities.children).filter(n=>!line(n));
      if(actor!==name||healthValue!==hp||measures.length!==5||
         ![afterName,afterHealth,afterSpeed].every(n=>line(n)&&!n.attributes.length)||
         !value(hp,'vitalité')||!value(speed,'vitesse')||!value(damage,'dégâts')||!caption(damageLabel,'dégâts',colon)||
         !rows.every(n=>simpleTitle(n.firstChild)&&!n.firstChild.attributes.length&&
           Array.from(n.querySelectorAll('*')).every(child=>is(child,'em,strong')&&!child.attributes.length)))return;
      let health,out=false;
      if(animal){
        if(!value(name,'hybride')||key(name.textContent)!=='baloo'||rows.length!==3||
           trim(rows[0].firstChild.textContent)!=="frappe de l'ours"||trim(rows[1].firstChild.textContent)!=='monture'||
           !/^(?:toujours )?beaucoup plus rapide que la gnome$/.test(key(speed.textContent))||
           integer(damage.textContent)===null)return;
        // La jauge n’est pas un champ de PV. Son zéro n’atteste la défaite
        // que si le juge indique KAPUT et confirme la capture après la liste.
        const lives=key(hp.textContent),result=step(abilities);
        if(lives==='0 vies kaput'){
          if(bear[2]!=='4'||!showText(result)||key(result.data)!==bear[1]+' gagne le combat et capture un ours.')return;
          out=true;
        }else if(!/^[1-3] vies?$/.test(lives))return;
        speedLabel.className='bestiaire-champ';speedLabel.textContent='Vitesse';
        health=captureGauge(hp,'capture','Compteur de capture :',true);
      }else{
        const formula=key(hp.textContent).replace(/ /g,'');
        if(!value(name,'nain')||key(name.textContent)!==bear[1]||!caption(speedLabel,'vitesse',speedColon)||
           !/^\d{1,8}(?:\+\d{1,8}){0,2}(?:=\d{1,8})?\(\+\d{1,8}(?:%=\d{1,8})?\/tour\)$/.test(formula)||
           !/^\d{1,8} \(- \d{1,8} \/ tour\)$/.test(key(speed.textContent))||
           !/^(?:\(\d{1,8} x 0,\d{1,4}\) = )?\d{1,8}$/.test(key(damage.textContent)))return;
        health=readField(hp,null,'vitalité');
      }
      return {out,health,fields:[readField(speed,speedLabel,'vitesse'),readField(damage,damageLabel,'dégâts')]};
    }
    function centered(frame,animal){
      if(!box(frame))return;
      const name=Array.from(frame.children).find(n=>!line(n)),hp=step(name),label=step(frame),abilities=step(label);
      if(!bareName(name)||!show(name)||!is(hp,vital)||!show(hp)||!line(name.nextSibling)||
         !cap(label)||!list(abilities)||!Array.from(range(frame.firstChild,name)).every(n=>n===name||neutralBreak(n)))return;
      const card={name,label,list:abilities,nodes:range(frame,abilities),parents:[frame]};
      if(bear){
        if(frame.nextSibling!==label||!abilityText(label.nextSibling,/^:$/)||label.nextSibling.nextSibling!==abilities)return;
        const stats=bearFields(frame,animal,name,hp,abilities);
        return stats&&{...card,...stats};
      }
      const speed=measure(hp,'vitesse'),damage=speed&&measure(speed.end,'dégâts');
      if(!damage||damage.end!==frame.lastChild||speed.after.length||damage.after.length)return;
      if(animal?!/^\{(?:3|[0-3]\/3)\}$/.test(hp.textContent.trim())||integer(damage.val.textContent)===null:
         !/^\d{1,8}(?:\s*-\s*\(\d{1,8}-\d{1,8}\)\s*=\s*\d{1,8})?$/.test(hp.textContent.trim()))return;
      const health=animal?captureGauge(hp,'capture','Compteur de capture :'):readField(hp,null,'vitalité');
      return {...card,health,fields:[speed,damage]};
    }
    function tamer(hp){
      const name=hp.previousElementSibling;
      if(!bareName(name)||!show(name)||!show(hp)||!line(name.previousSibling)||step(name)!==hp||
         name.parentElement!==block||!/\d/.test(hp.textContent)||hp.textContent.length>100)return;
      const speed=measure(hp,'vitesse');
      if(!speed)return;
      const label=step(speed.end);
      if(cap(label)){
        // Certains joueurs n’ont volontairement aucune ligne de dégâts.
        const powers=step(label);
        if(!list(powers))return;
        return {name,health:readField(hp,null,'vitalité'),fields:[speed],label,list:powers,
          nodes:range(name,powers),parents:[]};
      }
      const actor=parse(hp,root);
      if(!actor||actor.partial||!actor.loose||!actor.loose.some(skill)||
         !actor.loose.every(n=>neutralBreak(n)||skill(n)))return;
      return actor;
    }
    function tamePowers(label){
      const first=step(label);
      if(is(first,'ul')){
        const items=Array.from(first.querySelectorAll('li'));
        if(first.attributes.length||items.length!==2||!items.every(skill)||
           !/^capture\/apprivoisement\s*:/i.test(first.textContent.trim())||
           !/^ruade\s*:/i.test(items[1].textContent.trim())||
           !Array.from(first.querySelectorAll('*')).every(n=>is(n,'em,br')&&!n.attributes.length||is(n,liSelector)))return;
        return {list:first,last:first};
      }
      const desc=first?.nextSibling;
      if(!is(first,'i')||!show(first)||trim(first.textContent)!=='capture/apprivoisement'||
         desc?.nodeType!==3||!/^\s*:\s*\S/.test(desc.data)||!line(desc.nextSibling))return;
      const next=step(desc),end=next?.nextSibling;
      if(!showText(end)||!line(end.nextSibling))return;
      const used=is(next,'span')&&!next.attributes.length&&next.childNodes.length===1&&is(next.firstChild,strike)&&
        !next.firstChild.attributes.length&&/^ruade\s*:\s*\S/i.test(next.textContent.trim())&&
        /^\s*\[utilisée\]\s*$/i.test(end.data)&&visibleMarker(next,root);
      if(!used&&(!is(next,'i')||!show(next)||trim(next.textContent)!=='ruade'||!/^\s*:\s*\S/.test(end.data)))return;
      return {last:end,rows:[{unknown:true,parts:[first,desc]},{unknown:!used,used,parts:[next,end]}]};
    }
    const showText=n=>n?.nodeType===3&&!rawProtected?.has(n);
    function wild(hp){
      const text=step(hp,'previousSibling'),detail=step(text,'previousSibling');
      const badge=step(detail,'previousSibling'),name=step(badge,'previousSibling');
      if(!is(name,'strong.bestiaire-nom')||!show(name)||name.parentElement!==block||
         !is(badge,'font[color]')||!show(badge)||key(badge.textContent)!=='{espèce protégée}'||
         !is(detail,'dl.codebox.spoiler')||detail.children.length!==2||!is(detail.firstElementChild,'dt.spoiler_title')||
         !is(detail.lastElementChild,'dd')||trim(detail.firstElementChild.textContent)!=='description'||
         !detail.querySelector('dd > .spoiler_content')||displayHidden(detail)||
         !(showText(text)||is(text,'u')&&show(text))||trim(text.textContent)!=="taux d'apprivoisement"||
         !/:\s*$/.test(text.textContent)||!show(hp)||!is(hp,'span.vitalité'))return;
      const percent=/^(?:\d{1,3}\s*[+−-]\s*\d{1,3}\s*=\s*)?(\d{1,3})%$/.exec(hp.textContent.trim());
      if(!percent||Number(percent[1])>100)return;
      const speed=measure(hp,'vitesse',true),damage=speed&&measure(speed.end,'dégâts',true);
      if(!damage||speed.after.length||damage.after.length)return;
      const label=step(damage.end),tail=cap(label)&&tamePowers(label);
      if(!tail)return;
      let loot=step(tail.last);
      for(let i=0;i<2&&is(loot,'em')&&!loot.attributes.length;i++){
        loot=Array.from(loot.childNodes).find(n=>!neutralBreak(n));
      }
      if(!is(loot,header)||trim(loot.textContent)!=='butin'||!show(loot))return;
      return {name,health:captureGauge(hp,'apprivoisement',text.textContent.trim()),fields:[speed,damage],
        label,...tail,interstitial:[badge,detail],parents:[],nodes:range(name,tail.last)};
    }

    let pair,rule;
    if(counter||bear){
      const centers=Array.from(block.querySelectorAll('div[align="center"]'));
      const [title,left,versusNode,right]=centers;
      if(centers.length!==4||!centers.every(n=>n.parentElement===block&&box(n))||
         !show(versusNode)||!versus(versusNode.textContent)||step(versusNode)!==right)return 0;
      if(bear){
        if(title!==first||!visibleMarker(title,root)||step(title)!==left||key(versusNode.textContent)!=='vs'||
           !Array.from(title.children).every(line))return 0;
      }else if(!show(title)||!/^tour [1-3]$/i.test(title.textContent.trim()))return 0;
      const player=centered(left,false),animal=centered(right,true);
      if(!player||!animal||step(player.list)!==versusNode)return 0;
      pair=[player,animal];rule=versusNode;
    }else{
      const title=block.firstElementChild,heading=box(title)?title.firstElementChild:title;
      if(!is(heading,'div.titre,h2.post-content')||!show(heading)||!/^apprivoisement d'.+ t[1-7]$/.test(key(heading.textContent)))return 0;
      const [a,b]=block.querySelectorAll(vital);
      if(a.parentElement!==block||b.parentElement!==block)return 0;
      const reverse=is(a,'strong.vitalité');
      const animal=wild(reverse?b:a),player=tamer(reverse?a:b);
      if(!animal||!player)return 0;
      const between=range(reverse?player.nodes.at(-1):animal.nodes.at(-1),reverse?animal.name:player.name);
      const separators=between.filter(n=>is(n,'div.combat-séparation')&&show(n)&&versus(n.textContent)||
        showText(n)&&line(n.previousSibling)&&line(n.nextSibling)&&/^vs$/i.test(n.data.trim()));
      if(separators.length!==1||step(separators[0])!==(reverse?animal.name:player.name))return 0;
      rule=separators[0];pair=reverse?[player,animal]:[animal,player];
    }
    if(pair.some(c=>!c.nodes.length||unsafe(c.nodes)))return 0;
    try{
      const cards=pair.map(build);
      if(rule.nodeType===1)decorate(rule,'data-fdc-versus');
      recognizeZeroKO(cards,false);
      return finishArchive(root,cards);
    }catch(error){restore(root);throw error}
  }
