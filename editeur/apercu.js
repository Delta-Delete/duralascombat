/* Atelier — le même moteur lit le collage et dessine chaque aperçu.
   Les données de séance ne contiennent ni nœud du collage ni lien importé. */
(function(global){
  'use strict';
  function ouvrir(document){
    const script=document.getElementById('atelier-moteur');
    const sources=global.DuralasSources,lecture=global.LectureCombat;
    if(typeof script?.duralasPreview!=='function'||typeof sources?.useHUD!=='function'||
       typeof sources.readTrait!=='function'||typeof lecture?.lire!=='function')
      throw Error('Lecteur de combat indisponible. Recharge la page.');
    const url=new URL(script.src);
    const base=new URL('./',url).href,revision=url.searchParams.get('v');
    const moteur=registre=>script.duralasPreview(registre,base,revision);
    const lecteur=moteur({version:1,portraits:[]});
    if(typeof lecteur?.setAbilityClasses!=='function')throw Error('Moteur de combat incomplet. Recharge la page.');
    sources.useHUD(lecteur);

    function coller(texte,modele){
      if(typeof texte!=='string'||!texte.trim()||texte.length>250000)
        throw Error('La fiche est vide ou trop volumineuse.');
      // Conserver les lecteurs spécialisés des feuilles, du bestiaire et du texte.
      // Le template reste inerte, y compris si un collage contient des images.
      if(!texte.includes('<'))return sources.parse(texte,modele);
      const test=document.createElement('template');
      test.innerHTML=texte;
      const doc=test.content;
      if(doc.querySelector('article.creature-card')||!doc.querySelector('strong.vitalité,span.vitalité'))
        return sources.parse(texte,modele);
      const {post}=lecture.lire(document,texte,{hud:lecteur,images:false});
      // Un libellé vide (« aucune ») disparaît au rendu. Garder sa référence
      // pour distinguer cet effacement volontaire d’un collage des stats seules.
      const titres=[...post.querySelectorAll('.bestiaire-champ')].filter(n=>/^capacités? spéciales?\s*:?$/i.test(n.textContent.trim()));
      const nb=lecteur.enhance(post);
      if(nb>1)throw Error('Colle une seule fiche de combat à la fois.');
      const carte=post.querySelector('[data-fdc]');
      const incomplet=()=>{throw Error('Impossible d’isoler la fiche. Colle le nom, les trois statistiques et les capacités d’un seul combattant.')};
      if(nb!==1||!carte||carte.matches('[data-partial],[data-fdc-ambiguous-heading],[data-fdc-warning]')||post.querySelector('.vitalité:not([data-fdc] *)'))incomplet();
      const nom=carte.querySelector(':scope > .fdc-head > strong');
      if(!nom||![modele.name,modele.sourceName,...(modele.aliases||[])].some(n=>n&&lecteur.key(n)===lecteur.key(nom.textContent)))
        throw Error('Le nom de la fiche ne correspond pas au portrait sélectionné.');

      // Mesures strictement bornées à la carte retenue. Un bandeau d’équipe
      // ou une liste de règles avant la fiche n’en font jamais partie.
      const mesures=carte.querySelector(':scope > .fdc-head > .fdc-stats');
      if(!mesures)incomplet();
      function champ(cle){
        const valeurs=mesures.querySelectorAll(':scope > .'+cle);
        if(valeurs.length!==1)incomplet();
        const n=valeurs[0],value=n.textContent.trim();
        if(!value||value.length>128)incomplet();
        const protections=['all','anti-malus','anti-bonus'].filter(c=>n.classList.contains(c));
        const barre=n.querySelector('s,del,strike');
        return {value,protections,barre:!!barre&&barre.textContent.trim()===value};
      }
      const champs=['vitalité','vitesse','dégâts'].map(champ);
      const aura=mesures.querySelector(':scope > .aura')?champ('aura'):null;
      const lignes=Array.from(carte.querySelectorAll(':scope > ul > li,:scope > ol > li'));
      if(lignes.length>120)throw Error('Trop de capacités. Colle une seule fiche.');
      const rubrique=carte.dataset.empty&&titres.some(n=>!post.contains(n));
      const traits=lignes.filter(li=>li.dataset.fdcLegacyState!=='empty').map(li=>{
        const [titre,desc,etat]=sources.readTrait(li);
        const barre=li.querySelector('s,del,strike');
        const barree=!!barre&&barre.textContent.trim()===li.textContent.trim();
        // L’état vide est réservé au thème du forum. Les classes de cette
        // ligne ont déjà été filtrées par LectureCombat.
        return [titre,desc,etat,barree,true,etat?'':li.className];
      });
      // Pour un collage limité aux statistiques, garder les capacités choisies.
      return {stats:champs.map(c=>c.value),champs,aura,traits:lignes.length||rubrique?traits:modele.traits||[]};
    }

    function afficher(box,{portrait,nom,teinte,opacity,fiche,traits}){
      // Les images locales restent dans l’éditeur. Le registre public ne
      // valide que des URL du site ou HTTPS, jamais une URL data: importée.
      const local=portrait.src.startsWith('data:');
      const p={...portrait,name:nom,aliases:[],src:local?'':portrait.src};
      const hud=moteur({version:1,opacity,portraits:[p]});
      // Pendant l’ouverture ou une comparaison, le panneau est parfois
      // masqué ou inert. Préparer hors document avant l’unique remplacement.
      const message=document.createElement('div');
      message.className='postbody';
      if(local){
        hud.portrait(nom,portrait.src,portrait.ratio);
        hud.tune(message,nom,p);
      }
      function tag(parent,kind,css,text){
        const el=document.createElement(kind);
        if(css)el.className=css;
        if(text!==undefined)el.textContent=text;
        parent.append(el);
        return el;
      }
      const classe=portrait.category==='bestiaire'?teinte+' bestiaire-nom':teinte;
      tag(message,'strong',classe,nom);
      function addStat(cle,libelle,champ){
        if(libelle){tag(message,'br');tag(message,'span','bestiaire-champ',libelle)}
        message.append(' : ');
        const stat=tag(message,'strong',[cle,...(champ.protections||[])].join(' '));
        if(champ.barre)tag(stat,'s','',champ.value);
        else stat.textContent=champ.value;
      }
      const valeurs=fiche?.champs||(fiche?.stats||[1000,250,250]).map(value=>({value}));
      addStat('vitalité','',valeurs[0]);
      addStat('vitesse','Vitesse',valeurs[1]);
      addStat('dégâts','Dégâts',valeurs[2]);
      if(fiche?.aura)addStat('aura','Aura',fiche.aura);
      if(traits.length){
        tag(message,'br');tag(message,'span','bestiaire-champ','Capacités spéciales');message.append(' : ');
        const ul=tag(message,'ul');
        for(const [titre,desc,etat,barre,resolu,theme] of traits){
          // Une fois les liens et sous-listes retirés, leur texte ne doit pas
          // apporter de nouvel état à une ligne déjà lue dans son contexte.
          const classes=resolu?etat:hud.abilityClasses(etat||'',[titre,desc].join(' '));
          const li=tag(ul,'li',classes?'capacité_spéciale '+classes:theme);
          if(resolu&&classes)hud.setAbilityClasses(li,classes);
          const parent=barre?tag(li,'s'):li;
          tag(parent,'em','',titre);
          if(desc)parent.append(' : '+desc);
        }
      }
      hud.enhance(message);
      box.replaceChildren(...message.childNodes);
      return hud;
    }
    return Object.freeze({coller,afficher});
  }
  global.ApercuPortrait=Object.freeze({ouvrir});
})(window);
