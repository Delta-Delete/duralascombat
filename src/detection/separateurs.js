  // Frontières communes aux fiches, aux camps et aux archives, avant et après conversion.
  const versus=s=>/^(contre|versus|vs\.?)\s*:?$/i.test((s||'').trim());
  const legacyRule='.bestiaire-séparation';
  const inlineRule=n=>is(n,'div[style],center[style]')&&
    /(?:^|;)\s*border-bottom\s*:\s*\d+(?:\.\d+)?px\s+solid\b/i.test(n.getAttribute('style'))&&versus(n.textContent);
  const simpleRule=n=>Array.from(n.querySelectorAll('*')).every(el=>is(el,'br,center,div[align],div:not([class])')&&
    Array.from(el.attributes).every(a=>a.name==='align'||a.name==='style'));
  const opposition=n=>is(n,'div.titre2,div.combat-séparation,div.bestiaire-séparation')||inlineRule(n);
  const historical='div.titre2,div.combat-séparation,div.bestiaire-séparation,div[style],center[style]';
  const boundary=n=>is(n,'.combat-séparation,.bestiaire-séparation,[data-fdc-camp],[data-fdc-versus],hr,[data-fdc-team],.signature,.post-signature,.signature_div') ||
    ((n?.nodeType===3||is(n,'div[align="center"]'))&&originals.get(step(n,'previousSibling'))?.mirageEnd===n)||
    (is(n,'.titre2')&&versus(n.textContent))||inlineRule(n)||
    (is(n,'img')&&(versus(n.getAttribute('alt'))||versus(n.getAttribute('title')))) ||
    ((n?.nodeType===3||is(n,'em,b,i,strong,span'))&&versus(n.textContent)) ||
    (is(n,'u,b')&&/^butin\b/i.test(n.textContent.trim()));
