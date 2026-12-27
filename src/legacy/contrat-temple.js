  const specializations=new WeakMap();
  // Ces tours ont des puces mêlant l'italique, les étoiles et les rayures.
  // Le porteur et les bornes restent ceux de son triplet vérifié par parse.
  function partySection(root){
    const temple=archiveHas(root,'specialisationsKashay');
    if(!temple&&!archiveHas(root,'contratKelpis'))return;
    if(!archiveContext(root,true)||!newFormatAllowed(root))return;
    const titles=root.querySelectorAll('div.titre,div.titrerace'),t=titles[0];
    if(titles.length!==1||!visibleMarker(t,root)||t.children.length||
       t.parentElement!==root&&t.parentElement.parentElement!==root)return;
    const title=key(t.textContent);
    if(temple)return specializations.has(root)&&title.startsWith('[temple kashay]')?'temple':undefined;
    if(/^\[contrat s\] cthonyak chathoth, .* - sobek e\. grey, saigo - tour 1$/.test(title))return 'contrat';
    if(/^début du combat dame ara, cthonyak chathoth, .* - famille kelpi - t1$/.test(title))return 'kelpis';
  }
  function prepareContract(root){
    if(partySection(root)!=='contrat')return;
    const block=root.querySelector('div.titre')?.parentElement;
    if(!block)return;
    const heads=Array.from(block.children).filter(n=>is(n,vital));
    const named=(hp,name)=>is(hp,vital)&&bareName(hp.previousElementSibling)&&
      key(hp.previousElementSibling.textContent)===name&&visibleMarker(hp,root)&&visibleMarker(hp.previousElementSibling,root);
    const [owner,a,b]=heads;
    const summons=[a,b];
    if(named(owner,'cthonyak chathoth')&&legacyTriplet(owner)&&
       named(a,'mort-vivant débile')&&named(b,'zombie abruti')&&summons.every(hp=>{
         const name=hp.previousElementSibling,tag=name.nextSibling;
         return name.className==='perrack'&&name.attributes.length===1&&!name.children.length&&
           tag?.nodeType===3&&tag.nextSibling===hp&&/^\s*\{Invocation de Cthonyak\}\s*:\s*$/.test(tag.data)&&
           line(name.previousSibling)&&!hp.children.length&&/^\d+$/.test(hp.textContent.trim());
       })){
      specializations.set(root,new Set(summons));
      saveRepair(root,()=>specializations.delete(root));
    }
    // Le nombre coloré reste dans le strong et les mêmes nœuds sont restaurés.
    const hp=heads.at(-1),label=step(hp),val=step(label),font=val?.firstChild;
    if(named(hp,'sobek e. grey')&&is(label,header)&&trim(label.textContent)==='aura exaltée'&&
       label.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(label.nextSibling.data)&&label.nextSibling.nextSibling===val&&
       is(val,'strong')&&!val.attributes.length&&val.childNodes.length===1&&is(font,'font[color="dodgerblue"]')&&
       font.attributes.length===1&&!font.children.length&&/^\d+$/.test(font.textContent.trim())&&
       visibleMarker(label,root)&&visibleMarker(val,root)&&line(val.nextSibling)&&trim(step(val)?.textContent)==='vitesse'){
      saveRepair(root,()=>val.removeAttribute('class'));
      val.className='aura';
    }
  }
  function partyPowers(root,head,label,fields){
    const section=partySection(root);
    if(!section)return;
    const name=key(head.name.textContent),damage=fields.at(-1);
    // La double note du disciple est imprimée après ses dégâts, avant les pouvoirs.
    const note=label?.nodeType===3&&name==='disciple du maître'&&section==='temple'&&
      damage.kind==='dégâts'&&damage.val.nextSibling===label&&!rawProtected?.has(label)&&
      /^\s*\(\d+-\d+%\) \(Gagne 1 point de dégât tous les 10 points de vie perdus\)\s*$/.test(label.data)&&line(label.nextSibling)&&label;
    if(note)label=step(note);
    if(!is(label,header)||!visibleMarker(label,root)||label.children.length||label.attributes.length!==1)return;
    if(label.parentElement!==root.querySelector('div.titre,div.titrerace').parentElement||
       trim(label.textContent)!==(section==='temple'?'capacités spéciales':'bonus'))return;
    const sets={
      contrat:{
        'cthonyak chathoth':"animiste|robe de l'archi-mage|dé du destin|férocité [vautour]",
        'mort-vivant débile':'ralliement','zombie abruti':'ralliement',
        'sobek e. grey':'machiavel [panoplie]|rapidité|exorcisme|foudre|livre de guthemberg',
        'saigo':"menpō|pugiliste|robe de l'archi-mage|un pour tous|rapidité|un pour tous|rapidité|dissuasion"
      },
      kelpis:{
        'dame ara':'protectrice|armes asiatiques|rhi kantoné|mirage',
        'elijah arturson':'corrompu|mirage|hydro cyno',
        'cthonyak chathoth':"animiste|robe l'archi-mage|dé du destin|férocité|fracture",
        'maman kelpi pas contente':'renfort hippique|rapidité'
      },
      temple:{
        'disciple du maître':'pugiliste|rapidité',
        'kaïna garnet':"nunchaku|kimono|boussole d'exploration",
        'cthonyak chathoth':"animiste|robe de l'archi-mage|dé du destin"
      }
    };
    if(!Object.hasOwn(sets[section],name))return;
    const expected=sets[section][name].split('|'),rows=[];
    let last=label;
    for(const title of expected){
      const start=step(last),parts=[];
      for(let n=start;n&&!line(n)&&parts.length<10;n=n.nextSibling)parts.push(n);
      last=parts.at(-1);
      if(!last||last.nextSibling&&!line(last.nextSibling))return;
      // Un seul titre par ligne. Le détail de Pugiliste reste une boîte opaque.
      const inline=[];
      for(const part of parts){
        if(part.nodeType===3){if(rawProtected?.has(part))return;continue}
        if(part.nodeType!==1)return;
        for(const el of [part,...part.querySelectorAll('*')]){
          const deck=el.closest('dl.codebox.spoiler');
          if(deck){
            if(title!=='pugiliste'||!is(deck.parentElement,'strike')||unsafe([deck]))return;
            continue;
          }
          if(line(el)&&!el.attributes.length&&title==='pugiliste'&&is(el.nextSibling,'dl.codebox.spoiler'))continue;
          if(is(el,'i,em'))inline.push(el);
          if(is(el,header)&&title==='fracture'&&trim(el.textContent)==='malus'&&el===parts[0]&&visibleMarker(el,root))continue;
          if(!is(el,'i,em,span,strike,strong')||el.attributes.length||is(el,'strong')&&!/^\d+$/.test(el.textContent))return;
        }
      }
      if(inline.length!==1||inline[0].children.length||trim(inline[0].textContent)!==title)return;
      // Ne pas faire entrer le texte replié d'une posture dans l'état de sa ligne.
      const content=n=>n.nodeType===3?n.data:is(n,'dl.codebox.spoiler')?'':Array.from(n.childNodes,content).join('');
      const text=parts.map(content).join('').trim();
      if(text.length<=inline[0].textContent.trim().length+2)return;
      const flags=legacyStateFlags(text);
      if(title==='ralliement'){
        flags.imblocable=true;flags.unknown=false;
        if(inline[0].closest('strike'))flags.used=true;
      }
      if(section==='temple'&&title==='pugiliste'){
        const deck=step(last);
        if(!is(deck,'dl.codebox.spoiler')||unsafe([deck])||!is(deck.firstElementChild,'dt.spoiler_title')||
           trim(deck.firstElementChild.textContent)!=='postures'||!deck.querySelector(':scope > dd > .spoiler_content'))return;
        parts.push(deck);last=deck;
      }
      rows.push({...flags,parts});
      if(section==='temple'&&title==='dé du destin'&&is(step(last),'span')&&!is(step(last),header))
        expected.push('férocité');
    }
    const after=step(last);
    if(section==='contrat'&&name==='sobek e. grey'&&is(after,'dl.codebox.spoiler')&&
       !step(after)&&is(after.firstElementChild,'dt.spoiler_title')&&trim(after.firstElementChild.textContent)==='spoiler'&&
       after.querySelector(':scope > dd > .spoiler_content')&&!unsafe([after]))
      return {label,rows,last:after,trailingSpoilers:[after]};
    if(after&&!(is(after,'div.bestiaire-séparation,div.combat-séparation')&&simpleRule(after))&&!(bareName(after)&&is(after.nextElementSibling,vital))&&
       !(is(after,header)&&/^(butin|malus|bonus)$/.test(trim(after.textContent))))return;
    if(section==='temple'&&name==='cthonyak chathoth'&&is(after,header)){
      const appendix=[after];
      let val=after.nextSibling;
      while(val?.nodeType===3&&appendix.length<5&&!rawProtected?.has(val)){appendix.push(val);val=val.nextSibling}
      if(!visibleMarker(after,root)||after.children.length||after.attributes.length!==1||!line(val)||
         !/^malus : \+25% de dégâts subis ce tour-ci\.$|^bonus : -25% de dégâts subis pendant deux tours\.$/.test(key(appendix.map(n=>n.textContent).join(''))))return;
      return {label,rows,last:appendix.at(-1),appendix};
    }
    if(note)damage.after.push(note);
    return {label,rows,last};
  }
  // Ces doubles ont des PV seuls. Ne créer aucune statistique supplémentaire.
  function partyMirage(card){
    const name=step(card),gap=name?.nextSibling,hp=gap?.nextSibling;
    if(!is(name,'strong.invocation')||name.children.length||!line(name.previousSibling)||
       gap?.nodeType!==3||!/^\s*:\s*$/.test(gap.data)||!is(hp,vital)||hp.children.length||
       hp.attributes.length!==1||!/^\d+$/.test(hp.textContent.trim())||!line(hp.nextSibling))return;
    const root=card.closest('.postbody'),section=partySection(root),owner=card.dataset.personnage;
    if(!section||!visibleMarker(name,root)||!visibleMarker(hp,root)||card.dataset.partial)return;
    const target=key(name.textContent),next=step(hp);
    if(section==='temple'){
      const role=trim(card.querySelector('.fdc-role')?.textContent);
      if(!is(next,'div.bestiaire-séparation')||name.attributes.length!==1||
         !(owner==='elijah arturson'&&role==='[spéciale]'&&target==="mirage d'elijah"||owner==='dame ara'&&role==='[aventurière]'&&target==="mirage d'ara"))return;
    }else{
      if(section!=='kelpis'||target!=='mirage'||!originals.has(next)||!next.hasAttribute('data-fdc')||
         Array.from(name.attributes).some(a=>a.name!=='class'&&!(a.name==='"'&&!a.value)))return;
      const effects=Array.from(card.querySelectorAll(':scope > ul > li > span > strike > i')).filter(n=>trim(n.textContent)==='mirage');
      if(effects.length!==1)return;
      const proof=key(effects[0].parentElement.textContent);
      if(!(owner==='dame ara'&&/^mirage : subit les dégâts à la place d'ara\.$/.test(proof)||
           owner==='elijah arturson'&&/^mirage : crée une image rémanente du personnage qui possède 50% de la vitalité \(maximum 1000\) de son porteur\./.test(proof)))return;
    }
    build({auxiliary:true,noPortrait:true,healthOnly:true,name,health:{kind:'vitalité',val:hp,after:[]},
      nodes:[name,gap,hp],fields:[],parents:[],none:true});
    return true;
  }
