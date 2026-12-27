import {test} from 'node:test';
import assert from 'node:assert/strict';
import {datedArchive,replayArchive} from '../archive.mjs';

const label = text => '<span class="bestiaire-champ">'+text+'</span> : ';
function fighter(name,hp,die,race='') {
  return '<div align="center"><img src="https://forum.invalid/'+name+'.jpg" alt=""></div><br>'+
    '<strong'+(race?' class="'+race+'"':'')+'>'+name+'</strong> : <strong class="vitalité">'+hp+'</strong><br>'+
    label('Vitesse')+'<strong class="vitesse">90</strong><br>'+
    label('Dégâts')+'<strong class="dégâts">35</strong><br>'+label('Dé utilisé')+die;
}
const a = fighter('Lin','<span><strike>175</strike></span> 142','Nain','nain');
const b = fighter('Aile','105 - 35 = 70 - 53 = 17','Droïde et Cyborg');
const intro = '<div class="titre">[DEMI-FINALE 2] Lin - La Fée (T3)</div><br>'+
  '<a href="/u12" class="mentiontag" title="Profil">@UnJoueur</a> débute le tour/combat.<br><br>';
const divider = '<br><br><div class="combat-séparation">VERSUS</div><br><br>';
const duel = intro+a+divider+b;

test('Tournoi • conserver les noms publiés, les PV, les médaillons et chaque dé du bon côté',()=>{
  replayArchive(999,1000,'Le début.<hr>'+duel+'<br><hr><i>La suite.</i>',(p,cards)=>{
    assert.deepEqual(cards.map(c=>c.dataset.personnage),['lin','aile']);
    assert.deepEqual(cards.map(c=>c.querySelector('.fdc-extras').textContent),['Dé utilisé : Nain','Dé utilisé : Droïde et Cyborg']);
    assert.deepEqual(cards.map(c=>c.querySelector('.fdc-original img').getAttribute('src')),
      ['https://forum.invalid/Lin.jpg','https://forum.invalid/Aile.jpg']);
    assert.equal(cards[0].querySelector('.vitalité strike').textContent,'175');
    assert.equal(cards[1].querySelector('.vitalité').textContent,'105 - 35 = 70 - 53 = 17');
    assert.equal(p.querySelectorAll('[data-ko],[data-retired],[data-partial],[data-fdc] li').length,0);
    assert.equal(p.querySelector('.mentiontag').textContent,'@UnJoueur');
    assert.ok(p.firstElementChild.textContent.startsWith('Le début.'));
    assert.ok(p.firstElementChild.textContent.endsWith('La suite.'));
    assert.equal(p.querySelectorAll('[data-fdc-versus]').length,1);
  },{expected:2});
});

test('Tournoi • conserver les pertes séparées et l’arrondi écrit par le juge',()=>{
  const text = duel.replace('DEMI-FINALE 2','FINALE').replace('142</strong>','142</strong> -40')
    .replace('105 - 35 = 70 - 53 = 17','125 - 45*1.25 = 68');
  replayArchive(999,1000,datedArchive(text,'Lun 1 Jan 2024 - 10:00'),(p,cards)=>{
    assert.equal(cards[0].querySelector('.vitalité .fdc-note').textContent,' -40');
    assert.equal(cards[1].querySelector('.vitalité').textContent,'125 - 45*1.25 = 68');
  },{expected:2});
});

test('Tournoi • refuser le duel entier si une fiche, le titre ou la séparation sont ambigus',()=>{
  for(const text of [intro+a,duel.replace('Aile</strong>','</strong>'),duel.replace('Droïde et Cyborg',''),
    duel.replace('Droïde et Cyborg','Nain (à confirmer)'),duel.replace('105 - 35','inconnu'),
    duel.replace('175','???'),duel.replace('Vitesse','Vigilance'),duel.replace('VERSUS','Après'),
    duel.replace('débute','continue'),duel.replace('[DEMI-FINALE 2]','Exemple'),
    duel.replace('class="combat-séparation"','hidden class="combat-séparation"'),
    duel.replace('class="vitalité"','hidden class="vitalité"'),duel+divider+a,
    duel.replace('<img ','<img hidden '),duel.replace('<img ','<img style="display:none" '),
    duel.replace('<img ','<img aria-hidden="true" '),duel.replace('https://','http://'),duel.replace('Dé utilisé','Dé précédent')]){
    replayArchive(999,1000,text,null,{expected:0});
  }
});

test('Tournoi • laisser les bilans protégés, les citations et les archives antérieures à 2024 en place',()=>{
  for(const text of ['<div class="spoiler">'+duel+'</div>','<blockquote>'+duel+'</blockquote>',
    '[code]'+duel+'[/code]',duel.replace('Droïde et Cyborg','<span class="spoiler">Nain</span>'),
    datedArchive(duel,'Dim 31 Déc 2023 - 23:59')]){
    replayArchive(999,1000,text,null,{expected:0});
  }
});

test('Tournoi • respecter le zéro publié sans recalculer la perte',()=>{
  const text = duel.replace('105 - 35 = 70 - 53 = 17','105 - 35 = 0');
  replayArchive(999,1000,text,(p,cards)=>{
    assert.equal(cards[0].hasAttribute('data-ko'),false);
    assert.equal(cards[1].dataset.ko,'1');
    assert.equal(cards[1].querySelector('.vitalité').textContent,'105 - 35 = 0');
  },{expected:2});
});
