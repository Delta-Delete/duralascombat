import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';
import {message} from '../helpers.mjs';

const stats=(name,hp)=>name+' : <strong class="vitalité">'+hp+'</strong><br>'+
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">50</strong><br>'+
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">30</strong>';
const hybrid=name=>stats('<span class="hybride">'+name+'</span>',100)+'<br><br>';
const lapins=['Archer rabclaw A','Archer rabclaw B','Eclaireur rabclaw A','Eclaireur rabclaw B',
  'Eclaireur rabclaw C','Eclaireur rabclaw D'];
const clan=['A','B','C','D'].map(n=>'Guerrier du clan Rektimus '+n);
const tour=names=>'<div class="titre">'+(names===clan?'[INTERVENTION FACTION]Début du combat Hybrides - Skarniens':
  'Combat hybrides contre lapinous (T3)')+'</div><br><br>'+hybrid('Alix')+hybrid('Sam')+
  '<div class="bestiaire-séparation"></div><br><br>'+names.map((name,i)=>{
    const label=names===clan?'<b>'+name+'</b>':'<span class="bestiaire-nom">'+name+'</span>';
    return i%2?stats(label,70):'<div class="combat-vaincu">'+stats(label,0)+'</div>';
  }).join('<br><br>');
const theme=(html,style={})=>(document,id)=>{
  const post=message(document,html,id);
  const target=post.querySelector('.combat-vaincu .vitesse');
  Object.defineProperty(document,'defaultView',{value:{
    matchMedia:()=>({matches:false}),
    getComputedStyle:n=>n===target?style:{textDecorationLine:n.matches('.combat-vaincu')?'line-through':'none'}
  }});
  return post;
};
for(const [id,names] of [[89307,lapins],[90186,clan]]){
  const html=tour(names);
  test('Hybrides • la rayure du thème s’applique aux seuls vaincus du groupe complet #'+id,()=>{
    replayArchive(3069,id,theme(html),(_,cards)=>{
      assert.deepEqual(cards.map(c=>c.dataset.personnage),['alix','sam',...names.map(n=>n.toLowerCase())]);
      assert.deepEqual(cards.map(c=>c.hasAttribute('data-ko')),[false,false,...names.map((_,i)=>!(i%2))]);
    },{expected:names.length+2});
  });
  test('Hybrides • garder les PV publiés en cas de retrait sans K.O. #'+id,()=>{
    replayArchive(3069,id,theme(html.replace('>0<','>180<')),(_,cards)=>{
      assert.equal(cards[2].querySelector('.vitalité').textContent,'180');
      assert.equal(cards[2].dataset.retired,'1');
      assert.equal(cards[2].dataset.ko,undefined);
    },{expected:names.length+2});
  });
  test('Hybrides • un champ masqué ou corrigé et un groupe ambigu restent natifs #'+id,()=>{
    for(const style of [{textDecorationLine:'line-through'},{visibility:'hidden'},{opacity:'0'}])
      replayArchive(3069,id,theme(html,style),null,{expected:0});
    for(const altered of [html.replace('>0<','>0 ou 10<'),html.replace(names[0],names[1]),
      html.replace('combat-vaincu','combat-vaincu inconnu'),html.replace('hybrides contre','adversaires contre').replace('Hybrides -','Adversaires -')])
      replayArchive(3069,id,theme(altered),null,{expected:0});
  });
}
