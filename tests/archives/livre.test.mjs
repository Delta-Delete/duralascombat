import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyRegistry, replayArchive, snapshot } from '../archive.mjs';
import { message, preview } from '../helpers.mjs';

const label=text=>'<span class="bestiaire-champ">'+text+'</span> : ';
const field=(name,value)=>'<strong class="'+name+'">'+value+'</strong>';
const actor=(name,hp,notes=false,fox=false)=>name+' : '+field('vitalité',hp)+'<br>'+
  (notes?label('Aura exaltée')+field('aura','100-190=0')+'<br>':'')+
  label('Vitesse')+field('vitesse',notes?'300+42=342':65)+'<br>'+
  label('Dégâts')+field('dégâts',80)+'<br>'+
  (fox?'<u>Capacités spéciales</u> : ':label('Capacités spéciales'));
const li=text=>'<li class="capacité_spéciale">'+text+'</li>';
const row=title=>'<em>'+title+'</em> : Une description.';
const strike=text=>'<strike>'+text+'</strike>';
const span=text=>'<span>'+text+'</span>';
const total='Vitesse équipe Pluie 342. Vitesse équipe Brume 65.';
const duel=(wrapped=true,trapped=false)=>{
  const left=actor(field('abyssal','Vent'),900,true)+'<br>'+
    span(strike(li(row('A'))+li(row('B'))))+'<br>'+
    li(row('C'))+li(row('D'))+li(row('E'))+li(row('F')+strike('Tour passé')+'Tour suivant')+'<br>';
  const fox=actor('<strong><span class="invocation">Ambre</span></strong>','112-140=0',false,true)+
    '<i>Rage :</i> Une description.<br><br><div class="bestiaire-séparation"></div><br><br>';
  const right=actor(field('elfe','Eau'),'50-5+HYDRO=90')+'<br>';
  const bearer=actor(field('invocation','Gris'),0)+'/';
  const power=row('Rapidité');
  const end=trapped?li(power+'<br><br>'+bearer):bearer;
  const shared=wrapped?span(strike('')+li(strike(power)+'<br><br>'+fox+right+span(strike('')))+li(strike(row('G')))):
    li(power+'<br><br>'+fox+right)+li(row('G'));
  return 'Prologue du duel.<br><div class="titre">[DUEL] Vent - Eau : Tour 3</div><br>'+total+'<br>'+
    left+shared+'<br>'+span(strike(li(row('H'))))+'<br>'+end;
};

for(const [id,wrapped,trapped] of [[131023,false,true],[131119,true,true],[131407,true,false],[131521,true,false],[131559,true,false]]){
  test('Duel • restitution des deux listes et du camp de chaque invocation #'+id,()=>{
    replayArchive(5306,id,duel(wrapped,trapped),(post,cards)=>{
      assert.deepEqual(cards.map(c=>c.dataset.personnage),['vent','ambre','eau','gris']);
      assert.deepEqual(cards.map(c=>!!c.dataset.ko),[false,true,false,true]);
      assert.deepEqual(cards.map(c=>c.querySelectorAll('li').length),[7,1,trapped?3:2,0]);
      const rows=cards.map(c=>[...c.querySelectorAll('li')].map(n=>n.querySelector('em,i').textContent));
      assert.deepEqual(rows,[['A','B','C','D','E','F','Rapidité'],['Rage :'],trapped?['G','H','Rapidité']:['G','H'],[]]);
      assert.deepEqual(cards.map(c=>c.querySelectorAll('li[data-fdc-legacy-state="unknown"]').length),
        [wrapped?3:2,1,wrapped?2:1,0]);
      assert.equal(cards[0].querySelectorAll('li')[5].dataset.fdcState,'normal');
      assert.ok(cards[0].querySelector('strike > li'));
      assert.ok(cards[2].querySelector('strike > li'));
      assert.equal(cards[0].querySelector('.aura').textContent,'100-190=0 Exaltée');
      assert.equal(cards[1].querySelector('.vitalité').textContent,'112-140=0');
      assert.equal(cards[2].querySelector('.vitalité').textContent,'50-5+HYDRO=90');
      assert.equal(post.querySelector('.bestiaire-séparation').textContent,'');
      assert.ok(post.textContent.includes('Prologue du duel.'));
      assert.ok(post.textContent.includes(total));
      assert.equal(post.querySelectorAll('[data-fdc-team],[data-fdc][data-partial]').length,0);
      assert.match(post.querySelector('.fdc-warning-list').textContent,/État non renseigné/);
    },{expected:4});
  });
}
test('Duel • refuser le mauvais message, un récit, une citation ou une structure ambiguë',()=>{
  const original=duel();
  const native=(post,cards)=>{
    assert.ok(!cards.some(c=>c.dataset.personnage==='ambre'));
    assert.equal(post.querySelectorAll('[data-fdc-legacy-state]').length,0);
  };
  replayArchive(5306,131560,original,native);
  replayArchive(5307,131559,original,native);
  for(const html of [original.replace('[DUEL]','Récit'),'<blockquote>'+original+'</blockquote>',
    '<div class="bestiaire-fiche">'+original+'</div>',original.replace('<u>','<u hidden>'),
    original.replace('Rage :','Soin :'),original.replace('112-140=0','0 si échec'),
    original.replace('<li class="capacité_spéciale">','<li>'),original.replace(row('D'),row('D')+'</li>Récit.<li>'),
    original.replace('class="bestiaire-séparation"','class="texte"'),original.replace('Rapidité','Vitesse')]){
    replayArchive(5306,131559,html,native);
  }
  // En mode fiche, le titre peut être décoré même si aucune carte n’est créée.
  const {document,hud}=preview(emptyRegistry,'/t5306-test');
  const post=message(document,original,131559),restore=snapshot(post);
  assert.equal(hud.enhancePost(post,{fiche:true}),0);
  native(post,[]);
  hud.restore(post);
  restore();
});
