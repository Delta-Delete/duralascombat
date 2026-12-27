  // Les couleurs des deux triplets portent sur les libellés, tandis que
  // les nombres sont de simples nœuds texte. Garder les résumés à leur place.
  function captureWithColorLabels(root){
    if(!exactTurn(root,'captureLibelles')||!newFormatAllowed(root))return 0;
    const block=root.firstElementChild,title=block?.firstChild;
    if(!is(block,'div')||block.attributes.length||!is(title,'div[align="center"]')||title.children.length||
       block.querySelector(reservedZones)||unsafe([block])||!visibleMarker(title,root))return 0;
    const values=Array.from(block.querySelectorAll('font')),names=[];
    if(values.length!==6)return 0;
    for(const [i,n] of values.entries()){
      const type=i%3,lead=n.previousSibling,value=n.nextSibling;
      if(n.parentElement!==block||n.children.length||n.attributes.length!==1||!visibleMarker(n,root)||
         n.getAttribute('color')!==['green','orange','red'][type]||
         trim(n.textContent)!==['vitalité','vitesse','dégâts'][type]||
         lead?.nodeType!==3||!line(lead.previousSibling)||!/:\s*$/.test(lead.data)||
         value?.nodeType!==3||!/^\s*\d{1,8}\s*$/.test(value.data)||!line(value.nextSibling)||
         type&&(trim(lead.data)!==trim(n.textContent)||lead.previousSibling!==values[i-1].nextSibling.nextSibling))return 0;
      if(!type)names.push(trim(lead.data));
    }
    if(!names[0]||!names[1]||names[0]===names[1]||
       key(title.textContent)!=='[capture] début du combat '+names.join(' - ')||
       !range(values[2],values[3]).some(n=>n.nodeType===3&&/^-+versus-+$/i.test(n.data.trim())))return 0;
    rememberChildren(root,block);
    for(const n of values){
      const value=n.nextSibling,copy=n.cloneNode(false);
      copy.textContent=value.data.trim();n.replaceWith(copy);value.remove();
    }
    try{
      const count=readColoredArchives(root);
      if(count===2)return count;
      restore(root);return 0;
    }catch(error){restore(root);throw error}
  }
