import { test } from 'node:test';
import assert from 'node:assert/strict';
import { replayArchive, snapshot, emptyRegistry } from '../archive.mjs';
import { preview, message } from '../helpers.mjs';

const title = '<div class="titre">Combat à plusieurs camps</div><br>';
const vs = '<div class="combat-séparation">Contre</div><br>';
const caption = label => '<span class="bestiaire-champ">'+label+'</span> : ';
const stat = (kind, n) => '<strong class="'+kind+'">'+n+'</strong>';
const banner = value => '<em>Vitesse totale de l’équipe : '+stat('vitesse', value)+'</em><br>';
const hp = (name, value = 50, type = 'humain') => stat(type, name)+' : '+stat('vitalité', value)+'<br>';
const speed = n => caption('Vitesse')+stat('vitesse',n)+'<br>';
const damage = caption('Dégâts')+stat('dégâts',20)+'<br>';
const rival = hp('Sud')+speed(5)+damage;
const skill = i => '<li class="capacité_spéciale"><em>Effet '+i+'</em> : Ralentit les adversaires.</li>';
const list = n => caption('Capacités spéciales')+'<ul>'+Array.from({length:n}, (_,i)=>skill(i)).join('')+'</ul><br>';

for (const tag of ['s','del','strike']) {
  for (const scope of ['ligne','valeur','chiffres']) {
    const bar = value => '<'+tag+'>'+value+'</'+tag+'>';
    const field = caption('Aura'), value = stat('aura',2000);
    const aura = (scope==='ligne'?bar(field+value):scope==='valeur'?field+bar(value):field+stat('aura',bar(2000)))+'<br>';
    for (const index of [0,1,2]) {
      test('Aura barrée, '+tag+', '+scope+', position '+index, () => {
        const stats = [speed(38),damage];
        stats.splice(index,0,aura);
        const source = title+banner('auto')+hp('Nord')+stats.join('')+list(1)+vs+rival;
        replayArchive(995, 441, source, (post,[card])=>{
          assert.equal(card.querySelectorAll('.fdc-stats .aura').length,1);
          assert.equal(card.querySelector('.aura '+tag).textContent,'2000');
          assert.equal(card.querySelector('li em').textContent,'Effet 0');
          assert.equal(card.dataset.ko,undefined);
          assert.equal(card.dataset.retired,undefined);
          assert.equal(post.querySelector('[data-fdc-team] .vitesse').textContent,'38');
        }, {expected:2});
      });
    }
  }
}

for (const extra of ['Garde',stat('vitesse',14),'<span hidden>100</span>','<img alt="Bonus">','<em>Note</em>']) {
  test('Une barre contenant une autre information reste intacte • '+extra, () => {
    const markup = '<s>'+caption('Aura')+stat('aura',52)+extra+'</s>';
    replayArchive(995, 442, title+hp('Nord')+speed(17)+damage+markup+'<br>'+vs+rival, post=>{
      assert.equal(post.querySelector('.fdc-stats .aura'),null);
      assert.ok(post.querySelector('s .aura'));
    });
  });
}

function camps(groups){
  return title+Array.from({length:groups},(_,i)=>
    banner(i%2?'auto':'912')+
    hp('Garde '+i)+speed(10+i)+damage+list(2)+
    hp('Loup '+i,88,'invocation')+speed(5)+damage+
    hp('Ours '+i,'KO')+speed(98)+damage
  ).join('');
}

test('50 camps consécutifs sans séparateur, chacun avec une invocation et un K.O.', () => {
  const {hud, document} = preview(emptyRegistry);
  const post = message(document,camps(50));
  const restore = snapshot(post);
  assert.equal(hud.enhancePost(post),150);
  const teams = [...post.querySelectorAll('[data-fdc-team]')];
  assert.equal(teams.length,50);
  for (const [i,el] of teams.entries()){
    const team = hud.compare(el);
    assert.deepEqual(team.members.map(m=>[m.name,m.out]),[['Garde '+i,false],['Loup '+i,false],['Ours '+i,true]]);
    assert.equal(team.published,i%2?'auto':'912');
    assert.equal(team.total,15+i);
    assert.equal(el.querySelector('.vitesse').textContent,i%2?String(15+i):'912');
  }
  assert.equal(post.querySelectorAll('[data-fdc-state]').length,100);
  assert.equal(hud.enhancePost(post),150);
  assert.equal(post.querySelectorAll('[data-fdc-legend]').length,1);
  hud.restore(post);
  restore();
});

test('Les grandes listes ne déplacent pas les effets sur la carte suivante', () => {
  replayArchive(995, 444, title+hp('Nord')+speed(17)+damage+list(500)+vs+rival, (_, [north,south])=>{
    assert.equal(north.querySelectorAll('[data-fdc-state]').length,500);
    assert.equal(north.querySelector('li:last-child em').textContent,'Effet 499');
    assert.equal(south.querySelector('li'),null);
  }, {expected:2});
});

test('Une liste ordinaire ne déclenche pas une recherche globale de plus par personnage', () => {
  function count(groups){
    const {hud, document} = preview(emptyRegistry);
    const root = message(document,camps(groups));
    let calls=0;
    for (const key of ['querySelector','querySelectorAll']) {
      const original=root[key];
      root[key]=function(...args){calls++;return original.apply(this,args)};
    }
    assert.equal(hud.enhancePost(root),3*groups);
    return calls;
  }
  const small=count(2);
  assert.ok(count(14)<=small+2,'Recherche sur tout le message dans une boucle de fiches');
});
