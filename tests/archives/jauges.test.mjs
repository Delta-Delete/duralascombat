import { test } from 'node:test';
import assert from 'node:assert/strict';
import { replayArchive } from '../archive.mjs';
import { message } from '../helpers.mjs';

const strong=(k,v)=>'<strong class="'+k+'">'+v+'</strong>';
const span=(k,v)=>'<span class="'+k+'">'+v+'</span>';
const label=t=>span('bestiaire-champ',t)+' : ';
const powers=label('Capacités spéciales');
const line=(name,value)=>'<br>'+label(name)+strong(name.toLowerCase(),value);
const row=(text,state='active')=>'<li class="capacité_spéciale '+state+'"><em>'+text+'</em> : Effet.</li>';
const list='<ul>'+row('Appui')+row('Soin','utilisée')+'</ul>';
const center=s=>'<div align="center">'+s+'</div>';
const intro=center('Tour 1')+'<br>Initiative.<br>';
const wolf=n=>intro+center(strong('hybride','Azur')+'<br>'+strong('vitalité','120 - (100-60) = 80')+
  line('Vitesse',150)+line('Dégâts','irrelevants'))+powers+list+'<br>'+center('vs')+
  center('<br>'+strong('abyssal','Gris')+'<br>'+strong('vitalité',n)+line('Vitesse',200)+line('Dégâts',160))+
  powers+list+'<br>Fin de la rencontre.';
const native=(t,id,s)=>replayArchive(t,id,s,null,{expected:0});
test('Capture centrée • les compteurs ne deviennent ni des PV ni un KO',()=>{
  for(const [id,n] of [[154216,'{3}'],[154219,'{1/3}'],[154222,'{0/3}']]){
    replayArchive(6598,id,wolf(n),(post,cards)=>{
      assert.deepEqual(cards.map(c=>c.dataset.personnage),['azur','gris']);
      assert.equal(cards[0].querySelector('.vitalité').textContent,'120 - (100-60) = 80');
      assert.equal(cards[0].querySelector('.dégâts').textContent,'irrelevants');
      assert.equal(cards[1].querySelector('[data-fdc-gauge="capture"]').textContent,'Compteur de capture : '+n);
      assert.equal(cards[1].querySelector('.vitalité'),null);
      assert.equal(post.querySelectorAll('[data-ko],[data-fdc-team]').length,0);
      assert.equal(post.querySelectorAll('[data-fdc] li').length,4);
      assert.ok(post.textContent.includes('Fin de la rencontre.'));
    },{expected:2});
  }
});
test('Capture centrée • refuser le récit, la quantité ambiguë et la fiche masquée',()=>{
  const text=wolf('{3}');
  for(const example of [wolf('0'),wolf('0%'),wolf('{4/3}'),wolf('{0/0}'),text.replace('vs','ou'),
    text.replace('Tour 1','Récit'),text.replace('class="abyssal"','hidden class="abyssal"'),
    '<blockquote>'+text+'</blockquote>'])native(6598,154216,example);
  native(6598,154217,text);
  native(6597,154216,text);
});

const spoiler='<dl class="codebox spoiler"><dt class="spoiler_title">Description :</dt>'+
  '<dd><div class="spoiler_content hidden" hidden>Secret.</div></dd></dl>';
const animal=(percent,used=false)=>strong('bestiaire-nom','Animal')+' <font color="blue">{Espèce protégée}</font><br>'+
  spoiler+'Taux d’apprivoisement : '+span('vitalité',percent)+'<br>Vitesse : '+span('vitesse',200)+
  '<br>Dégâts : '+span('dégâts',160)+'<br>'+powers+'<i>Capture/Apprivoisement</i> : Fuite à zéro.<br>'+
  (used?'<span><strike><i>Ruade</i> : Effet.</strike></span> [Utilisée]':'<i>Ruade</i> : Effet.')+
  '<br>'+label('Butin')+'Récompense.';
const player=strong('thérianthrope','Vent')+' : '+strong('vitalité','320+40')+line('Vitesse',145);
const title='<div class="titre">Apprivoisement d’un animal T1</div><br>';
const scene=(percent,short=false)=>title+(short?player+'<br>'+powers+list+'<br>vs<br>'+animal(percent):
  animal(percent,true)+'<br><div class="combat-séparation">Contre</div><br>'+player+line('Dégâts',125)+
  '<br>'+powers+'<br>'+row('Brume')+'<br>'+row('Nuages')+'<br><div class="bestiaire-séparation"></div>')+
  '<br>Récit final.';
test('Apprivoisement • distinguer le taux des PV avec ou sans dégâts du joueur',()=>{
  for(const [topic,id,rate,short] of [[5898,142181,'0%',true],[5898,142186,'65 + 15 = 80%',true],
    [7288,165770,'100%',false],[7289,165817,'95%',false]]){
    let detail;
    replayArchive(topic,id,(doc,id)=>{
      const post=message(doc,scene(rate,short),id);detail=post.querySelector('dl');
      return post;
    },(post,cards)=>{
      const pet=cards[short?1:0],hero=cards[short?0:1];
      assert.equal(pet.querySelector('[data-fdc-gauge="apprivoisement"]').textContent,'Taux d’apprivoisement : '+rate);
      assert.ok(pet.querySelector('dl')===detail);
      assert.ok(pet.textContent.includes('{Espèce protégée}'));
      assert.equal(pet.querySelector('.vitalité'),null);
      assert.equal(post.querySelectorAll('[data-ko],[data-fdc-team]').length,0);
      assert.equal(hero.querySelectorAll('.dégâts').length,short?0:1);
      assert.equal(hero.querySelector('.vitalité').textContent,'320+40');
      assert.deepEqual(cards.map(c=>c.querySelectorAll('li').length),[2,2]);
      assert.equal(pet.querySelectorAll('[data-fdc-state="used"]').length,short?0:1);
      assert.ok(!pet.textContent.includes('Récompense'));
      assert.ok(post.textContent.includes('Récompense.'));
      assert.ok(post.textContent.includes('Récit final.'));
    },{expected:2});
  }
});
test('Apprivoisement • un pourcentage isolé, une condition ou un autre sujet ne suffisent pas',()=>{
  const text=scene('50%',true);
  for(const example of [scene('101%',true),scene('0 si échec',true),text.replace('Taux d’apprivoisement','Vitalité'),
    text.replace('Espèce protégée','Inventaire'),text.replace('vs','puis'),text.replace('Description','Exemple'),
    text.replace('Ruade','Échange'),text.replace('class="vitalité">50%','hidden class="vitalité">50%'),
    '<blockquote>'+text+'</blockquote>'])native(5898,142181,example);
  native(5898,142182,text);
});
test('Jauges • les vies avec jets et les PV en pourcentage restent des vitalités ordinaires',()=>{
  const actor=(name,hp)=>strong('humain',name)+' : '+strong('vitalité',hp)+line('Vitesse',150)+line('Dégâts',80);
  for(const hp of ['2 vies (2 CR à réussir)','1 vie (1 CC à réussir)','50%']){
    const text='<div class="titre">[DUEL] Vent contre Pluie</div><br>'+actor('Vent',hp)+
      '<div class="combat-séparation">Contre</div>'+actor('Pluie','200');
    replayArchive(6598,154216,text,(post,cards)=>{
      assert.equal(cards[0].querySelector('.vitalité').textContent,hp);
      assert.equal(post.querySelectorAll('[data-fdc-gauge],[data-ko]').length,0);
    },{expected:2});
  }
});
