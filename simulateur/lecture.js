/* Lecture locale du texte de l’arbitre. Ne jamais insérer les nœuds du collage dans la page. */
(function(global){
  'use strict';
  const mots=s=>new Set(s.trim().split(/\s+/));
  const balises=mots('strong span em i b u s del strike small sub sup font p div br hr ul ol li pre code blockquote q');
  const retirer=mots(`script style template noscript link meta base iframe frame frameset object embed
    applet svg math picture video audio source track canvas area map form input select option button
    textarea output dialog portal title head`);
  const titres='.titre,.titre2,.titrerace';
  const classes=mots(`titre titre2 titrerace equipe combat-séparation vitesse-equipe bestiaire-séparation bestiaire-champ
    vitalité vitesse dégâts aura absorption soin soins récompense all anti-bonus anti-malus Yeux-Juge
    capacité_spéciale capacité-spéciale blocage exorcisme dérobade non_applicable non_réalisable
    humain elfe géant djöllfulin thérianthrope entomothrope stryge stryge-blanc stryge-noir vampire
    nain hybride orc peau-verte abyssal naga lycanthrope chevalier joueur pnj personnage
    humaine géante djöllfuline demi-elfe haut-elfe elfe-noir loup-garou satyre minotaure demi-orc tréorc
    bestiaire-nom bestiaire-créature créature creature dragon monstre boss invocation familier monture compagnon animal adversaire
    bête loup perrack skarnien commandant clear`);
  const modificateur=/^stat-[a-zà-öø-ÿ][a-zà-öø-ÿ0-9_-]{0,31}$/u;
  const blocs=mots('br hr div center p ul ol li pre blockquote');
  const cadres=mots('center section article aside fieldset table thead tbody tfoot tr td th dd dt dl main header footer figure figcaption');
  const bb={b:'b',i:'em',u:'u',color:'font',size:'font',font:'font',
    center:'div',left:'div',right:'div',list:'ul','*':'li',quote:'blockquote',
    spoiler:'blockquote',code:'pre',url:'a'};
  // Garder cette liste en phase avec la directive img-src du simulateur.
  const hebergeurs=mots('2img.net i.servimg.com zupimages.net i.ibb.co i.imgur.com');
  function sourceImage(valeur){
    if(!valeur||valeur.length>1024)return '';
    // Grammaire fermée avant même de produire du HTML pour une balise BBCode.
    const url=valeur.trim();
    const chemin=/^https:\/\/([a-z0-9.-]+)\/(?:[a-z0-9_~-]+(?:\.[a-z0-9_~-]+)*\/)*[a-z0-9_~-]+(?:\.[a-z0-9_~-]+)*\.(?:jpe?g|gif|png|webp)$/i.exec(url);
    return chemin&&hebergeurs.has(chemin[1].toLowerCase())?url:'';
  }
  const fond=/^\s*background-color\s*:\s*(#[a-f0-9]{3}(?:[a-f0-9]{3})?)\s*;?\s*$/i;
  const libelle=s=>(s||'').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069<>]/g,'').trim().slice(0,200);
  // Sur les anciens duels, seule la bordure distingue le « Contre » du texte libre.
  // Lire le libellé et la structure d'origine sans jamais reprendre la feuille de style.
  function ancienContre(src){
    if(!['div','center'].includes(src.localName)||
       !/(?:^|;)\s*border-bottom\s*:\s*\d+(?:\.\d+)?px\s+solid\b/i.test(src.getAttribute('style')||'')||
       !/^contre\s*:?$/i.test(src.textContent.trim()))return false;
    for(const n of src.querySelectorAll('*')){
      if(!['div','center','br'].includes(n.localName))return false;
      for(const a of n.attributes)if(!['align','style'].includes(a.name))return false;
    }
    return true;
  }
  // Seuls des noms de balises constants sont produits. Aucune option BBCode n’est recopiée.
  function lire(document,texte,{hud,images:avecImages=false}={}){
    // Refuser une ancienne version du moteur dont les exclusions sont inconnues.
    if(typeof hud?.isHidden!=='function'||typeof hud?.isReserved!=='function'||typeof hud?.isAbilityClass!=='function')
      throw Error('Le lecteur de combat est indisponible. Recharge la page.');
    if(typeof texte!=='string')throw Error('Colle le texte ou le HTML d’un seul message de combat.');
    if(texte.length>100000)throw Error('Le message dépasse 100 000 caractères. Essaie un seul tour de combat.');
    const complexe='Cet extrait contient trop de balises ou de lignes. Essaie une partie du message.';
    let ignorees=0,budget=12000,messages=0,images=0,texteVisible=false;
    // Compter la zone extérieure uniquement. Ne garder ni son contenu, ni ses attributs.
    const zones=new Map();
    function protection(src){
      if(src.matches('.spoiler,.spoiler_content'))return 'spoiler';
      if(src.matches('blockquote,q,.quote,.quotecontent'))return 'citation';
      if(src.matches('code,pre,.code,.codebox,.FdCCode'))return 'bloc de code';
      if(src.matches('.signature,.sig,.post-signature,.signature_div'))return 'signature';
      if(hud.isHidden(src))return 'élément masqué';
      if(src.matches('[data-fdc],[data-fdc-team],.FdCBase,.FdCVahresh'))return 'bloc HUD existant';
      return 'zone réservée';
    }
    const html=texte.replace(/\[img(?:=[^\]\n]{0,255})?\]([^\[\n]*)\[\/img\]/gi,
      (tout,valeur)=>'<img src="'+sourceImage(valeur)+'">')
      .replace(/\[(\/?)(\w+|\*)(?:=([^\]\n]{0,255}))?\]/g,(tout,fin,nom,option)=>{
        const cle=nom.toLowerCase();
        if(!Object.hasOwn(bb,cle))return tout;
        if(!fin&&cle==='url')ignorees++;
        if(!fin&&cle==='spoiler')return '<blockquote class="spoiler">';
        // Garder la coupure d'une valeur masquée sans réinjecter l'option.
        if(!fin&&option&&(cle==='size'||cle==='color')){
          const value=option.trim().replace(/^["']|["']$/g,'').trim();
          if(cle==='size'?/^[+-]?(?:0+(?:\.0*)?|\.0+)(?:px|em|rem|%)?$/i.test(value):
             /^(?:transparent|#[\da-f]{3}0|#[\da-f]{6}00)$/i.test(value))return '<font hidden>';
        }
        return '<'+fin+bb[cle]+'>';
      });
    if((html.match(/<\/?[a-z]/gi)||[]).length>12000)throw Error(complexe);
    // Le contenu d’un template est inerte. On le lit, sans le cloner ni l’adopter.
    const inert=document.createElement('template');
    let fragment;
    try{inert.innerHTML=html;fragment=inert.content}
    catch{throw Error('Cet extrait HTML est trop complexe. Essaie un seul tour de combat.')}
    const post=document.createElement('div');
    post.className='postbody';
    function ajouter(parent,node){
      if(--budget<0)throw Error(complexe);
      parent.appendChild(node);
      return node;
    }
    // Un <s> ouvert avant l’analyse HTML peut se propager aux listes et fiches suivantes.
    // Attendre que le parent soit reconstruit pour apparier les balises dans son seul texte direct.
    function barrer(parent,niveau){
      const morceaux=[],pile=[];
      let paires=0;
      for(const node of parent.childNodes){
        if(node.nodeType!==3){
          if((blocs.has(node.localName)&&node.localName!=='br')||
             node.matches('code,q,.code,.fdc-legacy-line,.combat-séparation,.bestiaire-séparation,.equipe,'+titres))pile.length=0;
          morceaux.push(node);
          continue;
        }
        let debut=0;
        for(const m of node.data.matchAll(/\[(\/?)(s|strike)\]/gi)){
          if(m.index>debut)morceaux.push(node.data.slice(debut,m.index));
          const t={texte:m[0],nom:m[2].toLowerCase(),fin:!!m[1]};
          morceaux.push(t);
          if(!t.fin)pile.push(t);
          else if(pile.at(-1)?.nom===t.nom){
            t.valide=pile.pop().valide=true;
            paires++;
          }else pile.length=0;
          debut=m.index+m[0].length;
        }
        if(!debut)morceaux.push(node);
        else if(debut<node.data.length)morceaux.push(node.data.slice(debut));
      }
      if(!paires)return;
      parent.replaceChildren();
      let cible=parent;
      for(const m of morceaux){
        if(m.nodeType)cible.appendChild(m);
        else if(!m.valide)ajouter(cible,document.createTextNode(m.texte??m));
        else if(m.fin){cible=cible.parentNode;niveau--}
        else{
          if(++niveau>64)throw Error(complexe);
          cible=ajouter(cible,document.createElement('s'));
        }
      }
    }
    function lignes(parent,s,avant,apres){
      if(!s)return;
      if(s.trim())texteVisible=true;
      const parties=s.split(/\r\n?|\n/);
      const paire=apres?.classList?.contains('vitalité')&&/^[\s:]*$/.test(s);
      // Une vitesse écrite sans balise doit conserver son début de ligne après « Contre ».
      const vitesse=/^\s*vitesse\b/i.test(s);
      for(let i=0;i<parties.length;i++){
        if(i){
          const debut=i===1&&!parties[0].trim();
          const fin=i===parties.length-1&&!parties[i].trim();
          // Éviter de doubler un <br> ou de séparer le nom de sa vitalité dans du HTML indenté.
          if(!(debut&&(!avant||avant.localName==='br'||(!vitesse&&blocs.has(avant.localName))))&&
             !(fin&&(!apres||blocs.has(apres.localName)))&&
             !paire){
            ajouter(parent,document.createElement('br'));
          }
        }
        if(parties[i])ajouter(parent,document.createTextNode(parties[i]));
      }
    }
    function enfants(source,cible,niveau){
      if(niveau>64)throw Error('Les balises sont trop imbriquées. Colle seulement le bloc de combat.');
      // Des parseurs séparent les entités du texte voisin, notamment dans « l’équipe ».
      let suite='',avant=null;
      for(const src of source.childNodes){
        if(src.nodeType===3){suite+=src.data;continue}
        if(src.nodeType!==1)continue;
        lignes(cible,suite,avant,src);suite='';avant=src;
        const tag=src.localName;
        // Ne pas importer le contenu, même en mode Original. Garder une limite
        // opaque pour que deux chiffres, deux fiches ou deux équipes séparés
        // par un élément invisible ne puissent pas se retrouver réunis.
        if(retirer.has(tag)||src.namespaceURI!=='http://www.w3.org/1999/xhtml'||
           hud.isHidden(src)||hud.isReserved(src)){
          ignorees++;
          if(!retirer.has(tag)&&src.namespaceURI==='http://www.w3.org/1999/xhtml'){
            const zone=protection(src);
            zones.set(zone,(zones.get(zone)||0)+1);
          }
          // Un détail après un retour termine la capacité. Préserver cette
          // limite pour le lecteur sans jamais importer le contenu du volet.
          const detail=cible.localName==='li'&&src.matches('dl.codebox');
          const limite=ajouter(cible,document.createElement(detail?'dl':'span'));
          if(detail)limite.className='codebox';
          limite.hidden=true;
          limite.textContent='…';
          if(src.matches('.signature,.post-signature,.signature_div'))limite.className='signature';
          continue;
        }
        const noms=(src.getAttribute('class')||'').trim().normalize('NFC').split(/\s+/).filter(Boolean);
        if(noms.includes('postbody')&&++messages>1)throw Error('Colle un seul message à la fois pour ne pas mélanger les équipes.');
        if(tag==='li'&&noms.some(n=>/[<>]|&lt;/i.test(n)))throw Error('Vérifie les guillemets des capacités.');
        if(tag==='img'){
          const contre=nom=>/^(?:contre|vs\.?)\s*:?$/i.test((src.getAttribute(nom)||'').trim());
          const lien=avecImages&&images<24&&sourceImage(src.getAttribute('src'));
          if(noms.includes('combat-séparation')||contre('alt')||contre('title')){
            ignorees++;
            const sep=ajouter(cible,document.createElement('div'));
            sep.className='combat-séparation';
            sep.textContent='Contre';
          }else if(lien){
            const image=ajouter(cible,document.createElement('img'));
            image.className='image-combat';
            image.setAttribute('referrerpolicy','no-referrer');
            image.setAttribute('loading','lazy');
            image.setAttribute('alt',libelle(src.getAttribute('alt')));
            image.setAttribute('src',lien);
            images++;
            for(const a of src.attributes)if(!['alt','src'].includes(a.name))ignorees++;
          }else{
            ignorees++;
            ajouter(cible,document.createElement('span')).className='image-absente';
          }
          continue;
        }
        // Le texte d’un lien ne doit pas servir de marqueur d’état. Dans les puces,
        // conserver la balise comme repère inerte, sans href ni autre attribut actif.
        const lienInerte=tag==='a'&&cible.closest('li');
        const forme=lienInerte?'a':balises.has(tag)?tag:cadres.has(tag)?'div':'span';
        if(forme!==tag)ignorees++;
        const dest=ajouter(cible,document.createElement(forme));
        // Les états, y compris les anciennes classes composées, viennent du
        // même vocabulaire que le lecteur et la légende du forum.
        const autorisees=noms.filter(n=>classes.has(n)||modificateur.test(n)||tag==='li'&&hud.isAbilityClass(n));
        // Anciennes listes du forum où le nom de classe est collé au nom de la balise.
        if(/^li=(["'])capacité-spéciale\1$/iu.test(tag.normalize('NFC')))dest.className='fdc-legacy-line';
        else if((tag==='a'||tag==='span')&&noms.includes('mentiontag')&&cible.closest(titres))dest.className='mentiontag';
        else if(tag==='i'&&noms.includes('icon')&&!src.children.length&&!src.textContent.trim()){
          // Garder le marqueur d'un picto inconnu sans importer de classes arbitraires de la page.
          dest.className=['icon',...noms.filter(n=>n==='commandant'||n==='boss')].join(' ');
          const info=libelle(src.getAttribute('title'));
          if(info)dest.setAttribute('title',info);
        }else if(!autorisees.length&&ancienContre(src))dest.className='combat-séparation';
        else if(autorisees.length)dest.className=autorisees.join(' ');
        else if(tag==='strong'&&noms.length)dest.className='personnage';
        // N’importer que cette décoration isolée. Elle distingue une ancienne
        // valeur d’une valeur courante, mais ne vaut pas un état « bloqué ».
        if(/(?:^|;)\s*text-decoration(?:-line)?\s*:[^;]*\bline-through\b/i.test(src.getAttribute('style')||''))
          dest.setAttribute('style','text-decoration:line-through');
        if(tag==='div'){
          if(/^center$/i.test(src.getAttribute('align')||''))dest.setAttribute('align','center');
          const couleur=fond.exec(src.getAttribute('style')||'');
          if(couleur)dest.style.backgroundColor=couleur[1];
        }
        for(const a of src.attributes)if(a.name!=='class'&&!dest.hasAttribute(a.name))ignorees++;
        enfants(src,dest,niveau+1);
      }
      lignes(cible,suite,avant,null);
      if(fermetureBarre)barrer(cible,niveau);
    }
    const fermetureBarre=/\[\/(?:s|strike)\]/i.test(texte);
    enfants(fragment,post,0);
    return {post,ignorees,zones:Array.from(zones),visible:texteVisible||images>0};
  }
  const reader=Object.freeze({lire});
  global.LectureCombat=reader;
  if(document.currentScript)document.currentScript.lecture=reader;
})(window);
