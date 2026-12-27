import { test } from 'node:test';
import assert from 'node:assert/strict';
import { replayArchive } from '../archive.mjs';
import { message } from '../helpers.mjs';

const color=(name,n)=>'<font color="'+name+'">'+n+'</font>';
const block=(who,n,loss='')=>who+' '+color('green',n)+loss+'<br>Vitesse : '+color('orange',150)+
  '<br>Dégâts : '+color('red',90)+'<br>Bonus : ';
const duel=late=>'<div align="center">Combat Vent de Brume VS Eau de Pluie'+(late?'<br>T2':'')+'</div><br>'+
  'Vent commence le combat<br><br>'+block('Vent :',210,late?' (-50/tour)':'')+
  '+10% stats à Rivière (Bloqué) <br><br>VS<br><br>'+block('Eau',410)+
  'Armure : Un effet.<br>Flèche : Deux effets.<br>Serpent : Trois effets.<br>'+
  'Masque : '+(late?'<span><strike>Une protection</strike></span>.':'Une protection.');
for(const [id,late] of [[84698,false],[86154,true]]){
  test('Duel coloré • le second nom sans deux-points est attesté par les deux camps #'+id,()=>{
    replayArchive(2819,id,duel(late),(post,cards)=>{
      assert.deepEqual(cards.map(c=>c.dataset.personnage),['vent','eau']);
      assert.deepEqual(cards.map(c=>c.querySelectorAll('li').length),[1,4]);
      assert.equal(cards[0].querySelector('li').dataset.fdcState,'blocked');
      assert.match(cards[0].querySelector('li').textContent,/\(Bloqué\)/);
      assert.equal(cards[1].querySelectorAll('li[data-fdc-legacy-state="unknown"]').length,4);
      assert.equal(cards[1].querySelectorAll('strike').length,late?1:0);
      assert.equal(cards[0].querySelector('.vitalité').textContent,'210'+(late?' (-50/tour)':''));
      assert.doesNotMatch(post.textContent,/Tour partiellement converti/);
      assert.match(post.textContent,/État non renseigné/);
    },{expected:2});
  });
}
const used='<li><em>Action</em> : <span><strike>Effet terminé</strike></span>. {<strong>Utilisée</strong>}</li>';
const plain='<li><em>Envol</em> : Une description.</li>';
const stat=(key,n)=>'<strong class="'+key+'">'+n+'</strong>';
const label=name=>'<span class="bestiaire-champ">'+name+'</span> : ';
const player=(who,race,list)=>'<br><br><span class="'+race+'">'+who+'</span> : '+stat('vitalité',300)+
  '<br>'+label('Vitesse')+stat('vitesse',150)+'<br>'+label('Dégâts')+stat('dégâts',80)+
  '<br>'+label('Capacités spéciales')+'<ul>'+list+'</ul>';
const scene='<div class="titre">Combat contre le musicien (T1)</div><br>Vitesse cumulée des joueurs : '+
  stat('vitesse',300)+player('Vent','naga',used+plain+used+plain)+player('Eau','stryge-noir',used)+
  '<br><br><div class="bestiaire-séparation"></div>'+player('Musicien','humain',
    '<li><em>Partition</em> : <span class="codebox spoiler"><strong>Détails</strong>'+
    '<span class="spoiler_content hidden"><ol>'+plain+'</ol></span></span></li>');
test('Noms en span • conserver le troisième adversaire avec son volet et une alerte explicite',()=>{
  let original;
  replayArchive(2819,82635,(doc,id)=>{
    const post=message(doc,scene,id);
    original=post.querySelector('.codebox.spoiler');
    return post;
  },(post,cards)=>{
    assert.deepEqual(cards.map(c=>c.dataset.personnage),['vent','eau']);
    assert.deepEqual(cards.map(c=>c.querySelectorAll('li').length),[4,1]);
    assert.equal(post.querySelectorAll('li[data-fdc-state="used"]').length,3);
    assert.equal(post.querySelectorAll('li[data-fdc-legacy-state="unknown"]').length,2);
    assert.match(post.textContent,/Tour partiellement converti/);
    assert.ok(post.querySelector('.codebox.spoiler')===original);
    assert.equal(original.closest('[data-fdc]'),null);
    assert.equal(post.querySelector('.humain').textContent,'Musicien');
    assert.equal(post.querySelectorAll('[data-fdc-team]').length,0);
    assert.ok(post.textContent.includes('Vitesse cumulée des joueurs : 300'));
  },{expected:2});
});
test('Ritournelle • aucune reprise hors adresse ou en présence de limites ambiguës',()=>{
  const native=(id,html,topic=2819)=>replayArchive(topic,id,html,null,{expected:0});
  for(const [id,html] of [[84698,duel(false)],[82635,scene]]){
    native(id,html,2818);
    native(11111,html);
    native(id,'<blockquote>'+html+'</blockquote>');
    native(id,'<div class="bestiaire-fiche">'+html+'</div>');
  }
  const old=duel(false);
  for(const html of [old.replace('Eau de Pluie','Terre de Feu'),old.replace('Vent de Brume','Eau de Pluie'),
    old.replace('<br>VS<br>','<br>puis<br>'),old.replace('Eau <font','Eau <font hidden'),
    old.replace('orange','red'),old.replace('(Bloqué)','(si bloqué)'),old.replace('Masque :','Récit sans titre')])
    native(84698,html);
  for(const html of [scene.replace('naga','autre'),scene.replace('stryge-noir','naga'),
    scene.replace('class="naga"','hidden class="naga"'),scene.replace('Combat contre','Récit de'),
    scene.replace('class="bestiaire-séparation"','class="texte"'),scene.replace('<ul>','<ul hidden>'),
    scene.replace('</ul>','</ul>Récit.'),scene.replace('class="codebox spoiler"','class="notes"')])
    native(82635,html);
});

const bardScene=scene.slice(0,scene.indexOf('<span class="humain">')).replace('le musicien','le barde maudit')+
  player('Barde maudit','humain','<li><em>Humain</em> : Un dé.</li>'+
    '<li><em>Virtuose</em> : Au choix <span class="codebox spoiler"><strong class="genmed">Partitions</strong><br>'+
    '<span class="spoiler_content hidden"><ol>'+plain+used+'</ol></span></span><br></li>'+
    '<li><em>Maître de l’air</em> : <span><strike>Bonus.</strike></span>. {<strong>bloquée par Vent</strong>}</li>')+
  '<br>'+label('Butin')+'Une écaille.';
test('Barde • conserver le volet de choix, le blocage attribué et le butin séparé',()=>{
  let deck,original;
  replayArchive(2819,82635,(doc,id)=>{
    const post=message(doc,bardScene,id);
    deck=post.querySelector('.codebox.spoiler');
    original=deck.outerHTML;
    return post;
  },(post,cards)=>{
    const bard=cards[2];
    assert.equal(bard.dataset.personnage,'barde maudit');
    assert.ok(bard.querySelector('.codebox.spoiler')===deck);
    assert.equal(deck.outerHTML,original);
    assert.deepEqual([...bard.querySelectorAll(':scope > ul > li')].map(n=>n.dataset.fdcState||n.dataset.fdcLegacyState),
      ['unknown','unknown','blocked']);
    assert.doesNotMatch(bard.textContent,/Butin/);
    assert.match(post.textContent,/Une écaille/);
    assert.doesNotMatch(post.textContent,/Tour partiellement converti/);
  },{expected:3});
});
test('Barde • une attribution ou une limite incertaine laisse le troisième combattant intact',()=>{
  for(const sample of [bardScene.replace('par Vent','par Eau'),bardScene.replace('bloquée par','non bloquée par'),
    bardScene.replace('Butin','Notes'),bardScene.replace('<strike>Bonus','<strike hidden>Bonus'),
    bardScene.replace('Virtuose','Autre'),bardScene.replace('class="genmed"','class="autre"')]){
    replayArchive(2819,82635,sample,post=>{
      assert.match(post.textContent,/Tour partiellement converti/);
      assert.equal(post.querySelector('.codebox.spoiler').closest('[data-fdc]'),null);
    },{expected:2});
  }
});
