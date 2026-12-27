  function coloredBonuses({doc,safeSkill,title,capLabel,capPrefix,isCap,canList,oldAbilityTail,archiveHealth}){
    // Les effets du groupe peuvent suivre une première liste de capacités.
    // Garder leur propre intitulé, sans confondre deux combattants voisins.
    function listedEffects(seq,index,main){
      const labelRow=seq[index],row=seq[index+1],list=row?.nodes.length===1&&row.nodes[0];
      if(!labelRow||!/^effets?\s*:$/i.test(labelRow.text)||!labelRow.nodes.every(safeSkill)||
         !is(labelRow.nodes[0],'u')||!canList(list)||!list.children.length)return;
      const label=capLabel();
      if(!main){
        label.textContent=labelRow.text.replace(/\s*:$/,'');
        return {last:list,none:false,label,list};
      }
      const merged=archiveCopy(main),note=doc.createElement('li');
      note.dataset.fdcLegacyNote='1';
      note.append(...labelRow.nodes.map(archiveCopy));
      merged.append(note,...Array.from(list.childNodes).map(archiveCopy));
      return {last:list,none:false,label,list:merged};
    }
    // Une liste BBCode non interprétée peut finir sans balise de fermeture.
    // Ne jamais prendre de texte libre pour une puce, ni traverser un bloc.
    function literalBonus(seq,index){
      const rows=[];
      let last;
      for(let j=index;j<seq.length&&rows.length<=24;j++){
        const row=seq[j];
        if(row.nodes.length!==1||row.nodes[0].nodeType!==3||!safeSkill(row.nodes[0]))return;
        if(/^\[\/list\]$/i.test(row.text)){last=row.nodes[0];break}
        if(!/^\[\*\]/.test(row.text))return;
        const text=row.text.slice(3).trim();
        const entry=legacyTextEntry(text);
        if(!entry||entry.empty)return;
        rows.push({...entry,text});last=row.nodes[0];
      }
      if(!rows.length||rows.length>24)return;
      return {last,none:false,label:capLabel(),rows};
    }
    function extraBonus(seq,index){
      const first=seq[index],next=seq[index+1];
      if(!first?.text)return;
      const box=first.nodes.length===1&&first.nodes[0];
      if(isCap(first)&&!first.text.replace(capPrefix,'').trim()&&first.nodes.every(safeSkill)&&
         next?.nodes.length===1&&next.nodes[0].nodeType===3&&safeSkill(next.nodes[0])&&/^\[list\]$/i.test(next.text))
        return literalBonus(seq,index+2);
      const main=canList(box)?box:null;
      const following=main?index+1:index;
      const effects=listedEffects(seq,main&&next&&!next.nodes.length?following+1:following,main);
      if(effects)return effects;
      // Le bloc des decks est opaque. Garder les nœuds de Forumactif et
      // rattacher uniquement les effets placés juste après, s'ils existent.
      if(is(box,'dl.codebox.spoiler')&&!displayHidden(box)&&!unsafe([box])&&box.children.length===2&&
         is(box.firstElementChild,'dt')&&!displayHidden(box.firstElementChild)&&readableChildren(box.firstElementChild)&&
         /^decks?\s*:?$/i.test(box.firstElementChild.textContent.trim())&&is(box.lastElementChild,'dd')&&
         box.lastElementChild.querySelector(':scope > .spoiler_content')){
        const kept={opaque:[box],interstitial:[box]};
        if(!next?.text)return {...kept,last:box,none:true};
        if(isCap(next)){
          const tail=oldAbilityTail(seq,index+1,box);
          if(!tail.partial&&tail.last!==box)return {...tail,...kept};
        }
        const attached=listedEffects(seq,index+1);
        if(attached)return {...kept,...attached};
        return;
      }
      // Dans certaines anciennes listes, le navigateur laisse un li barré et
      // un li intact dans le même span. Ne pas barrer les puces suivantes.
      if(isCap(first)&&!first.text.replace(capPrefix,'').trim()&&first.nodes.every(safeSkill)&&next?.nodes.length===1){
        const list=next.nodes[0];
        if(is(list,'ul,ol')&&!list.attributes.length&&list.querySelector(':scope > span > :is(strike,s,del) > li')){
          const ul=doc.createElement(list.localName);
          const valid=n=>legacyPlainItem(n)&&Array.from(n.childNodes).every(safeSkill);
          function addItem(n,bar){
            const li=archiveCopy(n);
            if(bar){
              const wrap=doc.createElement(bar.localName);
              wrap.append(...Array.from(li.childNodes));li.append(wrap);
            }
            if(bar&&usedBrace(n,true))li.className='capacité_spéciale utilisée';
            else if(bar)li.dataset.fdcLegacyState='unknown';
            ul.append(li);
          }
          for(const n of list.childNodes){
            if(blank(n)||line(n)){ul.append(archiveCopy(n));continue}
            if(valid(n)){addItem(n);continue}
            if(!is(n,'span')||n.attributes.length||!is(n.firstChild,strike)||n.firstChild.attributes.length||
               n.firstChild.childNodes.length!==1||!valid(n.firstChild.firstChild))return;
            addItem(n.firstChild.firstChild,n.firstChild);
            for(const other of Array.from(n.childNodes).slice(1)){
              if(!valid(other))return;
              addItem(other);
            }
          }
          return {last:list,none:false,label:capLabel(),list:ul};
        }
      }
      // Hors d'une liste, exiger un marqueur de règle et une fin de bloc
      // identifiable. Ne pas avaler de dialogue ou de commentaire adjacent.
      if(!first.nodes.every(safeSkill)||first.text.length>1000)return;
      // Une condition de ralliement publiée en texte brut suit un triplet
      // en couleurs. Le butin marque la fin du bloc et reste à sa place.
      if(index>=3&&first.nodes.length===1&&first.nodes[0].nodeType===3&&newFormatAllowed(first.block)&&
         /^dé de ralliement\s*:\s*\d{1,2}(?:\s*\(\+\d{1,2}\s+[^():\[\]{}<>]{1,100}\))?\.?$/i.test(first.text)&&
         next?.nodes.length===1&&next.nodes[0].nodeType===3&&safeSkill(next.nodes[0])&&/^butin\s*:\s*\S/i.test(next.text)&&
         seq.slice(index-3,index).every(row=>row.nodes.length===2&&row.nodes[0].nodeType===3&&is(row.nodes[1],'font[color]')&&
           row.nodes[1].attributes.length===1&&!row.nodes[1].children.length&&row.nodes.every(safeSkill))&&
         /^vitesse\s*:\s*\d+$/i.test(seq[index-2].text)&&/^dégâts\s*:\s*\d+$/i.test(seq[index-1].text)&&
         !seq.slice(index+2).some(row=>row.text)){
        return {last:first.nodes[0],none:false,label:capLabel(),rows:[{unknown:true,parts:first.nodes.map(archiveCopy)}]};
      }
      const own=first.text,rows=[];
      const add=row=>{
        const flags=spentActivation(row.nodes)?{used:true}:oldBonusEntry(row.text)||legacyStateFlags(row.text);
        rows.push({...flags,parts:row.nodes.map(archiveCopy)});
      };
      if(/^spécialisation\s*:\s*[^:]{1,65}\s*:\s*\S/i.test(own)&&
         /^capacités? spéciales?\s*:\s*utilise le dé [\p{L}’' -]{1,55}\.?$/iu.test(next?.text)&&next.nodes.every(safeSkill)){
        add(first);add(next);
      }else if(/^capacités?\s*:\s*(?:utilise le [nd]é [\p{L}’' -]{1,60}|peut bloquer un pouvoir ennemi)\.?$/iu.test(own)){
        add(first);
        if(/^[\p{L}’' -]{2,70}\s*\([+−-]\d{1,6}\s*(?:pv|% de vitesse)\s*\/\s*tour\)$/iu.test(next?.text)&&
           next.nodes.every(safeSkill))add(next);
      }else if(/^[\p{L}’' -]{2,70}\s*:\s*[+−-]\s*\d{1,3}%\s+aux? (?:cc|dégâts des? coups? critiques?)\.?$/iu.test(own)){
        add(first);
      }else return;
      const limit=seq[index+rows.length];
      if(limit?.text&&!title(limit)&&!archiveHealth(limit)&&!/^[-–—]*\s*(?:vs\.?|versus|contre)\s*[-–—]*$/i.test(limit.text))return;
      return {last:seq[index+rows.length-1].nodes.at(-1),rows,none:false,label:capLabel()};
    }
    return extraBonus;
  }
