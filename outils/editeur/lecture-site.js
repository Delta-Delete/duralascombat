/* Conserver les chemins publics d’origine, notamment pour les images intégrées au JSON local. */
window.DuralasBases=new WeakMap();
/* Conversion du registre de lecture en sauvegarde éditable, sans écrire sur le site. */
window.lireSite=async function(mergeOnly=false){
  const root=new URL('../',location.href);
  const control=new AbortController();
  const timer=setTimeout(()=>control.abort(),30000);
  async function get(path){
    const res=await fetch(new URL(path,root),{signal:control.signal,cache:'no-cache',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
    if(!res.ok)throw Error('Ressource indisponible sur le site.');
    return res;
  }
  const embedded=blob=>new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result);
    reader.onerror=()=>reject(Error('Portrait illisible.'));
    reader.readAsDataURL(blob);
  });
  try{
    const raw=await (await get('data/portraits.json')).json();
    if(raw?.version!==1||!Array.isArray(raw.portraits)||raw.portraits.length>5000)throw Error('Registre du site invalide.');
    const snapshot=JSON.parse(JSON.stringify(raw));
    let size=0,index=0;
    async function worker(){
      while(index<raw.portraits.length){
        const p=raw.portraits[index++];
        if(!p.src||/^https:\/\//i.test(p.src))continue;
        if(p.src==='webp/'+p.id+'.webp'&&/^[a-z0-9_-]{1,80}$/i.test(p.id)){
          p.src=new URL(p.src,root).href;
          continue;
        }
        const path=/^(?:art|uploads)\/([a-z0-9_-]{1,80})\.(webp|jpg|png)$/i.exec(p.src);
        if(!path||path[1]!==p.id)throw Error('Chemin du portrait invalide.');
        // Compatibilité avec les anciens registres et les images importées.
        if(mergeOnly||p.lot>=2){
          p.src=new URL(p.src,root).href;
          continue;
        }
        const bytes=await (await get(p.src)).blob();
        size+=bytes.size;
        if(bytes.size>8*1024*1024||size>72*1024*1024)throw Error('Images trop volumineuses pour l’éditeur local.');
        p.src=await embedded(bytes.slice(0,bytes.size,'image/'+(path[2]==='jpg'?'jpeg':path[2])));
      }
    }
    await Promise.all([worker(),worker(),worker(),worker()]);
    const checked=window.Registre.validate(raw);
    const result=window.DuralasFusion?window.DuralasFusion.fromSite(checked,window.Registre):checked;
    window.DuralasBases.set(result,snapshot);
    return result;
  }finally{clearTimeout(timer);control.abort()}
};
