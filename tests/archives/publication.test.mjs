import {test} from 'node:test';
import assert from 'node:assert/strict';
import {preview} from '../helpers.mjs';
import {snapshot} from '../archive.mjs';

const old='Dim 31 Déc 2023 - 23:59',recent='Lun 1 Jan 2024 - 0:00';
const actor=name=>'<strong class="humain">'+name+'</strong> : <strong class="vitalité">40</strong><br>'+
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">12</strong><br>'+
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">9</strong>';
const stamp=date=>'<span class="postdetails"><img title="Message">Sujet : combat <img alt="">'+date+'</span>';
const format=(id,date,partial=true,heading=stamp(date))=>
  '<tr class="post" id="p'+id+'"><td><span class="postdetails poster-profile">'+old+'</span></td>'+
  '<td><table><tbody><tr><td>'+heading+'</td><td class="post-options"></td></tr>'+
  '<tr><td class="hr"></td></tr><tr><td><div class="postbody"><div><div class="titre">Combat</div><br>'+
  '<em>Vitesse totale de l’équipe : <strong class="vitesse">auto</strong></em><br>'+actor('Aube')+
  (partial?'<br><span class="bestiaire-champ">Capacités spéciales</span> : . Texte libre':'')+
  '<br><div class="combat-séparation">Contre</div><br>'+actor('Roi')+
  '</div></div><span class="gensmall">Édité le '+(date===old?recent:old)+'</span></td></tr></tbody></table></td></tr>';
function run(rows,expected){
  const {hud,document}=preview();
  document.body.innerHTML='<table><tbody>'+rows.join('')+'</tbody></table>';
  const posts=[...document.querySelectorAll('.postbody')];
  const checks=posts.map(p=>snapshot(p));
  assert.equal(posts.length,expected.length);
  for(let i=0;i<2;i++)for(const [n,p] of posts.entries()){
    assert.equal(hud.enhancePost(p),expected[n],p.closest('.post').id);
    assert.equal(p.querySelectorAll('[data-fdc]').length,expected[n]);
    assert.equal(p.querySelectorAll('[data-fdc-legend]').length,Number(expected[n]>0));
    if(!expected[n])checks[n]();
  }
  posts.forEach((p,i)=>{hud.restore(p);checks[i]()});
}

test('Publication • un même sujet peut franchir le 1er janvier 2024, même en cas d’édition ultérieure',()=>{
  run([format(801,old),format(802,recent),format(803,old,false),format(804,'Sam 29 Fév 2020 - 8:09')],[0,2,2,0]);
});

test('Publication • dates absentes, douteuses ou étrangères au bandeau, conserver la lecture habituelle',()=>{
  const uncertain=['',stamp('Hier à 23:59'),stamp('Ven 31 Fév 2023 - 0:01'),stamp('Dim 31 Déc 2023 - 25:02'),
    stamp(old)+stamp(recent),stamp('<b>'+old+'</b>'),'<span class="postdetails poster-profile">'+old+'</span>'];
  run(uncertain.map((header,i)=>format(810+i,recent,true,header)),uncertain.map(()=>2));
});

test('Publication • réévaluer le même nœud après modification, sans masquer les combats complets',()=>{
  const {hud,document}=preview();
  document.body.innerHTML='<table><tbody>'+format(841,old)+'</tbody></table>';
  const p=document.querySelector('.postbody'),restored=snapshot(p);
  assert.equal(hud.enhancePost(p),0);
  restored();
  document.querySelector('span.postdetails:not(.poster-profile)').lastChild.data=recent;
  assert.equal(hud.enhancePost(p),2);
  assert.ok(p.querySelector('[data-fdc][data-partial]'));
  hud.restore(p);
  restored();
});
