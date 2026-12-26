import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';

const title='<div class="titre">Combat Nord contre Sud</div><br>';
const label=name=>'<span class="bestiaire-champ">'+name+'</span> : ';
const actor=name=>'<strong class="humain">'+name+'</strong> : <strong class="vitalité">80</strong><br>'+
  label('Vitesse')+'<strong class="vitesse">60</strong><br>'+label('Dégâts')+'<strong class="dégâts">42</strong>';
const cap=label('Capacités spéciales');
const vs='<br><div class="combat-séparation">Contre</div><br>';
const bar=s=>'<span><strike>'+s+'</strike></span>';
const used=s=>'<li class="capacité_spéciale utilisée">'+s+'</li>';
const first=used('<strike><em>Vision</em> : Attaque en premier.</strike>');
const last='<strike><br><li class="capacité_spéciale"><em>Riposte</em> : Frappe en retour.</li></strike>';
const end=title+actor('Nord')+vs+bar(actor('Sud')+'<br>'+cap+'<br>'+first);
const sections=cap+'Trèfle : Le propriétaire peut, une fois par combat, relancer un dé.<br>'+
  used(': Glace : bloque les coups [Imblocable].')+'<br>'+used(': Griffe : deux attaques [Imblocable]')+
  '<br>Compétences débloquées : ...<br>'+cap+'Lance : CC +20%.';
const pair=title+bar(actor('Nord'))+'<br>'+sections+'<br><br>'+actor('Est')+vs+actor('Sud');

test('Dernière puce sous la barre du juge, distincte du pouvoir déjà utilisé',()=>{
  replayArchive(9356,74368,end+last,(post,[north,south])=>{
    assert.equal(south.dataset.retired,'1');
    assert.equal(south.querySelector('li')?.dataset.fdcState,'used');
    const other=south.querySelector('li:last-child');
    assert.equal(other.querySelector('strike em').textContent,'Riposte');
    assert.equal(other.dataset.fdcLegacyState,'unknown');
    assert.equal(other.dataset.fdcState,undefined);
  },{expected:2});
});
test('Une annotation après la barre interdit le rattachement final',()=>{
  replayArchive(9356,74369,end+last+'<br>Récit.',(post,[north,south])=>{
    assert.equal(south.querySelectorAll('li').length,1);
    assert.ok(post.querySelector('strike > li'));
  },{expected:2});
});
test('Deux rubriques après les stats barrées, seules les deux puces explicites ont un état',()=>{
  replayArchive(9346,75491,pair,(post,[north,east])=>{
    assert.equal(north.dataset.retired,'1');
    assert.equal(north.dataset.empty,undefined);
    assert.equal(north.querySelectorAll(':scope > ul').length,2);
    assert.deepEqual([...north.querySelectorAll('li')].map(n=>n.dataset.fdcState||n.dataset.fdcLegacyState||n.dataset.fdcLegacyNote),
      ['unknown','shield-used','shield-used','1','unknown']);
    assert.match(north.textContent,/Compétences débloquées/);
    assert.equal(east.querySelector('li'),null);
  },{expected:3});
});
test('Sans barre, le lecteur ordinaire conserve sa liste unique',()=>{
  replayArchive(9347,75492,pair.replace(bar(actor('Nord')),actor('Nord')),(post,[north])=>{
    assert.equal(north.dataset.retired,undefined);
    assert.equal(north.querySelectorAll(':scope > ul').length,1);
    assert.equal(north.querySelectorAll('li[data-fdc-state="shield-used"]').length,2);
  },{expected:3});
});
for(const [kind,body] of [
  ['texte libre au début',pair.replace('Le propriétaire peut','Le groupe marche')],
  ['texte libre à la fin',pair.replace('CC +20%.','le jour revient.')],
  ['état absent',pair.replace(' [Imblocable].','.')],
  ['puce masquée',pair.replace('li class','li hidden class')],
  ['note absente',pair.replace('Compétences débloquées : ...','')],
  ['seconde rubrique absente',pair.replace(cap+'Lance','Lance')],
  ['phrase avant la fiche suivante',pair.replace(actor('Est'),'Le combat continue.<br>'+actor('Est'))]
]){
  test('Rubriques laissées hors fiche — '+kind,()=>{
    replayArchive(9347,75492,body,(post,[north])=>{
      assert.doesNotMatch(north.textContent,/Glace/);
      assert.match(post.textContent,/Glace/);
    });
  });
}
