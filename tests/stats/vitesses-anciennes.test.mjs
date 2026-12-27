import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';
import {message,registry} from '../helpers.mjs';

const speed = n => '<font color="orange">'+n+'</font>';
const actor = (name,v,note = '') => '<strong>'+name+'</strong> : <font color="green">800</font><br>'+
  'Vitesse : '+speed(v)+note+'<br>Dégâts : <font color="red">150</font><br>';
const turn = ' (1296 au premier tour)';
const first = ' (1421 au premier tour)';
const intro = '<div align="center">Début du combat Nord, Sud - Ennemis</div><br>'+
  'Les joueurs débutent le tour/combat.<br><br>Vitesse du groupe : '+speed(1205)+first+'<br><br>'+
  actor('Nord',1080,turn)+'Bonus : <span><strike><i>Approche</i> : +20% de vitesse au premier tour</strike></span> [Activé]<br><br>'+
  actor('Sud',125)+'<br>';
const versus = '<div align="center">------VERSUS------</div>';
const divider = versus+'<br><u>Ennemis</u> :<br><br>';
const total = 'Vitesse des ennemis : '+speed(300)+'<br><br>';
const loot = 'Butin : x3 objets (5 nécessaires pour un ensemble : perle, cristal) ou x1 minerai<br><br>';
const left = actor('Gargouille A',500);
const right = actor('Gargouille B',500);
const source = intro+divider+total+left+loot+right+loot;
const gaps = p => [...p.querySelectorAll('.fdc-warning-row')].filter(n=>n.textContent.includes('Écart à vérifier'));

test('Archives • écart ennemi isolé, sans déplacer les totaux colorés ni les butins', () => {
  for (const [topic,id] of [[2889,83430],[998,12345]]) {
    replayArchive(topic,id,source,(p,cards)=>{
      assert.equal(gaps(p).length,1);
      assert.match(gaps(p)[0].textContent,/Vitesse des ennemis .*Valeur publiée : 300\. Somme des vitesses affichées : 1000\./);
      assert.deepEqual(cards.map(c=>c.querySelector('.vitesse').textContent),['1080'+turn,'125','500','500']);
      assert.deepEqual(cards.slice(2).map(c=>c.querySelector('.dégâts').textContent),['150','150']);
      assert.equal(p.querySelectorAll('[data-fdc-team],[data-calcul],[data-partial]').length,0);
      assert.deepEqual([...p.querySelectorAll('font')].map(n=>n.textContent),['1205','300']);
      assert.ok(p.innerHTML.includes(speed(1205)+first));
      assert.ok(p.innerHTML.includes(total));
      assert.equal(p.innerHTML.split(loot).length,3);
    },{expected:4,data:registry});
  }
});

test('Archives • autres effectifs, montants et notes absentes', () => {
  const opening = intro.replace(first,'').replace(turn,'').replace(/Bonus : .*?<br>/,'');
  const simple = opening+divider+total.replace(speed(300),speed('1 200'))+
    actor('Loup',612)+'<br>'+actor('Sanglier',321)+'<br>'+actor('Serpent',200);
  replayArchive(798,12346,simple,p=>{
    assert.equal(gaps(p).length,1);
    assert.match(gaps(p)[0].textContent,/1200.*1133/);
  },{expected:5});
  replayArchive(798,12346,simple.replace('1 200','1 133'),p=>assert.equal(gaps(p).length,0),{expected:5});
});

test('Archives • ne pas comparer lorsque la délimitation ou la lecture d’un camp est incertaine', () => {
  for (const body of [
    source.replace('+20% de vitesse au premier tour','Les ennemis perdent 70% de vitesse'),
    source.replace(versus,''),source.replace(versus,versus+versus),
    source.replace(versus,versus.replace('align','hidden align')),
    source.replace('Ennemis</u>','Alliés</u>'),source.replace('<u>','<u aria-hidden="true">'),
    source.replace('Vitesse du groupe','Vitesse de la première équipe'),
    source.replace('Vitesse des ennemis',"Vitesse cumulée de l’équipe B"),
    source.replace(total,total+total),source.replace(total,''),source.replace(total,total.replace('orange','red')),
    source.replace(total,total.replace('orange">','orange" hidden>')),
    source.replace(total,'<blockquote>'+total+'</blockquote>'),
    source.replace(total,total.replace('300','<s>300</s>')),
    source.replace(total,total.replace('300','auto')),source.replace(total,total.replace('300','30 0')),
    source.replace(total,total.replace('</font>','</font> (500 jusqu’au T5)')),
    source.replace(total,total.replace('300','300 (+10%)')),source.replace(first,' (1422 au premier tour)'),
    source.replace(turn,' (1296 jusqu’au T5)'),source.replace(loot,loot+'Autre combattant : 100<br>'),
    source.replace(loot,'Butin : Vitesse : 250<br>'),source.replace(left,left+'Bonus : Rapidité de zone<br>'),
    source.replace(right,''),source.replace(right,left),source.replace(left,left.replace('800','MORT')),
    source.replace(left,left.replace('800','0')),source.replace(left,left.replace('500','<s>500</s>')),
    source.replace(left,left.replace('orange','red')),source.replace(left,left.replace('500','500 (+30)')),
    source.replace(left,left.replace('500','9007199254740991')),source.replace(left,left.replace('500','-500')),
    source.replace(left,left.replace('500','500%')),source.replace(left,left.replace('500','<span hidden>500</span>')),
    source.replace(right,right.replace('Gargouille B','Invocation de Nord')),source+intro+divider+total+left+right
  ]) replayArchive(998,12347,body,p=>{
    assert.equal(gaps(p).length,0,body);
    assert.equal(p.querySelector('[data-fdc-team]'),null);
  });
});

test('Archives • un intitulé masqué par le HUD est permis, une valeur invisible ne l’est pas', () => {
  for (const hidden of ['', '.fdc-stats>.vitesse', '.fdc-note', '[data-fdc-versus]', 'u']) {
    replayArchive(798,12348,(document,id)=>{
      const post=message(document,source,id);
      Object.defineProperty(document,'defaultView',{value:{
        matchMedia:()=>({matches:false}),
        getComputedStyle:n=>({display:n.matches('.fdc-stats>.bestiaire-champ')||hidden&&n.matches(hidden)?'none':'block'})
      }});
      return post;
    },p=>assert.equal(gaps(p).length,hidden?0:1,hidden),{expected:4});
  }
});
