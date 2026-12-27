  // Lire le collage une seule fois. Comme auparavant, l'aperçu isolé est
  // permis uniquement en l'absence de refus et de séparation de bestiaire.
  function diagnosePreview(root){
    return tracePreview(root,trace=>{
      const positions=new Map(Array.from(root.querySelectorAll('.vitalité'),(hp,i)=>[hp,i+1]));
      const strict=enhancePost(root,{fiche:false,preview:true});
      const isolated=!strict&&!refused.has(root)&&!root.querySelector('.bestiaire-séparation')&&
        beforeReading(root,{showLegend:true},enhance);
      const count=strict||isolated||0;
      const declined=!count&&refused.has(root);
      if(!count&&!declined)restore(root);
      // Seuls les repères encore visibles hors des éléments pris en charge
      // méritent une relecture. Ne pas assimiler un PV isolé à un personnage.
      const outside=n=>active(n)&&!concealed(n,root)&&!n.closest(
        'li,[data-fdc-team],[data-fdc-effect],[data-fdc-loot],[data-fdc-legend],[data-fdc-powers]');
      const remaining=[];
      for(const hp of root.querySelectorAll('.vitalité')){
        if(!outside(hp)||effect(hp))continue;
        const reason=!is(hp,vital)?'tag':!stat(hp)?'health':trace.fields.get(hp)||'';
        remaining.push({position:positions.get(hp),reason});
      }
      const labelsLeft=Array.from(root.querySelectorAll(header)).filter(n=>
        outside(n)&&/^(vitesse|dégâts?|absorption|soins?)$/.test(trim(n.textContent))).length;
      return {count,isolated:!!isolated,declined,reader:strict?trace.reader:'',
        reason:declined?trace.reason:'',remaining,labelsLeft,
        partial:!!count&&partialArchives.has(root),
        unconverted:count?unconvertedFighters(root):[]};
    });
  }
