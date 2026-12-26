  // Les listes ouvertes de ces archives précises contiennent des fiches complètes.
  // Extraire seulement des nœuds publiés et conserver un retour strict à leur DOM d'origine.
  function repairScopedPartialLists(root){
    const clique=[167080,169316].some(id=>exactTurn(root,7349,id));
    const duel=[167005,167199].some(id=>exactTurn(root,7344,id));
    const alyena=[160279,161581,162909,163584].some(id=>exactTurn(root,6957,id));
    const guivres=[162468,162783].some(id=>exactTurn(root,7024,id));
    const crepuscule=[151658,153523,154468].some(id=>exactTurn(root,6454,id));
    if(!clique&&!duel&&!alyena&&!guivres&&!crepuscule)return;
    const safe='code,pre,blockquote,q,.quote,.quotecontent,.spoiler,.spoiler_content,.codebox,.signature,.signature_div,[hidden],[inert],[data-fdc-ignore]';
    const visible=n=>n?.nodeType===1&&!n.closest(safe)&&!concealed(n,root)&&newFormatAllowed(n);
    function actor(hp){
      const name=hp.previousElementSibling;if(!visible(hp)||!visible(name)||!bareName(name)||name.nextSibling?.nodeType!==3||!/^\s*:\s*$/.test(name.nextSibling.data)||name.nextSibling.nextSibling!==hp)return;
      let start=name,end=hp;
      const x=name.parentElement;if(is(x,strike)&&!x.attributes.length&&x.childNodes.length===3&&x.firstChild===name&&x.lastChild===hp&&
         is(x.parentElement,'span')&&!x.parentElement.attributes.length&&x.parentElement.childNodes.length===1){start=end=x.parentElement;}
      if(!/^[-−+]?\d|^k\.?\s*o\.?$/iu.test(hp.textContent.trim())&&!(crepuscule&&ko(hp.textContent)))return;
      let label=step(end),speed=step(label),damageLabel=step(speed),damage=step(damageLabel);
      if(!is(label,header)||trim(label.textContent)!=='vitesse'||stat(speed)!=='vitesse'||!is(damageLabel,header)||
         !labels['dégâts'].test(trim(damageLabel.textContent))||stat(damage)!=='dégâts')return;
      return {name:key(name.textContent),start,end:damage,head:name,hp};
    }
    const actors=Array.from(root.querySelectorAll(vital)).map(actor).filter(Boolean);
    const saved=new Map(),remember=n=>{if(n&&!saved.has(n))saved.set(n,Array.from(n.childNodes));};
    const commit=()=>saveRepair(root,()=>{for(const [n,kids] of Array.from(saved).reverse())n.replaceChildren(...kids);});
    if(clique||duel){
      const shelf=actors.find(a=>a.name==='shelzee'),target=actors.find(a=>a.name===(clique?'kli-cti':'constantïn'));
      if(!shelf||!target)return;
      const cap=step(shelf.end),list=step(cap),start=target.start;
      if(!is(cap,header)||trim(cap.textContent)!=='capacités spéciales'||!is(list,'ul')||list.attributes.length||start.parentElement!==list||!visible(list))return;
      const kids=Array.from(list.childNodes);const i=kids.indexOf(start);if(i<2)return;
      let j=i;
      while(j>0&&(line(kids[j-1])||blank(kids[j-1])||is(kids[j-1],'div.titre')&&versus(kids[j-1].textContent)&&simpleRule(kids[j-1])))j--;
      const prior=kids.slice(0,j),tail=kids.slice(j);
      if(!prior.filter(n=>is(n,liSelector)).length||prior.some(n=>!is(n,liSelector)&&!line(n)&&!blank(n))||
         !prior.some(n=>is(n,liSelector)&&n.querySelector('dl.codebox.spoiler'))||!tail.length||unsafe(tail)||
         !actors.filter(a=>list.contains(a.hp)).every(a=>a.name!=='shelzee'&&tail.some(n=>n===a.start||n.contains?.(a.start))))return;
      const expected=clique?['kli-cti','cop-01','ki-gar',"armement d'épaule de ki-gar"]:['constantïn'];
      if(actors.filter(a=>list.contains(a.hp)).map(a=>a.name).join('|')!==expected.join('|'))return;
      remember(list.parentElement);remember(list);commit();list.after(...tail);return;
    }
    const targets=crepuscule?['crépuscule','milena','tapis volant']:alyena?['alyena ombrenuit','milena','tapis volant']:['guivre','guivre','raziël'];
    const group=actors.filter(a=>targets.includes(a.name));
    if(group.map(a=>a.name).join('|')!==targets.join('|'))return;
    const shell=group[0].start.parentElement;if(!is(shell,'em,i')||shell.attributes.length||!group.every(a=>shell.contains(a.hp))||!visible(shell))return;
    const firstItem=group[1].start.parentElement,secondItem=group[2].start.parentElement;
    if(!is(firstItem,liSelector)||!is(secondItem,liSelector)||firstItem.parentElement!==shell||secondItem.parentElement!==shell||firstItem===secondItem)return;
    const labelOf=n=>key(n.firstElementChild?.textContent||'').replace(/\s*:\s*$/,'');
    if((alyena||crepuscule)&&(!/^spécialisation$/.test(labelOf(firstItem))||!/^dague /.test(labelOf(secondItem)))||
       guivres&&(labelOf(firstItem)!=='enfouissement'||labelOf(secondItem)!=='enfouissement'))return;
    let outer=shell;
    while(is(outer.parentElement,'em,i')&&!outer.parentElement.attributes.length&&Array.from(outer.parentElement.childNodes).every(n=>n===outer||blank(n)))outer=outer.parentElement;
    if(!is(outer.parentElement,'div')||!visible(outer)||unsafe([outer]))return;
    // Include the gap, never the description of the preceding ability.
    function extraction(item,start){
      const kids=Array.from(item.childNodes);let i=kids.indexOf(start);if(i<1)return;
      while(i>0&&(line(kids[i-1])||blank(kids[i-1])))i--;
      const tail=kids.slice(i),prior=kids.slice(0,i);
      if(!prior.some(n=>n.nodeType===3&&n.data.trim())||!tail.length||unsafe(tail)||prior.some(n=>n.nodeType===1&&n.querySelector(vital+','+fast+',.dégâts')))return;
      return tail;
    }
    const firstTail=extraction(firstItem,group[1].start);
    let start=group[2].start;
    if(guivres){const separators=Array.from(secondItem.children).filter(n=>is(n,'.bestiaire-séparation')&&!n.textContent.trim());if(separators.length!==1||!(separators[0].compareDocumentPosition(start)&4))return;start=separators[0];}
    const secondTail=extraction(secondItem,start);
    if(!firstTail||!secondTail||!firstTail.includes(group[1].start)||!secondTail.includes(group[2].start))return;
    remember(outer.parentElement);let n=outer;while(n!==shell){remember(n);n=n.firstElementChild;}remember(shell);remember(firstItem);remember(secondItem);commit();
    firstItem.after(...firstTail);secondItem.after(...secondTail);
    const content=Array.from(shell.childNodes);outer.replaceWith(...content);
  }
