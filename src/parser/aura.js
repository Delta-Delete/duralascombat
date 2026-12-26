  // Le juge peut barrer la valeur ou la ligne entière. Forumactif ajoute
  // parfois un span autour de la barre. Ne jamais en sortir un autre effet.
  function crossedAura(label,root,fiche){
    const valueOnly=is(label,header);
    if(valueOnly&&(fiche||trim(label.textContent)!=='aura'))return;
    const end=valueOnly?step(label):label;
    const wrapper=is(end,'span')&&!end.attributes.length&&end.childNodes.length===1?end:null;
    const crossed=wrapper?wrapper.firstChild:end;
    if(!is(crossed,strike)||crossed.attributes.length)return;
    const caption=valueOnly?label:crossed.firstElementChild,val=crossed.lastElementChild;
    if(!is(caption,header)||stat(val)!=='aura'||!visibleMarker(caption,root)||!visibleMarker(val,root))return;
    const colon=caption.nextSibling;
    if(valueOnly){
      if(crossed.children.length!==1||!Array.from(crossed.childNodes).every(n=>n===val||n.nodeType===3&&!n.data.trim())||
         colon?.nodeType!==3||!/^\s*:\s*$/.test(colon.data)||colon.nextSibling!==end)return;
    }else{
      const text=trim(caption.textContent);
      if(text!=='aura'&&!(text==='aura solaire'&&newFormatAllowed(caption)))return;
      if(crossed.children.length!==2||crossed.firstChild!==caption||crossed.lastChild!==val||step(caption)!==val)return;
      if(!wrapper&&(colon?.nodeType!==3||!/^\s*:\s*$/.test(colon.data)||colon.nextSibling!==val))return;
    }
    if((valueOnly||!wrapper)&&(val.children.length||integer(val.textContent)===null||
        end.nextSibling&&!line(end.nextSibling)&&!blank(end.nextSibling)))return;
    return {kind:'aura',crossed,wrapper,val,label:caption,end,after:[]};
  }
