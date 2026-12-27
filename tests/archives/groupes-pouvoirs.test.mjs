import { test } from 'node:test';
import assert from 'node:assert/strict';
import { replayArchive } from '../archive.mjs';

const title='<div class="titre">Combat</div><br>';
const versus='<br><div class="combat-séparation">Contre</div><br>';
const cap='<br><span class="bestiaire-champ">Capacités spéciales</span> :<br>';
const empty=cap.replace(' :<br>',' &nbsp;: /<br>');
const item=body=>'<li class="capacité_spéciale">'+body+'</li>';
const power=label=>item('<em>'+label+'</em> : effet');
const actor=(name,cls='humain',v=23,s=12,d=9)=>
  '<strong class="'+cls+'">'+name+'</strong> : <strong class="vitalité">'+v+'</strong><br>'+
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">'+s+'</strong><br>'+
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">'+d+'</strong>';
const hidden='<dl class="codebox spoiler"><dt>Effet :</dt><dd><div class="spoiler_content hidden" hidden>'+
  actor('Exemple')+'</div></dd></dl>';

test('Edouard reçoit un seul effet, les sept autres restent sans auteur même avec deux Arlequins',()=>{
  const owners=['Carmina Von Darken','Lyllith Von Driss'].map(name=>
    actor(name)+cap+power('Deck d’invocation')+power('Robe Interplanaire')+'<br>').join('');
  const ally=actor('Edouard','invocation',1000,250,0)+'<br>'+
    item('<em>Augmente de 10% les dégâts aux alliés (hors invocation), puis 5%/tour</em><br>'+cap);
  const rest=['Lame X','Deck d’invocation','Tarot du Soleil Levant','Tarot Toro','Robe Interplanaire',
    'Chef de maison','Petit guide de l’apprenti alchimiste'].map(name=>power(name)).join('');
  const html=title+actor('Sud')+versus+owners+ally+rest;
  replayArchive(6088,145492,html,(post,cards)=>{
    const group=post.querySelector('[data-fdc-powers]');
    assert.equal(group.querySelectorAll('li').length,7);
    assert.deepEqual(cards.map(c=>c.querySelectorAll('li').length),[0,2,2,1]);
    assert.match(cards.at(-1).textContent,/10%.*5%\/tour/);
    assert.ok(!group.closest('[data-fdc]'));
    assert.match(post.textContent,/Attribution non précisée/);
  },{expected:4});
  replayArchive(6088,145492,html+power('Attribution incertaine'),post=>{
    assert.equal(post.querySelector('[data-fdc-powers]'),null);
  });
});

test('Les anciens decks restent fermés et les deux rubriques successives restent distinctes',()=>{
  const decks=['Deck Front²','Deck élémentaire',"Boussole d'exploration",'Fourberie pirate','Attaque élémentaire','Hurlement']
    .map((name,i)=>'<li><em>'+name+' :</em> '+(i<2?hidden:'effet')+'</li>').join('');
  const source=title+actor('Thauthaudarmafur','nain')+cap+'<ul>'+decks+'</ul><br>'+actor('Sournoiserie A (Thauthau)','bestiaire-champ')+versus+actor('Nord');
  replayArchive(4105,114037,source,(post,[card])=>{
    assert.equal(card.querySelectorAll('li[data-fdc-legacy-state="unknown"]').length,6);
    assert.equal(card.querySelectorAll('dl.codebox.spoiler').length,2);
    assert.equal(post.querySelector('.spoiler [data-fdc]'),null);
    assert.doesNotMatch(card.textContent,/Sournoiserie/);
    assert.match(post.textContent,/État non renseigné/);
  },{expected:3});
  replayArchive(4105,114037,source.replace('Sournoiserie A','Inconnu'),post=>{
    assert.equal(post.querySelector('[data-personnage="thauthaudarmafur"]'),null);
  });
});

test('Azriel garde ses deux decks et les invocations restent à part',()=>{
  const list='<ul><li><em>Tarot Toro</em> : '+hidden+'</li><li><em>Deck d’invocation</em> : '+hidden+'</li></ul>';
  const html=title+actor('Azriel','Vampire')+cap+list+'<br><u>Invocations d’Azriel :</u>'+versus+actor('Nord');
  replayArchive(3412,98193,html,(post,[card])=>{
    assert.equal(card.querySelectorAll('dl.codebox.spoiler').length,2);
    assert.doesNotMatch(card.textContent,/Invocations d’Azriel/);
  },{expected:2});
});

test('Vitesse du Paria reste un pouvoir après la barre oblique, avec son état',()=>{
  for(const [id,state,rendered] of [[164384,'inactive','inactive'],[164730,'active','normal']]){
    const effect='<li class="capacité_spéciale '+state+'"><em>Vitesse<em> : Peut lancer deux dé contre Le Conservateur</em></em></li>';
    const html=title+actor('Le Paria','naga')+empty+effect+'<em>'+versus+actor('Le Conservateur')+'</em>';
    replayArchive(7212,id,html,(post,[card])=>{
      assert.equal(card.querySelector('li').dataset.fdcState,rendered);
      assert.equal(card.querySelectorAll('.vitesse').length,1);
      assert.match(card.textContent,/\/Vitesse/);
    },{expected:2});
  }
});

test('Les deux listes de métamagie après une barre gardent leurs propres effets',()=>{
  const dice='<li class="capacité_spéciale imblocable"><em>Dé inné</em> : dé</li>';
  const html=title+actor('Dévoreur {Sauteuse de basalte}','entomothrope')+empty+'<ul>'+dice+'</ul>'+versus+
    actor("Le corbeau {Guerrier d'opale}",'elfe')+empty+'<ul>'+dice+'<br>'+power('Aura glaciale')+'</ul>';
  replayArchive(7198,164363,html,(post,cards)=>{
    assert.deepEqual(cards.map(n=>n.querySelectorAll('li').length),[1,2]);
    assert.equal(cards[0].querySelector('li').dataset.fdcState,'shield');
    assert.match(cards[1].textContent,/Aura glaciale/);
  },{expected:2});
});

test('Une Poupée précédée de deux alliés ne devient pas propriétaire de cinq pouvoirs et de quatre spoilers',()=>{
  const marked=(label,cls)=>actor(label,cls).replace(' : ',' (allié) : ');
  const allies=marked('Carmina','humain')+'<br><br>'+marked('Magalie','invocation')+'<br><br>'+marked('Poupée 1','invocation');
  const powers=['Lame','Deck','Tarot A','Tarot B','Robe'].map((name,i)=>item('<em>'+name+'</em> : '+(i?hidden:'effet'))).join('');
  const html='<div class="titre">[DUEL] Nord contre Sud</div><br>'+allies+cap+powers+versus+marked('Sud','humain');
  replayArchive(5578,135401,html,(post,cards)=>{
    const detached=post.querySelector('[data-fdc-powers]');
    assert.equal(detached.querySelectorAll('li[data-fdc-state]').length,5);
    assert.equal(detached.querySelectorAll('dl.spoiler').length,4);
    assert.ok(cards.every(card=>!card.querySelector('li')));
    assert.match(post.textContent,/Attribution non précisée/);
  },{expected:4});
});
