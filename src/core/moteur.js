  // Une instance par registre. Le pilote choisit le mode une fois, à la création.
  function moteur(portraits,initialOpacity,preview=false,diagnostic){
    // Les fonctions partagent la portée de cette instance. Les appels
    // de démarrage suivent les déclarations de tous les domaines.
    // @include parser/noeuds.js
    // @include parser/combattant.js
    // @include portraits/identites.js
    // @include portraits/homonymes.js
    // @include portraits/illustration.js
    // @include portraits/surcharge.js
    // @include stats/statut.js
    // @include stats/lecture.js
    // @include stats/zero.js
    // @include stats/note-capture.js
    // @include stats/apprivoisement.js
    // @include abilities/marqueurs.js
    // @include abilities/statuts.js
    // @include abilities/listes-libres.js
    // @include abilities/texte-brut.js
    // @include abilities/effets-explicites.js
    // @include abilities/bonus-replies.js
    // @include abilities/limites-texte.js
    // @include abilities/lecture.js
    // @include abilities/continuations.js
    // @include abilities/suites.js
    // @include abilities/tours.js
    // @include abilities/etats.js
    // @include fighters/entete.js
    // @include fighters/invocations.js
    // @include fighters/protections.js
    // @include fighters/initiative-totem.js
    // @include fighters/vitalite-seule.js
    // @include fighters/cas-particuliers.js
    // @include fighters/groupe.js
    // @include teams/bandeau.js
    // @include teams/calcul.js
    // @include detection/separateurs.js
    // @include detection/contexte.js
    // @include detection/triplets.js
    // @include detection/autonomie.js
    // @include detection/libelles.js
    // @include detection/rencontre.js
    // @include detection/recit.js
    // @include detection/visibilite.js
    // @include detection/publication.js
    // @include formats/camp-texte.js
    // @include formats/tours.js
    // @include formats/capitaines.js
    // @include formats/tournoi.js
    // @include formats/tours-structures.js
    // @include legacy/index.js
    // @include render/elements.js
    // @include render/fiche.js
    // @include render/liens.js
    // @include render/titres.js
    // @include render/butin.js
    // @include render/combat.js
    // @include render/legende.js
    // @include render/titres-fiches.js
    // @include diagnostics/trace.js
    // @include diagnostics/vitesses-anciennes.js
    // @include diagnostics/anomalies.js
    // @include diagnostics/validation.js
    // @include diagnostics/apercu.js
    // @include diagnostics/forum.js
    // @include core/restauration.js
    // @include core/conversion.js
    // @include core/message.js
    // @include core/lecture.js
    loadPortraits(portraits,initialOpacity);
    // Le pilote garde la lecture instrumentée hors de l’API publique.
    if(diagnostic){
      diagnostic.read=diagnoseForum;
      diagnostic.cardAt=(post,position)=>ownedCards(post)[position-1];
    }
    // Ces aides de lecture ne sont exposées qu’aux outils de prévisualisation.
    const previewAPI=preview?{
      diagnose:diagnosePreview,
      diagnosticTexts,
      isHidden:n=>hiddenElement(n,n.getAttribute('style')||''),
      isReserved:n=>n.matches(untouched),
      isAbilityClass:name=>typeof name==='string'&&powerTokens.has(name.normalize('NFC').toLowerCase()),
      abilityClasses,setAbilityClasses,
      abilityClassesFor:item=>powerClasses.get(ornaments.has(item)&&item.dataset.fdcState||abilityState(item))||''
    }:{};
    return Object.freeze({...previewAPI,
      enhance:(root,options)=>beforeReading(root,options,enhance),
      enhancePost:(root,{fiche=false}={})=>enhancePost(root,{fiche,preview}),
      hasTitles,restore,refused:root=>refused.has(root),compare,portrait,key,tune,identify,getProfile,toneDefaults});
  }
