  function verifier(ok){
    if(!ok)throw new Error('Données du pilote invalides');
  }
  function https(url){
    verifier(typeof url==='string'&&/^https:\/\/[^\s\\]+$/i.test(url)&&!/[\u0000-\u001f\u007f]/.test(url));
    const parsed=new URL(url);
    verifier(parsed.protocol==='https:'&&parsed.hostname&&!parsed.username&&!parsed.password);
    return parsed;
  }
  function fichier(base,chemin,revision){
    const url=new URL(chemin,base);
    url.searchParams.set('v',revision);
    return url.href;
  }
  function lireRegistre(registre,base,revision){
    verifier(registre?.version===1&&Array.isArray(registre.portraits)&&registre.portraits.length<=5000);
    const ids=new Set(),noms=new Set(),portraits=[];
    function indexer(nom){
      verifier(typeof nom==='string' && nom.length<=150 && nom.trim() && !/[\u0000-\u001f\u007f]/.test(nom));
      const cle=nom.normalize('NFC').replace(/[’‘ʼ]/g,"'").trim().replace(/\s+/g,' ').toLocaleLowerCase('fr');
      verifier(!noms.has(cle));
      noms.add(cle);
    }
    const entre=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
    for(const p of registre.portraits){
      verifier(typeof p?.id==='string' && /^[a-z0-9_-]{1,80}$/i.test(p.id) && !ids.has(p.id.toLowerCase()));
      ids.add(p.id.toLowerCase());
      const {id,name,aliases=[],ratio,x,y,zoom,mirror=false,paper=false,overflow=false,portraitOpacity}=p;
      indexer(name);
      verifier(Array.isArray(aliases)&&aliases.length<=40);
      aliases.forEach(indexer);
      const profile={name,aliases,category:p.category};
      if(p.category==='joueur'&&/^[1-9]\d{0,8}$/.test(String(p.forumId)))profile.forumId=String(p.forumId);
      if(Number.isInteger(portraitOpacity)&&entre(portraitOpacity,0,100))profile.portraitOpacity=portraitOpacity;
      if(p.src===''){
        portraits.push({...profile,src:''});
        continue;
      }
      verifier(typeof p.src==='string'&&entre(ratio,.01,100)&&entre(x,0,100)&&entre(y,0,100)&&entre(zoom,45,230));
      verifier([mirror,paper,overflow].every(v=>typeof v==='boolean'));
      const chemin=p.src.match(/^(?:art|uploads)\/([a-z0-9_-]+)\.(?:png|webp|jpg)$/i) ||
        p.src.match(/^webp\/([a-z0-9_-]+)\.webp$/i);
      if(chemin)verifier(chemin[1]===id);
      const src=chemin?fichier(base,p.src,revision):https(p.src).href;
      portraits.push({...profile,src,ratio,x,y,zoom,mirror,paper,overflow});
    }
    return portraits;
  }
