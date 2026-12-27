  // La trace n'existe que pendant une demande explicite du simulateur.
  // Les reprises d'archives peuvent essayer plusieurs lecteurs avant de réussir.
  let previewTrace;
  function tracePreview(root,read){
    const previous=previewTrace;
    previewTrace={root,fields:new WeakMap(),reader:'',reason:''};
    try{return read(previewTrace)}
    finally{previewTrace=previous}
  }
  function readerResult(root,count,reader){
    if(count&&previewTrace?.root===root)previewTrace.reader=reader;
    return count;
  }
  function previewRejection(root,reason){
    // Un rejet générique lors d'une seconde tentative ne doit pas
    // effacer le motif précis de la première lecture.
    if(reason&&previewTrace?.root===root)previewTrace.reason=reason;
  }
  function previewField(root,hp,reason){
    if(previewTrace?.root===root)previewTrace.fields.set(hp,reason);
  }
