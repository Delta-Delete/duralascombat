import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';

const label = name => '<span class="bestiaire-champ">'+name+'</span> : ';
const group = title => '<div class="sans_br">'+label(title)+'<ul><li class="capacité_spéciale">'+
  '<em>Vent</em> : un tour.</li></ul></div>';
const terrain = group('Bonus/Malus de terrain');
function actor(name,hero=false,ko=false) {
  const boss = name==='Reine Blergh'?' [BOSS]':'';
  const stats = '<strong class="vitalité">'+(ko?0:80)+'</strong><br>'+
    label('Vitesse')+'<strong class="vitesse">50</strong><br>'+
    label('Dégâts')+'<strong class="dégâts">10</strong><br>';
  const content = '<strong'+(hero?' class="orc"':'')+'>'+name+'</strong>'+boss+' : '+stats+
    group('Capacités spéciales')+(hero?terrain:'');
  return ko?'<div class="combat-vaincu">'+content+'</div>':content;
}
const allies = actor('Garzvorgh dit "Kalevala"',true)+actor('Edward Kidd',true);
const divider = '<div class="combat-séparation">Contre</div>';
const blergh = '<div class="titre">Combat Pirates - Reine Blergh</div>'+allies+divider+
  actor('Reine Blergh')+actor('Blergh A',false,true)+actor('Blergh B',false,true)+actor('Blergh C');

test('Reine Blergh • la deuxième rubrique reste attachée au bon pirate et les deux zéros restent K.O.',()=>{
  replayArchive(2895,100410,blergh,(p,cards)=>{
    assert.deepEqual(cards.map(c=>c.querySelectorAll(':scope>ul>li').length),[2,2,1,1,1,1]);
    assert.deepEqual(cards.filter(c=>c.hasAttribute('data-ko')).map(c=>c.dataset.personnage),['blergh a','blergh b']);
    assert.ok(cards[2].textContent.includes('[BOSS]'));
    assert.equal(p.querySelectorAll('[data-partial]').length,0);
  },{expected:6});
});
test('Skarniens • cinq adresses ne suffisent jamais à interpréter une rubrique arbitraire',()=>{
  const sea = '<div class="titre">Intrusion de Skarniens des Mers</div>'+allies+divider+
    ['Skarnien des Mers A','Skarnien des Mers B','Skarnien des Mers C','Skarnien des Mers D',
     'Vermine de Choc des Mers A','Vermine de Choc des Mers B','Scélé-rat des Mers A','Scélé-rat des Mers B']
     .map(n=>actor(n,true)).join('');
  replayArchive(2895,93609,sea,(_,cards)=>{
    for(const card of cards)assert.equal(card.querySelectorAll(':scope>ul').length,2);
  },{expected:10});
  for(const [topic,id,html] of [[2895,93609,sea.replace('Bonus/Malus de terrain','Butin')],
    [2896,93609,sea],[2895,93610,sea],[2895,93609,sea.replace('class="vitesse"','hidden class="vitesse"')]]){
    replayArchive(topic,id,html,p=>assert.equal(p.querySelectorAll('[data-fdc] > ul + .bestiaire-champ + ul').length,0));
  }
  replayArchive(2895,93609,'<blockquote>'+sea+'</blockquote>',null,{expected:0});
});
