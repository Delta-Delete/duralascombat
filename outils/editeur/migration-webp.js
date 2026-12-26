// Les copies V3.1 peuvent contenir un lien du site ou une image intégrée.
// On remplace seulement une source officielle exacte, jamais ses réglages.
window.migrerWebp=async function(data){
  const root=new URL('../',location.href);
  const originals=window.HUDOriginaux;
  if(!originals||root.protocol!=='https:')return data;
  const players=window.HUDJoueurs||{};
  const seen=new Set(data.seenPlayers||[]);
  const portraits=[];
  for(const p of data.portraits){
    const player=Object.hasOwn(players,p.id);
    const eligible=player?p.category==='joueur'&&!seen.has(p.id)&&(!p.forumId||p.forumId===players[p.id])
      :p.category==='bestiaire';
    if(!p.src||!eligible||!Object.hasOwn(originals,p.id)){
      portraits.push(p);
      continue;
    }
    const [ext,digest]=originals[p.id];
    let official=p.src===root.href+'art/'+p.id+'.'+ext;
    if(digest&&window.crypto?.subtle&&p.src.startsWith('data:image/')){
      try{
        const binary=atob(p.src.slice(p.src.indexOf(',')+1));
        const bytes=new Uint8Array(binary.length);
        for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
        const hash=await window.crypto.subtle.digest('SHA-256',bytes);
        official=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')===digest;
      }catch{ /* Une source non vérifiable reste telle quelle. */ }
    }
    portraits.push(official?{...p,src:root.href+'webp/'+p.id+'.webp'}:p);
  }
  return {...data,portraits};
};
