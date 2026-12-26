import { test } from 'node:test';
import assert from 'node:assert/strict';
import { replayArchive } from '../archive.mjs';

const label = text => '<span class="bestiaire-champ">'+text+'</span> : ';
const actor = (name,v) => '<strong class="hybride">'+name+'</strong> : <strong class="vitalité">'+v+'</strong><br>'+
  label('Vitesse')+'<strong class="vitesse">'+v+'</strong><br>'+label('Dégâts')+'<strong class="dégâts">'+v+'</strong>';
const cap = label('Capacités spéciales');
const power = (name,body) => '<li class="capacité_spéciale"><em>'+name+'</em> : '+body+'</li>';
const list = '<ul><br>'+power('Corne','Charge.')+'<br>'+power('Élan','Double frappe.')+'<br></ul>';
const code = '<dl class="codebox"><dt>Code:</dt><dd class="code">Autre fiche</dd></dl>';
const base = '<div align="center">'+actor('Nord','a calculer')+'</div>';
const profile = (html, inside) => replayArchive(995, 441, html,(post,[card])=>{
  assert.equal(card.querySelectorAll('li[data-fdc-state]').length,inside?2:0);
  assert.equal(post.querySelectorAll('li').length,2);
  assert.equal(card.querySelector('.codebox'),null);
}, {fiche:true, expected:1});

test('Les capacités de fin de fiche suivent les trois valeurs à calculer',()=>profile(code+'<br>'+base+cap+list,true));
for (const [reason,html] of [
  ['absence de modèle',base+cap+list],
  ['chiffre déjà saisi',code+base.replace('a calculer','80')+cap+list],
  ['texte intermédiaire',code+base+'Indication'+cap+list],
  ['titre masqué',code+base+cap.replace('span','span hidden')+list],
  ['puce masquée',code+base+cap+list.replace('li ','li hidden ')],
  ['suite libre',code+base+cap+list+'Fin']
]) test('Rubrique extérieure intacte • '+reason,()=>profile(html,false));

const intro = '<div><div class="titre">Combat</div><br>'+actor('Vent',45)+'<br>'+cap;
const details = '<dl class="codebox spoiler"><dt class="spoiler_title">Spoiler:</dt><dd><div class="spoiler_content" hidden>Air.</div></dd></dl>';
const music = '<ul>'+power('Virtuose','Joue.<br>'+details)+'</ul></div><br>';
const bonus = power('Rapidité','Bonus de vitesse si attaque sur Roche.<br><br>');
const end = '<div class="combat-séparation">Contre</div><br>'+actor('Roche',32);
for (const [reason,body,ok] of [
  ['fin de liste',music+bonus,true],
  ['texte supplémentaire',music+'Plus loin'+bonus,false],
  ['autre intitulé',music+bonus.replace('Rapidité','Magie'),false],
  ['effet de terrain',music+bonus.replace('Bonus de vitesse','Piège'),false],
  ['autre mention',music+bonus+'Suite',false]
]) test('Bonus de rapidité après le bloc du barde • '+reason,()=>{
  replayArchive(995,442,intro+body+end,(post,[north,south])=>{
    assert.equal(north.querySelectorAll('[data-fdc-state]').length,ok?2:1);
    assert.equal(south.querySelector('li'),null);
    assert.equal(post.querySelectorAll('li.capacité_spéciale').length,2);
    assert.equal(post.querySelector('.spoiler_content').textContent,'Air.');
  },{expected:2});
});
