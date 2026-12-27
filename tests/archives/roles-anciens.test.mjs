import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';

const caption='<span class="bestiaire-champ">Capacités spéciales</span> :<br>';
const actor=(name,role='',type='humain',hp=145,speed=40,damage=20)=>
  '<strong class="'+type+'">'+name+'</strong> '+role+' : <strong class="vitalité">'+hp+'</strong><br>'+
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">'+speed+'</strong><br>'+
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">'+damage+'</strong>';
const power=title=>'<li class="capacité_spéciale"><em>'+title+'</em> : Action.</li>';
const list=caption+'<ul>'+power('Soin')+'</ul><br>';
const roles=['Furtive','Spéciale','Magique','Aventurière'];
const temple='<div class="titrerace">[TEMPLE KASHAY] Le défi</div><br>'+
  roles.map((role,i)=>actor('Héros '+i,'['+role+']','humain',145,40,i===1?'34%':20)+'<br>'+list)
    .join('<div class="bestiaire-séparation"></div><br>')+
  '<strong class="invocation">Mirage d’Aube</strong> : <strong class="vitalité">77</strong><br>'+
  '<div class="bestiaire-séparation">VERSUS</div><br>'+actor('Gardien')+'<br>'+list;

test('Temple • conserver le qualificatif publié sans l’intégrer à l’identité',()=>{
  for(const id of [123537,124427,127096])replayArchive(4707,id,temple,(post,cards)=>{
    assert.deepEqual(cards.slice(0,4).map(c=>c.dataset.personnage),roles.map((_,i)=>'héros '+i));
    assert.deepEqual(cards.slice(0,4).map(c=>c.querySelector('.fdc-role').textContent.trim()),roles.map(r=>'['+r+'] :'));
    assert.equal(cards[1].querySelector('.dégâts').textContent,'34%');
    assert.match(post.textContent,/Tour partiellement converti/);
    assert.ok(post.textContent.includes('Mirage d’Aube'));
  },{expected:5});
});
test('Temple • ne pas attribuer une annotation absente, masquée ou hors du tour',()=>{
  for(const [id,html] of [[123538,temple],[123537,temple.replace('[Magique]','[Autre]')],
    [123537,temple.replace('[Spéciale]','<span hidden>[Spéciale]</span>')],[123537,'<blockquote>'+temple+'</blockquote>']])
    replayArchive(4707,id,html,post=>assert.ok(!post.querySelector('.fdc-role')));
});

const separator='<div class="combat-séparation"> Contre </div>';
const spoiler='<dl class="codebox spoiler"><dt>Partitions</dt><dd class="spoiler_content">Détail.</dd></dl>';
const capture=lives=>'<div class="titre">Capture d’une Raie-Manta</div><br>'+
  actor('Raie-Manta','','abyssal',lives+' vie'+(lives===1?'':'s')+' ('+lives+' CR à réussir)',120,
    '<span><strike>90</strike></span> 30 durant 3 tours')+'<br>'+caption+
  '<li class="capacité_spéciale"><em>Vitesse :</em> Deux attaques <span><strike>(remarque)</strike></span><br><br>'+
  separator+'<br><br>'+actor('Marania','','abyssal')+'<br>'+caption+'</li>'+
  power('Soin')+'<li class="capacité_spéciale"><em>Virtuose</em> : Effet.<br>'+spoiler+'</li>'+
  '<hr><a href="/t1-lasso">Lasso</a>';

test('Capture • refermer la puce avant Contre et conserver les vies, la rayure et le spoiler',()=>{
  for(const [i,id] of [149706,149776,149787].entries())replayArchive(6291,id,capture(3-i),(post,[first,second])=>{
    assert.equal(first.dataset.personnage,'raie-manta');
    assert.equal(second.dataset.personnage,'marania');
    assert.equal(first.querySelector('.vitalité').textContent,(3-i)+' vie'+(i===2?'':'s')+' ('+(3-i)+' CR à réussir)');
    assert.match(first.querySelector('.dégâts').textContent,/30 durant 3 tours/);
    assert.equal(first.querySelectorAll('li').length,1);
    assert.equal(first.querySelector('li strike').textContent,'(remarque)');
    assert.equal(second.querySelectorAll('li').length,2);
    assert.equal(post.querySelectorAll('dl.spoiler').length,1);
    assert.equal(post.querySelector('a').getAttribute('href'),'/t1-lasso');
    assert.doesNotMatch(post.textContent,/Tour partiellement converti/);
  },{expected:2});
});
test('Capture • ne pas ouvrir une sous-liste, un spoiler ou une fiche inversée',()=>{
  const text=capture(3);
  for(const [id,html] of [[149705,text],[149706,text.replace(separator,'<ul><li>Suite</li></ul>'+separator)],
    [149706,text.replace(separator,spoiler+separator)],[149706,text.replace(separator,'').replace('Marania</strong>','Marania</strong>'+separator)],
    [149706,text.replace('3 CR','2 CR')],[149706,text.replace('class="combat-séparation"','hidden class="combat-séparation"')]])
    replayArchive(6291,id,html,post=>assert.ok(post.querySelector('li .combat-séparation')),{expected:0});
});

const kelpis='<div class="titre">Les vagues</div><br>'+actor('Aube')+'<br>'+list+
  actor('Abigaël','','invocation',0,0,0)+'<br>'+caption+'<ul><li class="capacité_spéciale active">Hasardeuse (arme)</li></ul><br>'+
  '<div align="center"><div class="titre2">contre</div></div><br>Vitesse des monstres : 1900<br>'+
  ['Kelpi 1','Kelpi 2','requin habit sale'].map((name,i)=>actor(name,'','bestiaire')+'<br>'+(i<2?list:
  caption+'<br><span class="bestiaire-champ">butin</span> : Écaille')).join('<br>');
test('Kelpi • conserver le titre2, les homonymes, l’arme à zéro et la fiche native',()=>{
  replayArchive(5127,158091,kelpis,(post,cards)=>{
    assert.deepEqual(cards.map(c=>c.dataset.personnage),['aube','abigaël','kelpi 1','kelpi 2']);
    assert.ok(!cards[1].dataset.ko);
    assert.equal(post.querySelector('div.titre2').textContent,'contre');
    assert.match(post.textContent,/Vitesse des monstres : 1900/);
    assert.match(post.textContent,/Tour partiellement converti/);
    assert.match(post.textContent,/requin habit sale/);
  },{expected:4});
  for(const [id,html] of [[158092,kelpis],[158091,kelpis.replace('Kelpi 1','<span class="blur">Kelpi 1</span>')],
    [158091,kelpis.replace('>contre<','>Pause<')]])
    replayArchive(5127,id,html,null,{expected:0});
});

const trio=kelpis.slice(0,kelpis.indexOf('<strong class="bestiaire">requin habit sale'));
const requin=trio+actor('requin habit sale','','bestiaire',1500,400,600)+'<br>'+caption+
  '<br><span class="bestiaire-champ">butin</span> : 1 aileron maléfique<br><br><br><br>'+
  actor("élémentaire d'eau",'','bestiaire',1500,500,500)+'<br>'+list+
  '<em><br><span class="bestiaire-champ">butin</span> : 1 fiole.</em>';

test('Kelpi • le titre vide du requin s’arrête avant le butin et le porteur suivant',()=>{
  replayArchive(5127,158091,requin,(post,cartes)=>{
    const [poisson,eau]=cartes.slice(-2);
    assert.equal(poisson.dataset.personnage,'requin habit sale');
    assert.equal(poisson.dataset.empty,'1');
    assert.deepEqual(['vitalité','vitesse','dégâts'].map(k=>poisson.querySelector('.'+k).textContent),['1500','400','600']);
    assert.ok(!poisson.querySelector('li'));
    assert.equal(post.querySelector('[data-fdc-loot]').textContent,'butin : 1 aileron maléfique');
    assert.equal(eau.dataset.personnage,"élémentaire d'eau");
    assert.equal(eau.querySelectorAll('li').length,1);
    assert.ok(!eau.textContent.includes('aileron'));
    assert.match(post.textContent,/1 fiole/);
    assert.match(post.textContent,/Vitesse des monstres : 1900/);
    assert.doesNotMatch(post.textContent,/Tour partiellement converti|Fiche non convertie/);
  },{expected:6});
});

test('Kelpi • garder l’alerte si le butin ou le triplet suivant sont ambigus',()=>{
  for(const html of [requin.replace('1 aileron maléfique','Écaille'),
    requin.replace('>butin<',' hidden>butin<'),requin.replace("élémentaire d'eau","élémentaire de feu"),
    requin.replace('>500</strong>','>?</strong>'),requin.replace('1 aileron maléfique','1 aileron maléfique<br><i>Note</i>')])
    replayArchive(5127,158091,html,post=>{
      assert.match(post.textContent,/Tour partiellement converti/);
      assert.ok(!post.querySelector('[data-personnage="requin habit sale"]'));
    });
  replayArchive(5127,158092,requin,post=>assert.ok(!post.querySelector('[data-personnage="requin habit sale"]')));
});

const green='<font color="green">+150/tour</font>';
const loss='<font color="red">-280</font>';
const skills=['Rage','Attaque','Corps','Défaite','Rapidité'].map((name,i)=>
  '<li class="capacité_spéciale'+(i?'':' active')+'"><em>'+name+'</em> : Action.<br></li>').join('');
const avatar='<div class="titre">Contre le Dieu Djöllfulin</div><br>'+actor('Artisan')+'<br><div class="combat-séparation">Contre</div><br>'+
  '<strong class="bestiaire-nom">Avatar de Lagmarù</strong> : <strong class="vitalité">9000</strong> '+
  '<font color="#fa0000">{Boss}</font> '+loss+' '+green+'<br>'+
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">1300</strong> '+green+'<br>'+
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">2800</strong> '+green+'<br>'+caption+skills;

test('Avatar • garder les cinq notes colorées sur leurs statistiques sans les appliquer',()=>{
  replayArchive(9571,89124,avatar,(post,[ally,boss])=>{
    assert.equal(ally.querySelectorAll('font').length,0);
    assert.deepEqual([...boss.querySelectorAll('.fdc-reading')].map(n=>n.textContent),
      ['9000 {Boss} -280 +150/tour','1300 +150/tour','2800 +150/tour']);
    assert.deepEqual([...boss.querySelectorAll('.fdc-note font')].map(n=>n.getAttribute('color')),
      ['#fa0000','red','green','green','green']);
    assert.equal(boss.querySelectorAll('li').length,5);
    assert.equal(boss.querySelector('li.active em').textContent,'Rage');
    assert.ok(!boss.hasAttribute('data-ko'));
    assert.doesNotMatch(post.textContent,/Lecture partielle|Tour partiellement/);
  },{expected:2});
});
test('Avatar • refuser le titre différent ou caché, les variations incertaines et les puces masquées',()=>{
  for(const sample of [avatar.replace('Dieu','Roi'),avatar.replace('class="titre"','class="titre" hidden'),
    avatar.replace('Avatar de Lagmarù','Autre avatar'),avatar.replace('{Boss}','{Aide}'),avatar.replace(loss,''),
    avatar.replace('color="red"','color="red" hidden'),avatar.replace('color="green"','color="green" hidden'),
    avatar.replace('+150/tour','+80/tour'),avatar.replace('<li','<li hidden'),avatar.replace('<em>Rage','<em hidden>Rage'),
    avatar.replace(skills,skills.slice(0,skills.lastIndexOf('<li'))),avatar.replace(skills,'Annonce<br>'+skills)]){
    replayArchive(9571,89124,sample,post=>{
      assert.ok(!post.querySelector('[data-personnage="avatar de lagmarù"]'));
      assert.ok(!post.querySelector('[data-fdc] font'));
    });
  }
});
