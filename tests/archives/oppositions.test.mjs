import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';

const title=s=>'<div class="titre">'+s+'</div><br>';
const field=n=>'<span class="bestiaire-champ">'+n+'</span>';
const actor=(name,race='humain',note='')=>'<strong class="'+race+'">'+name+'</strong> : <strong class="vitalité">80</strong>'+note+
  '<br>'+field('Vitesse')+' : <strong class="vitesse">30</strong><br>'+field('Dégâts')+' : <strong class="dégâts">9</strong>';
const cap='<br>'+field('Capacités spéciales')+' :<br>';
const power=(name,extra='')=>'<li class="capacité_spéciale"><em>'+name+' :</em> Frappe.'+extra+'</li>';
const split='<br><br><div class="combat-séparation">Contre</div><br><br>';
const note=' (+<strong class="vitalité">12</strong>/tour)';
const empty='<br>'+field('Capacités spéciales')+' : /.<br>';
const rowtag=title('[PNJ] Rowtag CONTRE G.L.A.D.I.A.T.O.R.')+actor('Rowtag','djöllfulin')+cap+
  power('Élan')+power('Garde')+power('Vitesse macabre',split+actor('G.L.A.D.I.A.T.O.R.','bestiaire')+empty);
const saigo=title('[PNJ] Saigo CONTRE Orion')+actor('Saigo','stryge-noir')+cap+
  power('Protection')+power('Rapidité',split+actor('Orion','hybride',note)+cap)+power('Contre')+power('Parade');

test('Premier duel • le marqueur vide de la rubrique adverse ne devient pas un effet de Rowtag',()=>{
  replayArchive(4007,108892,rowtag,(post,[a,b])=>{
    assert.equal(a.querySelectorAll('li').length,3);
    assert.ok(!a.querySelector('.combat-séparation'));
    assert.equal(b.dataset.personnage,'g.l.a.d.i.a.t.o.r.');
    assert.ok(!b.querySelector('li'));
    assert.equal(post.querySelector('.titre').textContent,'[PNJ] Rowtag CONTRE G.L.A.D.I.A.T.O.R.');
  },{expected:2});
});
test('Premier duel • le gain par tour d’Orion reste près de ses PV, hors de la puce Rapidité',()=>{
  replayArchive(4612,119575,saigo,(_, [a,b])=>{
    assert.equal(a.querySelectorAll('li').length,2);
    assert.equal(b.querySelectorAll('li').length,2);
    assert.equal(b.querySelector('.vitalité').textContent,'80 (+12/tour)');
    assert.ok(!b.dataset.partial);
  },{expected:2});
});
test('Premier duel • ne pas ouvrir une puce illustrative, une citation ou un triplet tronqué',()=>{
  for(const [t,id,text] of [[4007,108892,rowtag],[4612,119575,saigo]]){
    replayArchive(t,id+1,text,null,{expected:0});
    for(const html of [text.replace(split,' Exemple :'+split),text.replace(split,'<blockquote>'+split+'</blockquote>'),
      text.replace(split,split.replace('<div ','<div hidden ')),text.replace('CONTRE','salue'),
      text.replace('Dégâts','Récompenses'),'<blockquote>'+text+'</blockquote>'])
      replayArchive(t,id,html,null,{expected:0});
  }
});

const divider='<div class="bestiaire-séparation">VERSUS</div>';
const mirage='<strong class="invocation">Mirage</strong> :<strong class="vitalité">1000</strong>';
const explorers=title('Les aventurières contre le Disciple')+actor('Talya')+'<br>'+actor('Ehawee','elfe')+
  cap+power('Appel')+'<br>'+mirage+'<br>'+divider+'<br>'+actor('Disciple du Maître','bestiaire-nom');
test('Disciple • limiter le Mirage à ses PV et garder le séparateur et le titre sans numéro',()=>{
  replayArchive(4510,123531,explorers,(post,cards)=>{
    const double=cards[2];
    assert.equal(double.dataset.personnage,'mirage');
    assert.equal(double.querySelector('.vitalité').textContent,'1000');
    assert.ok(!double.querySelector('.vitesse,.dégâts'));
    assert.match(post.textContent,/VERSUS/);
    assert.doesNotMatch(post.textContent,/Tour partiellement converti/);
  },{expected:4});
  for(const html of [explorers.replace('Mirage','Autre'),explorers.replace('Ehawee','Autre'),explorers.replace('VERSUS','Récit')])
    replayArchive(4510,123531,html,(_,cards)=>assert.ok(!cards.some(c=>c.dataset.personnage==='mirage')));
});

test('Contre mal orthographié • distinguer la note de poison, les effets et le combattant retiré',()=>{
  const poison=' (-<span class="poison">7</span> / tour)';
  const initial=title('[PNJ] Thauthaudarmafur CONTRE Eldariàn')+actor('Eldariàn','abyssal',poison)+
    '<br>'+field('Capacités spéciales')+' : Utilise le dé abyssal<br>* <em>Garde</em> : Protège.<br><br>'+
    '<div class="combat-vaincu">'+actor('Giscard','bestiaire-champ')+'</div><br>'+
    '<div class="combat-sérapation">Contre</div><br>Vitesse de l’équipe du nain : <strong class="vitesse">trop</strong><br><br>'+actor('Thauthaudarmafur','nain')+
    Array.from({length:8},(_,i)=>'<br>'+actor('Renfort '+i,'invocation')).join('');
  replayArchive(3493,99081,initial,(post,[first,retired])=>{
    assert.equal(first.querySelector('.poison').textContent,'7');
    assert.equal(first.querySelectorAll('li').length,2);
    assert.ok(retired.dataset.retired&&!retired.dataset.ko);
    assert.equal(retired.querySelector('.vitalité').textContent,'80');
    assert.ok(post.textContent.includes('trop'));
  },{expected:11});
  for(const html of [initial.replace('Giscard','Inconnu'),initial.replace('>Contre<','>Pause<'),
    initial.replace('class="poison"','hidden class="poison"')])
    replayArchive(3493,99081,html,null,{expected:0});
});
