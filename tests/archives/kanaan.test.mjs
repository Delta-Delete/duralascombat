import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';
import {registry} from '../helpers.mjs';

const total='Vitesse de l’équipe : <font color="orange">900</font><br><br>';
const block=(name,after,player=false,dead=false)=>'<strong>'+name+'</strong><br>'+
  (dead?'MORT':'<font color="green">80</font>')+(player?' (Avec le malus de terrain)':'')+'<br>'+
  'Vitesse : <font color="orange">50</font><br>Dégâts : <font color="red">90</font><br>'+after+'<br><br>';
const reduction='- 25% de dégâts subis sur la première attaque subie';
const duel=(used,dead)=>'<div align="center">Début du combat <strong>Marin &amp; Vigie</strong> VS '+
  '<strong>Créatures de Kanaan</strong></div><br><br><u>Équipe A :</u><br>'+total+
  block('Marin','Bonus : <i>Bracelet argenté</i> : gains doublés.',true)+
  block('Vigie','Bonus : '+(used?'<span><strike>'+reduction+'</strike></span> [Utilisé]':reduction),true)+
  '<strong>-----------------------------</strong><br><u>Ennemi : Créatures de Kanaan</u><br>'+total+
  block('Élementaire de Feu','<u>Capacités spéciales</u> : <i>Flamboiement</i> : augmente.<br><u>Butin</u> : flamme.')+
  block('Cuirassé de basalte','<u>Butin</u> : soufre.',false,dead);

test('Kanaan • deux totaux, quatre noms isolés, bonus sans état et mention explicite',()=>{
  for(const [used,dead] of [[false,false],[true,false],[true,true]]){
    replayArchive(995,731,duel(used,dead),(post,cards)=>{
      assert.deepEqual(cards.map(c=>c.querySelectorAll('li').length),[1,1,1,0]);
      assert.equal(post.querySelectorAll('[data-ko]').length,Number(dead));
      assert.equal(cards[1].querySelector('li').dataset[used?'fdcState':'fdcLegacyState'],used?'used':'unknown');
      assert.match(cards[0].textContent,/malus de terrain/);
      assert.match(cards[2].querySelector('.fdc-art img').getAttribute('src'),/elemen12.jpg/);
      assert.match(cards[3].querySelector('.fdc-art img').getAttribute('src'),/cuiras10.jpg/);
      assert.ok(cards.every(c=>!c.textContent.includes('Butin')));
      assert.match(post.textContent,/flamme.+soufre/);
      assert.doesNotMatch(post.querySelector('[data-fdc-legend]').textContent,/partiellement/i);
    },{data:registry,expected:4});
  }
});

test('Kanaan • noms hors ordre, valeurs incertaines, contenu masqué et citations',()=>{
  const text=duel(false,false);
  for(const html of [text.replace('Début du combat','Catalogue'),text.replace('Marin','Mage'),
    text.replace('Élementaire de Feu','Cuirassé de basalte'),text.replace(total,''),
    text.replace('Dégâts','Vitesse'),text.replace('color="green"','hidden color="green"'),
    '<blockquote>'+text+'</blockquote>'])replayArchive(995,731,html,null,{expected:0});
});

const label=kind=>'<span class="bestiaire-champ">'+kind+'</span> : ';
function fighter(name,player=false,defeated=false,hp=80){
  const stats=name+' : <strong class="vitalité">'+hp+'</strong>'+(player?' (100 sans malus)':'')+'<br>'+
    label('Vitesse')+'<strong class="vitesse">50</strong><br>'+label('Dégâts')+'<strong class="dégâts">12</strong>';
  return (defeated?'<div class="combat-vaincu">'+stats+'</div>':stats)+'<br>'+
    (player?label('Capacités spéciales')+'<em>Ruse</em> : effet.':label('Butin')+'Soufre.')+'<br><br>';
}
function hybrids(clan,defeated=false){
  const title=clan?'[INTERVENTION FACTION]Début du combat Hybrides - Skarniens':'Début du combat hybrides contre lapinous';
  const names=clan?['A','B','C','D'].map(s=>'Guerrier du clan Rektimus '+s):
    ['Archer rabclaw A','Archer rabclaw B',...['A','B','C','D'].map(s=>'Eclaireur rabclaw '+s)];
  return '<div class="titre">'+title+'</div><br><br>'+fighter('<span class="hybride">Marin</span>',true)+
    fighter('<span class="hybride">Vigie</span>',true)+'<div class="bestiaire-séparation"></div><br>'+
    names.map((s,i)=>fighter(defeated&&!clan?'<span class="bestiaire-nom">'+s+'</span>':'<b>'+s+'</b>',
      false,defeated&&i!==1,defeated&&i>=2?0:80)).join('');
}

test('Hybrides • chaque adversaire a son portrait, les vaincus à PV positifs restent distincts des KO',()=>{
  for(const clan of [true,false])for(const defeated of [false,true]){
    replayArchive(995,731,hybrids(clan,defeated),(post,cards)=>{
      assert.equal(post.querySelectorAll('li').length,2);
      assert.equal(post.querySelectorAll('[data-ko]').length,defeated?cards.length-4:0);
      assert.equal(cards[2].getAttribute('data-ko'),null);
      assert.ok(cards.slice(2).every(c=>c.querySelector('.fdc-art img')&&!c.textContent.includes('Soufre')));
      assert.equal((post.textContent.match(/Soufre/g)||[]).length,cards.length-2);
    },{data:registry,expected:clan?6:8});
  }
});

test('Hybrides • refuser la promotion de noms sans formation complète et prouvée',()=>{
  const text=hybrids(false);
  for(const html of [text.replace('lapinous','rivaux'),text.replace('Archer rabclaw A','Bandit'),
    text.replace('rabclaw B','rabclaw A'),text.replace('class="hybride"','hidden class="hybride"'),
    text.replace('Vitesse','Dégâts'),'<blockquote>'+text+'</blockquote>'])
    replayArchive(995,731,html,null,{expected:0});
});
