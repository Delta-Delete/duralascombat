  // La paralysie et le venin appartiennent uniquement à la ligne de PV.
  function captureAnnotation(hp){
    const text=hp.nextSibling;
    if(text?.nodeType!==3||!/^\s*(?:\(-|PARALYSE)/.test(text.data))return;
    const root=hp.closest('.postbody');
    if(!root||!newFormatAllowed(hp)||!visibleMarker(hp,root))return;
    const closed=n=>line(n.nextSibling)&&is(step(n),header)&&trim(step(n).textContent)==='vitesse'&&stat(step(step(n)))==='vitesse';
    if(/^PARALYSE(?:S CE TOUR)?$/.test(text.data.trim())&&closed(text)&&
       (exactTurn(root,'paralysie',true)||exactTurn(root,'captureSphinx',true)))return [text];
    if(!/^\s*\(-$/.test(text.data)||!exactTurn(root,'captureVenin',true))return;
    const amount=text.nextSibling,end=amount?.nextSibling;
    if(is(amount,'span.venin')&&amount.attributes.length===1&&!amount.children.length&&/^\d{1,8}$/.test(amount.textContent)&&
       visibleMarker(amount,root)&&end?.nodeType===3&&/^\/tour\)\s*$/.test(end.data)&&closed(end))return [text,amount,end];
  }
