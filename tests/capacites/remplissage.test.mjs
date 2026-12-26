import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';

const title='<div class="titre">Combat</div><br>';
const actor=name=>'<strong class="humain">'+name+'</strong> : <strong class="vitalité">80</strong><br>'+
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">60</strong><br>'+
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">20</strong><br>';
const before=title+actor('Nord')+'<span class="bestiaire-champ">Capacités spéciales</span> : <ul>';
const after='<li class="capacité_spéciale volée"><em>Sangsue</em> : Drain.</li></ul>'+
  '<div class="combat-séparation">Contre</div>'+actor('Sud');
const check=(inner,empty)=>replayArchive(994,941,before+'<li class="capacité_spéciale imblocable">'+inner+'</li>'+after,
  (post,[card])=>{
    const [item,other]=card.querySelectorAll('li');
    assert.equal(item.dataset.fdcLegacyState,empty?'empty':undefined);
    assert.equal(item.dataset.fdcState,empty?undefined:'shield');
    assert.equal(other.dataset.fdcState,'stolen');
    const summary=post.querySelector('[data-fdc-legend] summary');
    assert.equal(!!summary.querySelector('.fdc-shield'),!empty);
    assert.ok(summary.querySelector('.fdc-stolen'));
  },{expected:2});

for (const item of ['<em>/</em>','<em>/</em> : ...','<br><span><strike></strike></span>']){
  test('Une puce de remplissage ne reçoit aucun picto • '+item,()=>check(item,true));
}
for (const item of ['<em>/</em> : Contre','<a href="#r">/</a>','<img alt="/">','<i class="icon"></i>','<em title="État">/</em>','<span aria-label="Actif"></span>']){
  test('Un élément porteur de sens est conservé • '+item,()=>check(item,false));
}
