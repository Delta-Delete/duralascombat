import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';
import {message} from '../helpers.mjs';

const label = text => '<span class="bestiaire-champ">'+text+'</span> : ';
const hp = (head,pv='99') => head+' : '+(pv==='MORT'?pv:'<strong class="vitalité">'+pv+'</strong>')+
  '<br>'+label('Vitesse')+'<strong class="vitesse">30</strong><br>'+
  label('Dégâts')+'<strong class="dégâts">20</strong><br>'+label('Capacités spéciales');
const participant = (name,cls,value) => hp('<span class="'+cls+'">'+name+'</span>',value);

test('Clan • trois niveaux de listes dans Célérité, deux homonymes, butin et KO écrit', () => {
  const enemy = (name,cls,power,value) => participant(name,cls,value)+'<br><ul><li><em>'+power+
    '</em> : un effet (Bloqué) <br>'+label('Butin')+'une fiole<br><br>';
  const manual = text => 'Vitesse cumulée des '+text+' : <strong class="vitesse">120</strong><br><br>';
  const html = '<div class="titre">Combat contre le clan des Accromentules (T2)</div><br>'+manual('joueurs')+
    participant('Equinoxe','naga')+'<ul><li><em>Sort</em> : <span><strike>attaque</strike></span>. {<strong>Utilisée</strong>}</li>'+
    '<li><em>Foi</em> : défense</li><li><em>Insigne</em> : soin</li><li><em>Protection</em> : un tour</li></ul>'+
    '<br><em>Grimoire</em> : deux dés<br><br>'+participant('Garràn','stryge-noir')+
    '<ul><li><em>Pendentif</em> : un pouvoir</li></ul><br> <ul><li><em>Célérité</em> : deux coups<br><br>'+
    '<div class="bestiaire-séparation"></div> VS<br><br>'+manual('ennemis')+
    enemy('Accromentule','arachnides','Venin').repeat(2)+enemy('Golem Asstèk','Golem','Danse du Soleil','MORT')+
    '</li></ul>'.repeat(4);
  replayArchive(2819,89308,html,(post,cards)=>{
    assert.deepEqual(cards.map(c=>c.querySelectorAll('li').length),[5,2,1,1,1]);
    assert.deepEqual(cards.map(c=>c.dataset.personnage),['equinoxe','garràn','accromentule','accromentule','golem asstèk']);
    assert.equal(cards[0].querySelector('li').dataset.fdcState,'used');
    assert.equal(cards[2].querySelector('li').dataset.fdcState,'blocked');
    assert.equal(cards[4].querySelector('.vitalité').textContent,'MORT');
    assert.ok(cards[4].hasAttribute('data-ko'));
    assert.equal(post.querySelectorAll('[data-fdc-team]').length,0);
    assert.equal(post.textContent.match(/une fiole/g).length,3);
    assert.ok(cards.every(c=>!c.querySelector('li')?.textContent.includes('Butin')));
  },{expected:5});
  for(const other of [html.replace('Accromentule</span>','Inconnu</span>'),'<blockquote>'+html+'</blockquote>'])
    replayArchive(2819,89308,other,null,{expected:0});
  replayArchive(2819,89309,html,null,{expected:0});
});

test('Equinoxe • VS isolé entre deux triplets, jamais une phrase du récit', () => {
  const html = '<div align="center">Début du combat Equinoxe VS Ghûrdin</div><br>'+
    hp('<strong class="naga">@Equinoxe</strong>')+'<br>* <em>Résistance</em> : un effet<br>VS<br>'+
    hp('<strong class="géant">@Ghûrdin</strong>')+'<br>* <em>Aura</em> : deux effets';
  replayArchive(3080,87989,html,(_,cards)=>{
    assert.deepEqual(cards.map(c=>c.querySelectorAll('li').length),[1,1]);
    assert.ok(cards.every(c=>c.querySelector('li').dataset.fdcLegacyState==='unknown'));
  },{expected:2});
  replayArchive(3080,87989,html.replace('>VS<','>récit VS suite<'),null,{expected:0});
  replayArchive(3080,87989,html.replace('@Equinoxe','@Autre'),null,{expected:0});
  replayArchive(3080,87990,html,null,{expected:0});
});

test('Mélaskholés • Carte cachée reste native et signalée, sans état ajouté', () => {
  const robot = 'G.L.A.D.I.A.T.O.R';
  const html = '<div align="center">Début du combat Mélaskholés vs '+robot+'</div><br>'+
    hp('Mélaskholés')+'Carte cachée ; Si un bonus est annulé, relancer le dé.<br><br>'+
    '<div align="center"><strong>--VERSUS--</strong></div><br>'+hp(robot)+'aucune';
  replayArchive(3127,88764,html,(post,cards)=>{
    assert.match(post.textContent,/Lecture partielle/i);
    assert.match(post.textContent,/Carte cachée/);
    assert.equal(cards[0].querySelectorAll('li').length,0);
  },{expected:2});
});

test('Clan • la rayure du thème préserve les deux vaincus, une statistique masquée arrête la lecture',()=>{
  const move='<br><em>Sort</em> : un effet<br>';
  const enemy=(name,value)=>participant(name,'bestiaire-nom',value)+'<br><em>Venin</em> : un effet (Bloqué)';
  const fallen=name=>'<div class="combat-vaincu">'+enemy(name,'0')+'</div><br>'+label('Butin')+'une fiole<br>';
  const html='<div class="titre">Combat contre le clan des Accromentules (T3)</div><br>'+
    participant('Equinoxe','naga')+move+participant('Garràn','stryge-noir')+move+
    '<div class="bestiaire-séparation"></div> VS<br>'+fallen('Accromentule')+
    enemy('Accromentule','100')+'<br>'+fallen('Golem Asstèk');
  for(const hidden of [false,true]){
    replayArchive(2819,90189,(document,id)=>{
      const post=message(document,html,id);
      const target=post.querySelector('.combat-vaincu .vitesse');
      Object.defineProperty(document,'defaultView',{value:{
        matchMedia:()=>({matches:false}),
        getComputedStyle:n=>({textDecorationLine:n.matches('.combat-vaincu')?'line-through':'none',
          visibility:hidden&&n===target?'hidden':'visible'})
      }});
      return post;
    },(post,cards)=>{
      if(!hidden)assert.deepEqual(cards.map(c=>c.hasAttribute('data-ko')),[false,false,true,false,true]);
    },{expected:hidden?0:5});
  }
});
