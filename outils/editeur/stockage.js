/* Un registre local par origine. Une révision évite d'écraser un autre onglet. */
(function(global){
  'use strict';
  const base='duralas-hud-atelier-v25', key='registre', store='atelier';
  const conflict='Un autre onglet a changé le registre. Exporte ta copie JSON avant de recharger cette page.';
  function openDatabase(){
    return new Promise((resolve,reject)=>{
      const req=global.indexedDB.open(base,1);
      req.onupgradeneeded=()=>req.result.createObjectStore(store);
      req.onerror=()=>reject(req.error);
      req.onblocked=()=>reject(Error('Accès au stockage bloqué.'));
      req.onsuccess=()=>resolve(req.result);
    });
  }
  async function open(){
    let db,local,revision=0,origins=[],followOpacity=false;
    function readRecord(value){
      revision=value?.revision||0;
      origins=value?.bases||[];
      followOpacity=value?.followOpacity===true;
      return value?.data;
    }
    try{db=await openDatabase()}catch{
      try{local=global.localStorage;local.getItem(base)}catch{local=null}
    }
    function run(data,bases,follow){
      return new Promise((resolve,reject)=>{
        const tx=db.transaction(store,data?'readwrite':'readonly');
        const table=tx.objectStore(store);
        const req=table.get(key);
        let value,changed=false;
        tx.oncomplete=()=>resolve(readRecord(value));
        tx.onabort=()=>reject(Error(changed?conflict:'Enregistrement local impossible. Exporte une sauvegarde JSON.'));
        req.onsuccess=()=>{
          value=req.result;
          if(!data)return;
          if((value?.revision||0)!==revision){changed=true;tx.abort();return}
          value={revision:revision+1,data,bases,followOpacity:follow};
          table.put(value,key);
        };
      });
    }
    return {
      available:!!(db||local),
      get origins(){return origins},
      get followOpacity(){return followOpacity},
      async read(){
        if(db)return run();
        const value=local&&JSON.parse(local.getItem(base));
        return readRecord(value);
      },
      async write(data,bases=[],follow=false){
        if(db)return run(data,bases,follow);
        if(!local)throw Error('Stockage local indisponible. Exporte une sauvegarde JSON avant de quitter.');
        const old=JSON.parse(local.getItem(base));
        if((old?.revision||0)!==revision)throw Error(conflict);
        const record={revision:revision+1,data,bases,followOpacity:follow};
        try{local.setItem(base,JSON.stringify(record));readRecord(record)}
        catch{throw Error('Stockage local saturé. Exporte une sauvegarde JSON avant de quitter.')}
      }
    };
  }
  global.AtelierLocal={open};
})(window);
