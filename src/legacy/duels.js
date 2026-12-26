  // Anciens duels : libellés en gras, invocations en gris et listes sans <li>.
  // Chaque correction reste locale à une fiche complète sous un titre de combat.
  function repairDuels(root){
    const doc=root.ownerDocument;
    function replace(node,tag,css,text){
      const el=doc.createElement(tag);
      el.className=css;
      el.textContent=text;
      node.replaceWith(el);
      saveRepair(root,()=>el.replaceWith(node));
      return el;
    }
    function lines(label,tag){
      const rows=[];
      let head=step(label);
      while(is(head,tag)){
        const desc=head.nextSibling;
        if(head.attributes.length||head.children.length||!description(desc)||rows.length>=60||
           (desc.nextSibling&&!line(desc.nextSibling)))return;
        const text=head.textContent.trim();
        if(!text||text.length>180||(tag==='em'&&!/^\*\s*\S/.test(text)))return;
        rows.push({head,desc,text:text.replace(/^\*\s*/,'')});
        head=step(desc);
      }
      if(head&&!(bareName(head)&&stat(step(head))==='vitalité')&&
         !is(head,'div.combat-séparation,div.bestiaire-séparation,div.titre'))return;
      return rows.length?rows:null;
    }
    function list(rows){
      for(const {head,desc,text} of rows){
        const li=doc.createElement('li'),em=doc.createElement('em');
        li.className='capacité_spéciale';
        em.textContent=text;
        head.replaceWith(li);
        saveRepair(root,()=>li.replaceWith(head,desc));
        li.append(em,desc);
      }
    }
    const clean=n=>n.nodeType!==1||(active(n)&&!n.children.length&&
      !Array.from(n.attributes).some(a=>/^on/i.test(a.name)));
    const field=(n,text)=>is(n,'strong.fiche-champ,strong.personnage')&&
      n.attributes.length===1&&clean(n)&&trim(n.textContent)===text;
    for(const title of root.querySelectorAll('.titre')){
      if(!active(title)||title.closest('li,ul,ol')||!combatTitle.test(title.textContent)||
         /\bbestiaire\b/i.test(title.textContent))continue;
      const heads=[];
      for(let n=title.nextElementSibling;n&&!is(n,'.titre');n=n.nextElementSibling)
        if(is(n,vital)&&active(n))heads.push(n);
      if(heads.length<2||!heads.some(n=>bareName(n.previousElementSibling)&&
         active(n.previousElementSibling)&&step(n.previousElementSibling)===n&&is(step(n),header)))continue;
      for(const hp of heads){
        const name=hp.previousElementSibling,sl=step(hp),speed=step(sl),dl=step(speed),damage=step(dl);
        if(!name||!clean(name)||!name.textContent.trim()||name.textContent.length>100||
           name.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(name.nextSibling.data)||name.nextSibling.nextSibling!==hp||
           stat(speed)!=='vitesse'||stat(damage)!=='dégâts'||!range(hp,sl).some(line)||
           !range(speed,dl).some(line)||!range(name,damage).every(clean))continue;
        const cap=step(damage);
        const grey=!name.attributes.length||(name.attributes.length===1&&/^gr[ae]y$/i.test(name.getAttribute('color')));
        const plain=grey&&is(name,'font')&&sl.nodeType===3&&dl.nodeType===3&&
          /^\s*vitesse\s*:\s*$/i.test(sl.data)&&/^\s*dégâts\s*:\s*$/i.test(dl.data);
        // Le simulateur retire « color » et neutralise fiche-champ en personnage.
        const bold=grey&&is(name,'strong')&&is(sl,'strong.bestiaire-champ')&&trim(sl.textContent)==='vitesse'&&
          field(dl,'dégâts')&&field(cap,'capacités spéciales');
        if(plain||bold){
          const rows=bold&&lines(cap,'i');
          if(bold&&!rows)continue;
          const actor=replace(name,'strong','personnage','');
          actor.append(name);
          replace(sl,'span','bestiaire-champ','Vitesse');
          replace(dl,'span','bestiaire-champ','Dégâts');
          if(rows){
            replace(cap,'span','bestiaire-champ','Capacités spéciales');
            list(rows);
          }
        }else{
          if(!bareName(name)||!is(sl,header)||!is(dl,header)||!is(cap,'span.bestiaire-champ,u')||
             !clean(cap)||trim(cap.textContent)!=='capacités spéciales')continue;
          if(is(cap,'u')&&!cap.attributes.length&&is(step(cap),liSelector))
            replace(cap,'span','bestiaire-champ','Capacités spéciales');
          else{
            const rows=is(cap,header)&&lines(cap,'em');
            if(!rows)continue;
            list(rows);
          }
        }
        if(!parse(hp,root))return false;
      }
    }
    return true;
  }
