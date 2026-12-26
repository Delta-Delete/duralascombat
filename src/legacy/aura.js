  // Le lanceur sur le forum est plus strict que le banc d'essai hors ligne.
  // L'ancienne liste d'aura pouvait rester ouverte jusqu'au récit du combattant.
  // Détacher le texte final, jamais un li ou le contenu d'un spoiler, sans réécrire les nœuds.
  function repairAuraTail(root){
    if(!/exlatée/i.test(root.textContent)||!archiveProof(root)||root.querySelector('.ny-carte-tcg,.ny-carte-front,.ny-carte-back,.FdCBase,.FdCVahresh,.CV56,.dr56,.bestiaire-fiche,.blur'))return;
    for(const auraLabel of root.querySelectorAll(header)){
      if(trim(auraLabel.textContent)!=='aura exlatée'||!newFormatAllowed(auraLabel)||!active(auraLabel)||concealed(auraLabel,root))continue;
      const val=step(auraLabel),sl=step(val),speed=step(sl),dl=step(speed),damage=step(dl),cl=step(damage),list=step(cl);
      if(stat(val)!=='aura'||!is(sl,header)||trim(sl.textContent)!=='vitesse'||stat(speed)!=='vitesse'||
         !is(dl,header)||trim(dl.textContent)!=='dégâts'||stat(damage)!=='dégâts'||!is(cl,header)||
         !/^capacités?(?: spéciales?)?$/.test(trim(cl.textContent))||!is(list,'ul,ol')||list.attributes.length||
         list.parentElement!==auraLabel.parentElement||concealed(list,root))continue;
      const kids=Array.from(list.childNodes),items=kids.filter(n=>is(n,liSelector)),last=items.at(-1),i=kids.indexOf(last);
      if(!last||items.length<2||kids.slice(0,i+1).some(n=>!is(n,liSelector)&&!line(n)&&!blank(n)))continue;
      const tail=kids.slice(i+1);
      if(!tail.some(n=>n.textContent.trim())||!tail.every(n=>n.nodeType===3||n.nodeType===8||line(n)||
         is(n,'font,em,i,b,strong,span,u,s,strike,del')&&!n.querySelector('[class],br,div,ul,li,blockquote,code,pre,dl,img,a')&&
         !n.matches('[class]')&&[...n.attributes].every(a=>a.name==='color'||a.name==='style')))continue;
      if(unsafe(tail)||tail.some(n=>n.nodeType===1&&n.closest('[hidden],[inert],.spoiler,.codebox,[data-fdc-ignore]')))continue;
      const parent=list.parentElement,original=Array.from(parent.childNodes);
      saveRepair(root,()=>{list.replaceChildren(...kids);parent.replaceChildren(...original)});
      list.after(...tail);
    }
  }
