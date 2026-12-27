import { test } from 'node:test';
import assert from 'node:assert/strict';
import { replayArchive } from '../archive.mjs';

const stat=(key,n)=>'<strong class="'+key+'">'+n+'</strong>';
const label=name=>'<span class="bestiaire-champ">'+name+'</span> : ';
const actor=(name,note='',speed=50)=>stat('bestiaire-nom',name)+' : '+stat('vitalité',300)+note+
  '<br>'+label('Vitesse')+stat('vitesse',speed)+'<br>'+label('Dégâts')+stat('dégâts',80);
const title=name=>'<div class="titre">[CAPTURE] Vent - '+name+'</div><br>';
const bonus='<br>'+label('Bonus')+'<br>';
const spell='<i>Sagesse</i> : Se protéger.';
const sphinx=title('Nuit')+actor('Vent')+'<br><hr><br>'+actor('Nuit',' PARALYSE')+bonus+
  '<span><strike>'+spell+'</strike></span>';
const native=(topic,id,html)=>replayArchive(topic,id,html,null,{expected:0});
test('Capture • les camps séparés par un trait gardent la paralysie et la rayure sans qualifier le pouvoir',()=>{
  for(const sample of [sphinx,sphinx.replace('<span><strike>'+spell+'</strike></span>',spell)]){
    replayArchive(3709,103264,sample,(post,cards)=>{
      assert.equal(post.querySelectorAll('hr').length,1);
      assert.equal(post.querySelectorAll('[data-ko],[data-fdc-team]').length,0);
      assert.ok(cards[1].querySelector('.vitalité').textContent.includes('PARALYSE'));
      assert.equal(cards[1].querySelectorAll('li strike').length,Number(sample.includes('<strike>')));
      assert.equal(cards[1].querySelector('li').dataset.fdcLegacyState,'unknown');
      assert.doesNotMatch(post.textContent,/Lecture partielle|Fiche non convertie/);
    },{expected:2});
  }
  for(const sample of [sphinx.replace('<hr>',''),sphinx.replace('<hr>','<hr hidden>'),sphinx.replace('PARALYSE','SI PARALYSE'),
    sphinx.replace('[CAPTURE]','[Bilan]'),sphinx.replace('class="vitesse"','hidden class="vitesse"')])native(3709,103264,sample);
  native(3709,103265,sphinx);
});
const line='<li class="capacité_spéciale"><em>Nuée</em> : Un effet.</li>';
const list=label('Capacités spéciales')+'<ul>'+line+'</ul>';
const box=s=>'<br><div class="sans_br">'+list+s+'</div>';
const versus='<div class="combat-séparation">Contre</div>';
const venom=title('Givre')+actor('Vent',' (-<span class="venin">20</span>/tour)')+box('')+versus+actor('Givre')+
  box('<br>'+label('Capture')+'En cas de victoire, '+stat('humain','Vent')+' garde sa prise.');
test('Capture • le venin conserve sa couleur et la conséquence de victoire reste hors des deux fiches',()=>{
  replayArchive(3588,100414,venom,(post,cards)=>{
    assert.equal(cards[0].querySelector('.vitalité .venin').textContent,'20');
    assert.equal(cards[1].querySelectorAll('li').length,1);
    assert.ok(!cards[1].textContent.includes('victoire'));
    assert.ok(post.textContent.includes('Vent garde sa prise.'));
    assert.doesNotMatch(post.textContent,/Lecture partielle|Fiche non convertie/);
  },{expected:2});
  for(const content of [venom.replace('>20<','>20%<'),venom.replace('venin','autre'),venom.replace('/tour)','/tour ?')]){
    replayArchive(3588,100414,content,post=>assert.equal(post.querySelector('[data-fdc] .vitalité span.venin'),null));
  }
});
test('Capture • le thème retire le retour après la liste, jamais un fragment de récit',()=>{
  const joint=venom.replace('</ul><br>','</ul>');
  assert.notEqual(joint,venom);
  replayArchive(3588,100045,joint,(post,cards)=>{
    assert.equal(cards[1].querySelectorAll('li').length,1);
    assert.ok(!cards[1].textContent.includes('victoire'));
    assert.doesNotMatch(post.textContent,/Lecture partielle|Fiche non convertie/);
  },{expected:2});
  replayArchive(3588,100045,joint.replace('</ul>','</ul>Récit à conserver.'),post=>{
    assert.ok(post.textContent.includes('Récit à conserver.'));
    assert.ok(!post.querySelector('[data-fdc]')||post.querySelector('[data-partial]'));
  });
});
test('Paralysie • la mention du tour ne retire ni les pouvoirs ni le texte après le combat',()=>{
  const text='<div class="titre">[Duel] Brise contre Lune</div><br>'+actor('Brise')+versus+
    actor('Lune',' PARALYSES CE TOUR')+box('')+'<br>Récit final.';
  replayArchive(3649,101314,text,(post,cards)=>{
    assert.equal(post.querySelectorAll('[data-ko]').length,0);
    assert.ok(cards[1].querySelector('.vitalité').textContent.includes('PARALYSES CE TOUR'));
    assert.equal(cards[1].querySelectorAll('li').length,1);
    assert.ok(!cards[1].textContent.includes('Récit final.'));
  },{expected:2});
});
const pet='<div class="titre">[Capture de familier] Aile CONTRE Plume</div><br>'+
  "Vitesse d'Aile : "+stat('vitesse',50)+'<br>'+actor('<a class="postlink" href="/u42">Aile</a>',' -10/tour')+
  '<br>Vitesse de la Plume: '+stat('vitesse',80)+'<br>'+actor('Plume','',80)+'<br>* <em>Dard</em> : Venin.';
test('Familier • garder les vitesses écrites, le lien et une capacité étoilée sans état ni titre ajouté',()=>{
  replayArchive(3393,96691,pet,(post,cards)=>{
    assert.equal(cards[0].querySelector('a').getAttribute('href'),'/u42');
    assert.ok(cards[0].querySelector('.vitalité').textContent.includes('-10/tour'));
    assert.equal(cards[1].querySelector('li').dataset.fdcLegacyState,'unknown');
    assert.ok(cards[1].textContent.includes('* Dard : Venin.'));
    assert.ok(!cards[1].textContent.includes('Capacités spéciales'));
    assert.equal(post.querySelectorAll('.vitesse').length,4);
    assert.equal(post.querySelectorAll('[data-fdc-team]').length,0);
  },{expected:2});
  for(const sample of [pet.replace('CONTRE','et'),pet.replace('de la Plume','de la Pluie'),pet.replace('* ',''),pet.replace('>50<','>60<')]){
    native(3393,96691,sample);
  }
  native(3393,96692,pet);
});
const companion=(name,loss='')=>stat('humain',name)+' : '+stat('vitalité',100)+loss+'<br><u>Vitesse</u> : '+stat('vitesse',150)+loss+
  '<br><u>Dégâts</u> : '+stat('vitalité',30)+loss+'<br><u>Capacités spéciales</u> : <i>Orage</i> [objet] : Un effet.';
const pair=title('Soleil')+companion('Vent')+'<br><div align="center">----</div><br>'+companion('Soleil',' (-5/t)');
test('Compagnon • seuls les anciens dégâts explicitement libellés changent de classe',()=>{
  replayArchive(4584,119350,pair,(post,cards)=>{
    assert.equal(cards[1].querySelectorAll('.vitalité').length,1);
    assert.ok(cards[1].querySelector('.dégâts').textContent.includes('30'));
    assert.equal((cards[1].textContent.match(/-5\/t/g)||[]).length,3);
    assert.equal(post.querySelectorAll('li[data-fdc-legacy-state="unknown"]').length,2);
  },{expected:2});
  for(const sample of [pair.replace('Dégâts','Vitalité'),pair.replace('----','?'),pair+stat('vitalité',55),
    pair.replace('Dégâts','Dégâts éventuels'),pair.replace('>30<','>30 si réussite<')]){
    native(4584,119350,sample);
  }
});
test('Capture • un nom de créature dans une zone protégée reste natif avec le butin',()=>{
  const blur='<span class="blur"><span><strong>Créature</strong></span></span>';
  const content='<i>Début du combat.</i><br>'+actor('Soleil')+'<br>[Lasso]<br>'+
    actor('Créature').replace(stat('bestiaire-nom','Créature'),blur)+'<br>Statistiques de base : Vitalité : 300.<br>Butin.';
  native(5108,127720,content);
});
