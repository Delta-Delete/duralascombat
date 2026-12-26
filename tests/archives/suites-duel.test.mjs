import assert from 'node:assert/strict';
import {test} from 'node:test';
import {message} from '../helpers.mjs';
import {replayArchive} from '../archive.mjs';

const unit=(name,after='',speed='')=>'<strong class="humain">'+name+'</strong> : <strong class="vitalité">300</strong>'+after+
  '<br><span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">12</strong>'+speed+
  '<br><span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">30</strong>';
const label='<br><span class="bestiaire-champ">Capacités spéciales</span> : <br>';
const first='<div class="titre">[Duel] Nord contre Sud</div><br>'+unit('Nord')+label+
  '<li class="capacité_spéciale"><em>Défense</em> : Gain.</li>';
const open='<li class="capacité_spéciale imblocable">Précision intacte.<br><br>';
const sep='<div class="combat-séparation">Contre</div><br><br>';
const team='<i>Vitesse de la meute :</i> <strong class="vitesse">36</strong><br><br>';
const skill='<li class="capacité_spéciale utilisée"><em>Attaque</em> : Utilisée.</li>';
const detail='<dl class="codebox spoiler"><dt class="spoiler_title">Partitions du barde :</dt>'+
  '<dd><div class="spoiler_content hidden" hidden>'+skill+'</div></dd></dl>';
const delta="(-20/tour) (+60/tour jusqu'au T12)";
const bonus='<font color="#ff0000">'+delta+'</font>';
const pack=first+open+sep+team+unit('Sud',bonus)+label+'</li>'+skill+
  '<li class="capacité_spéciale"><em>Musique</em> : Lance un sort.<br>'+detail+'<br>'+
  unit('Animal A')+'<br><br>'+unit('Animal B')+'</li>';

test('Duel • deux puces mal fermées, modificateurs datés et groupe d’invocations',()=>{
  let original;
  replayArchive(9771,622100,(doc,id)=>{
    const post=message(doc,pack,id);original=post.querySelector('dl');return post;
  },(post,cards)=>{
    assert.deepEqual(cards.map(n=>n.dataset.personnage),['nord','sud','animal a','animal b']);
    assert.ok(!post.querySelector('li [data-fdc],li [data-fdc-team],li .combat-séparation'));
    assert.equal(post.querySelector('[data-fdc-team] .vitesse')?.textContent,'36');
    assert.equal(cards[0].querySelector('li.imblocable')?.textContent,'Précision intacte.');
    assert.equal(cards[1].querySelector('.vitalité font')?.textContent,delta);
    assert.equal(original,cards[1].querySelector('dl'));
    assert.equal(original.outerHTML,detail);
    assert.ok(!post.querySelector('[data-partial]'));
  },{expected:4});
});
for(const [name,actor,caption] of [
  ['aura et ancien malus barré',unit('Sud',' <strong class="aura">20</strong> <font color="#aa00aa"><span><strike>(-55/tour)</strike></span></font>'),'<br>'],
  ['crochet final conservé',unit('Sud','',' (75 au T8]'),label]
]){
  test('Duel • '+name,()=>{
    replayArchive(9771,622100,first+open+sep+actor+caption+'</li>'+skill,(post,[north,south])=>{
      assert.equal(north.querySelector('li.imblocable')?.dataset.fdcState,'shield');
      assert.ok(!north.querySelector('.combat-séparation'));
      assert.equal(south.querySelector('li.utilisée')?.dataset.fdcState,'used');
      if(caption===label)assert.ok(south.querySelector('.vitesse').textContent.includes('(75 au T8]'));
      else assert.equal(south.querySelector('.aura strike')?.textContent,'(-55/tour)');
    },{expected:2});
  });
}
for(const [name,html] of [
  ['opposition masquée',pack.replace('class="combat-séparation"','hidden class="combat-séparation"')],
  ['opposition citée',pack.replace(sep,'<blockquote>'+sep+'</blockquote>')],
  ['chiffre maladroit',pack.replace('Sud</strong> : <strong class="vitalité">300','Sud</strong> : <strong class="vitalité">parfois')],
  ['adversaire caché',pack.replace('class="humain">Sud','class="humain" hidden>Sud')],
  ['modificateur mêlé à du récit',pack.replace(delta,delta+' Mot de trop')],
  ['sous-liste d’exemple',pack.replace(unit('Animal A'),'<blockquote>'+unit('Animal A')+'</blockquote>')],
  ['récit en fin de groupe',pack.replace(unit('Animal B'),unit('Animal B')+'<br>Récit.')],
  ['mauvaise rubrique',pack.replace('Partitions du barde','Exemples')]
]){
  test('Duel • pas de reprise ambiguë avec '+name,()=>{
    replayArchive(9771,622100,html,(post,cards)=>{
      assert.ok(cards.every(c=>!['sud','animal a','animal b'].includes(c.dataset.personnage)));
      assert.ok(post.innerHTML.includes(detail)||name==='mauvaise rubrique');
      assert.ok(!post.querySelector('[data-fdc-team]'));
    });
  });
}

test('Une demande auto dans la puce de la meute conserve tous ses membres',()=>{
  const auto=pack.replace(team,team.replace('>36<','>auto<'));
  replayArchive(9771,622100,auto,post=>{
    const banner=post.querySelector('[data-fdc-team]');
    assert.equal(banner.dataset.calcul,'auto');
    assert.equal(banner.querySelector('.vitesse').textContent,'36');
    assert.equal(post.querySelector('li [data-fdc-team]'),null);
  },{expected:4});
  const penalty=auto.replace(unit('Sud',bonus),unit('Sud',bonus,' (-10/tour)'));
  replayArchive(9771,622100,penalty,post=>{
    const banner=post.querySelector('[data-fdc-team]');
    assert.equal(banner.dataset.calcul,'indisponible');
    assert.equal(banner.querySelector('.vitesse').textContent,'auto');
  },{expected:4});
});
