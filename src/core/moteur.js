  function moteur(portraits,opacity){
    const window={DuralasPortraits:portraits,DuralasOpacity:opacity};
    /* Dùralas • pilote de lecture. Ne touche jamais à l'éditeur ni au texte enregistré. */
(function (global) {
  'use strict';
  if (global.DuralasHUD) return;
  // @include portraits/identites.js
  // @include portraits/homonymes.js
  // @include portraits/illustration.js
  // @include parser/noeuds.js
  // @include stats/statut.js
  // @include parser/champs.js
  // @include fighters/entete.js
  // @include stats/lecture.js
  // @include abilities/marqueurs.js
  // @include abilities/statuts.js
  // @include legacy/capacites.js
  // @include abilities/lecture.js
  // @include abilities/suites.js
  // @include parser/combattant.js
  // @include render/elements.js
  // @include render/fiche.js
  // @include render/liens.js
  // @include teams/bandeau.js
  // @include render/titres.js
  // @include fighters/protections.js
  // @include fighters/vitalite-seule.js
  // @include teams/calcul.js
  // @include fighters/cas-particuliers.js
  // @include legacy/camp-texte.js
  // @include render/butin.js
  // @include stats/zero.js
  // @include render/combat.js
  // @include abilities/etats.js
  // @include diagnostics/anomalies.js
  // @include render/legende.js
  // @include core/restauration.js
  // @include legacy/captures.js
  // @include legacy/suites-duel.js
  // @include legacy/illusions.js
  // @include legacy/terrain.js
  // @include legacy/listes.js
  // @include legacy/groupes.js
  // @include legacy/quetes.js
  // @include legacy/duels.js
  // @include legacy/listes-duel.js
  // @include core/conversion.js
  // @include render/titres-fiches.js
  // @include legacy/aura.js
  // @include legacy/adresses.js
  // @include legacy/ciblage.js
  // @include legacy/listes-ciblees.js
  // @include legacy/renforts-cibles.js
  // @include legacy/limites.js
  // @include legacy/acteurs.js
  // @include legacy/arene.js
  // @include legacy/vaisseaux.js
  // @include core/message.js
  // @include legacy/formats-duel.js
  // @include legacy/retraits.js
  // @include legacy/reprise.js
  // @include legacy/couleurs.js
  // @include legacy/archives-ciblees.js
  // @include detection/visibilite.js
  // @include core/lecture.js
  // @include portraits/surcharge.js
  // Ces aides de lecture ne sont exposées qu’aux outils de prévisualisation.
  const previewAPI=script.hasAttribute?.('data-simulateur')?{
    isHidden:n=>hiddenElement(n,n.getAttribute('style')||''),
    isReserved:n=>n.matches(untouched),
    isAbilityClass:name=>typeof name==='string'&&powerTokens.has(name.normalize('NFC').toLowerCase()),
    abilityClasses,setAbilityClasses,
    abilityClassesFor:item=>powerClasses.get(ornaments.has(item)&&item.dataset.fdcState||abilityState(item))||''
  }:{};
  global.DuralasHUD=Object.freeze({...previewAPI,
    enhance:(root,options)=>beforeReading(root,options,enhance),
    enhancePost:(root,options)=>beforeReading(root,options,enhancePost),
    hasTitles,restore,refused:root=>refused.has(root),compare,portrait,key,tune,identify,getProfile,toneDefaults});
})(window);

    return window.DuralasHUD;
  }
