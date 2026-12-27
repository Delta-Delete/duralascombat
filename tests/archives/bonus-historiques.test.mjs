import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';

const title = '<div align="center">Début du combat</div><br>';
const actor = (name,damage = '12',hp = '80',speed = '30') =>
  name+' : <font color="green">'+hp+'</font><br>Vitesse : <font color="orange">'+speed+
  '</font><br>Dégâts : <font color="red">'+damage+'</font><br>';
const lines = cards => cards.map(c => c.querySelectorAll('li').length);
const spoiler = name => '<dl class="codebox spoiler"><dt class="spoiler_title">'+name+
  ':</dt><dd><div class="spoiler_content hidden" hidden>Autre : 99</div></dd></dl>';

test('Yuli et Faustus • délais et dé du compagnon restent des notes à leur place', () => {
  const song = title+actor('Yuli Sibly')+'Bonus : Télépathie : une carte.<br>'+
    'Rapidité : une attaque.<br>Virtuose : autre carte.<br>- Beat\'Hoven dans 3 tours.<br>'+
    '- Ablution dans 6 tours.<br><br>'+actor('Styx');
  replayArchive(1658,56819,song,(_,cards) => {
    assert.deepEqual(lines(cards),[5,0]);
    assert.deepEqual([...cards[0].querySelectorAll('li[data-fdc-legacy-note]')].map(li=>li.textContent),
      ["- Beat'Hoven dans 3 tours.",'- Ablution dans 6 tours.']);
  },{expected:2});
  replayArchive(1658,56819,song.replace('Ablution','Téléportation'),(post,cards)=>{
    assert.deepEqual(lines(cards),[0,0]);
    assert.match(post.textContent,/Téléportation/);
    assert.match(post.textContent,/partiel/i);
  },{expected:2});
  const die = title+actor('Faustus Fortuna {Compagnon de Styx}')+'Bonus : Infernal : une carte.<br>'+
    'Tarot de Märe Seille : autre carte.<br>Lance le dé vampire.<br>Rapidité : deux coups.<br><br>'+actor('Styx');
  replayArchive(1325,50047,die,(_,cards)=>{
    assert.deepEqual(lines(cards),[4,0]);
    assert.equal(cards[0].querySelector('li[data-fdc-legacy-note]').textContent,'Lance le dé vampire.');
  },{expected:2});
  replayArchive(1325,50048,die,post=>assert.ok(!post.querySelector('li[data-fdc-legacy-note]')),{expected:2});
});

test('Styx • fins de ligne dans les couleurs et second combat justifié', () => {
  const enemy = (name,hp) => '<strong>'+name+' ivre fan de Selsya Asa : </strong>'+
    '<font color="#009933">'+hp+'<br></font>Vitesse : <font color="#ffcc00">20<br></font>'+
    'Dégâts : <font color="#ff0000">10<br><br></font>';
  const html = title+actor('Styx')+'<br>'+actor('Varel')+'<div align="center">VERSUS</div>'+
    'Vitesse du groupe : <font color="orange">100</font><br><br>'+
    enemy('Guerrier',90)+enemy('Archer',50)+enemy('Guetteuse',0)+enemy('Mage',20);
  replayArchive(1325,50436,html,(_,cards)=>{
    assert.equal(cards.filter(c=>c.hasAttribute('data-ko')).length,1);
    assert.equal(cards[5].dataset.personnage,'mage ivre fan de selsya asa');
  },{expected:6});
  const duel = '<div align="justify"><div align="center">Combat Styx - Varel</div></div><br>'+
    '<div align="justify"><span style="font-size: 12px; line-height: normal"><u>Equipe A :</u><br><br>'+
    actor('Styx')+'<i>Bonus : Croupier</i><br><br>'+actor('Joker de Styx')+'<br>'+actor('Faustus')+
    '<br>'+actor('Joker de Faustus')+'<br><u>Equipe B</u><br><br>'+actor('Varel')+'</span></div>';
  replayArchive(1325,52946,duel,(_,cards)=>assert.deepEqual(lines(cards),[1,0,0,0,0]),{expected:5});
  replayArchive(1325,52945,duel,null,{expected:0});
});

test('Alrun • les deux cartes et Vitesse triple restent des effets sans état connu', () => {
  const html = title+actor('Alrun')+'Bonus : [FAMINE] Les adversaires perdent 150 dégâts / tour<br>'+
    "[HETEROCLITE] Les alliés et l'arlequin gagnent 450 stats / tour<br>"+
    'Vitesse triple : peut attaquer deux fois<br><br>'+actor('Jack','35% (420)')+
    '<u>Vitesse triple : peut attaquer deux fois</u><br><br>'+actor('Milicien C','25','MORT');
  replayArchive(832,26822,html,(_,cards)=>{
    assert.deepEqual(lines(cards),[3,1,0]);
    assert.equal(cards[0].querySelectorAll('li[data-fdc-legacy-state="unknown"]').length,3);
    assert.equal(cards[1].querySelector('.dégâts').textContent,'35% (420)');
    assert.ok(cards[2].hasAttribute('data-ko'));
  },{expected:3});
  replayArchive(832,26822,html.replace('Vitesse triple : peut attaquer deux fois','Vitesse : 123'),(post,cards)=>{
    assert.equal(cards[0].querySelectorAll('li').length,0);
    assert.match(post.textContent,/Vitesse : 123/);
  });
});

test('Daim • MORT suivi de vitesse et dégâts colorés, aucun décès déduit du récit', () => {
  const dead = 'Daim A : MORT<br>Vitesse : <font color="#cc9900">75</font><br>Dégâts : <font color="#ff0000">25</font><br><br>';
  const html = title+dead+actor('Daim D')+'<br>'+actor('Axe');
  replayArchive(1932,61514,html,(_,cards)=>{
    assert.equal(cards[0].querySelector('.vitalité').textContent,'MORT');
    assert.ok(cards[0].hasAttribute('data-ko'));
    assert.equal(cards[0].querySelector('.vitesse').textContent,'75');
  },{expected:3});
  for(const other of [html.replace('MORT','MORT au tour suivant'),html.replace('75','inconnue')])
    replayArchive(1932,61514,other,post=>assert.ok(!post.querySelector('[data-ko]')),{expected:2});
  replayArchive(1932,61515,html,null,{expected:2});
});

test('Uma • la répétition exacte garde le signalement, aucune fusion avec un autre nom', () => {
  const html = title+actor('Uma : Uma','54','110','105')+'<br>'+actor('Axe')+'<br>'+actor('Daim');
  replayArchive(2247,66906,html,(post,cards)=>{
    assert.equal(cards[0].dataset.personnage,'uma');
    assert.match(post.textContent,/Nom répété/);
  },{expected:3});
  replayArchive(2247,66906,html.replace('Uma : Uma','Axe : Uma'),null,{expected:2});
  replayArchive(2247,66907,html,null,{expected:2});
});

test('Dégâts • espace typographique avant %, signe et montant restent littéraux', () => {
  for(const space of [' ','\u00a0','\u202f']){
    const damage='31'+space+'% (774)';
    const html = title+actor('Darrö',damage,'130','-11')+'<br>'+actor('Allié');
    replayArchive(2392,71359,html,(_,cards)=>{
      assert.equal(cards[0].querySelector('.dégâts').textContent,damage);
      assert.equal(cards[0].querySelector('.vitesse').textContent,'-11');
    },{expected:2});
    replayArchive(2392,71359,html.replace(damage,'31 % après bonus'),null,{expected:0});
  }
});

test('Holy • Virtuose seul, sans état ajouté ni conversion des partitions cachées', () => {
  const html = title+actor('<a class="mentiontag" href="/u406">@Holy</a>')+
    'Bonus : <i>Virtuose</i> : peut activer une partition/tour en cas de coup réussi.<br>'+
    spoiler('Liste partition')+'<hr>'+actor('Mercenaire');
  replayArchive(3155,89494,html,(post,cards)=>{
    assert.deepEqual(lines(cards),[1,0]);
    assert.equal(cards[0].querySelector('li').dataset.fdcLegacyState,'unknown');
    assert.ok(cards[0].querySelector('a[href="/u406"]'));
    assert.ok(!post.querySelector('[data-fdc] dl'));
    assert.equal(post.querySelectorAll('dl.spoiler').length,1);
  },{expected:2});
  replayArchive(3155,89494,html.replace('Liste partition','Exemple'),(_,cards)=>{
    assert.deepEqual(lines(cards),[0,0]);
  },{expected:2});
});

test('Sauvetage • deux volets entre listes, aucune confusion du butin avec une capacité', () => {
  const player = (name,speed='0') => '<strong>'+name+'</strong> : <span class="vitalité">40</span><br>'+
    '<u>Vitesse</u> : <span class="vitesse">'+speed+'</span><br><u>Dégâts</u> : <span class="dégâts">10</span><br>';
  const list = name => '<ul><li><em>'+name+'</em> : un effet.</li></ul><br>';
  const html = '<div class="titrerace">Sauvetage de Théodred</div><br><br>'+player('Selsya Åsa')+'<br>'+
    player('Grabuge')+'<br>'+player('Théodred de Valdoré','60')+'<br><div>Contre</div><br>'+
    player('Guivre géante','500')+'<u>Bonus</u> :<br>'+list('Enfouissement')+spoiler('Spoiler')+
    list('Faim insatiable')+spoiler('Liste exclue')+list('Célérité')+'<u>Butin</u> : une dent';
  replayArchive(2431,72180,html,(post,cards)=>{
    assert.deepEqual(lines(cards),[0,0,0,3]);
    assert.ok(!post.querySelector('[data-ko]'));
    assert.equal(cards[3].querySelectorAll('dl.spoiler').length,2);
    assert.ok(!cards[3].textContent.includes('une dent'));
    assert.match(post.textContent,/une dent/);
  },{expected:4});
  replayArchive(2431,72180,html.replace('Célérité','Confusion'),post=>{
    assert.match(post.textContent,/Lecture partielle/i);
    assert.equal(post.querySelectorAll('dl.spoiler').length,2);
  },{expected:4});
  replayArchive(2431,72180,html.replace('Contre','Titre'),null,{expected:0});
  replayArchive(2431,72181,html,null,{expected:0});
});
