  const separator=n=>n?.nodeType===3 && /^\s*\[(?:\s*=){2,}\s*\]\s*$/.test(n.data);
  const bad=customCards+',[data-fdc-ignore],[contenteditable]:not([contenteditable="false"]),form,script,style,template,.signature,[data-fdc],.FdCBase,.FdCVahresh,.CV56';
  const vital='strong.vitalité,span.vitalité', fast='strong.vitesse,span.vitesse';
  function step(node,dir='nextSibling'){
    let n=node?.[dir];
    while(n && (line(n)||blank(n))) n=n[dir];
    return n;
  }
  function stat(n){
    if(!is(n,'strong,span')||!n.textContent.trim())return '';
    const types=stats.filter(t=>n.classList.contains(t));
    if(types.length!==1)return '';
    return types[0]==='soins'?'soin':types[0];
  }
  function range(a,b){
    if(!a||!b||a.parentNode!==b.parentNode)return [];
    const nodes=[];
    for(let n=a;n;n=n.nextSibling){
      nodes.push(n);
      if(n===b)return nodes;
    }
    return [];
  }
  function unsafe(nodes){
    return nodes.some(n=>n.nodeType===1 && (n.matches(bad)||n.querySelector(bad)));
  }
  function effective(el){
    if(is(el,vital))return healthReading(el).text;
    if(!el.querySelector(strike))return el.textContent.trim();
    const clone=el.cloneNode(true);
    clone.querySelectorAll(strike).forEach(n=>n.remove());
    return clone.textContent.trim();
  }
