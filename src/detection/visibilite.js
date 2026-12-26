  // Un style du forum peut dépendre de la position de la statistique dans
  // le message. Une fois déplacée dans une carte, elle a déjà perdu ce contexte.
  // Une sonde ne vit que pendant une série de lectures sans écriture dans le DOM.
  function themeMask(root,source=false){
    const doc=root?.ownerDocument,view=doc?.defaultView;
    if(!root?.isConnected||!view?.getComputedStyle)return;
    // Un lecteur HTML hors navigateur peut n’avoir ni thème ni moteur de mise en page.
    if(!view.matchMedia&&!doc.querySelector('style:not([data-duralas-pilote]),link[rel~="stylesheet"]'))return;
    const cache=new WeakMap();
    return function masked(node){
      const path=[];
      let hidden=false;
      for(let n=node;n;n=n.parentElement){
        if(cache.has(n)){hidden=cache.get(n);break}
        path.push(n);
        const css=view.getComputedStyle(n);
        // Les corrections balisées et les styles en ligne ont leur propre
        // lecteur. Après conversion le HUD barre lui-même les noms K.O.,
        // mais une vitesse barrée reste impropre à la somme.
        const crossed=css.textDecorationLine?.includes('line-through')&&
          !is(n,strike)&&!/line-through/i.test(n.getAttribute('style')||'')&&
          (source||n.closest('.vitesse')&&!n.closest('[data-retired]'));
        // display:contents ne crée pas de boîte, mais conserve un texte lisible.
        if(crossed||css.display==='none'||css.visibility==='hidden'||css.visibility==='collapse'||
           css.contentVisibility==='hidden'||css.opacity==='0'||css.fontSize==='0px'){
          hidden=true;
          break;
        }
      }
      for(const n of path)cache.set(n,hidden);
      return hidden;
    };
  }
  const themeFields=['strong[class]','font[color]',header,...stats.map(t=>'span.'+t),
    '.titre','.titre2','.titrerace','.vitesse-equipe','.combat-séparation','.bestiaire-séparation','hr'].join(',');
  // Identifier aussi les repères sans classe et la partie textuelle des anciens bandeaux.
  function themeCandidate(el){
    if(el.matches(themeFields)||is(step(el),vital))return true;
    if(is(el,'img'))return boundary(el);
    if(is(el,'u'))return /^(?:vitesse|dégâts?|aura(?: exaltée)?)$/i.test(trim(el.textContent));
    const text=el.textContent.trim();
    return text.length<=160&&(/^(?:vitesse\b|[-–—]{2,}\s*(?:contre|versus|vs\.?))/i.test(text)||versus(text));
  }
  function outsideReading(el){
    const zone=el.closest(excluded);
    if(!zone)return false;
    // Une ancienne puce non fermée peut contenir le début d’un combat.
    // readTrapped en extrait les statistiques avant le rendu ordinaire.
    return !is(zone,liSelector)||zone.closest('ul,ol,'+untouched)||!zone.querySelector(vital);
  }
  function beforeReading(root,options,read){
    const masked=themeMask(root,true);
    if(!masked||root.closest(excluded)||Array.from(root.querySelectorAll('[data-fdc]')).some(el=>originals.has(el)))
      return read(root,options);
    if(masked(root))return 0;
    const details=[];
    // Les zones réservées et les attributs natifs ont leurs propres règles.
    // Ne jamais lancer une réparation d’archive sur un champ caché par le thème.
    for(const n of root.querySelectorAll(themeFields+',span,em,i,b,strong,img,u,center,div[align],div[style]')){
      if(!themeCandidate(n)||outsideReading(n)||displayHidden(n))continue;
      if(masked(n))return 0;
      for(const child of n.querySelectorAll('*')){
        if(!child.textContent.trim()||displayHidden(child)||outsideReading(child)||!masked(child))continue;
        // La fiche du juge propose un détail au survol. Il doit rester
        // masqué dans sa nouvelle position et ne jamais fournir un total.
        if(child.closest('.Yeux-Juge .texte-cache'))details.push(child);
        else return 0;
      }
    }
    const count=read(root,options);
    if(details.length){
      const after=themeMask(root);
      if(details.some(node=>!root.contains(node)||!after(node)))return reject(root);
    }
    return count;
  }
  function maskedField(el,masked){
    if(!masked||!el)return false;
    if(masked(el))return true;
    for(const child of el.querySelectorAll('*')){
      if(child.textContent.trim()&&masked(child))return true;
    }
    return false;
  }
