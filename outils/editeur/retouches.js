/* Comparaison des portraits validés et historique de cadrage de la fiche ouverte. */
(function(global){
  'use strict';
  function changes(before,after){
    const fields=[];
    if(before.x!==after.x||before.y!==after.y||before.zoom!==after.zoom)fields.push('Cadrage');
    if(before.mirror!==after.mirror)fields.push('Miroir');
    if(before.paper!==after.paper)fields.push('Fond');
    if(before.overflow!==after.overflow)fields.push('Débordement');
    if(before.portraitOpacity!==after.portraitOpacity)fields.push('Opacité');
    if(before.src!==after.src||before.ratio!==after.ratio)fields.push('Image');
    if(before.name!==after.name||before.race!==after.race||before.category!==after.category||
       before.forumId!==after.forumId)fields.push('Identité');
    // Le registre valide l’unicité des alias. Les réordonner ne change aucune correspondance.
    if(before.aliases.length!==after.aliases.length||
       !before.aliases.every(alias=>after.aliases.includes(alias)))fields.push('Alias');
    return fields;
  }

  function compare(site,local){
    const remaining=new Map(site.portraits.map(p=>[p.id,p]));
    const rows=[];
    // Suivre l’ordre du registre local puis celui des fiches retirées.
    for(const portrait of local.portraits){
      const {id,name}=portrait;
      const before=remaining.get(id);
      if(!before){
        rows.push({id,name,kind:'added',fields:[]});
        continue;
      }
      remaining.delete(id);
      const fields=changes(before,portrait);
      if(fields.length)rows.push({id,name,kind:'changed',fields});
    }
    for(const {id,name} of remaining.values())rows.push({id,name,kind:'removed',fields:[]});
    return rows;
  }

  // Ne jamais retenir l’image, ses données ou l’identité dans l’historique.
  const frame=({x,y,zoom,mirror,paper,overflow,opacity,portraitOpacity})=>({x,y,zoom,mirror,paper,overflow,
    ...(opacity===undefined?{}:{opacity}),...(portraitOpacity===undefined?{}:{portraitOpacity})});
  function history(limit=40){
    if(!Number.isSafeInteger(limit)||limit<0)throw new RangeError('Limite d’historique invalide.');
    const past=[],future=[];
    function move(from,to,current){
      if(!from.length)return null;
      to.push(frame(current));
      return from.pop();
    }
    return Object.freeze({
      reset(){past.length=0;future.length=0},
      push(previous){
        future.length=0;
        if(!limit)return;
        past.push(frame(previous));
        if(past.length>limit)past.shift();
      },
      undo(current){return move(past,future,current)},
      redo(current){return move(future,past,current)},
      get canUndo(){return past.length>0},
      get canRedo(){return future.length>0}
    });
  }
  global.DuralasRetouches=Object.freeze({changes,compare,history});
})(window);
