  const limit=(v,min,max)=>Math.min(max,Math.max(min,v));
  function displayArt(art,p){
    const style=art.style;
    const x=limit(p.x,0,100), y=limit(p.y,0,100), zoom=limit(p.zoom,45,230);
    const roof=Math.max(2,zoom*p.ratio*y/100);
    style.setProperty('--crop-x',-(p.mirror?100-x:x)+'%');
    style.setProperty('--crop-y',-y+'%');
    style.setProperty('--crop-zoom',zoom+'%');
    style.setProperty('--crop-roof',roof.toFixed(3)+'cqw');
    style.setProperty('--crop-dir',p.mirror?'-1':'1');
    style.setProperty('--crop-opacity',String(p.opacity/100));
    style.setProperty('--crop-color',tone.saturation+'%');
    style.setProperty('--crop-over',p.overflow?'18px':'0px');
    style.setProperty('--crop-flip',p.paper?'invert(1) hue-rotate(180deg)':'invert(0)');
    style.setProperty('--crop-line',p.paper?'60%':'47%');
  }
  function illustration(wrap,p){
    const art=wrap.ownerDocument.createElement('span'), img=wrap.ownerDocument.createElement('img');
    art.className='fdc-art';
    art.setAttribute('aria-hidden','true');
    img.setAttribute('alt','');
    img.setAttribute('draggable','false');
    img.setAttribute('decoding','async');
    img.setAttribute('referrerpolicy','no-referrer');
    if(p.category==='bestiaire'||extras.has(p.category)||(p.category==='joueur'&&key(p.name)!=='vahresh')){
      // Donner au navigateur une surface à surveiller avant de connaître la taille réelle.
      img.style.setProperty('aspect-ratio','auto 1 / '+p.ratio);
      img.setAttribute('loading','lazy');
    }
    img.onerror=()=>art.remove();
    img.src=p.src;
    displayArt(art,p);
    art.append(img);
    wrap.append(art);
  }
  function tune(root,name,settings){
    const id=identify(name), p=profiles.get(id)||presets.get(id);
    if(!p) return;
    const next={...p};
    const shared=Number.isFinite(settings.opacity)||Number.isFinite(settings.saturation);
    if(Number.isFinite(settings.opacity))tone.opacity=opacity(settings.opacity);
    if(validOpacity(settings.portraitOpacity))next.portraitOpacity=settings.portraitOpacity;
    else if(settings.portraitOpacity!==undefined)delete next.portraitOpacity;
    if(Number.isFinite(settings.saturation))tone.saturation=limit(settings.saturation,0,100);
    for(const option of ['x','y','zoom'])
      if(Number.isFinite(settings[option])) next[option]=settings[option];
    for(const option of ['mirror','overflow','paper'])
      if(typeof settings[option]==='boolean') next[option]=settings[option];
    profiles.set(id,next);
    root.querySelectorAll('[data-fdc]>.fdc-art').forEach(art=>{
      const current=art.parentElement.dataset.fdcPortrait||identify(art.parentElement.dataset.personnage);
      if(current===id||shared){
        const profile=getProfile(current);
        if(profile)displayArt(art,profile);
      }
    });
  }
