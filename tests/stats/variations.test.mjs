import { test } from 'node:test';
import assert from 'node:assert/strict';
import { message, preview } from '../helpers.mjs';
import { emptyRegistry, snapshot } from '../archive.mjs';

const bonus=n=>' (+<span class="stats-bonus">'+n+'</span>/tour)';
const loss=(name,n)=>' (-<strong class="'+name+'">'+n+'</strong> par tour)';
const field=(name,n,delta='')=>'<strong class="'+name+'">'+n+'</strong>'+delta+'<br>';
const actor=(name,hp='',speed='',damage='')=>'<strong class="bestiaire-nom">'+name+'</strong> : '+
  field('vitalité',900,hp)+'<span class="bestiaire-champ">Vitesse</span> : '+field('vitesse',364,speed)+
  '<span class="bestiaire-champ">Dégâts</span> : '+field('dégâts',260,damage);
const {document,hud}=preview(emptyRegistry,'/t995-archive');

function check(actorHTML,inspect){
  const html='<div class="titre">[DUEL] Vent contre Terre</div>'+
    '<em>Vitesse de l’équipe : <strong class="vitesse">auto</strong></em><br>'+
    actorHTML+actor('Bise')+'<div class="combat-séparation">Contre</div>'+actor('Sable');
  const post=message(document,html,31000);
  const restore=snapshot(post);
  const count=hud.enhancePost(post);
  const cards=[...post.querySelectorAll('[data-fdc]')];
  inspect(cards,post);
  const rendered=post.outerHTML;
  assert.equal(hud.enhancePost(post),count);
  assert.equal(post.outerHTML,rendered);
  hud.restore(post);
  restore();
}
for(const [name,html,notes] of [
  ['bonus anciens',actor('Nord','',bonus(45),bonus(25)),['(+45/tour)','(+25/tour)']],
  ['malus de la couleur du champ',actor('Nord',loss('vitalité',640),loss('vitesse',400),loss('dégâts',100)),
    ['(-640 par tour)','(-400 par tour)','(-100 par tour)']]
]){
  test('Notes de tour • '+name,()=>check(html,(cards,post)=>{
    assert.deepEqual(cards.map(c=>c.dataset.personnage),['nord','bise','sable']);
    assert.deepEqual([...cards[0].querySelectorAll('.fdc-note')].map(e=>e.textContent.trim()),notes);
    assert.equal(cards[1].querySelectorAll('.fdc-note').length,0);
    const team=post.querySelector('[data-fdc-team]');
    assert.equal(hud.compare(team).total,null);
    assert.equal(team.querySelector('.vitesse').textContent,'auto');
  }));
}
test('Notes de tour • écarter un second champ, une balise cachée ou une annotation incomplète',()=>{
  for(const delta of [loss('vitalité',300),loss('vitesse',22).replace('par tour)','fois)'),bonus(20).replace('/tour)',''),
    bonus(20).replace('span class','span hidden class'),bonus(20).replace('20','20 %')]){
    check(actor('Nord','',delta),(cards,post)=>{
      assert.equal(post.querySelectorAll('.fdc-note').length,0,delta);
      assert.equal(cards.some(c=>c.dataset.personnage==='nord'),false,delta);
    });
  }
});
