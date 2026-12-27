  // Le thème barre le conteneur entier d’une capacité utilisée ou bloquée
  // et d'un combattant vaincu. La barre d'une valeur isolée reste une
  // correction. Aucun de ces états ne dispense de vérifier sa visibilité.
  function defeatedBlock(box){
    if(!is(box,'div.combat-vaincu')||box.attributes.length!==1||box.classList.length!==1)return false;
    const name=box.firstElementChild,hp=name?.nextElementSibling;
    // Au large, les Blergh sont les seuls vaincus sans classe de nom.
    // La rayure du thème ne prouve à elle seule ni identité ni défaite.
    const speedLabel=hp&&step(hp),speed=speedLabel&&step(speedLabel),damageLabel=speed&&step(speed);
    const marine=is(name,'strong')&&!name.attributes.length&&/^Blergh [A-D]$/.test(name.textContent.trim())&&
      archiveHas(box.closest('.postbody'),'terrainMarin');
    // Au troisième tour du Clan, le thème barre le bloc autour d’un nom
    // en span. Comme pour les Blergh, vérifier le zéro et les deux autres champs.
    const clan=is(name,'span.bestiaire-nom')&&name.attributes.length===1&&name.classList.length===1&&
      archiveHas(box.closest('.postbody'),'clanAccromentules')&&/^(Accromentule|Golem Asstèk)$/.test(name.textContent.trim());
    // Le thème barre aussi l’éclaireur retiré à 180 PV. Vérifier tout le
    // groupe avant de réparer les noms, sans exiger un K.O. pour le retrait.
    const hybrid=is(name,'span.bestiaire-nom,b')&&is(hp,'strong.vitalité')&&
      hybridNames(box.closest('.postbody'))?.includes(name);
    const fallen=(marine||clan)&&is(hp,'strong.vitalité')&&!hp.children.length&&hp.textContent.trim()==='0'&&
      is(speedLabel,header)&&trim(speedLabel.textContent)==='vitesse'&&stat(speed)==='vitesse'&&
      is(damageLabel,header)&&trim(damageLabel.textContent)==='dégâts'&&stat(step(damageLabel))==='dégâts';
    return (fallen||hybrid||is(name,'strong[class]'))&&!name.children.length&&!!name.textContent.trim()&&
      is(hp,vital)&&name.nextSibling?.nodeType===3&&/^\s*:\s*$/.test(name.nextSibling.data)&&
      name.nextSibling.nextSibling===hp&&box.querySelectorAll(vital).length===1&&
      !box.querySelector('.titre,.combat-séparation,.vitesse-equipe,.combat-vaincu');
  }
  // Un bilan de pertes est barré par le thème, comme un vaincu isolé.
  // Seule la décoration du bloc est admise. Une liste ainsi reconnue
  // reste dans le message et ne fournit ni combattant ni vitesse.
  function lossesBlock(box){
    if(!is(box,'div.sans_br.combat-vaincu')||box.classList.length!==2||box.attributes.length!==1)return false;
    const list=box.firstElementChild;
    const padding=n=>line(n)||n.nodeType===3&&!n.data.trim();
    if(!is(list,'ul')||list.attributes.length||!list.querySelector('li')||
       !Array.from(box.childNodes).every(n=>n===list||padding(n)))return false;
    return Array.from(list.childNodes).every(item=>{
      if(padding(item))return true;
      if(!is(item,'li')||item.attributes.length||item.childNodes.length!==3)return false;
      const [name,colon,hp]=item.childNodes;
      return is(name,'strong[class]')&&!name.children.length&&name.textContent.trim()&&
        colon.nodeType===3&&/^\s*:\s*$/.test(colon.data)&&is(hp,'strong.vitalité')&&
        !hp.children.length&&hp.textContent.trim()==='0'&&/^[1-9]\d*$/.test(hp.getAttribute('data-base'));
    });
  }
  function stateDecoration(box){
    if(defeatedBlock(box)||lossesBlock(box))return true;
    if(is(box,'div.combat-vaincu')&&archiveHas(box.closest('.postbody'),'zeroBrut')&&rawDefeat(box))return true;
    // Les vraies listes sont déjà exclues de la recherche des combattants.
    // Une puce libre peut décrire une invocation avec ses propres statistiques.
    if(!is(box,'li.capacité_spéciale:is(.utilisée,.annulée,.bloquée,.non_applicable,.non_réalisable)')||
       box.attributes.length!==1||box.closest('ul,ol')||box.querySelector('.titre,.combat-séparation,.vitesse-equipe'))return false;
    // Un état du tour peut compléter une partition, un bouclier ou la
    // classe de base « active ». Une classe CSS inconnue reste suspecte.
    if(box.classList.length!==2&&!(box.classList.length===3&&is(box,'.imblocable,.active,.partition')))return false;
    const values=box.querySelectorAll(vital);
    // Plusieurs seuils de PV sont possibles dans un même effet. Ne pas
    // étendre cette exception à des fiches de combattants imbriquées.
    return values.length===1||values.length>1&&Array.from(values).every(hp=>!bareName(hp.previousElementSibling));
  }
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
          (source?!stateDecoration(n):n.closest('.vitesse')&&!n.closest('[data-retired]'));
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
    // Un séparateur en texte hérite de son parent. Ne pas sonder ses
    // frères, qui peuvent contenir des détails volontairement masqués.
    if(el.nodeType===3)return !el.parentElement||masked(el.parentElement);
    if(masked(el))return true;
    for(const child of el.querySelectorAll('*')){
      if(child.textContent.trim()&&masked(child))return true;
    }
    return false;
  }
