  // Le préfiltre, les titres et les PV partagent une seule graphie. Le
  // motif à intégrer aux règles de vitalité ne porte pas les bornes du titre.
  const outsideCombat=(()=>{
    const outsideWords=/hors(?:[\s\p{Pd}]+d[eu])?[\s\p{Pd}]+combat/u;
    const expression=new RegExp(String.raw`(?:^|[^\p{L}\p{N}_])`+outsideWords.source+String.raw`(?![\p{L}\p{N}_])`,'giu');
    return Object.freeze({
      words:outsideWords.source,
      strip:text=>text.replace(expression,' '),
      matches:text=>text.search(expression)!==-1
    });
  })();

  // Retirer la mention narrative en conservant les autres indices du titre.
  function isCombatTitle(text){
    return /(?:^|[^\p{L}\p{N}_])(?:combat|duel|vs|versus|tour\s*\d+|t\.?\s*\d+)(?![\p{L}\p{N}_])/iu.test(outsideCombat.strip(text));
  }

  const lootHeading=/^\s*butins?\s*(?:[?:]\s*)?(?:au choix\s*[:?]?)?\s*$/iu;
