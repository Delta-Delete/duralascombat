/* Les deux registres ont des révisions indépendantes. Ne jamais en déduire
   lequel est le plus récent, ni remplacer une copie lors d'un choix. */
(function(global){
  'use strict';
  const base='duralas-hud-atelier-v25', key='registre', store='atelier', preference=base+'-choix';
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
    let db,local,revision=0,origins=[],followOpacity=false,selected,choices,alternative=false,notice='',damaged={};
    try{db=await openDatabase()}catch{}
    try{local=global.localStorage;local.getItem(base)}catch{local=null}
    function use(name,value){
      selected=name;
      if(name)choices=null;
      revision=value?.revision||0;
      origins=value?.bases||[];
      followOpacity=value?.followOpacity===true;
      return value?.data;
    }
    function run(record){
      return new Promise((resolve,reject)=>{
        const tx=db.transaction(store,record?'readwrite':'readonly');
        const table=tx.objectStore(store);
        const req=table.get(key);
        let value,changed=false;
        tx.oncomplete=()=>resolve(value);
        tx.onabort=()=>reject(Error(changed?conflict:'Enregistrement local impossible. Exporte une sauvegarde JSON.'));
        req.onsuccess=()=>{
          value=req.result;
          if(!record)return;
          if((value?.revision||0)!==revision){changed=true;tx.abort();return}
          value=record;
          table.put(value,key);
        };
      });
    }
    const backup=()=>local&&JSON.parse(local.getItem(base));
    const other=name=>name==='primary'?'backup':'primary';
    function same(a,b){
      return a.followOpacity===b.followOpacity&&JSON.stringify(a.bases)===JSON.stringify(b.bases)&&
        JSON.stringify(a.data)===JSON.stringify(b.data);
    }
    return {
      get available(){return selected==='primary'||selected==='backup'},
      get origins(){return origins},
      get followOpacity(){return followOpacity},
      get selected(){return selected},
      get notice(){return notice},
      get damaged(){return damaged},
      get choices(){return choices},
      get alternative(){return alternative},
      async read(verify){
        choices=null;alternative=false;notice='';damaged={};
        let primary,secondary,raw=null;
        if(db)try{primary=await run()}catch{db=null}
        if(local)try{raw=local.getItem(base)}catch{local=null}
        function checked(name,value){
          try{
            const record=name==='backup'?JSON.parse(value):value;
            if(!record?.data||!Number.isSafeInteger(record.revision)||record.revision<0)throw Error();
            if(verify)verify(record);
            return record;
          }catch{
            damaged[name]=name==='backup'?value:JSON.stringify(value);
          }
        }
        if(primary!==undefined)primary=checked('primary',primary);
        if(raw!==null)secondary=checked('backup',raw);
        // Une copie illisible reste exportable. Ne jamais la remplacer avec
        // le registre téléchargé au démarrage ou un enregistrement ultérieur.
        const canUseMain=db&&!('primary' in damaged);
        const canUseBackup=local&&!('backup' in damaged);
        if(!canUseMain||(!primary&&secondary)){
          if(!canUseBackup)return use('temporary');
          if(!canUseMain)notice='Copie principale inaccessible. Le secours peut être plus ancien. Vérifie les cadrages avant de publier.';
          return use('backup',secondary);
        }
        if(!secondary||same(primary,secondary))return use('primary',primary);
        alternative=true;
        choices={primary,backup:secondary};
        // Une nouvelle écriture dans la copie écartée réouvre le choix.
        let saved;
        try{saved=JSON.parse(local.getItem(preference))}catch{}
        if((saved?.name==='primary'||saved?.name==='backup')&&
           saved.inactive===choices[other(saved.name)].revision)return use(saved.name,choices[saved.name]);
        return use(null);
      },
      async choose(name){
        if(!choices||!['primary','backup'].includes(name))throw Error('Copie indisponible.');
        const primary=await run(),secondary=backup();
        if(primary?.revision!==choices.primary.revision||secondary?.revision!==choices.backup.revision)
          throw Error('Une copie a changé dans un autre onglet. Recharge la page avant de choisir.');
        const inactive=choices[other(name)].revision;
        try{local.setItem(preference,JSON.stringify({name,inactive}))}
        catch{notice='Choix temporaire. Le navigateur n’a pas pu mémoriser ta préférence.'}
        return use(name,choices[name]);
      },
      reconsider(){local.removeItem(preference)},
      async write(data,bases=[],follow=false){
        const record={revision:revision+1,data,bases,followOpacity:follow,savedAt:Date.now()};
        if(selected==='primary')return use(selected,await run(record));
        if(!selected)throw Error('Choisis une copie avant d’enregistrer.');
        if(selected!=='backup'||!local)throw Error('Stockage local indisponible. Exporte une sauvegarde JSON avant de quitter.');
        const old=backup();
        if((old?.revision||0)!==revision)throw Error(conflict);
        try{local.setItem(base,JSON.stringify(record));use(selected,record)}
        catch{throw Error('Stockage local saturé. Exporte une sauvegarde JSON avant de quitter.')}
      }
    };
  }
  global.AtelierLocal={open};
})(window);
