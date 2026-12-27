import {test} from 'node:test';
import assert from 'node:assert/strict';
import {message,preview,read,registry} from '../helpers.mjs';
import {replayArchive} from '../archive.mjs';

const {fiches}=JSON.parse(read('data/fiches.json'));
const records=registry.portraits.filter(p=>p.lot===19||p.id==='pigeon');
const src=card=>card.querySelector('.fdc-art img')?.getAttribute('src');
const actor=(name,role='bestiaire-nom')=>
  '<strong class="'+role+'">'+name+'</strong> : <strong class="vitalité">40</strong><br>'+
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">12</strong><br>'+
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">9</strong><br>';
function pair(first,second,expected){
  replayArchive(995,731,'<div class="titre">[DUEL] Équipe A contre B</div><br>'+first+
    '<div class="combat-séparation">Contre</div><br>'+second,
    (_,cards)=>assert.deepEqual(cards.map(src),expected),{data:registry,expected:2});
}

test('Bestiaires régionaux • les liens restent associés à la bonne espèce et à la bonne description',()=>{
  const {hud}=preview();
  const sources=new Map();
  assert.equal(records.length,13);
  assert.equal(new Set(records.map(p=>p.src)).size,13);
  for(const p of records){
    assert.equal(p.category,'bestiaire');
    assert.equal(fiches[p.id].name,p.name);
    const url=new URL(fiches[p.id].url);
    assert.equal(url.origin,'https://www.lemondededuralas.org');
    sources.set(url.hash,(sources.get(url.hash)||0)+1);
    assert.match(p.src,/^https:\/\/(?:2img\.net|i\.servimg\.com|i\.pinimg\.com|i\.ibb\.co)\//);
    pair(actor(p.name),actor(p.name,'humain'),[p.src,undefined]);
  }
  assert.deepEqual(Object.fromEntries(sources),{'#23':2,'#27':5,'#35':6});
  for(const name of ['Paysan','Paysan (PnJ)','Gargouille A','Gargouille B','Élémentaire','Soldat','Guerrier','Thrynn'])
    assert.ok(!hud.getProfile(name)?.src,name);
});

test('Voleur • une mention, un rôle ou un indice ne désigne pas le PNJ',()=>{
  const {hud}=preview();
  const art=hud.getProfile('Voleur').src;
  pair(actor('Voleur A'),actor('Voleur A','humain'),[art,undefined]);
  pair(actor('Voleur','invocation'),actor('Voleur','humain bestiaire-nom'),[undefined,undefined]);
  pair(actor('<a href="/u12" class="mentiontag">Voleur</a>'),actor('Cambrioleur','elfe'),[undefined,undefined]);
});

const title='<div align="center">Début du combat Mer et Forêt</div><br>';
const block=(who,pv,v,d)=>who+' : <font color="green">'+pv+'</font><br>Vitesse : <font color="orange">'+v+
  '</font><br>Dégâts : <font color="red">'+d+'</font><br>';
function old(name,hp,speed,damage,gold,expected){
  const turn=title+block('Marin',500,100,10)+'<br>'+block(name,hp,speed,damage)+
    'Bonus :<br>Malus :<br>Capacités spéciales : Vol : Si vous perdez le combat, le '+name.toLowerCase()+
    ' vous prendra '+gold+" pièces d'or chacun.<br>Butin : une gemme.";
  replayArchive(3360,hp===50?97084:96969,turn,(_,cards)=>{
    const card=cards[1];
    assert.equal(src(card),expected);
    assert.equal(card.querySelector('.vitalité').textContent,String(hp));
    assert.equal(card.querySelector('li')?.dataset.fdcLegacyState,'unknown');
    assert.doesNotMatch(card.textContent,/Butin/);
    if(expected){
      const img=card.querySelector('.fdc-art img');
      assert.equal(img.getAttribute('referrerpolicy'),'no-referrer');
      assert.equal(img.getAttribute('loading'),'lazy');
    }
  },{expected:2,data:registry});
}

test('Voleur et Cambrioleur • statistiques et effet de Vol concordent même après perte de PV',()=>{
  const {hud}=preview();
  for(const hp of [400,50])old('Voleur',hp,400,175,30,hud.getProfile('Voleur').src);
  old('Cambrioleur',500,500,200,40,hud.getProfile('Cambrioleur').src);
  old('Voleur',400,400,175,40,undefined);
  old('Voleur',400,500,175,30,undefined);
  old('Voleur',400,400,200,30,undefined);
  old('Cambrioleur',500,400,175,30,undefined);
});

test('Bestiaire • une source distante indisponible laisse la carte intacte',()=>{
  const {document,hud}=preview();
  const root=message(document,actor('Voleur'));
  assert.equal(hud.enhance(root),1);
  const card=root.querySelector('[data-fdc]'),before=card.textContent;
  card.querySelector('.fdc-art img').onerror();
  assert.equal(card.querySelector('.fdc-art'),null);
  assert.equal(card.textContent,before);
  hud.restore(root);
  assert.equal(root.querySelector('[data-fdc]'),null);
});

test('Rabclaws • noms inversés réservés aux créatures du bestiaire',()=>{
  const {hud}=preview();
  const image=id=>hud.getProfile(registry.portraits.find(p=>p.id===id).name).src;
  pair(actor('Eclaireur rabclaw A'),actor('Archer Rabclaw B','bestiole'),
    [image('rabclaw-eclaireur'),image('rabclaw-archer')]);
  pair(actor('Éclaireur Rabclaw','invocation'),actor('Archer Rabclaw','humain'),[undefined,undefined]);
});
