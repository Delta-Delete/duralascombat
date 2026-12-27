import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';

const stat=(kind,n)=>'<strong class="'+kind+'">'+n+'</strong>';
const label=name=>'<span class="bestiaire-champ">'+name+'</span> : ';
const actor=name=>'<strong class="perrack">'+name+'</strong> : '+stat('vitalité',1200)+'<br>'+
  label('Vitesse')+stat('vitesse',550)+'<br>'+label('Dégâts')+stat('dégâts',600)+'<br>';
const amount='<span class="vitalité">400</span> | <span class="vitesse">300</span> | <span class="dégâts">200</span>';
const battle=(stats,more='')=>'<div class="titre">Combat contre le Général</div><br>'+actor('Vent')+
  '<div class="combat-séparation">Contre</div><br>'+actor('Général')+label('Capacités spéciales')+
  '<ul><li class="capacité_spéciale imblocable utilisée"><em>Appel</em> : Invoque un Warg ('+stats+').</li>'+
  '<li class="capacité_spéciale en_recharge"><em>Renforts</em> <span class="en_recharge">4</span>'+
  '<span class="recharge">3</span> : Deux gardes ('+amount+') rejoignent le combat.</li>'+more+'</ul><br>'+actor('Warg');
test('Renforts • deux triplets dans la description et une seule invocation autonome',()=>{
  replayArchive(3482,109236,battle(amount),(post,cards)=>{
    assert.deepEqual(cards.map(n=>n.dataset.personnage),['vent','général','warg']);
    const general=cards[1];
    assert.equal(general.querySelectorAll('li span.vitalité').length,2);
    assert.equal(general.querySelector('li').dataset.fdcState,'shield-used');
    assert.equal(general.querySelector('span.en_recharge').textContent,'4');
    assert.equal(general.querySelector('span.recharge').textContent,'3');
    assert.doesNotMatch(post.textContent,/partiellement converti|Fiche non convertie/);
  },{expected:3});
});
test('Renforts • aucun rattachement quand le triplet traverse une frontière ou décrit une autre fiche',()=>{
  for(const sample of [battle(amount.replace(' | ',' / ')),battle(amount.replace('400','?')),
    battle(amount.replace(' | ','</li><li class="capacité_spéciale"> | ')),battle(amount,'<li>'+actor('Renfort')+'</li>'),
    battle(amount,'<li class="capacité_spéciale"><blockquote>'+actor('Exemple')+'</blockquote></li>')]){
    replayArchive(3482,115285,sample,(post,cards)=>{
      assert.equal(cards.some(c=>c.dataset.personnage==='général'&&c.querySelector('li span.vitalité')),false);
      assert.equal(post.querySelectorAll('blockquote [data-fdc]').length,0);
    });
  }
});
