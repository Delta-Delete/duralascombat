  // @include formats/champs.js
  // @include formats/duels.js
  // @include formats/apprivoisement.js
  // Dernier recours pour des tours autonomes dont le titre donne les deux
  // acteurs. Valider les fiches et leurs limites avant toute modification.
  function readStructuredTurns(root){
    const block=root.firstElementChild;
    if(!is(block,'div')||block.attributes.length)return 0;
    const title=block.querySelector('div.titre');
    if(!title||title.parentElement!==block||!turnElement(title,'div','titre')||
       title.textContent.length>180||!visibleMarker(title,root))return 0;
    const heading=key(title.textContent);
    let read;
    if(heading.startsWith('[duel] '))read=unmarkedOpponent;
    else if(heading.startsWith('[auto-duel] '))read=bracedCapture;
    else if(heading.startsWith('[auto-domptage] '))read=companionTaming;
    else if(heading.startsWith('[apprivoisement - auto géré] '))read=labelledTaming;
    else if(heading.includes(' contre ')&&block.querySelector('span.bestiaire-chamap'))read=misspelledSpeed;
    if(!read||!archiveContext(root)||!newFormatAllowed(root)||publishedBefore2024(root)||
       unsafe([block])||block.querySelector(reservedZones)||rawOpening.test(block.textContent)||
       block.querySelectorAll('.titre').length!==1)return 0;
    const hp=Array.from(block.querySelectorAll('.vitalité')),count=read===companionTaming?3:2;
    if(hp.length!==count||block.querySelectorAll('.vitesse,.dégâts').length!==count*2||
       hp.some(n=>!turnElement(n,'strong','vitalité')||!visibleMarker(n,root))||
       !Array.from(root.childNodes).every(n=>n===block||neutralBreak(n)||
         is(n,'.clear,.signature_div,.post-signature,.gensmall,.edited')))return 0;
    const turn=read(title,heading,hp);
    if(!turn)return 0;
    try{
      turn.release?.();
      const cards=turn.rows.map(row=>{
        // Les libellés de fiche et la coquille « chamap » désignent le même
        // champ. Ne toucher qu'aux étiquettes déjà vérifiées de cette ligne.
        for(const label of [row.label,...row.fields.map(f=>f.label)]){
          if(!label||label.className==='bestiaire-champ')continue;
          const original=label.className;
          saveRepair(root,()=>{label.className=original});
          label.className='bestiaire-champ';
        }
        const card=build(row);
        if(row.gauge){
          // Garder le nombre, son nœud et ses écouteurs, sans l'icône de PV.
          const {source,prefix}=row.gauge;
          saveRepair(root,()=>{source.className='vitalité'});
          source.removeAttribute('class');
          row.health.val.replaceChildren(...prefix,source);
        }
        return card;
      });
      recognizeZeroKO(cards,false);
      decorateTitle(title,cards);
      if(turn.divider)decorate(turn.divider,'data-fdc-versus');
      for(const team of turn.teams||[])banner(root,[team],true,null,team.textContent.trim().match(plainTeam));
      return finishArchive(root,cards);
    }catch(error){restore(root);throw error}
  }
