import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {read,config} from './helpers.mjs';

export const root='https://test.invalid/duralascombat/';
export const storageKey='duralas-hud-atelier-v25';

// Lancer les deux pages livrées sur des données locales. Aucun chargement de
// profil, de script distant ni d’image réelle pendant ces essais.
export async function openStaff(t,path,{site,record,beasts,book,offline=false,noModule=false,database,rawRecord}={}){
  const name=path.split('/')[0];
  const {window:w}=new JSDOM(read(name+'/index.html'),{url:root+path,runScripts:'outside-only'});
  t.after(()=>w.close());
  const doc=w.document;
  Object.assign(w,{TextEncoder,TextDecoder,Blob});
  if(database)w.indexedDB=database;
  if(record||rawRecord!==undefined)w.localStorage.setItem(storageKey,rawRecord??JSON.stringify(record));
  w.fetch=async (input,options={})=>{
    if(options.method&&options.method!=='GET')throw Error('Écriture imprévue');
    const url=new URL(input,w.location.href);
    if(url.href.startsWith(root)){
      if(url.pathname.endsWith('/config.json'))return Response.json(config);
      if(!offline&&site&&url.pathname.endsWith('/portraits.json'))return Response.json(site);
      if(url.pathname.endsWith('/fiches.json'))return Response.json(book??{version:1,fiches:{}});
    }
    if(beasts&&url.pathname.startsWith('/t556-'))return new Response(beasts);
    return new Response(null,{status:503});
  };
  if(!w.HTMLDialogElement.prototype.showModal){
    w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
    w.HTMLDialogElement.prototype.close=function(){this.open=false};
  }
  for(const script of doc.scripts){
    let source=script.textContent;
    if(script.src){
      const url=new URL(script.src);
      assert.ok(url.href.startsWith(root));
      if(noModule&&url.pathname.endsWith('/liens-atelier.js'))continue;
      const file=url.pathname.slice(new URL(root).pathname.length);
      assert.ok(['moteur.js','sources-fiches.js','simulateur/lecture.js','editeur/apercu.js','liens-atelier.js'].includes(file),file);
      source=read(file);
    }
    Object.defineProperty(doc,'currentScript',{value:script,configurable:true});
    w.eval(source);
  }
  delete doc.currentScript;
  await (name==='maintenance'?w.DuralasSuiviPret:w.AtelierPret);
  const get=id=>doc.getElementById(id);
  if(name==='editeur')assert.notEqual(get('status').textContent,'Atelier indisponible',get('alert').textContent);
  return {w,doc,get};
}
