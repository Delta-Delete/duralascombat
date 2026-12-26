(() => {
  'use strict';
  const forum = 'https://www.lemondededuralas.org/';
  const lines = (...parts) => parts.join('<br>');
  const versus = '<div class="combat-séparation">Contre</div>';
  const strong = (kind, text) => `<strong class="${kind}">${text}</strong>`;
  const field = text => `<span class="bestiaire-champ">${text}</span>`;
  const crossed = text => `<span><strike>${text}</strike></span>`;
  const speed = n => `<em>Vitesse de l’équipe</em> : ${strong('vitesse', n)}`;
  const skill = (name, effect, state = '') =>
    `<li class="capacité_spéciale${state ? ' ' + state : ''}"><em>${name}</em> : ${effect}</li>`;

  function card(race, name, hp, spd, dmg, skills, options = {}) {
    const { eyes, koName, direct, aura, afterSpeed = '' } = options;
    const stat = (kind, value) => strong(eyes ? kind + ' Yeux-Juge' : kind, value);
    const label = strong(race, name);
    let head = (koName ? crossed(label) : label) + ' : ' + stat('vitalité', hp);
    if (hp === 'K.O') head = crossed(head);
    if (aura) head += ' - Aura: ' + strong('aura', aura);
    const invoke = race === 'invocation';
    const parts = [
      head,
      (invoke ? field('Vitesse:') + ' ' : field('Vitesse') + ' : ') + stat('vitesse', spd) + afterSpeed,
      (invoke ? field('Dégât:') + ' ' : field('Dégâts') + ' : ') + stat('dégâts', dmg)
    ];
    if (skills.length) {
      const body = direct ? lines(...skills) : '<ul>' + skills.join('') + '</ul>';
      parts.push(field('Capacités spéciales') + ' : ' + body);
    }
    return lines(...parts);
  }

  window.DuralasCases = [
    {
      id: 'carmina',
      title: 'Kli-Cti et Carmina',
      note: 'Deux équipes et six combattants, dont deux invocations sans capacités. Les effets sont fictifs pour la démonstration.',
      url: forum + 't7029-combat-carmina-v-s-kli-cti',
      html: lines(
        speed(545),
        card('naga', 'Kli-Cti', 1194, 361, 482, [
          skill('Épines', 'Le premier assaillant subit une riposte.'),
          skill('Réglage', 'Cop-01 renforce sa garde.')
        ], { eyes: true, direct: true }),
        '<em>' + lines(
          card('invocation', 'Cop-01', 1898, 184, 184, [
            skill('Blindage', 'La première frappe est amortie.')
          ], { direct: true }),
          versus,
          speed(3671),
          card('vampire', 'Carmina Von Darken', 2946, 2127, 663, [
            skill('Jeu de cartes', 'Une poupée rejoint le combat.'),
            skill('Atout', 'La poupée peut rejouer ce tour.')
          ], { direct: true }),
          card('invocation', 'Poupée sanguine', 320, 320, 320, []),
          card('vampire', 'Lyllith Von Driss', 1471, 1064, 332, [
            skill('Appel nocturne', 'Un chaton bondit dans la mêlée.')
          ], { direct: true }),
          card('invocation', 'Chaton 1', 160, 160, 160, [])
        ) + '</em>'
      )
    },
    {
      id: 'constantin',
      title: 'Constantïn et Kahunaruku',
      note: 'Trois combattants K.O. conservent leurs statistiques. Les capacités ont été adaptées pour la démonstration.',
      url: forum + 't6780p25-combat-constantin-vs-raziel-gig-gal-et-kahunaruku',
      html: lines(
        card('vampire', 'Constantïn', 141, 715, 4421, [
          skill('Sceau', 'La barrière a cédé.', 'utilisée'),
          skill('Frappe lourde', 'La prochaine attaque repousse sa cible.', 'active')
        ], { aura: 'brisée' }),
        versus,
        `<em>Vitesse de l'équipe: ${strong('vitesse', 1112)}</em>`,
        card('entomothrope', "Gig'Gal Nam'Kal", 'K.O', 942, 1331, [
          skill('Entraide', 'Un allié récupère un peu de vitalité.')
        ]),
        card('entomothrope', "Zu'kun Gal", ' K.O ' + crossed('2239 '), 519, 733, [
          skill('Relais', 'Un allié intercepte une attaque.')
        ], { koName: true }),
        '[ = = =]',
        card('stryge-blanc', 'Raziël', 'K.O', 1, 1247, [
          skill('Rempart', 'Le porteur protège un allié.', 'inactive')
        ]),
        '[ = = =]',
        '<em><em><em>' + card('abyssal', 'Kahunaruku', 1473, 1112, 584, [
          skill('Ressac', 'La vague ralentit un adversaire.', 'active')
        ]) + '</em></em></em>'
      )
    },
    {
      id: 'ara',
      title: 'Dame Ara et les mammouths',
      note: 'La météo modifie deux valeurs. La vitalité de l’avatar figure dans une capacité. Les autres effets et le butin sont adaptés.',
      url: forum + 't6408-traque-dame-ara-a-la-recherche-des-mammouths-termine',
      html: lines(
        card('hybride', 'Dame Ara', crossed(2875) + ' ➽ 2300 (météo glaciale)',
          crossed(229) + ' ➽ 183 (météo glaciale)', 1344, [
            skill('Garde', 'Le froid atténue le premier choc.', 'active'),
            skill('Avatar de Magnésie', strong('vitalité', 1000), 'active')
          ], { direct: true }),
        versus,
        card('bestiaire-nom', 'Mammouth 1 - Pachydermine', 4040, 350, 1100, [
          skill('Charge', 'La cible recule de deux pas.', 'active')
        ], { direct: true }),
        card('bestiaire-nom', 'Mammouth 2 - Pachydermore', 2696, 350, 880, [
          skill('Défense', 'La fourrure absorbe une partie du choc.', 'imblocable')
        ], { direct: true }),
        '<u>Butin ?</u> Une touffe de laine.'
      )
    },
    {
      id: 'nymeris',
      title: 'Nymeris et Raziël',
      note: 'La vitesse porte une mention d’immunité hors de la valeur. Les descriptions des capacités sont fictives.',
      url: forum + 't6956-duel-raziel-vs-nymeris',
      html: lines(
        card('vampire', 'Nymeris', '6180 (-927/t)', 431, '1854 (30%)', [
          skill('Instinct', 'La vitesse résiste aux entraves.', 'imblocable')
        ], { afterSpeed: '{<font color="#ff9933">Immunité</font>}' }),
        versus,
        card('stryge-blanc', 'Raziël', 1895, 96, 1521, [
          skill('Parade', 'Le prochain coup est dévié.', 'active')
        ])
      )
    }
  ];
})();

;
(() => {
  'use strict';
  const forum = 'https://www.lemondededuralas.org/';
  const lines = (...items) => items.join('<br>');
  const field = name => `<span class="bestiaire-champ">${name}</span>`;
  const strong = (kind, text) => `<strong class="${kind}">${text}</strong>`;
  const skill = (name, effect) =>
    `<li class="capacité_spéciale"><em>${name}</em> : ${effect}</li>`;

  function guardian(name, hp, spd, dmg, gain, effect) {
    return lines(
      strong('humain', name) + ` : <span class="vitalité">${hp}</span>`,
      field('Vitesse') + ` : <span class="vitesse">${spd}</span>`,
      field('Dégâts') + ` : <span class="dégâts">${dmg}</span> (+<span class="stat-bonus">${gain}</span>/tour)`,
      field('Bonus') + ' :',
      `<ul><li><em>Écusson royal</em> : Chaque tour ajoute ${gain} points de dégâts.</li><br><li>${effect}</li></ul>`
    );
  }

  function fighter(race, name, hp, spd, dmg, skills = [], loss = [], aura = null) {
    const stats = [strong(race, name) + ' : ' + strong('vitalité', hp) + (loss[0] || '')];
    if (aura !== null) stats.push(field('Aura exaltée') + ' : ' + strong('aura', aura));
    stats.push(field('Vitesse') + ' : ' + strong('vitesse', spd) + (loss[1] || ''));
    stats.push(field('Dégâts') + ' : ' + strong('dégâts', dmg) + (loss[2] || ''));
    if (skills.length) stats.push(field('Capacités spéciales') + ' : <ul>' + skills.join('') + '</ul>');
    return lines(...stats);
  }

  window.DuralasCases.push(
    {
      id: 'oasis',
      title: 'La bataille de l’Oasis',
      note: 'Archive de 2018. Cet extrait reprend deux Gardiens, avec leurs bonus abrégés et sans le total de l’équipe.',
      url: forum + 't2780-event-5e-anniversairela-bataille-de-l-oasis',
      html: lines(
        '<div class="titre">Gardiens et clan Moulgor · Tour 1</div>',
        guardian('Dougal Keane', 4489, 1215, 2378, 232,
          '<em>Pierre de résurrection</em> : Une frappe mortelle laisse Dougal à 1 de vitalité et le protège jusqu’à la fin du tour.'),
        guardian('Dilon Deraborne', 3966, 718, 3701, 219,
          '<em>Coiffe dùralassienne</em> : Le premier coup reçu perd un quart de sa puissance.')
      )
    },
    {
      id: 'swen',
      title: 'Swen’jah, la piste rouge',
      note: 'Premier tour à quinze combattants. Les capacités et le butin sont résumés. Les deux camps conservent leurs noms et leurs vitesses.',
      url: forum + 't6750-swenjah-la-piste-rouge-pw-constantin-raziel',
      html: lines(
        '<i>Vitesse Vampires Angels : ' + strong('vitesse', 1288) + '</i>',
        fighter('vampire', 'Nymeris', 5340, 601, '1709 (32%)', [
          skill('Corruption sanguine', 'Les bonus et malus ne modifient pas les dégâts de Nymeris.')
        ]),
        fighter('vampire', 'Constantïn', 3130, 236, 4435, [
          skill('Rhi Kantoné', 'Constantïn ne subit que la moitié des dégâts.')
        ]),
        fighter('stryge-blanc', 'Raziël', 2460, 451, 1452, [
          skill('Protecteur', 'Au début du tour, Raziël peut choisir un allié et intercepter le premier coup qui le vise.')
        ]),
        '<div class="combat-séparation">CONTRE</div>',
        '<i>Vitesse Swen’Jahs : ' + strong('vitesse', 3600) + '</i>',
        ...Array.from({ length: 9 }, (_, i) =>
          fighter('humain', 'Pillard Swen’jah ' + (i + 1) + (i < 4 ? ' (Ralliement)' : ''), 300, 200, 150)),
        fighter('bestiaire-nom', 'Cavalier Swen’jah 1', 500, 700, 350),
        fighter('bestiaire-nom', 'Cavalier Swen’jah 2', 500, 700, 350),
        fighter('bestiaire-nom', 'Seigneur de guerre Swen’jah', '2000 (-360/t)', '400 (-72/t)', '650 (-117/t)', [
          skill('Ralliement Swen’gah', 'Un pillard rejoint la bataille pour chaque adversaire, avec un renfort supplémentaire par adversaire en mode hardcore.'),
          skill('Pluie de flèches', 'Tous les trois tours, chaque ennemi perd 300 points de vitalité.')
        ]),
        '<u>Butin</u> : Un tirage au sort détermine la récompense parmi trois objets.'
      )
    },
    {
      id: 'sslo',
      title: 'Le Pèlerin et les deux invocations',
      note: 'Premier tour à cinq combattants. Les effets des cartes et les autres capacités sont abrégés. L’aura et les malus par tour restent visibles.',
      url: forum + 't5885-combat-sslozmek-hann-contre-carmina-von-darken-melhyndil',
      html: lines(
        fighter('naga', 'Le Pèlerin', 3505, 1086, 1698, [
          skill('Bague de Sire Ümmen', 'Un ennemi doté d’au moins deux capacités perd 15 % de ses statistiques par tour.'),
          skill('Seltin', 'Au premier tour, le corbeau confère 200 points d’aura exaltée.')
        ], [], 200),
        '<div class="combat-séparation">Contre</div>',
        '<em>Vitesse de l’équipe</em> : ' + strong('vitesse', 3030),
        fighter('elfe', 'Melhyndil', 2739, 1699, 1217, [
          skill('Coiffe dùralassienne', 'Le premier coup reçu perd un quart de sa puissance.')
        ], [' -373/tour', ' -232/tour', ' -91/tour']),
        fighter('vampire', 'Reine Saigneuse', 1240, 881, 357, [
          skill('Robe intraplantaire', 'Chaque invocation gagne 50 points dans chacune de ses statistiques.'),
          skill('Deck d’invocation', 'Au premier tour, une poupée rejoint la Reine.')
        ], [' -186/tour', ' -132/tour', ' -31/tour']),
        fighter('invocation', 'Poupée', 150, 150, 170),
        fighter('invocation', 'Roi des Lames', 1050, 300, 50, [
          skill('Tarot Toro', 'Les alliés gagnent 10 % de dégâts à l’ouverture du combat, puis 5 % par tour. Les invocations sont exclues.')
        ])
      )
    }
  );
})();

;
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
    capacité_spéciale capacité_spéciale_active capacité-spéciale active inactive imblocable utilisée
    bloquée volée blocage exorcisme dérobade non_applicable non_réalisable
    humain elfe géant djöllfulin thérianthrope entomothrope stryge stryge-blanc stryge-noir vampire
    nain hybride orc peau-verte abyssal naga lycanthrope chevalier joueur pnj personnage
    humaine géante djöllfuline demi-elfe haut-elfe elfe-noir loup-garou satyre minotaure demi-orc tréorc
    bestiaire-nom bestiaire-créature créature creature dragon monstre boss invocation familier monture compagnon animal adversaire
    bête loup perrack skarnien commandant clear`);
  const modificateur=/^stat-[a-zà-öø-ÿ][a-zà-öø-ÿ0-9_-]{0,31}$/u;
  const protege=mots(`signature sig postprofile quote quotecontent spoiler post-signature signature_div
    postprofile-info bestiaire-fiche fiche-personnage profil codebox code spoiler_content FdCCode
    FdCBase FdCVahresh CV56 dr56`);
  const blocs=mots('br hr div center p ul ol li pre blockquote');
  const cadres=mots('center section article aside fieldset table thead tbody tfoot tr td th dd dt dl main header footer figure figcaption');
  const bb={b:'b',i:'em',u:'u',color:'font',size:'font',font:'font',
    center:'div',left:'div',right:'div',list:'ul','*':'li',quote:'blockquote',
    spoiler:'blockquote',code:'pre',url:'span'};
  // Garder cette liste en phase avec la directive img-src de simulateur.html.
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
  function lire(document,texte){
    if(typeof texte!=='string')throw Error('Colle le texte ou le HTML d’un seul message de combat.');
    if(texte.length>100000)throw Error('Le message dépasse 100 000 caractères. Essaie un seul tour de combat.');
    const complexe='Cet extrait contient trop de balises ou de lignes. Essaie une partie du message.';
    let ignorees=0,budget=12000,messages=0,images=0;
    const html=texte.replace(/\[img(?:=[^\]\n]{0,255})?\]([^\[\n]*)\[\/img\]/gi,
      (tout,valeur)=>'<img src="'+sourceImage(valeur)+'">')
      .replace(/\[(\/?)(\w+|\*)(?:=[^\]\n]{0,255})?\]/g,(tout,fin,nom)=>{
        const cle=nom.toLowerCase();
        if(!Object.hasOwn(bb,cle))return tout;
        if(!fin&&cle==='url')ignorees++;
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
    function lignes(parent,s,avant,apres,abri){
      if(!s)return;
      const parties=abri?[s]:s.split(/\r\n?|\n/);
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
    function enfants(source,cible,niveau,abri){
      if(niveau>64)throw Error('Les balises sont trop imbriquées. Colle seulement le bloc de combat.');
      // Des parseurs séparent les entités du texte voisin, notamment dans « l’équipe ».
      let suite='',avant=null;
      for(const src of source.childNodes){
        if(src.nodeType===3){suite+=src.data;continue}
        if(src.nodeType!==1)continue;
        lignes(cible,suite,avant,src,abri);suite='';avant=src;
        const tag=src.localName;
        if(retirer.has(tag)||src.hasAttribute('hidden')||src.hasAttribute('inert')||
            src.namespaceURI!=='http://www.w3.org/1999/xhtml'){
          ignorees++;
          continue;
        }
        const noms=(src.getAttribute('class')||'').trim().normalize('NFC').split(/\s+/).filter(Boolean);
        const exclu=abri||noms.some(n=>protege.has(n))||src.hasAttribute('data-fdc-ignore')||
          src.hasAttribute('data-fdc')||src.hasAttribute('data-fdc-team')||
          (src.hasAttribute('contenteditable')&&src.getAttribute('contenteditable')!=='false');
        if(!exclu&&noms.includes('postbody')&&++messages>1)throw Error('Colle un seul message à la fois pour ne pas mélanger les équipes.');
        if(tag==='img'){
          const contre=nom=>/^(?:contre|vs\.?)\s*:?$/i.test((src.getAttribute(nom)||'').trim());
          const lien=!exclu&&images<24&&sourceImage(src.getAttribute('src'));
          if(!exclu&&(noms.includes('combat-séparation')||contre('alt')||contre('title'))){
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
        const forme=balises.has(tag)?tag:cadres.has(tag)?'div':'span';
        if(forme!==tag)ignorees++;
        const dest=ajouter(cible,document.createElement(forme));
        if(exclu&&!abri)dest.className='code';
        else if(!exclu){
          const autorisees=noms.filter(n=>classes.has(n)||modificateur.test(n));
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
          if(tag==='div'){
            if(/^center$/i.test(src.getAttribute('align')||''))dest.setAttribute('align','center');
            const couleur=fond.exec(src.getAttribute('style')||'');
            if(couleur)dest.style.backgroundColor=couleur[1];
          }
        }
        for(const a of src.attributes)if(a.name!=='class'&&!dest.hasAttribute(a.name))ignorees++;
        enfants(src,dest,niveau+1,exclu||['pre','code','q','blockquote'].includes(forme));
      }
      lignes(cible,suite,avant,null,abri);
      if(!abri&&fermetureBarre)barrer(cible,niveau);
    }
    const fermetureBarre=/\[\/(?:s|strike)\]/i.test(texte);
    enfants(fragment,post,0,false);
    return {post,ignorees};
  }
  global.LectureCombat=Object.freeze({lire});
})(window);

;
/* Les messages restent des chaînes locales. Le seul rendu inséré vient du lecteur restreint. */
(function(window,document){
  'use strict';
  const $=id=>document.getElementById(id);
  const input=$('source'),paint=$('paint'),choice=$('example'),frame=$('frame'),detail=$('details');
  const base=new URL('../',location.href);
  const versus='<div class="combat-séparation">Contre</div>';
  const team=(v='auto')=>'<em>Vitesse totale de l’équipe : <strong class="vitesse">'+v+'</strong></em>';
  function card(kind,name,hp,speed,damage,traits=[],ward=''){
    const text=['<strong class="'+kind+'">'+name+'</strong> : <strong class="vitalité">'+hp+'</strong>',
      '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse'+(ward?' '+ward:'')+'">'+speed+'</strong>',
      '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">'+damage+'</strong>'];
    if(traits.length){
      text.push('<span class="bestiaire-champ">Capacités spéciales</span> : <ul>');
      for(const [state,title,desc] of traits)text.push('<li class="capacité_spéciale'+(state?' '+state:'')+'"><em>'+title+'</em> : '+desc+'</li>');
      text.push('</ul>');
    }
    return text.join('\n');
  }
  const examples=[
    {id:'chasse',title:'La chasse aux loups',html:[
      card('humain','Vladimir Caladan',168,89,93,[
        ['imblocable','Instinct du chasseur','La première attaque adverse est esquivée.'],
        ['active','Œil du faucon','Les dégâts augmentent de 20 % pendant ce tour.']
      ],'anti-malus'),
      versus,team(),
      card('loup','Loup du Nord 1',180,72,48,[['active','En meute','Le loup frappe deux fois si son allié est debout.']]),
      card('loup','Loup du Nord 2',165,64,52,[['utilisée','Hurlement','Les ennemis perdent 10 points de vitesse.']])
    ].join('\n'),note:'Essaie de changer la vitesse d’un loup. Le mot « auto » déclenche le calcul de la vitesse d’équipe.'},
    {id:'duel',title:'Le duel d’Holith',html:"\u003cdiv class=\"postbody\">\u003cdiv>\u003cdiv class=\"titre\">Combat, &nbsp;\u003ca href=\"/u933\" rel=\"nofollow\" data-id=\"933\" class=\"mentiontag tooltipstered\">@Holith\u003c/a> VS. &nbsp;\u003ca href=\"/u926\" rel=\"nofollow\" data-id=\"926\" class=\"mentiontag tooltipstered\">@Vladimir Caladan\u003c/a> et &nbsp;\u003ca href=\"/u909\" rel=\"nofollow\" data-id=\"909\" class=\"mentiontag tooltipstered\" vjaal'=\"\">@Kyrn'Vjaal\u003c/a> \u003c/div>\u003cbr>\u003cbr>\u003cdiv align=\"center\">\u003cdiv style=\"background-color:#806B00\"> \u003cem>Enchantement\u003c/em> : \u003cbr>Le terrain est rempli de glyphes enchantés ! Avant le lancement des trois premiers tours, l’Arbitre lance un dé et applique ses effets.\u003cbr>\u003col type=\"1\">\u003cli>Premier enchantement (si T1): L’Arbitre lance un dé Arlequin pour chacun des joueurs participants : ils obtiennent ce bonus dans leurs propres statistiques.\u003cbr>\u003c/li>\u003cli>Deuxième enchantement (si T2) : L’Arbitre lance un dé Soin pour chacun des joueurs participants. Les soins sont répartis équitablement sur chaque équipe.\u003cbr>\u003c/li>\u003cli>Troisième enchantement (si T3) : L’Arbitre lance un dé Mage pour chacun des joueurs participants. Les dégâts soins sont répartis équitablement sur chaque équipe.\u003cbr>\u003c/li>\u003c/ol>\u003c/div>\u003c/div>\u003cbr>\u003cstrong class=\"djöllfulin\">Kyrn'Vjaal\u003c/strong> &nbsp;et \u003cstrong class=\"humain\">Vladimir Caladan\u003c/strong> coopèrent et commence donc le combat.\u003cbr>\u003chr>\u003cbr>\u003cbr>\u003cbr>\u003cstrong class=\"géant\">HOLITH\u003c/strong> : \u003cstrong class=\"vitalité\">396 (+20%)\u003c/strong>\u003cbr>\u003cspan class=\"bestiaire-champ\">Vitesse\u003c/span> : \u003cstrong class=\"vitesse\">64 (+20%)\u003c/strong>\u003cbr>\u003cspan class=\"bestiaire-champ\">Dégâts\u003c/span> : \u003cstrong class=\"dégâts\">348 (+20%)\u003c/strong>\u003cbr>\u003cspan class=\"bestiaire-champ\">Capacités spéciales\u003c/span> : ...\u003cbr>\u003cimg src=\"https://2img.net/r/hpimg15/pics/859530LameCarreaux.jpg\" border=\"0\" alt=\"[Duel] Holith VS Kyrn'Vjaal  et Vladimir Caladan 859530LameCarreaux\">\u003cbr>\u003cdiv class=\"combat-séparation\">Contre\u003c/div>\u003cbr>\u003cbr>\u003cem>Vitesse totale de l'équipe : \u003cstrong class=\"vitesse\">191\u003c/strong>\u003c/em>\u003cbr>\u003cbr>\u003cstrong class=\"humain\">Vladimir Caladan\u003c/strong> : \u003cstrong class=\"vitalité\">168 (+20%)\u003c/strong>\u003cbr>\u003cspan class=\"bestiaire-champ\">Vitesse\u003c/span> : \u003cstrong class=\"vitesse\">89\u003c/strong>\u003cbr>\u003cspan class=\"bestiaire-champ\">Dégâts\u003c/span> : \u003cstrong class=\"dégâts\">93\u003c/strong>\u003cbr>\u003cspan class=\"bestiaire-champ\">Capacités spéciales\u003c/span> : ...\u003cbr>\u003cimg src=\"https://2img.net/r/hpimg15/pics/859282LamesCoeurs.jpg\" border=\"0\" alt=\"[Duel] Holith VS Kyrn'Vjaal  et Vladimir Caladan 859282LamesCoeurs\">\u003cbr>\u003cbr>[===]\u003cbr>\u003cbr>\u003cstrong class=\"djöllfulin\">Kyrn'Vjaal\u003c/strong> : \u003cstrong class=\"vitalité\">115\u003c/strong>\u003cbr>\u003cspan class=\"bestiaire-champ\">Vitesse\u003c/span> : \u003cstrong class=\"vitesse\">102\u003c/strong>\u003cbr>\u003cspan class=\"bestiaire-champ\">Dégâts\u003c/span> : \u003cstrong class=\"dégâts\">165 (+20%)\u003c/strong>\u003cbr>\u003cspan class=\"bestiaire-champ\">Capacités spéciales\u003c/span> : ...\u003cbr>\u003cimg src=\"https://2img.net/r/hpimg15/pics/854364LamePiques.jpg\" border=\"0\" alt=\"[Duel] Holith VS Kyrn'Vjaal  et Vladimir Caladan 854364LamePiques\">\u003c/div>\u003cdiv class=\"clear\">\u003c/div>\u003c/div>",
      note:'Les Lames restent sous chaque fiche. Le 191 réunit Vladimir et Kyrn après « Contre ». Remplace 191 par auto pour essayer le calcul.'},
    {id:'camps',title:'Trois camps et un K.O.',html:[
      team(),card('vampire','Nymeris','5 130',441,'30%',[['imblocable','Sépulcre','La vitesse résiste aux bonus et aux malus.']],'all'),
      card('familier','Aigle (Familier)',152,79,31),versus,
      team('630'),card('dragon','Dragon indigo ancestral','30 000',600,'2 500'),
      card('invocation','Invocation : Ours blanc','K.O.',85,81),versus,
      team(),card('compagnon','[Compagnon] Renard',91,80,30),
      card('animal','Panthere des neiges',235,130,97,[],'anti-bonus')
    ].join('\n'),note:'Le dragon garde les 630 points saisis par l’arbitre. Le détail signale l’écart avec la somme des vitesses.'},
    {id:'solo',title:'Une fiche seule',html:card('elfe','Elfe de passage',1000,250,250,[
      ['imblocable','Garde','Le premier coup est amorti.'],
      ['active','Élan','La vitesse augmente pendant un tour.'],
      ['utilisée','Sortilège','L’effet a déjà été déclenché.'],
      ['inactive','Riposte','L’effet dépend du prochain lancer.']
    ]),note:'Remplace « Elfe de passage » par le nom d’un joueur ou d’une créature.'},
    {id:'legende',title:'La légende du combat',html:[
      '<div class="titre">Nymeris contre le Dragon indigo ancestral · Tour 3</div>',
      card('vampire','Nymeris','5 130',441,960,[
        ['','Soif de sang','Une partie des dégâts infligés lui rend de la vitalité.'],
        ['imblocable utilisée','Dernier souffle','Revient au combat une fois par duel.']
      ],'all'),versus,
      card('dragon','Dragon indigo ancestral','30 000','5 000','2 500',[
        ['imblocable','Calme millénaire','Le dragon résiste à la paralysie.'],
        ['bloquée','Orage','Un éclair frappe sa cible.']
      ])
    ].join('\n'),note:'Ouvre « Légende » sous le combat pour retrouver tous les symboles. Essaie de passer une capacité de bloquée à volée pour voir le rappel changer.'},
    {id:'butin',title:'Butin et récompenses au choix',html:[
      '<div class="titre">Dame Ara contre les Mammouths</div>',
      card('hybride','Dame Ara',2300,183,1344,[['imblocable','Cuir de probotyre','Les dégâts subis sont réduits de 25 %.']]),
      versus,team(),
      card('animal','Mammouth 1 - Pachydermine',4040,350,1100),
      '<u>Butin ?</u> 2 os dorés + 2 défenses de pachyderme',
      card('animal','Mammouth 2 - Pachydermore',4040,350,1100),
      '<span class="bestiaire-champ">Butin</span> : x2 défenses de pachyderme',
      card('animal','Mammouth 3',4040,350,1100),
      '<u>Butin ? AU CHOIX :</u> x2 os dorés OU x1 défense de pachyderme'
    ].join('\n'),note:'Les butins sont illustratifs. Les trois vitesses restent additionnées, même quand les récompenses séparent les Mammouths.'},
    ...(window.DuralasCases||[]).map(row=>({...row,html:row.html.replace(/<br>/gi,'\n')})),
    {id:'clairiere',title:'La Clairière des Centaures',html:[
      '<div class="titre">Garde Zéphyr contre Clan Yhnfest · Tour 1</div>',
      '<div class="titrerace">La Garde Zéphyr</div>',
      `<i class="icon commandant" title="Commandant de l'armée de la Garde Zéphyr"> </i><strong class="elfe">Eressëa Calenardhón</strong> : <span class="vitalité">6914</span> (+<span class="récompense">1337</span>/tour)`,
      '<span class="bestiaire-champ">Vitesse</span> : <span class="vitesse">1496</span> (+<span class="récompense">300</span>/tour)',
      '<span class="bestiaire-champ">Dégâts</span> : <span class="dégâts">3456</span>',
      '<span class="bestiaire-champ">Bonus</span> : <ul><li><em>Coiffe dùralassienne</em> : −25 % sur la première attaque subie.</li></ul>',
      '<div style="border-bottom: 1px solid #CDCDCD; text-align: center; text-transform: uppercase; width: 100%;">Contre</div>',
      '<div class="titrerace">Le clan Yhnfest</div>',
      `<i class="icon boss" title="{BOSS}"></i><i class="icon commandant" title="Commandant de l'armée des Skarniens"></i> <strong class="skarnien">Seigneur de guerre Skarnien</strong> : <span class="vitalité">1620</span>`,
      '<span class="bestiaire-champ">Vitesse</span> : <span class="vitesse">720</span>',
      '<span class="bestiaire-champ">Dégâts</span> : <span class="dégâts">675</span>'
    ].join('\n'),note:'Extrait abrégé de la bataille. Les pictos du forum précèdent chaque nom. Les gains par tour restent à côté de la statistique concernée.'}
  ];
  const byId=new Map(examples.map(e=>[e.id,e]));
  for(const [i,e] of examples.entries()){
    const option=document.createElement('option');
    option.value=e.id;option.textContent=(i<6?'Exemple · ':'Archive · ')+e.title;
    choice.append(option);
  }
  let hud,registry,draw=true,timer,copyTimer,undo,draft='',loadError=false;
  const format=n=>n.toLocaleString('fr-FR');
  const plural=(n,label)=>format(n)+' '+label+(n>1?'s':'');
  function add(parent,tag,value,css=''){
    const n=document.createElement(tag);if(css)n.className=css;
    n.textContent=value;parent.append(n);return n;
  }
  function sync(){
    paint.style.width=input.clientWidth+'px';paint.style.height=input.clientHeight+'px';
    paint.scrollTop=input.scrollTop;paint.scrollLeft=input.scrollLeft;
  }
  function highlight(){
    const raw=input.value;
    $('copy').disabled=$('clear').disabled=!raw;
    $('count').textContent=plural(raw.length,'caractère');
    paint.replaceChildren();
    const enabled=raw.length>0&&raw.length<24000;
    $('code').classList.toggle('ready',enabled);
    if(!enabled)return;
    const frag=document.createDocumentFragment();
    let at=0;
    for(const m of raw.matchAll(/<\/?[A-Za-z][^<>\n]{0,300}>/g)){
      if(m.index>at)frag.append(raw.slice(at,m.index));
      const tag=add(frag,'span','','tag');
      let begin=0;
      for(const attr of m[0].matchAll(/"[^"]*"|'[^']*'/g)){
        tag.append(m[0].slice(begin,attr.index));add(tag,'span',attr[0],'attr');
        begin=attr.index+attr[0].length;
      }
      tag.append(m[0].slice(begin));at=m.index+m[0].length;
    }
    frag.append(raw.slice(at)+'\n');paint.append(frag);sync();
  }
  input.onscroll=sync;
  if(window.ResizeObserver)new window.ResizeObserver(sync).observe(input);
  const messages=$('feedback');
  function note(text){messages.hidden=false;add(messages,'p',text)}
  function reset(){
    messages.replaceChildren();messages.hidden=detail.hidden=true;
    for(const id of ['teams','matches','counts'])$(id).replaceChildren();
    detail.classList.remove('warn');
    frame.replaceChildren();
  }
  const reasons={
    retrait:'Une fiche barrée conserve des points de vie. Vérifie sa participation.',
    modificateur:'Une vitesse est masquée, modifiée ou non entière.',
    vitalité:'Une valeur de vitalité est masquée. Vérifie le statut du combattant.',
    limite:'La fin de ce groupe est incertaine.',
    groupe:'Aucun groupe de combattants identifiable.',
    fiche:'Une fiche est incomplète.',valeur:'La somme est trop élevée.'
  };
  function analyse(post){
    const cards=Array.from(post.querySelectorAll('[data-fdc]'));
    const teams=Array.from(post.querySelectorAll('[data-fdc-team]'));
    if(!cards.length)return;
    detail.hidden=false;
    const missing=new Set();
    let found=0,ko=0;
    for(const c of cards){
      const name=c.querySelector('.fdc-head > strong').textContent.trim();
      const auxiliary=c.dataset.fdcEffect==='auxiliaire';
      const original=!!c.querySelector('.fdc-original img');
      const scoped=c.hasAttribute('data-fdc-portrait'),ambiguous=scoped&&!c.dataset.fdcPortrait;
      const p=auxiliary||original||ambiguous?null:hud.getProfile(scoped?c.dataset.fdcPortrait:name),id=p&&registry.get(p.name),out=c.dataset.ko==='1';
      const row=add($('matches'),'li','');
      add(row,'b',name+(out?' · K.O.':c.dataset.retired==='1'?' · Fiche barrée':''));
      if(out)ko++;
      if(original){
        found++;
        add(row,'span','Portrait en médaillon','good');
      }else if(auxiliary){
        add(row,'span','Vitalité seule · Hors du calcul de vitesse');
      }else if(p?.src){
        found++;
        add(row,'span',hud.key(name)===hud.key(p.name)?'Portrait reconnu':'Portrait de '+p.name,'good');
      }else{
        missing.add(name);
        add(row,'span',ambiguous?'Identité ambiguë · Sans portrait':id?'Fiche reconnue · Sans portrait':'Sans portrait','alert');
      }
      if(id){
        const link=add(row,'a',p.src?'Ajuster ↗':'Ajouter un portrait ↗');
        link.href='../editeur/?portrait='+encodeURIComponent(id);
        link.target='_blank';link.rel='noopener';
        link.setAttribute('aria-label',(p.src?'Ajuster':'Ajouter')+' le portrait de '+p.name);
      }
      if(c.hasAttribute('data-partial'))note(name+' · Les capacités restent dans leur format d’origine.');
      if(c.dataset.fdcWarning==='capacites-double')note(name+' · Libellé Capacités spéciales en double : corrigé à l’affichage uniquement.');
    }
    for(const [i,t] of teams.entries()){
      const r=hud.compare(t),label='Équipe '+(i+1);
      const values=r.members.map(m=>m.name+' ('+(m.out?'K.O.':m.speed)+')').join(' + ');
      const line=add($('teams'),'p','');
      add(line,'b',label+' · ');
      const provided=r.published.replace(/\s+/g,'');
      if(r.total===null||t.dataset.calcul==='indisponible'){
        const why=reasons[r.reason]||'La valeur automatique est mise en forme.';
        const warning=label+' · '+why+(r.automatic?' Vérifie le total.':' Le total saisi reste affiché.');
        add(line,'span',why,'alert');note(warning);
      }else{
        line.append(values+' = '+format(r.total));
        if(!r.automatic){
          if(!/^\d+$/.test(provided)||Number(provided)!==r.total){
            note(label+' · Total saisi conservé ('+r.published+'). La somme des vitesses hors K.O. donne '+format(r.total)+'.');
          }else line.append(' · Total saisi confirmé');
        }
      }
    }
    const orphan=[...post.querySelectorAll('strong.vitalité,span.vitalité')].filter(n=>!n.closest('[data-fdc],[data-fdc-effect],code,blockquote,.code,pre,li'));
    if(orphan.length)note(plural(orphan.length,'valeur')+' de vitalité hors fiche. Vérifie le nom, les classes et l’ordre des statistiques.');
    if(missing.size){
      const list=[...missing].slice(0,4).join(', ')+(missing.size>4?'…':'');
      note('Sans portrait · '+list+'. Le nom et les statistiques sont conservés.');
    }
    const parts=[plural(cards.length,'fiche'),plural(found,'portrait')];
    if(teams.length)parts.push(format(teams.length)+(teams.length>1?' bandeaux':' bandeau')+' de vitesse');
    if(ko)parts.push(ko+' K.O.');
    $('counts').textContent=parts.join('  ·  ');
    detail.classList.toggle('warn',!messages.hidden);
  }
  function render(){
    clearTimeout(timer);
    reset();
    if(!input.value.trim()){add(frame,'p','Colle le code d’un combat ou choisis un exemple.','empty');return}
    if(!hud&&!loadError){add(frame,'p','Chargement du HUD…','empty');return}
    let parsed;
    try{parsed=window.LectureCombat.lire(document,input.value)}
    catch(e){note(e.message);add(frame,'p','Aperçu indisponible pour cet extrait.','empty');return}
    const {post,ignorees}=parsed;
    if(ignorees)note('Aperçu simplifié. Les liens sont inactifs et les attributs ou contenus non pris en charge sont ignorés.');
    for(const image of post.querySelectorAll('img.image-combat')){
      image.onerror=()=>{
        if(!frame.contains(image))return;
        const label=document.createElement('span');
        label.className='image-indisponible';
        label.textContent='Image indisponible'+(image.alt?' · '+image.alt:'');
        image.replaceWith(label);
      };
    }
    if(!hud){
      note('Le HUD n’a pas pu être chargé. Le message reste disponible.');
      const retry=add(messages,'button','Réessayer');retry.onclick=load;
      frame.append(post);return;
    }
    try{
      const strict=hud.enhancePost(post);
      if(!strict){
        const isolated=!hud.refused(post)&&!post.querySelector('.bestiaire-séparation')&&hud.enhance(post,{showLegend:true});
        if(hud.refused(post)){
          note('Structure ambiguë. Le HUD laisse tout le message dans sa présentation d’origine. Vérifie les séparations et les lignes de statistiques.');
          frame.append(post);
          return;
        }else if(isolated){
          note('Aperçu isolé. Pour activer le HUD sur le forum, le message doit aussi contenir un repère de combat, par exemple un séparateur « Contre » ou une vitesse d’équipe.');
        }else{
          hud.restore(post);
          note('Aucune fiche reconnue. Colle le HTML de l’arbitre avec le nom, la vitalité, la vitesse puis les dégâts. Les citations et les blocs de code sont ignorés.');
        }
      }
      analyse(post);
      if(!draw)hud.restore(post);
      if(post.textContent.trim())frame.append(post);else add(frame,'p','Aucun contenu à afficher.','empty');
    }catch{
      reset();note('Ce message n’a pas pu être interprété. Vérifie les balises ou essaie un seul tour.');
      add(frame,'p','Aperçu indisponible.','empty');
    }
  }
  function edit(value,id){
    choice.value=id;input.value=value;input.scrollTop=0;input.scrollLeft=0;
    $('help').textContent=byId.get(id)?.note||'Le rendu se met à jour pendant la saisie. « Original » affiche le message sans le HUD.';
    highlight();render();
  }
  function remember(){
    undo={value:input.value,id:current};$('undo').hidden=false;
    if(!current)draft=input.value;
  }
  const requested=new URL(location.href).searchParams.get('exemple');
  let current=byId.has(requested)?requested:examples[0].id;
  choice.onchange=()=>{
    remember();current=choice.value;
    edit(byId.get(current)?.html??draft,current);
  };
  $('clear').onclick=()=>{remember();current='';draft='';edit('','');input.focus()};
  $('undo').onclick=()=>{
    if(!undo)return;
    current=undo.id;edit(undo.value,current);
    $('undo').hidden=true;undo=null;
  };
  input.oninput=()=>{
    choice.value=current='';draft=input.value;
    $('undo').hidden=true;undo=null;
    $('help').textContent='Le rendu se met à jour pendant la saisie. « Original » affiche le message sans le HUD.';
    highlight();clearTimeout(timer);timer=setTimeout(render,180);
  };
  input.onpaste=event=>{
    const data=event.clipboardData?.getData('text/plain');
    if(!data)return;
    const replace=current&&input.selectionStart===input.selectionEnd&&/<(?:strong|span|div)\b/i.test(data);
    if(data.length+(replace?0:input.value.length-(input.selectionEnd-input.selectionStart))>100000){
      event.preventDefault();note('Ce collage dépasse 100 000 caractères. Essaie un seul tour de combat.');return;
    }
    if(replace)input.select();
  };
  $('copy').onclick=async()=>{
    const label=$('copy').querySelector('span');
    try{await navigator.clipboard.writeText(input.value);label.textContent='Code copié'}
    catch{input.focus();input.select();label.textContent='Ctrl + C pour copier'}
    clearTimeout(copyTimer);copyTimer=setTimeout(()=>{label.textContent='Copier le code'},2400);
  };
  function pair(a,b,onChange){
    for(const id of [a,b])$(id).onclick=()=>{
      $(a).setAttribute('aria-pressed',String(id===a));$(b).setAttribute('aria-pressed',String(id===b));
      onChange(id===a);
    };
  }
  pair('draw','native',value=>{draw=value;render()});
  pair('wide','small',value=>frame.classList.toggle('mobile',!value));
  async function json(path,signal){
    const response=await fetch(new URL(path,base),{cache:'no-store',credentials:'omit',redirect:'error',signal});
    if(!response.ok)throw Error('Indisponible');
    return response.json();
  }
  async function load(){
    loadError=false;
    const control=new AbortController(),script=document.createElement('script');
    const timer=setTimeout(()=>control.abort(),12000);
    try{
      render();
      const cfg=await json('config.json',control.signal);
      if(cfg.schema!==1||!/^[a-zA-Z0-9._-]{1,80}$/.test(cfg.revision))throw Error();
      const revision=cfg.revision;
      script.setAttribute('data-simulateur','');
      script.src=new URL('hud.js?v='+revision,base).href;
      const ready=new Promise((ok,fail)=>{
        control.signal.addEventListener('abort',fail,{once:true});
        script.onload=ok;script.onerror=fail;document.head.append(script);
      });
      const [data]=await Promise.all([json('data/portraits.json?v='+revision,control.signal),ready]);
      hud=script.duralasPreview(data,base.href,revision);
      registry=new Map(data.portraits.map(p=>[p.name,p.id]));
    }catch{loadError=true}
    finally{clearTimeout(timer);script.remove();render()}
  }
  edit(byId.get(current).html,current);
  load();
})(window,document);
