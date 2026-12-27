  // Une instance par registre. Le pilote choisit le mode une fois, à la création.
  function moteur(portraits,initialOpacity,preview=false){
    // @include diagnostics/trace.js
    // @include parser/noeuds.js
    // @include portraits/identites.js
    loadPortraits(portraits,initialOpacity);
    // @include portraits/homonymes.js
    // @include portraits/illustration.js
    // @include stats/statut.js
    // @include detection/separateurs.js
    // @include detection/contexte.js
    // @include fighters/entete.js
    // @include stats/lecture.js
    // @include abilities/marqueurs.js
    // @include abilities/statuts.js
    // @include abilities/listes-libres.js
    // @include abilities/texte-brut.js
    // @include abilities/effets-explicites.js
    // @include abilities/bonus-replies.js
    // @include legacy/capacites.js
    // @include abilities/limites-texte.js
    // @include abilities/lecture.js
    // @include abilities/continuations.js
    // @include abilities/suites.js
    // @include parser/combattant.js
    // @include render/elements.js
    // @include render/fiche.js
    // @include render/liens.js
    // @include teams/bandeau.js
    // @include render/titres.js
    // @include fighters/invocations.js
    // @include fighters/protections.js
    // @include fighters/initiative-totem.js
    // @include fighters/vitalite-seule.js
    // @include teams/calcul.js
    // @include fighters/cas-particuliers.js
    // @include formats/camp-texte.js
    // @include render/butin.js
    // @include stats/zero.js
    // @include abilities/tours.js
    // @include formats/tours.js
    // @include fighters/groupe.js
    // @include render/combat.js
    // @include abilities/etats.js
    // @include diagnostics/vitesses-anciennes.js
    // @include diagnostics/anomalies.js
    // @include render/legende.js
    // @include core/restauration.js
    // @include detection/triplets.js
    // @include legacy/preuves.js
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
    // @include detection/autonomie.js
    // @include legacy/ciblage.js
    // @include detection/libelles.js
    // @include legacy/listes-ciblees.js
    // @include legacy/renforts-cibles.js
    // @include legacy/limites.js
    // @include legacy/acteurs.js
    // @include legacy/arene.js
    // @include legacy/vaisseaux.js
    // @include legacy/expeditions.js
    // @include legacy/tempete.js
    // @include legacy/roles-anciens.js
    // @include legacy/noms-duel.js
    // @include legacy/classes-duel.js
    // @include legacy/livre.js
    // @include legacy/partitions.js
    // @include legacy/isonade.js
    // @include legacy/ritournelle.js
    // @include stats/note-capture.js
    // @include legacy/capitaines.js
    // @include legacy/capture-duo.js
    // @include legacy/chasses.js
    // @include stats/apprivoisement.js
    // @include legacy/jauges.js
    // @include legacy/prises.js
    // @include legacy/capture-couleurs.js
    // @include legacy/defis.js
    // @include legacy/limites-combats.js
    // @include legacy/oppositions.js
    // @include legacy/fjords.js
    // @include legacy/indications.js
    // @include legacy/mirages.js
    // @include legacy/nord.js
    // @include legacy/div-imbriques.js
    // @include legacy/doubles-anciens.js
    // @include legacy/renforts-nord.js
    // @include legacy/tarots.js
    // @include legacy/capacites-barre.js
    // @include legacy/paquets-anciens.js
    // @include legacy/quete-nord.js
    // @include legacy/saltimbanques.js
    // @include legacy/tours-maritimes.js
    // @include legacy/preparation.js
    // @include legacy/clan.js
    // @include legacy/hybrides.js
    // @include legacy/autogestion.js
    // @include legacy/durees.js
    // @include formats/tournoi.js
    // @include legacy/terrain-marin.js
    // @include legacy/valeurs-anciennes.js
    // @include detection/rencontre.js
    // @include core/message.js
    // @include legacy/formats-duel.js
    // @include legacy/retraits.js
    // @include legacy/reprise.js
    // @include legacy/pouvoirs.js
    // @include legacy/bonus-colores.js
    // @include legacy/bonus-historiques.js
    // @include legacy/lignes-colorees.js
    // @include legacy/kanaan.js
    // @include legacy/couleurs.js
    // @include legacy/archives-ciblees.js
    // @include detection/visibilite.js
    // @include detection/publication.js
    // @include formats/tours-structures.js
    // @include core/lecture.js
    // @include portraits/surcharge.js
    // @include diagnostics/apercu.js
    // Ces aides de lecture ne sont exposées qu’aux outils de prévisualisation.
    const previewAPI=preview?{
      diagnose:diagnosePreview,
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
