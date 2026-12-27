import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as tick } from 'node:timers/promises';
import { registry } from '../helpers.mjs';
import { openStaff, storageKey } from '../outils-staff.mjs';

const portrait = (id, lot) => ({
  id, name:id, category:'bestiaire', race:'', aliases:[], src:'',
  x:50, y:50, ratio:1, zoom:100, mirror:false, paper:false, overflow:false,
  ...(lot ? {lot} : {})
});
const site = {version:1, opacity:38, portraits:[portrait('Lampion'),portrait('Guivre',2)]};
const ids = data => Array.from(data.portraits, p => p.id);

// Ouvrir une nouvelle page à chaque relecture. Le stockage de secours utilise
// la même structure de données que la transaction IndexedDB de l'éditeur.
async function open(t, record) {
  const {w,get} = await openStaff(t,'editeur/',{site,record});
  assert.ok(get('status').textContent.includes('Registre local'),get('alert').textContent);
  const stored = () => JSON.parse(w.localStorage.getItem(storageKey));
  const act = async (...buttons) => {
    for (const id of buttons) get(id).click();
    await tick();
  };
  return {w,get,stored,act,F:w.DuralasFusion,R:w.Registre};
}

test('Atelier • la suppression de la dernière fiche du lot persiste jusqu’au retour explicite au site', async t => {
  const page = await open(t);
  await page.act('nextCard','rename','remove','proceed');
  const record = page.stored();
  assert.deepEqual(ids(record.data), ['Lampion']);
  const next = await open(t,record);
  assert.match(next.get('status').textContent,/1 fiche\b/);
  assert.deepEqual(record.data.removedLots,[2]);
  await next.act('reloadSite','proceed');
  assert.deepEqual(ids(next.stored().data),['Lampion','Guivre']);
  assert.ok(!Object.hasOwn(next.stored().data, 'removedLots'));
});

test('Atelier • ancienne copie avec trace de suppression et ancienne sauvegarde sans trace', async t => {
  const page = await open(t);
  await page.act('nextCard','rename','remove','proceed');
  const record = page.stored();
  delete record.data.removedLots;
  const previous = await open(t,record);
  assert.match(previous.get('status').textContent,/1 fiche\b/);
  const legacy = await open(t,{...record,bases:[['Guivre','absent'],['autre','inconnu']]});
  assert.match(legacy.get('status').textContent,/2 fiches/);
});

test('Atelier • un lot vidé reste supprimé dans le JSON importé, jamais de marqueurs dans le ZIP ou la publication', async t => {
  const {w,F,R,get,act,stored} = await open(t);
  const online = await w.lireSite();
  const data = F.remove(online,'Guivre',R);
  const json = JSON.stringify(data);
  const file = new Blob([json], {type:'application/json'});
  Object.defineProperty(get('pickBackup'),'files',{value:[file]});
  await get('pickBackup').onchange();
  assert.ok(get('confirmation').open);
  await act('proceed');
  const record = stored();
  assert.deepEqual(record.bases,[]);
  assert.deepEqual(record.data.removedLots,[2]);
  const next = await open(t,record);
  assert.match(next.get('status').textContent,/1 fiche\b/);
  const zip = await w.DuralasPack.zip(data).text();
  assert.ok(zip.includes('Lampion'));
  assert.doesNotMatch(zip, /removedLots|Guivre|seenPlayers|seenAdditions/);
  const snapshot = {registry:site,config:{schema:1,mode:'forum',sujets:[],revision:'test'}};
  const pub = w.DuralasPublication.build(online,data,new Map(),snapshot,new Set(['Guivre']));
  assert.deepEqual(ids(pub.registry),['Lampion']);
  assert.ok(!Object.hasOwn(pub.registry,'removedLots'));
  assert.deepEqual([...pub.local.removedLots],[2]);
});

test('Atelier • lot partiel, lot vidé, lot suivant et conflit entre noms', async t => {
  const {F,R} = await open(t);
  const initial = F.fromSite(R.validate({...site,portraits:[...site.portraits,portrait('Fee',2)]}),R);
  initial.opacity = 0;
  initial.portraits[0].x = 71;
  const partial = F.remove(initial,'Guivre',R);
  assert.ok(!Object.hasOwn(partial,'removedLots'));
  assert.deepEqual(ids(F.combine(partial,initial,R).data),['Lampion','Fee']);
  const deleted = F.remove(partial,'Fee',R);
  assert.equal(F.pending(deleted,initial),false);
  const online = {...initial,portraits:[...initial.portraits,portrait('Loup',17),portrait('Renard',18),portrait('Chat',18)]};
  assert.equal(F.pending(deleted,online),true);
  deleted.portraits[0].aliases = ['Chat'];
  const first = F.combine(deleted,online,R);
  assert.deepEqual([...first.conflicts],['Chat']);
  assert.deepEqual(ids(first.data),['Lampion','Loup']);
  first.data.portraits[0].aliases = [];
  const second = F.combine(first.data,online,R);
  assert.deepEqual(ids(second.data),['Lampion','Loup','Renard','Chat']);
  assert.equal(second.data.opacity,0);
  assert.equal(second.data.portraits[0].x,71);
  assert.deepEqual([...second.data.removedLots],[2]);
  assert.equal(F.pending(second.data,online),false);
  assert.deepEqual(ids(initial),['Lampion','Guivre','Fee']);
});

test('Atelier • les migrations individuelles ne réimportent pas un lot retiré', async t => {
  const {w,F,R} = await open(t);
  w.HUDJoueurs = {alice:'11',bob:'12'};
  w.HUDRenforts = {loup:'familier'};
  w.HUDAlias = {};
  const player = (id,lot) => ({...portrait(id,lot),category:'joueur',forumId:w.HUDJoueurs[id]});
  const online = {version:1,portraits:[player('alice',15),player('bob',16),{...portrait('loup',15),category:'familier'}]};
  const data = F.validate({version:1,portraits:[],removedLots:[15]},R);
  const first = F.combine(data,online,R,true);
  assert.deepEqual(ids(first.data),[],'les lots ne doivent pas être importés partiellement avec les joueurs');
  const again = F.combine(first.data,online,R);
  assert.deepEqual(ids(again.data),['bob']);
  assert.equal(F.pending(again.data,online),false);
});

test('Atelier • un conflit de catégorie ou de compte garde tout le lot en attente, sans bloquer le suivant', async t => {
  const {w,F,R} = await open(t);
  w.HUDJoueurs = {alice:'11',bob:'12'};
  w.HUDRenforts = {};
  w.HUDAlias = {bob:['Robert']};
  const player = id => ({...portrait(id,17),category:'joueur',forumId:w.HUDJoueurs[id]});
  const online = {version:1,portraits:[player('alice'),{...player('bob'),aliases:['Robert']},portrait('Loup',18)]};
  for (const local of [portrait('alice'),{...portrait('alice'),category:'joueur',forumId:'99'}]) {
    const first = F.combine({version:1,portraits:[local]},online,R);
    assert.deepEqual([...first.conflicts],['alice']);
    assert.deepEqual(ids(first.data),['alice','Loup']);
    assert.deepEqual(structuredClone(first.data.portraits[0]),local);
    assert.equal(F.pending(first.data,online),true);
    first.data.portraits.shift();
    const again = F.combine(first.data,online,R);
    assert.deepEqual(ids(again.data),['Loup','alice','bob']);
    assert.equal(F.pending(again.data,online),false);
  }
});

test('Atelier • seuls les numéros de lots absents et valides subsistent', async t => {
  const {F,R} = await open(t);
  for (const removedLots of [null,2,'2',[0],[-1],['2'],[2.2],[Number.MAX_SAFE_INTEGER+1]]) {
    assert.throws(() => F.validate({...site,removedLots},R), /lots supprimés/);
  }
  const full = F.validate({...site,removedLots:Array.from({length:5000},(_,i)=>i+3)},R);
  assert.throws(() => F.remove(full,'Guivre',R), /lots supprimés/);
  const normalized = F.validate({...site,removedLots:[2,5,5]},R);
  assert.deepEqual([...normalized.removedLots],[5]);
});

test('Atelier • migration et retrait volontaire de chaque lot du registre réel', async t => {
  const {F,R,w} = await open(t);
  const absolute = registry.portraits.map(p => ({...p, src:p.src ? new URL(p.src,w.location).href : ''}));
  const online = F.fromSite(R.validate({...registry,portraits:absolute}),R);
  const lots = new Set(online.portraits.map(p => p.lot).filter(Boolean));
  assert.ok(lots.size > 0);
  const historical = {...online,portraits:online.portraits.filter(p => !p.lot)};
  const migrated = F.combine(historical,online,R);
  assert.equal(migrated.conflicts.length,0);
  assert.deepEqual(ids(migrated.data).sort(),ids(online).sort());

  for (const lot of lots) {
    let local = online;
    for (const p of online.portraits) if (p.lot === lot) local = F.remove(local,p.id,R);
    const reloaded = F.validate(JSON.parse(JSON.stringify(local)),R);
    assert.equal(F.pending(reloaded,online),false);
    const merged = F.combine(reloaded,online,R);
    const keep = online.portraits.filter(p => p.lot !== lot);
    assert.deepEqual(ids(merged.data),Array.from(keep,p => p.id),'Lot '+lot);
  }
});

test('Atelier • les alias historiques migrent une fois sans écraser réglages ni suppressions', async t => {
  const {F,R,w} = await open(t);
  const absolute = registry.portraits.map(p => ({...p, src:p.src ? new URL(p.src,w.location).href : ''}));
  const online = F.fromSite(R.validate({...registry,portraits:absolute}),R);
  const additions = {
    'mohana-dharitri':'Mohana', 'axe':'@Axe', 'kelpi-des-mers':'4.Kelpi des mers',
    'arlequine-maudite':"Ma'ui - L'Arlequine maudite", 'renard-invocation-de-lune':'Renard (Lune)',
    'rabclaw-eclaireur':'Éclaireur Rabclaw', 'rabclaw-archer':'Archer Rabclaw'
  };
  const old = JSON.parse(JSON.stringify(online));
  const get = (data,id) => data.portraits.find(p => p.id === id);
  for (const [id,label] of Object.entries(additions)) {
    const p = get(old,id);
    p.aliases = p.aliases.filter(s => s !== label);
    old.seenAdditions = old.seenAdditions.filter(s => s !== 'alias:' + id + ':' + label);
  }
  const main = get(old,'mohana-dharitri');
  main.aliases.push('Surnom local');
  main.portraitOpacity = 0;
  main.x = 7;
  assert.ok(F.pending(old,online));
  const first = F.combine(old,online,R);
  assert.equal(first.conflicts.length,0);
  assert.equal(first.tagged,Object.keys(additions).length);
  assert.equal(first.added,0);
  for (const [id,label] of Object.entries(additions))
    assert.deepEqual([...get(first.data,id).aliases],[...get(old,id).aliases,label]);
  const local = get(first.data,'mohana-dharitri');
  assert.equal(local.x,7);
  assert.equal(local.portraitOpacity,0);
  local.aliases = local.aliases.filter(s => s !== 'Mohana');
  const again = F.combine(F.validate(JSON.parse(JSON.stringify(first.data)),R),online,R);
  assert.equal(again.tagged,0);
  assert.ok(!get(again.data,'mohana-dharitri').aliases.includes('Mohana'));
  get(old,'axe').aliases.push('Mohana');
  const conflict = F.combine(old,online,R);
  assert.deepEqual([...conflict.conflicts],[main.name]);
  assert.ok(!get(conflict.data,main.id).aliases.includes('Mohana'));
  assert.ok(get(conflict.data,'axe').aliases.includes('Mohana'));
});

test('Atelier • les nouvelles fiches et graphies historiques migrent sans restaurer les suppressions locales', async t => {
  const {F,R,w} = await open(t);
  const absolute = registry.portraits.map(p => ({...p,src:p.src ? new URL(p.src,w.location).href : ''}));
  const online = F.fromSite(R.validate({...registry,portraits:absolute}),R);
  const local = JSON.parse(JSON.stringify(online));
  const get = (data,id) => data.portraits.find(p => p.id === id);
  const missing = ['dragoholt-campbell','cleo','naga-primitif-nord','naga-primitif-ouest',
    'naga-primitif-centre','naga-primitif-sud','naga-primitif-est'];
  local.portraits = local.portraits.filter(p => !missing.includes(p.id) && ![17,18].includes(p.lot));
  local.seenPlayers = local.seenPlayers.filter(id => !missing.includes(id));
  local.seenAdditions = local.seenAdditions.filter(s => !missing.some(id => s === 'portrait:' + id ||
    s.startsWith('alias:' + id + ':')) && s !== 'alias:le-voyageur:Voyageur');
  const main = get(local,'le-voyageur');
  main.aliases = ['Alias local'];
  main.x = 7;
  main.portraitOpacity = 0;
  assert.ok(F.pending(local,online));
  const first = F.combine(local,online,R);
  assert.equal(first.conflicts.length,0);
  assert.equal(first.data.portraits.length,online.portraits.length);
  for (const id of [...missing,'manticore','olorin-calen']) assert.ok(get(first.data,id),id);
  const merged = get(first.data,main.id);
  assert.deepEqual([...merged.aliases],['Alias local','Voyageur']);
  assert.equal(merged.x,7);
  assert.equal(merged.portraitOpacity,0);
  let removed = first.data;
  for (const id of [...missing,'olorin-calen']) removed = F.remove(removed,id,R);
  const next = F.combine(F.validate(JSON.parse(JSON.stringify(removed)),R),online,R);
  assert.equal(next.added,0);
  assert.equal(next.tagged,0);
  assert.equal(next.conflicts.length,0);
  assert.ok(!F.pending(next.data,online));
  for (const id of [...missing,'olorin-calen']) assert.ok(!get(next.data,id),id);
});

test('Atelier • les fiches régionales migrent une fois sans écraser un cadrage ni rétablir les suppressions', async t=>{
  const {F,R,w}=await open(t);
  const items=registry.portraits.filter(p=>p.id==='pigeon'||p.lot===19);
  const online=F.fromSite(R.validate({version:1,portraits:items}),R);
  const pigeon=items.find(p=>p.id==='pigeon');
  const original={...pigeon,src:'',ratio:1.5,x:50,y:27,zoom:105,mirror:false,paper:false,overflow:false};
  const old=edits=>F.validate({version:1,portraits:[{...original,...edits}]},R);
  const first=F.combine(old(),online,R);
  assert.equal(first.added,12);
  assert.equal(first.tagged,1);
  assert.equal(first.conflicts.length,0);
  assert.equal(first.data.portraits[0].src,pigeon.src);
  assert.equal(first.data.portraits[0].zoom,pigeon.zoom);
  assert.ok(first.data.seenAdditions.includes('image:pigeon:13'));
  for(const custom of [{src:new URL('local.jpg',w.location).href},{x:17},{portraitOpacity:0},{aliases:['Colombe']}]){
    const saved=old(custom);
    const migrated=F.combine(saved,online,R);
    assert.deepEqual(structuredClone(migrated.data.portraits[0]),structuredClone(saved.portraits[0]));
    assert.equal(migrated.tagged,0);
  }
  const erased=F.remove(first.data,'voleur',R);
  erased.portraits[0].src='';
  const again=F.combine(F.validate(JSON.parse(JSON.stringify(erased)),R),online,R);
  assert.equal(again.added,0);
  assert.equal(again.tagged,0);
  assert.equal(again.data.portraits[0].src,'');
  assert.ok(!again.data.portraits.some(p=>p.id==='voleur'));
  const gone=F.combine(F.remove(old(),'pigeon',R),online,R);
  assert.ok(!gone.data.portraits.some(p=>p.id==='pigeon'));
});
