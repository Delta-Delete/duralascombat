  function repairGroups(root,dividers){
    const doc=root.ownerDocument;
    const skip=n=>line(n)&&!n.attributes.length||n?.nodeType===3&&!n.data.trim();
    const separators=Array.from(root.querySelectorAll('div.combat-séparation,div.bestiaire-séparation')).filter(n=>active(n)&&!n.closest('li,ul,ol'));
    // detectEncounter a déjà vérifié des triplets des deux côtés de ce
    // séparateur. Ne pas modifier le DIV ni les vitesses manuelles.
    const centered=!separators.length&&dividers.length===1&&dividers[0];
    if(!separators.length&&(!centered||!/^---contre---$/i.test(centered.textContent.trim())||
       !newFormatAllowed(root)||!archiveContext(root)||publishedBefore2024(root)))return;
    // Deux vitesses et l'initiative avant la première fiche : le trait vide
    // est ornemental. La vraie séparation reste soumise au contrôle des camps.
    const [rule,between]=separators;
    if(between&&is(rule,legacyRule)&&is(between,legacyRule)&&rule.attributes.length===1&&
       !rule.childNodes.length&&rule.parentNode===between.parentNode){
      const name=step(rule),hp=step(name);
      const intro=step(rule,'previousSibling'),b=step(intro,'previousSibling'),a=step(b,'previousSibling');
      const title=step(a,'previousSibling');
      if([intro,a,b].every(n=>n?.nodeType===3&&n.data.length<=150)&&
         [a,b].every(n=>/^vitesse\s+.+?\s*:\s*\d/i.test(n.data.trim()))&&
         /\ben 1er\b/i.test(intro.data)&&is(title,'.titre')&&active(title)&&dashedEncounter(title)&&
         bareName(name)&&stat(hp)==='vitalité'&&parse(hp,root)&&range(hp,between).length){
        const anchor=doc.createComment('');
        saveRepair(root,()=>anchor.replaceWith(rule));
        rule.replaceWith(anchor);
      }
    }
    const clean=n=>is(n,strike)&&!n.attributes.length;
    const enclosed=n=>is(n,'span')&&!n.attributes.length&&n.childNodes.length===1&&clean(n.firstChild);
    const marked=n=>is(n,liSelector)&&n.childNodes.length===1&&clean(n.firstChild)&&
      n.textContent.trim()&&!n.querySelector('.bestiaire-champ,.vitalité,.vitesse,.dégâts,li');
    const gap=n=>clean(n)&&n.childNodes.length&&Array.from(n.childNodes).every(skip);
    const starts=n=>bareName(n)&&stat(step(n))==='vitalité';
    const reward=n=>n?.nodeType===3?/^\s*butins?\s*[?:]/iu.test(n.data):
      is(n,'u,span.bestiaire-champ,b,strong')&&!n.children.length&&lootHeading.test(n.textContent);
    for(const bar of root.querySelectorAll(strike)){
      if(!root.contains(bar)||!clean(bar)||!active(bar)||bar.parentElement.closest(strike+',ul,ol,li')||
         !bar.querySelector(vital)||!bar.querySelector(fast))continue;
      const frame=enclosed(bar.parentElement)?bar.parentElement:bar;
      // Les li chargés de la suite d'une fiche sont parfois des frères
      // de la barre. N'accepter que les li intégralement barrés.
      let end=frame;
      while(marked(end.nextSibling)||gap(end.nextSibling)&&marked(end.nextSibling.nextSibling))end=end.nextSibling;
      const source=range(frame,end),flat=[],saved=[];
      const second=end===frame&&!centered&&secondFallenActor(root,bar,separators);
      function collect(n){
        if(enclosed(n)&&n.firstChild.querySelector(vital)&&n.firstChild.querySelector(fast)){
          const children=Array.from(n.firstChild.childNodes);
          saved.push([n.firstChild,children]);flat.push(...children);
        }else if(n===second||gap(n)){
          const children=Array.from(n.childNodes);
          saved.push([n,children]);flat.push(...children);
        }else flat.push(n);
      }
      const raw=Array.from(bar.childNodes);
      raw.forEach(collect);source.slice(1).forEach(collect);
      const names=flat.filter(starts);
      // Sur les Rédempteurs, une seule fiche à zéro et son propre butin
      // sont rayés ensemble dans le camp suivant.
      if(centered){
        const hp=names.length===1&&step(names[0]);
        if(frame.parentElement!==centered.parentElement||!(centered.compareDocumentPosition(frame)&4)||
           end!==frame||saved.length||!hp||hp.children.length||hp.textContent.trim()!=='0'||!legacyTriplet(hp,true))continue;
      }
      if(!names.length||names.length===1&&end===frame&&!saved.length&&
         !flat.some(reward))continue;
      if(names.length>80||unsafe(source)||frame===root||
         source.some(n=>n.querySelector('[hidden],[inert],blockquote,q,.spoiler,.quote,.signature_div,pre,code,.titre,.titre2,.titrerace,.combat-séparation,.bestiaire-séparation')))return false;
      const rows=[],out=[],shells=[];
      for(const node of flat){
        if(starts(node))rows.push([]);
        if(rows.length)rows.at(-1).push(node);
        else if(skip(node))out.push(node);
        else return false;
      }
      // Sauvegarder les enveloppes d'origine avant de bouger le moindre
      // nœud. Même un échec au dernier combattant restitue le groupe entier.
      const anchor=doc.createComment('');
      frame.before(anchor);
      saveRepair(root,()=>{
        for(const n of out)n.remove();
        bar.replaceChildren(...raw);
        for(const [el,children] of saved)el.replaceChildren(...children);
        anchor.replaceWith(...source);
      });
      source.forEach(n=>n.remove());
      function wrap(nodes){
        const span=doc.createElement('span'),inner=doc.createElement(bar.localName);
        inner.append(...nodes);span.append(inner);out.push(span);
        return span;
      }
      for(const row of rows){
        const loot=row.findIndex(reward);
        if(loot>=0){
          let last=loot;
          while(last+1<row.length&&!line(row[last+1]))last++;
          if(!line(row[loot-1])||row.slice(loot+1,last+1).some(n=>n.nodeType!==3&&!is(n,'a,b,i,em,font,span,strong,u,img'))||
             !row.slice(last+1).every(skip))return false;
          shells.push(wrap(row.slice(0,loot-1)));
          out.push(row[loot-1]);wrap(row.slice(loot,last+1));out.push(...row.slice(last+1));
        }else shells.push(wrap(row));
      }
      anchor.after(...out);
      for(const shell of shells){
        const hp=shell.querySelector(vital),card=hp&&parse(hp,root);
        if(!card?.crossed||card.partial||card.nodes[0]!==shell||card.nodes.length!==1||
           shell.querySelectorAll(vital).length!==1)return false;
      }
    }
  }
