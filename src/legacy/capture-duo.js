  // Deux présentations sans séparateur de combat. Les rubriques et les
  // statistiques doivent toutes appartenir au même corps de message.
  function readCapturePair(root){
    const pet=exactTurn(root,'captureFamilier');
    if(!pet&&!exactTurn(root,'captureCompagnon')||!newFormatAllowed(root))return 0;
    const doc=root.ownerDocument,title=root.querySelector('div.titre'),frame=title?.parentElement;
    if(!title||frame.firstElementChild!==title||!visibleMarker(title,root)||title.children.length||
       unsafe([frame])||rawOpening.test(frame.textContent)||frame.querySelectorAll(vital).length!==(pet?2:4)||
       frame.querySelectorAll(fast).length!==(pet?4:2))return 0;
    const shown=n=>visibleMarker(n,root)&&!n.children.length&&n.attributes.length<=1;
    const value=(n,kind)=>stat(n)===kind&&shown(n)&&/^\d{1,8}$/.test(n.textContent.trim());
    const instead=n=>{
      const label=doc.createElement('span');label.className='bestiaire-champ';label.textContent=n.textContent;
      return label;
    };
    function row(hp,second){
      const name=hp.previousElementSibling;
      if(hp.parentElement!==frame||!value(hp,'vitalité')||!bareName(name)||!visibleMarker(name,root)||
         !line(name.previousSibling)||step(name)!==hp||!/^\s*:\s*$/.test(hp.previousSibling.textContent)||
         name.children.length&&!(pet&&!second&&name.childNodes.length===1&&is(name.firstChild,'a.postlink')&&!name.firstChild.children.length))return;
      const health=readField(hp,null,'vitalité'),fields=[];
      let end=health.end;
      for(const kind of ['vitesse','dégâts']){
        const label=step(end),n=step(label);
        if(!line(end.nextSibling)||!is(label,pet?header:'u')||!shown(label)||trim(label.textContent)!==kind||
           !value(n,!pet&&kind==='dégâts'?'vitalité':kind)||!/^\s*:\s*$/.test(n.previousSibling.textContent))return;
        const field=readField(n,pet?label:instead(label),kind);
        end=field.end;fields.push(field);
      }
      const result={name,health,fields,parents:[],noPortrait:second};
      if(pet){
        const total=step(name,'previousSibling'),prefix=total?.previousSibling;
        if(!value(total,'vitesse')||total.textContent!==fields[0].val.textContent||prefix?.nodeType!==3||
           !["vitesse d'",'vitesse de ','vitesse de la '].some(start=>trim(prefix.data)===start+key(name.textContent)))return;
        result.prefix=prefix;
        if(!second)result.none=true;
        else{
          const star=step(end),effect=star?.nextSibling,text=effect?.nextSibling;
          if(star?.nodeType!==3||star.data.trim()!=='*'||!line(star.previousSibling)||
             !is(effect,'em')||!shown(effect)||!effect.textContent.trim()||text?.nodeType!==3||!/^\s*:\s*\S/.test(text.data))return;
          // L’étoile appartient au contenu, aucune rubrique n’est publiée.
          result.label=doc.createTextNode('');
          result.rows=[{unknown:true,parts:[star,effect,text]}];
          end=text;
        }
      }else{
        const cap=step(end);
        if(!line(end.nextSibling)||!is(cap,'u')||!shown(cap)||trim(cap.textContent)!=='capacités spéciales')return;
        result.label=instead(cap);result.rows=[];
        end=cap;
        while(is(step(end),'i')){
          const effect=step(end),text=effect.nextSibling;
          if(!shown(effect)||!effect.textContent.trim()||text?.nodeType!==3||
             !/^\s*(?:\[[^\]]{1,80}\]\s*)?:\s*\S/.test(text.data)||end!==cap&&!line(end.nextSibling))return;
          result.rows.push({unknown:true,parts:[effect,text]});
          end=text;
        }
        if(!result.rows.length||result.rows.length>12)return;
      }
      result.nodes=range(name,end);
      if(!result.nodes.length||unsafe(result.nodes)||second&&step(end))return;
      return result;
    }
    const hp=Array.from(frame.querySelectorAll(vital)),a=row(hp[0],false),b=row(hp[pet?1:2],true);
    if(!a||!b)return 0;
    const left=key(a.name.textContent),right=key(b.name.textContent),separator=step(a.nodes.at(-1)),heading=key(title.textContent);
    if(left===right||!range(a.name,b.name).length)return 0;
    if(pet){
      if(heading!=='[capture de familier] '+left+' contre '+right||separator!==b.prefix)return 0;
    }else{
      if(!heading.startsWith('[capture] '+left+' - ')||!heading.endsWith(right.replace(/\s*\([^()]+\)$/,''))||
         !is(separator,'div[align="center"]')||!shown(separator)||!/^[-–—]{3,}$/.test(separator.textContent.trim())||
         step(separator)!==b.name)return 0;
    }
    try{
      if(!pet)for(const card of [a,b]){
        // Ici le juge a donné la classe des PV au nombre suivant « Dégâts ».
        const n=card.fields[1].val,css=n.className;
        saveRepair(root,()=>{n.className=css});
        n.className='dégâts';
      }
      const cards=[a,b].map(build);
      recognizeZeroKO(cards,false);
      return finishArchive(root,cards);
    }catch(error){restore(root);throw error}
  }
