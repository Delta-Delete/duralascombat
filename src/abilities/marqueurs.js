  // Un libellé complet et isolé vaut « aucune ». Ne pas absorber une
  // annotation, une image ou un lien qui suivrait le texte.
  const noSkills=/^\s*:?\s*(?:aucun(?:e|es)?(?:\s+(?:capacit[ée]s?(?:\s+spéciales?)?|bonus))?|néant)\s*\.?\s*$/iu;
  const marker=t=>noSkills.test(t)||/^\s*:?\s*\/(?:\s*\/)+\s*$/.test(t)||/^\s*:?\s*(?:\.{2,}|…|\/|[-–—]|aucune\.?)\s*(?::\s*(?:\.{2,}|…|\/)?)?\s*$/i.test(t);
  const liSelector='li.capacité_spéciale,li.capacité_spéciale_active,li.capacité-spéciale,li.capacité_spéciale_utilisée,li.capacité_spéciale_imblocable';
  const duplicateLabels=new WeakMap();
  // Certaines limites ne sont vérifiables qu'avant la conversion du premier
  // combattant. Chaque préparation retire ses entrées à la restauration.
  const preparedAbilityRows=new WeakMap();
  const legacyTag=n=>is(n,'span.fdc-legacy-line')||/^li=(["'])capacité-spéciale\1$/iu.test(n?.localName||'');
  const star=n=>n?.nodeType===3&&/^\s*\*\s*$/.test(n.data);
  const simpleTitle=n=>is(n,'em')&&!n.children.length&&!!n.textContent.trim();
  const description=n=>n?.nodeType===3&&/^\s*:\s*\S/.test(n.data);
  const abilityHeading=n=>is(n,header)&&n.attributes.length===1&&!n.children.length&&
    /^capacités? spéciales?$/.test(trim(n.textContent));
  const abilityText=(n,re)=>n?.nodeType===3&&re.test(n.data.trim());
  function mirageAbility(li){
    const title=li.firstElementChild;
    return is(title,'em')&&!title.children.length&&trim(title.textContent)==='mirage'&&
      !displayHidden(title)&&!title.closest('.spoiler,.spoiler_content,blockquote,[data-fdc-ignore]');
  }
