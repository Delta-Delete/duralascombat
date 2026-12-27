  // Ces sujets distinguent des portraits homonymes, sans activer de lecteur de tour.
  const nagaTopics=new Map([
    ['6203','naga primitif du nord'],
    ['6204',"naga primitif de l'ouest"],
    ['6205','naga primitif du centre'],
    ['6206','naga primitif du sud'],
    ['6207',"naga primitif de l'est"]
  ]);
  const nagaNames=new Set(nagaTopics.values());

  const presets=new Map(), aliases=new Map(), variants=new Map(), profiles=new Map();
  // Les variantes ne servent qu'à trouver l'image. Le texte de la fiche reste intact.
  const fold=s=>s.normalize('NFD').replace(/\p{M}/gu,'').replace(/œ/g,'oe').replace(/æ/g,'ae')
    .replace(/[‐‑‒–—−]/g,'-').replace(/ *(['-]) */g,'$1');
  const joiner=/(\p{L})['-](?=\p{L})/gu;
  const words=s=>s.replace(joiner,'$1 ');
  function index(map,label,id){
    // Deux portraits partagent une variante : la laisser ambiguë, quel que soit l'ordre du registre.
    if(label)map.set(label,map.has(label)&&map.get(label)!==id?null:id);
  }
  function lookup(name){
    if(presets.has(name)||profiles.has(name))return name;
    if(aliases.has(name))return aliases.get(name);
    return variants.get(words(fold(name)));
  }
  // Ces espèces ont aussi des invocations sans portrait confirmé.
  const summonedSpecies=new Set(['renard','démon de glace','askafroas','gjengangers',"rongeurs d'os"]);
  const extras=new Set(['pnj','invocation','familier','compagnon']);
  const prefix=/^(?:(pnj|invocation|familier|compagnon) *: *|\[ *(pnj|invocation|familier|compagnon) *\] *)/;
  const suffix=/(?:\( *(pnj|invocation|familier|compagnon) *\)|\[ *(pnj|invocation|familier|compagnon) *\])$/;
  const rally=/\( *ralliement *\)$/;
  const tower=/\( *(tour (?:blanche|noire)) *\)$/;
  // Numéro explicite, éventuellement suivi d'un surnom comme « Mammouth 1 - Pachydermine ».
  const numbered=/(?: (\d{1,3})|(?:#|№|n[°º]) *(\d{1,3})|\( *(\d{1,3}) *\)|\[ *(\d{1,3}) *\])(?: [-–—] (\p{L}[\p{L}\p{M}' -]{0,49}))?$/u;
  function identify(s){
    const name=key(s);
    if(!name||name.length>240)return name;
    const direct=lookup(name);
    if(direct!==undefined)return direct||name;
    // Un seul rôle, un seul indice et un seul état explicite. Ne jamais retirer
    // une parenthèse quelconque, qui peut distinguer deux portraits homonymes.
    let base=name,role='',hasIndex=false,hasLetter=false,hasRally=false;
    for(let i=0;i<3;i++){
      const start=prefix.exec(base),tag=start||suffix.exec(base);
      if(tag&&!role){
        role=tag[1]||tag[2];
        base=(start?base.slice(tag[0].length):base.slice(0,tag.index)).trim();
      }else if(!hasRally&&rally.test(base)){
        hasRally=true;
        base=base.replace(rally,'').trim();
      }else if(!hasIndex){
        // « Adepte du Dragon 2 (Tour Blanche) » garde toujours sa tour.
        const location=tower.exec(base);
        const stem=location?base.slice(0,location.index).trim():base;
        const number=numbered.exec(stem);
        // Les groupes de pillards utilisent une lettre isolée à la place du numéro.
        const index=number||/ [a-z]$/.exec(stem);
        if(!index)return name;
        if(number&&!Number(number[1]||number[2]||number[3]||number[4]))return name;
        if(number?.[5]&&lookup(number[5])!==undefined)return name;
        hasIndex=true;
        hasLetter=!number;
        base=stem.slice(0,index.index).trim()+(location?' ('+location[1]+')':'');
      }else return name;
      const id=lookup(base);
      if(id===undefined)continue;
      // Une ambiguïté ou une catégorie incompatible suspend la recherche.
      // Un compte de joueur n'est jamais une solution de repli.
      const category=presets.get(id)?.category;
      // Les PNJ régionaux de l'événement n'ont aucune variante numérotée.
      if(category==='pnj'&&nagaNames.has(id))return name;
      if(hasLetter&&category!=='pnj'&&category!=='bestiaire')return name;
      if(hasRally&&category!=='pnj')return name;
      if(category==='bestiaire'&&role!=='pnj'&&!(role&&summonedSpecies.has(id)))return id;
      return extras.has(category)&&(!role||role===category)?id:name;
    }
    return name;
  }
  // Une valeur propre au portrait, même 0, prime sur le réglage commun.
  const toneDefaults=Object.freeze({opacity:38,saturation:22});
  const validOpacity=value=>Number.isInteger(value)&&value>=0&&value<=100;
  const opacity=(value,fallback=toneDefaults.opacity)=>validOpacity(value)?value:fallback;
  const tone={...toneDefaults};
  function loadPortraits(portraits,initialOpacity){
    tone.opacity=opacity(initialOpacity);
    for(const p of portraits){
      const id=key(p.name);
      presets.set(id,p);
      for(const label of [id,...(p.aliases||[]).map(key)]){
        if(label!==id)index(aliases,label,id);
        const simple=fold(label);
        index(variants,words(simple),id);
        index(variants,simple.replace(joiner,'$1'),id);
      }
    }
  }
  function getProfile(name){
    const id=identify(name), profile=profiles.get(id)||presets.get(id);
    return profile && {...profile,...tone,opacity:opacity(profile.portraitOpacity,tone.opacity)};
  }
