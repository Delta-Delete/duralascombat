import { test } from 'node:test';
import assert from 'node:assert/strict';
import { replayArchive } from '../archive.mjs';
import { registry } from '../helpers.mjs';

const stat=(k,v)=>'<strong class="'+k+'">'+v+'</strong>';
const label=name=>'<span class="bestiaire-champ">'+name+'</span> : ';
const actor=(name,race='humain',hp=200)=>stat(race,name)+' : '+stat('vitalité',hp)+'<br>'+
  label('Vitesse')+stat('vitesse',25)+'<br>'+label('Dégâts')+stat('dégâts',30)+'<br>';
const power=label('Capacités spéciales');
const line='<li class="capacité_spéciale"><em>Marée</em> : Effet.</li>';
const list=power+'<ul>'+line+'</ul>';
const title='<div class="titre">Combat à la jetée</div><br>';
const split='<div class="combat-séparation">Contre</div><br>';
const pet=rate=>'<div class="titre">[Apprivoisement] Combat T1</div><br>'+actor('Brume')+
  '<div class="titre">CONTRE</div><br>'+actor('Papillon','invocation',rate)+power+
  '<em>Capture/apprivoisement:</em>Capture/Apprivoisement : utilisez le taux d’apprivoisement.';
test('Jauge • le pourcentage concerne uniquement la créature avec sa capacité de capture',()=>{
  for(const rate of ['0%','80%','100%','60 %']){
    replayArchive(7401,168329,pet(rate),(post,cards)=>{
      assert.equal(cards[0].querySelector('.vitalité').textContent,'200');
      const stats=cards[1].querySelector('.fdc-stats');
      assert.equal(stats.querySelector('[data-fdc-gauge="apprivoisement"]').textContent,'Taux d’apprivoisement : '+rate);
      assert.equal(stats.querySelector('.vitalité'),null);
      assert.equal(post.querySelectorAll('[data-ko],[data-retired]').length,0);
      assert.equal(cards[1].querySelectorAll('li').length,1);
    },{expected:2});
  }
});
test('Jauge • ni récit, ni champ ordinaire, ni capture à vies, ni pourcentage hors limites',()=>{
  const text=pet('80%');
  for(const sample of [pet('101%'),pet('3 vies'),pet('80% (+20%)'),text.replace('invocation','elfe'),
    text.replace('Capture/apprivoisement:','Absorption :'),text.replace('[Apprivoisement]','[Capture]'),
    text.replace('<em>','<em hidden>'),text.replace('CONTRE','Combat T2')]){
    replayArchive(7401,168329,sample,post=>assert.equal(post.querySelector('[data-fdc-gauge]'),null));
  }
});
const enemy=(letter,hp)=>actor('Chichiga '+letter,'bestiaire-nom',hp)+power+line;
const bar=html=>'<span><strike>'+html+'</strike></span>';
const trio='<div><class="titre"> Yọr CONTRE les Chichigas</class="titre"></div><br><em>Yọr commence le combat</em><br>'+
  actor('Yọr','géant')+list+'<br><div style="text-align: center">Contre</div><br>'+
  bar(enemy('A',0)+'<br><br>'+enemy('B',0))+'<br>'+enemy('C',250);
test('Chichigas • séparer deux rayures prouvées et conserver le titre littéral',()=>{
  for(const id of [165846,165849])replayArchive(7287,id,trio,(post,cards)=>{
    assert.deepEqual(cards.map(c=>c.hasAttribute('data-ko')),[false,true,true,false]);
    assert.equal(cards[3].querySelector('.vitalité').textContent,'250');
    assert.ok(post.textContent.includes('Yọr CONTRE les Chichigas'));
    assert.equal(post.querySelectorAll('[data-fdc] li').length,4);
  },{expected:4});
  for(const s of [trio.replace('commence le combat','raconte la suite'),trio.replace('>0<','>2<'),
    trio.replace('Chichiga B','Chichiga F'),trio.replace('</strike>','Inconnu</strike>')])
    replayArchive(7287,165846,s,post=>assert.equal(post.querySelector('.combat-vaincu'),null));
  replayArchive(7287,165727,trio,post=>assert.equal(post.querySelector('.combat-vaincu'),null));
});
const brute=(name,hp)=>'<strong>'+name+'</strong> : '+stat('vitalité',hp)+'<br>Vitesse : '+stat('vitesse',22)+
  '<br>Dégâts : '+stat('dégâts',3)+'<br>'+list;
const herd=['Chichiga A','Chichiga B','Chichiga C','Chichiga D','Chichiga E','Krkonoše A','Krkonoše B'];
const duo='<div align="center">Duo du Nord – Monstres de la Toundra tour 2</div><br>Le Duo du Nord débute le tour<br>'+
  'Vitesse du joueur : '+stat('vitesse',1304)+'<br>'+actor('Selsya Åsa','elfe','4473 (+746)')+list+'<br>'+
  actor('Ingvar','géant','2204 (+1864 / -2204)')+list+'<br><div align="center">---------VERSUS---------</div><br>'+
  'Vitesse des ennemis : '+stat('vitesse',403)+'<br>'+herd.map((name,i)=>[0,1,5].includes(i)?
    bar(brute(name,0)+(i===5?'<br>Butin : x2 branches.':'')):brute(name,197)).join('<br><br>');
test('Duo du Nord • trois retraits, deux valeurs publiées et le butin du vaincu',()=>{
  replayArchive(3211,155183,duo,(post,cards)=>{
    assert.equal(post.querySelectorAll('[data-ko]').length,3);
    assert.deepEqual(cards.slice(2).map(c=>c.querySelector('.fdc-head > strong').textContent),herd);
    assert.equal(cards[1].hasAttribute('data-ko'),false);
    assert.ok(cards[1].textContent.includes('2204 (+1864 / -2204)'));
    assert.ok(post.textContent.includes('branches.'));
    assert.ok(post.textContent.includes('1304')&&post.textContent.includes('403'));
  },{expected:9});
  for(const html of [duo.replace('Vitesse : ','Vent : '),duo.replace('Chichiga A','Chichiga C')])
    replayArchive(3211,155183,html,p=>assert.equal(p.querySelector('.combat-vaincu'),null));
});
const hunt=ko=>'Combat : <br><br>'+actor('Brume')+list+'<br>'+actor('Esprit','invocation')+list+'<br>VS <br><br>'+
  (ko?bar('Gnome sorcier'):'Gnome sorcier')+'<br>Image :<br>Description des Lieux et monstres<br><br>'+
  'Famille : Petit peuple<br>Description : Il habite une grotte.<br>Statistiques de base : Vitalité : '+(ko?0:500)+
  ' ; Vitesse : 250 ; Dégâts : 500<br>Capacité spéciale : Sorcier : Utilise le dé mage.<br>Butin : Une gemme.';
test('Chasse • quatre combats, description unique, deux Gnomes barrés et texte du butin',()=>{
  for(const [id,ko] of [[154429,false],[154440,true],[154529,false],[154532,true]]){
    replayArchive(6606,id,hunt(ko),(post,cards)=>{
      assert.equal(cards[2].hasAttribute('data-ko'),ko);
      assert.equal(cards[2].querySelector('.vitalité').textContent,ko?'0':'500');
      assert.equal(cards[2].querySelectorAll('li').length,1);
      for(const token of ['Gnome sorcier','Image :','dé mage','Petit peuple','grotte','gemme'])
        assert.equal(post.textContent.split(token).length,2,token);
    },{expected:3});
  }
});
test('Chasse • protéger le bestiaire et refuser le bloc incomplet, cité ou modifié',()=>{
  const sample=hunt(false);
  for(const html of [sample.replace('Combat :','Région'),sample.replace('VS ','ou '),sample.replace('Vitalité : 500','Vitalité : ?'),
    sample.replace('Sorcier :','Récit :'),sample.replace('Gnome sorcier',bar('Gnome sorcier')),
    '<blockquote>'+sample+'</blockquote>'])replayArchive(6606,154429,html,null,{expected:0});
  replayArchive(2577,154429,sample,null,{expected:0});
});
test('Nom répété • garder les deux blocs indicés, même avec des statistiques différentes',()=>{
  for(const hp of [200,150])replayArchive(2536,76004,title+actor('Brume')+split+actor('Sournoiserie B','invocation')+
    actor('Sournoiserie B','invocation',hp),(post,cards)=>{
      assert.equal(post.querySelectorAll('.fdc-warning-title').length,1);
      assert.match(post.textContent,/Nom répété/);
      assert.equal(cards[2].querySelector('.vitalité').textContent,''+hp);
    },{expected:3});
});
test('Nom répété • ne pas mélanger deux camps et ne pas avertir sur un nom non indicé',()=>{
  for(const html of [actor('Loup du Nord')+actor('Loup du Nord'),actor('Loup A')+split+actor('Loup A'),
    actor('Tarot')+actor('Tarot'),actor('Loup A')+'<blockquote>'+actor('Loup A')+'</blockquote>'+actor('Loup B')])
    replayArchive(2536,76004,title+html,post=>assert.doesNotMatch(post.textContent,/Nom répété/));
});
test('Portraits • variantes attestées et neutralité des rôles et des homonymes',()=>{
  replayArchive(6464,151847,title+actor('Lalwon')+split+actor('Askafroa 1','bestiaire-nom')+
    actor('Gjenganger 1','bestiaire-nom')+actor('Askafroa 1','invocation')+actor('Gjenganger 1','invocation')+
    actor('Lalwon','invocation')+actor('Styx')+actor('Alienor')+actor('Lawon')+actor('Askafroa 2','bestiaire-nom'),
    (_,cards)=>assert.deepEqual(cards.map(c=>c.querySelector('.fdc-art img')?.src.split('/').pop().split('?')[0]),
      ['lalwon-arya.webp','askafroas.webp','gjengangers.webp',...Array(7).fill(undefined)]),{expected:10,data:registry});
});
