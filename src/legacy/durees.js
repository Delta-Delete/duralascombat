  // La classe vitalité sert aussi au temps restant. Le décompte doit être
  // confirmé par le titre, le camp, le numéro du tour et le texte de l'effet.
  function readCountdown(root){
    const frame=root.firstElementChild,title=frame?.firstChild;
    const stone=is(title,'div.titre')&&archiveHas(root,'pierreCarnivore');
    if(!stone&&!is(title,'div.convergence-combat'))return;
    if(!archiveContext(root)||!newFormatAllowed(root)||!is(frame,'div')||frame.attributes.length||
       title.children.length||!visibleMarker(title,root)||unsafe([frame])||rawOpening.test(frame.textContent))return;
    const round=(stone?/^.+ contre la pierre carnivore - t([123])$/:
      /^(?:début du combat|combat contre le spectre) \(t([123])\)$/).exec(key(title.textContent));
    const separators=frame.querySelectorAll('div.combat-séparation'),divider=separators[0];
    if(!round||separators.length!==1||divider.parentElement!==frame||divider.children.length||
       !visibleMarker(divider,root)||!versus(divider.textContent))return;

    const hp=Array.from(frame.children).filter(n=>is(n,'strong.vitalité'));
    const enemy=hp[stone?2:1],name=enemy?.previousElementSibling;
    const remaining=/^([123]) tours?$/.exec(key(enemy?.textContent||''));
    if(!is(name,stone?'strong.bestiaire-nom':'strong.convergence')||name.classList.length!==1||
       key(name.textContent)!==(stone?'pierre carnivore':'soldat spectral')||
       !remaining||Number(remaining[1])+Number(round[1])!==4||
       enemy.children.length||enemy.attributes.length!==1||!range(divider,name).length)return;
    const rows=stone?stoneEncounter(root,hp,divider):spectralEncounter(root,hp,divider);
    if(!rows)return;
    try{
      const cards=rows.map(build);
      for(const row of rows)for(const item of row.unknown||[])decorate(item,'data-fdc-legacy-state','unknown');
      decorateTitle(title,cards);
      decorate(divider,'data-fdc-versus');
      return finishArchive(root,cards);
    }catch(error){restore(root);throw error}
  }

  // Les deux aventurières ne publient que leurs PV. « Avalée » reste
  // une annotation du juge, sans barrer la fiche ni calculer d'initiative.
  function stoneEncounter(root,heads,divider){
    const frame=divider.parentElement;
    if(heads.length!==3||frame.querySelector(reservedZones+',.vitesse,.dégâts,ul,ol')||
       frame.querySelectorAll(vital).length!==3)return;
    const rows=[];
    for(const [i,hp] of heads.entries()){
      const name=hp.previousElementSibling,sep=name?.nextSibling;
      if(!bareName(name)||name.children.length||!visibleMarker(name,root)||!visibleMarker(hp,root)||
         sep?.nodeType!==3||!/^\s*:\s*$/.test(sep.data)||sep.nextSibling!==hp||!line(name.previousSibling))return;
      if(i<2){
        if(!scopeRaces.has(name.className)||hp.children.length||!/^[1-9]\d{0,7}$/.test(hp.textContent.trim()))return;
        const note=hp.nextSibling,after=note?.nodeType===3&&note.data.trim()?[note]:[],last=note?.nodeType===3?note:hp;
        if(after.length&&!/^\s*(?:\(Avalée\))?\s*$/i.test(note.data))return;
        if(!line(last.nextSibling)||step(last)!==(i?divider:heads[1].previousElementSibling))return;
        rows.push({name,nodes:range(name,last),health:{val:hp,kind:'vitalité',after},fields:[],parents:[],none:true});
        continue;
      }
      const label=step(hp),skill=step(label);
      if(step(divider)!==name||!is(label,header)||trim(label.textContent)!=='capacités spéciales'||
         !visibleMarker(label,root)||label.children.length||!is(skill,'em')||!visibleMarker(skill,root)||
         skill.children.length||!skill.textContent.trim()||!line(skill.previousSibling))return;
      let loot=skill.nextElementSibling;
      while(line(loot))loot=loot.nextElementSibling;
      if(!is(loot,header)||trim(loot.textContent)!=='butin'||!visibleMarker(loot,root)||!line(loot.previousSibling))return;
      const parts=range(skill,loot.previousSibling.previousSibling);
      if(parts.length<3||parts.length>14||parts.slice(1).some(n=>n.nodeType!==3&&!neutralBreak(n))||
         !/^\s*:/.test(parts[1]?.textContent||'')||
         !/^le combat se termine si .+ ou si les trois tours sont terminés\.$/.test(key(parts.at(-1).textContent)))return;
      rows.push({name,nodes:range(name,parts.at(-1)),health:captureGauge(hp,'duree','Durée :'),fields:[],parents:[],
        label,rows:[{unknown:true,parts}]});
    }
    return rows;
  }

  // Chaque rubrique appartient à une seule carte. Les statistiques des
  // futures invocations restent dans le malus, sans fournir de combattant.
  function spectralPowers(box,root,soldier){
    if(!is(box,'div.sans_br')||box.attributes.length!==1||concealed(box,root,true)||
       box.querySelector(reservedZones+',.titre,[hidden],[style],.combat-séparation')||
       !Array.from(box.childNodes).every(n=>is(n,header)||is(n,'ul')||blank(n)||neutralBreak(n)))return;
    const groups=[],unknown=[];
    let label=box.firstChild;
    while(label&&groups.length<2){
      const list=step(label),malus=is(label,header)&&trim(label.textContent)==='malus';
      if(!is(label,header)||!visibleMarker(label,root)||label.children.length||
         (malus?soldier:groups.length||trim(label.textContent)!=='capacité spéciale')||
         !is(list,'ul')||list.attributes.length||!list.querySelector(':scope > li')||
         !Array.from(list.childNodes).every(n=>neutralBreak(n)||is(n,'li')))return;
      for(const item of list.children){
        if(line(item))continue;
        const skill=item.firstChild;
        if(!is(skill,'em')||skill.children.length||!skill.textContent.trim()||concealed(item,root,true)||
           !/^(?:\[[^\]]{1,70}\]\s*)?:\s*\S/.test(item.textContent.slice(skill.textContent.length).trim())||
           Array.from(item.querySelectorAll('*')).some(n=>concealed(n,root,true)||
             !(n===skill||is(n,'span.invocation')||is(n,'strong.vitalité,strong.vitesse,strong.dégâts'))||n.children.length))return;
        if(!is(item,liSelector)){
          if(!malus||item.attributes.length||!is(skill,'em.convergence'))return;
          unknown.push(item);
        }
        const values=Array.from(item.querySelectorAll('strong'));
        if(values.length&&(!malus||key(skill.textContent)!=='marque de la citrouille'||values.length!==3||
           !values.every((n,i)=>n.className===stats[i]&&/^\d+$/.test(n.textContent))))return;
        if(soldier&&(key(skill.textContent)!=='intangible'||!key(item.textContent).includes("le spectre s'efface avec le temps")))return;
      }
      groups.push({label,list});
      label=step(list);
    }
    if(label||!groups.length)return;
    const [main,terrain]=groups;
    return {...main,parents:[box],unknown,appendix:terrain?[terrain.label,terrain.list]:[]};
  }

  function spectralEncounter(root,heads,divider){
    const frame=divider.parentElement;
    if(heads.length<2||heads.length>6||frame.querySelector('blockquote,q,form,.quote,.signature')||
       frame.querySelectorAll(':scope > div.sans_br').length!==2)return;
    const rows=[];
    for(const [i,hp] of heads.entries()){
      const soldier=i===1,player=i===0;
      const label=hp.previousElementSibling,explicit=player&&is(label,header)&&trim(label.textContent)==='points de vie';
      const name=explicit?label.previousElementSibling?.previousElementSibling:label;
      const sep=name?.nextSibling;
      if(!bareName(name)||name.children.length||name.classList.length!==1||!line(name.previousSibling)||
         !visibleMarker(name,root)||sep?.nodeType!==3||!/^\s*:\s*$/.test(sep.data))return;
      if(explicit){
        if(!line(sep.nextSibling)||sep.nextSibling.nextSibling!==label||!visibleMarker(label,root)||
           label.children.length||step(label)!==hp)return;
      }else if(sep.nextSibling!==hp)return;
      if(player){
        if(!scopeRaces.has(name.className)||!range(name,divider).length)return;
      }else if(!range(divider,name).length||!soldier&&(!is(name,'strong.invocation')||
         !/^citrouille de la convergence [a-z]$/.test(key(name.textContent))))return;
      const fields=[];
      let val=hp,caption;
      for(const kind of ['vitalité','vitesse','dégâts']){
        if(kind!=='vitalité'){
          if(!is(caption,header)||caption.children.length||trim(caption.textContent)!==kind||
             !visibleMarker(caption,root)||caption.nextSibling?.nodeType!==3||
             !/^\s*:\s*$/.test(caption.nextSibling.data))return;
          val=caption.nextSibling.nextSibling;
        }
        if(!is(val,'strong')||val.className!==kind||!visibleMarker(val,root)||!val.textContent.trim()||
           val.textContent.length>650||Array.from(val.querySelectorAll('*')).some(n=>!is(n,'span,strike,br')||n.attributes.length))return;
        if(soldier){
          if(val.children.length||kind==='vitesse'&&val.textContent.trim()!=='-'||
             kind==='dégâts'&&val.textContent.trim()!=='25%')return;
        }else if(!/^[1-9]\d{0,7}$/.test(val.textContent.trim())){
          // Les égalités du message se contredisent. Afficher la correction
          // et le calcul sans déduire une nouvelle valeur ni un état.
          const formula=val.querySelector('strike')&&/=\s*\d+$/.test(val.lastChild?.textContent.trim());
          if(!explicit||!formula&&!(kind!=='vitalité'&&key(val.textContent)==="on s'en fout"))return;
        }
        const after=[];
        let cursor=val.nextSibling;
        while(cursor?.nodeType===3&&after.length<16){after.push(cursor);cursor=cursor.nextSibling}
        const note=after.map(n=>n.textContent).join('').trim();
        if(note&&!/^\(.{1,600}\)$/.test(note)||cursor&&!line(cursor))return;
        fields.push({kind,val,label:caption,after});
        caption=step(after.at(-1)||val);
      }
      if(soldier&&fields[0].after.some(n=>n.data.trim()))return;
      const health=soldier?captureGauge(hp,'duree','Durée :'):fields[0];
      const powers=i<2?spectralPowers(caption,root,soldier):{none:true,parents:[]};
      if(!powers)return;
      const last=i<2?caption:fields[2].after.at(-1)||val;
      if(player&&step(last)!==divider||i>=1&&i<heads.length-1&&step(last)!==heads[i+1].previousElementSibling)return;
      rows.push({name,nodes:range(name,last),health,fields:fields.slice(1),...powers});
    }
    return rows;
  }
