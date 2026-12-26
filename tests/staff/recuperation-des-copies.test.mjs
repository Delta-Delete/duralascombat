import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openStaff, storageKey } from '../outils-staff.mjs';

// Le même navigateur peut avoir enregistré deux cadrages indépendants.
const data=x=>({version:1,portraits:[{id:'aube',name:'Aube',category:'joueur',race:'',aliases:[],src:'',
  x,y:50,ratio:1,zoom:100,mirror:false,paper:false,overflow:false}]});
const saved=(x,revision=1)=>({data:data(x),revision,bases:[],followOpacity:false});
const path='editeur/?portrait=aube';

// Une transaction asynchrone suffit pour reproduire le contrat du magasin
// de l’atelier. Les écritures et les changements d’onglet restent observables.
function database(value){
  const database={value,open(){
    const request={result:{transaction(){
      const tx={objectStore(){return {
        get(){
          const read={result:structuredClone(database.value)};
          queueMicrotask(()=>{read.onsuccess();if(!tx.aborted)tx.oncomplete()});
          return read;
        },
        put(record){database.value=structuredClone(record)}
      }},abort(){tx.aborted=true;tx.onabort()}};
      return tx;
    }}};
    queueMicrotask(()=>request.onsuccess());
    return request;
  }};
  return database;
}
async function two(t,main=saved(36),backup=saved(79)){
  const db=database(main);
  const page=await openStaff(t,path,{site:data(40),database:db,record:backup});
  const store=()=>page.w.AtelierLocal.open();
  const choice=async name=>page.get(name+'Use').onclick();
  const readBackup=()=>JSON.parse(page.w.localStorage.getItem(storageKey));
  return {...page,db,store,choice,readBackup};
}

test('Atelier • ancienne copie et secours divergent, chaque cadrage reste disponible',async t=>{
  const {get,choice,db,store,readBackup}=await two(t);
  assert.equal(get('storageChoice').hidden,false);
  assert.equal(get('workspace').hidden,true);
  assert.ok(get('publish').disabled);
  assert.match(get('primaryInfo').textContent,/Aube · X 36/);
  assert.match(get('backupInfo').textContent,/Aube · X 79/);
  const locked=await store();
  await locked.read();
  await assert.rejects(locked.write(data(55)),/Choisis/);
  await choice('backup');
  assert.equal(get('storageChoice').hidden,true);
  assert.equal(get('workspace').hidden,false);
  assert.equal(get('x').value,'79');
  assert.match(get('storageName').textContent,/localStorage/);
  assert.equal(get('changeStorage').hidden,false);
  const next=await store();
  assert.equal((await next.read()).portraits[0].x,79);
  await next.write(data(82));
  assert.equal((await (await store()).read()).portraits[0].x,82);
  assert.deepEqual(db.value,saved(36));
  assert.equal(readBackup().data.portraits[0].x,82);
  next.reconsider();
  const chooseAgain=await store();
  await chooseAgain.read();
  assert.equal(chooseAgain.selected,null);
  await chooseAgain.choose('primary');
  await chooseAgain.write(data(42));
  assert.equal((await (await store()).read()).portraits[0].x,42);
  assert.equal(readBackup().data.portraits[0].x,82);
});

test('Atelier • un changement de la copie inactive réouvre le choix et un onglet périmé est refusé',async t=>{
  const {w,get,choice,db,store}=await two(t);
  await choice('primary');
  assert.equal(get('x').value,'36');
  assert.match(get('storageName').textContent,/IndexedDB/);
  const same=await store();
  await same.read();
  assert.equal(same.selected,'primary');
  w.localStorage.setItem(storageKey,JSON.stringify(saved(80,2)));
  const stale=await store();
  await stale.read();
  assert.equal(stale.selected,null);
  db.value=saved(54,2);
  await assert.rejects(stale.choose('backup'),/autre onglet/);
  await assert.rejects(same.write(data(45)),/autre onglet/);
  assert.equal(db.value.data.portraits[0].x,54);
});

test('Atelier • les copies identiques n’imposent aucun choix, les numéros seuls ne les départagent pas',async t=>{
  const {get}=await two(t,saved(59,7),saved(59,1));
  assert.ok(get('storageChoice').hidden);
  assert.equal(get('x').value,'59');
  assert.match(get('storageName').textContent,/IndexedDB/);
  const other=await two(t,null,saved(68));
  assert.ok(other.get('storageChoice').hidden);
  assert.equal(other.get('x').value,'68');
  assert.match(other.get('storageName').textContent,/localStorage/);
});

test('Atelier • une ancienne copie mal formée reste exportable sans remplacer la copie intacte',async t=>{
  const {get,db}=await two(t,{revision:1,data:{version:1,portraits:[{}]}},saved(64));
  assert.ok(get('primaryRecover'));
  assert.ok(!get('storageNotice').hidden);
  assert.equal(get('x').value,'64');
  assert.match(get('storageName').textContent,/localStorage/);
  assert.deepEqual(db.value.data.portraits,[{}]);
});

test('Atelier • un secours tronqué reste exportable en entier, avec ou sans base principale',async t=>{
  const raw='{"revision":7,"data":{"version":1,"portraits":[{"id":"aube"';
  for(const db of [database(saved(25)),undefined]){
    const {w,get}=await openStaff(t,path,{site:data(40),database:db,rawRecord:raw});
    assert.equal(get('x').value,db?'25':'40');
    assert.match(get('storageNotice').textContent,/illisible/);
    let blob;
    w.URL.createObjectURL=file=>{blob=file;return 'blob:test'};
    w.HTMLAnchorElement.prototype.click=()=>{};
    get('backupRecover').click();
    assert.equal(await blob.text(),raw);
    const store=await w.AtelierLocal.open();
    await store.read();
    if(db)await store.write(data(90));
    else await assert.rejects(store.write(data(90)),/indisponible/);
    assert.equal(w.localStorage.getItem(storageKey),raw);
  }
});

test('Atelier • en cas de panne, le secours porte toujours un avertissement visible',async t=>{
  const {get}=await openStaff(t,path,{site:data(40),record:saved(78)});
  assert.equal(get('x').value,'78');
  assert.match(get('storageName').textContent,/localStorage/);
  assert.ok(!get('storageNotice').hidden);
  assert.match(get('storageNotice').textContent,/plus ancien/);
});

test('Atelier • changer de copie avec un brouillon exige un choix explicite, annuler garde la retouche',async t=>{
  const {w,get,choice,db,readBackup}=await two(t);
  await choice('primary');
  get('x').value='65';
  for(const name of ['input','change'])get('x').dispatchEvent(new w.Event(name,{bubbles:true}));
  get('changeStorage').click();
  assert.ok(get('confirmation').open);
  assert.match(get('description').textContent,/Sauvegarde JSON/);
  get('confirmation').querySelector('[data-close]').click();
  assert.equal(get('x').value,'65');
  assert.equal(get('save').disabled,false);
  assert.equal(w.dispatchEvent(new w.Event('beforeunload',{cancelable:true})),false);
  assert.equal(db.value.data.portraits[0].x,36);
  assert.equal(readBackup().data.portraits[0].x,79);
});

test('Atelier • les copies précisent le sens du miroir même si le cadrage est identique',async t=>{
  const backup=saved(35);
  backup.data.portraits[0].mirror=true;
  const {get}=await two(t,saved(35),backup);
  assert.match(get('primaryInfo').textContent,/Miroir · non/);
  assert.match(get('backupInfo').textContent,/Miroir · oui/);
});
