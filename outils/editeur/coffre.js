// Le coffre reste indépendant du registre, des exports et de la connexion GitHub.
(function(global){
  'use strict';
  const key='duralascombat:github:coffre:v1';
  const context='Delta-Delete/duralascombat:editeur:github:v1';
  const unavailable='Coffre indisponible dans ce navigateur. Tu peux utiliser le jeton sans le mémoriser.';
  const invalid='Mot de passe incorrect ou coffre endommagé.';
  const tokenFormat=/^github_pat_[A-Za-z0-9_]{1,2048}$/;
  let generation=0;
  function available(){
    try{
      const {crypto,localStorage}=global;
      if(global.isSecureContext===false||!crypto?.getRandomValues||!crypto?.subtle?.deriveKey||
         !crypto.subtle.importKey||!crypto.subtle.encrypt||!crypto.subtle.decrypt||
         !localStorage?.setItem||!localStorage.removeItem)return false;
      localStorage.getItem(key);
      return true;
    }catch{return false}
  }
  function exists(){
    try{return global.localStorage.getItem(key)!=null}catch{return false}
  }
  function check(password){
    if(!available())throw Error(unavailable);
    if(typeof password!=='string'||Array.from(password.trim()).length<12)
      throw Error('Choisis un mot de passe de 12 caractères minimum pour le coffre.');
  }
  const encode=text=>new TextEncoder().encode(text);
  const base64=bytes=>btoa(String.fromCharCode(...bytes));
  function bytes(text,size){
    if(typeof text!=='string'||text.length>3000)throw Error(invalid);
    const data=Uint8Array.from(atob(text),c=>c.charCodeAt(0));
    if((size&&data.length!==size)||base64(data)!==text)throw Error(invalid);
    return data;
  }
  async function derive(password,salt,usage){
    const api=global.crypto.subtle,raw=encode(password);
    try{
      const material=await api.importKey('raw',raw,'PBKDF2',false,['deriveKey']);
      return await api.deriveKey({name:'PBKDF2',salt,hash:'SHA-256',iterations:600000},
        material,{name:'AES-GCM',length:256},false,[usage]);
    }finally{raw.fill(0)}
  }
  const params=iv=>({name:'AES-GCM',iv,additionalData:encode(context),tagLength:128});
  async function save(token,password){
    check(password);
    token=typeof token==='string'?token.trim():'';
    if(!tokenFormat.test(token))throw Error('Indique un jeton GitHub à permissions ciblées.');
    const id=++generation;
    try{
      const salt=global.crypto.getRandomValues(new Uint8Array(16));
      const iv=global.crypto.getRandomValues(new Uint8Array(12));
      const secret=await derive(password,salt,'encrypt');
      const raw=encode(token);
      let payload;
      try{payload=await global.crypto.subtle.encrypt(params(iv),secret,raw)}
      finally{raw.fill(0)}
      // Une demande d’oubli pendant le chiffrement doit rester prioritaire.
      if(id!==generation)throw Error();
      const record={v:1,salt:base64(salt),iv:base64(iv),data:base64(new Uint8Array(payload))};
      global.localStorage.setItem(key,JSON.stringify(record));
    }catch{throw Error('Le jeton n’a pas pu être mémorisé sur cet appareil.')}
  }
  async function unlock(password){
    check(password);
    if(!exists())throw Error('Aucun jeton mémorisé sur cet appareil.');
    const id=generation;
    try{
      const saved=global.localStorage.getItem(key);
      if(!saved||saved.length>4096)throw Error();
      const record=JSON.parse(saved);
      if(record.v!==1)throw Error();
      const salt=bytes(record.salt,16),iv=bytes(record.iv,12),data=bytes(record.data);
      if(data.length<17)throw Error();
      const secret=await derive(password,salt,'decrypt');
      const raw=new Uint8Array(await global.crypto.subtle.decrypt(params(iv),secret,data));
      try{
        const token=new TextDecoder('utf-8',{fatal:true}).decode(raw);
        if(!tokenFormat.test(token)||id!==generation||global.localStorage.getItem(key)!==saved)throw Error();
        return token;
      }finally{raw.fill(0)}
    }catch{throw Error(invalid)}
  }
  function forget(){
    generation++;
    try{global.localStorage.removeItem(key)}
    catch{throw Error('Le navigateur n’a pas pu supprimer le jeton mémorisé.')}
  }
  global.DuralasCoffre=Object.freeze({available,exists,save,unlock,forget});
})(window);
