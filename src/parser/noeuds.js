  // Ces primitives lisent les nœuds du forum sans connaître les portraits ni le rendu.
  const key = s => String(s).normalize('NFC').replace(/[’‘ʼ]/g,"'").trim().replace(/\s+/g,' ').toLocaleLowerCase('fr');
  const originals = new WeakMap();
  const stats=['vitalité','vitesse','dégâts','aura','absorption','soin','soins'];
  const header=':is(span,strong).bestiaire-champ', strike='s,strike,del';
  // Une image, même remplacée au collage, ou un contrôle sépare deux
  // fragments de texte. Ne jamais fabriquer un état en les recollant.
  const readingBreak='img,.image-absente,i.icon,hr,svg,video,audio,canvas,object,embed,iframe,input,select,button,textarea';
  const is=(n,selector)=>n?.nodeType===1 && n.matches(selector);
  const line=n=>is(n,'br');
  const blank=n=>n?.nodeType===8 || (n?.nodeType===3 && /^[\s:]*$/.test(n.data));
  const trim=s=>key(s).replace(/\s*:\s*$/,'');
  const separator=n=>n?.nodeType===3 && /^\s*\[(?:\s*=){2,}\s*\]\s*$/.test(n.data);
  const bad=customCards+',[data-fdc-ignore],[contenteditable]:not([contenteditable="false"]),form,script,style,template,.signature,[data-fdc],.FdCBase,.FdCVahresh,.CV56';
  const vital='strong.vitalité,span.vitalité', fast='strong.vitesse,span.vitesse';
  function step(node,dir='nextSibling'){
    let n=node?.[dir];
    while(n && (line(n)||blank(n))) n=n[dir];
    return n;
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

  function stat(n){
    if(!is(n,'strong,span')||!n.textContent.trim())return '';
    const types=stats.filter(t=>n.classList.contains(t));
    if(types.length!==1)return '';
    return types[0]==='soins'?'soin':types[0];
  }
