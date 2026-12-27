  // La trace n'existe que pendant un diagnostic explicite, dans le
  // simulateur ou sur le forum. Elle ne survit pas à la lecture du message.
  // Les reprises d'archives peuvent essayer plusieurs lecteurs avant de réussir.
  let readingTrace;
  function traceReading(root,read){
    const previous=readingTrace;
    readingTrace={root,fields:new WeakMap(),reader:'',reason:''};
    try{return read(readingTrace)}
    finally{readingTrace=previous}
  }
  function readerResult(root,count,reader){
    if(count&&readingTrace?.root===root)readingTrace.reader=reader;
    return count;
  }
  function traceRejection(root,reason){
    // Un rejet générique lors d'une seconde tentative ne doit pas
    // effacer le motif précis de la première lecture.
    if(reason&&readingTrace?.root===root)readingTrace.reason=reason;
  }
  function traceField(root,hp,reason){
    if(readingTrace?.root===root)readingTrace.fields.set(hp,reason);
  }
  // Un repère hors fiche ne désigne pas nécessairement un combattant.
  function outsideCard(n,root){
    return active(n)&&!concealed(n,root)&&!n.closest(
      'li,[data-fdc-team],[data-fdc-effect],[data-fdc-loot],[data-fdc-legend],[data-fdc-powers]');
  }
  function diagnosticLabel(n){
    return /^(vitesse|dégâts?|absorption|soins?)$/.test(trim(n.textContent));
  }
  function diagnosticField(hp,position,trace){
    const reason=!is(hp,vital)?'tag':!stat(hp)?'health':trace.fields.get(hp)||'';
    return {position,reason};
  }
