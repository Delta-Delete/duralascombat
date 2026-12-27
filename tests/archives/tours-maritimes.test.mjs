import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';

const title=s=>'<div align="center">'+s+'</div><br><br>';
const font=(k,n)=>'<font color="'+k+'">'+n+'</font>';
const actor=(name,life=501,spd='',pow=92)=>name+' : '+font('green',life)+'<br>Vitesse : '+
  font('orange',451)+spd+'<br>Dégâts : '+font('red',pow)+'<br>';

test('DoÖoN • deux titres attestés, refus sur un autre sujet ou un titre masqué',()=>{
  for(const [id,t] of [[43556,'Suite du combat DoÖoN, Kiloë, Arutha - Ennemi'],
    [43723,"Début de l'attaque pirate DoÖoN, Kiloë, Arutha - Garzvorgh &amp; Cie"]]){
    const html=title(t)+actor('<strong>DoÖoN</strong>')+'<br>'+actor('Grand Kelpi');
    replayArchive(1418,id,html,(_,cards)=>assert.equal(cards[0].dataset.personnage,'doöon'),{expected:2});
    replayArchive(1419,id,html,null,{expected:0});
    replayArchive(1418,id,html.replace('align=','hidden align='),null,{expected:0});
  }
});

test('Les chiffres séparés par la couleur restent les 865 PV de Dragnizzo',()=>{
  const html=title('Combat Dragnizzo, NéoLéo - Ennemi')+actor('Dragnizzo',65).replace(' : <font',' : 8<font')+
    '<br>'+actor('NéoLéo')+'<br>'+actor('Kelpi des mers');
  replayArchive(447,11383,html,(_,cards)=>assert.equal(cards[0].querySelector('.vitalité').textContent,'865'),{expected:3});
  replayArchive(447,11383,html.replace('8<font','8 ou <font'),(_,cards)=>
    assert.ok(!cards.some(c=>c.querySelector('.vitalité').textContent==='865')));
});

test('Aquachalo • notes de vitesse et de PV conservées, équipement attaché à Athanasia',()=>{
  const html=title("Combat Olórin Calen, Equinoxe, Garràn et Athanasia Darkan - Kelpi A, Kelpi B et Élémentaire d'eau")+
    actor('Olórin Calen',200,' (+75 par tour) (747 de base)')+'<br>'+actor('Athanasia Darkan')+
    'Respirateur : Aquachalo (+200 ; v+75. Aqua-respirateur amélioré : Effet aquatique)<br><br>'+
    actor('Kelpi B',336).replace('336</font>','336</font> '+font('purple','- 15 de vitalité/tour'));
  replayArchive(2458,72109,html,(_,cards)=>{
    assert.match(cards[0].textContent,/747 de base/);
    assert.match(cards[1].textContent,/Aquachalo/);
    assert.match(cards[2].textContent,/15 de vitalité/);
  },{expected:3});
});

test('BrasPasCassés • garder la hausse par tour à part et les rubriques vides visibles',()=>{
  const html=title('Début combat LesBrasPasCassés VS de la flotte à cheval')+
    actor('Arkos',215,'','1008 (+ 26/tours)')+'Bonus : Action.<br>Malus :<br><br>'+
    actor("Élémentaire d'eau 1",'1500 (+100/tours)')+'Bonus :<br>Malus :<br>Butin : Fiole.';
  replayArchive(3650,103856,html,(p,cards)=>{
    assert.match(cards[0].textContent,/26\/tours/);
    assert.match(cards[1].textContent,/100\/tours/);
    assert.match(p.textContent,/Malus/);
    assert.match(p.textContent,/Fiole/);
  },{expected:2});
});

test('Styx • garder les bonus dans la fiche qui précède le prochain triplet',()=>{
  const text=title('Combat Styx &amp; Saigo vs Ennemis')+actor('Styx')+
    '<span style="font-size: 12px; line-height: normal">Bonus:&nbsp;</span><i>Drôle de jeu</i> : Tous les alliés.<br>'+
    '<i>Paralysie</i> : Un tour.<br><br>'+actor('Saigo');
  replayArchive(1420,43721,text,(_,cards)=>{
    assert.match(cards[0].textContent,/Paralysie/);
    assert.doesNotMatch(cards[1].textContent,/Paralysie/);
  },{expected:2});
});

test('Postures • préserver le spoiler et conserver le K.O. explicite du Kelpi',()=>{
  const field=(k,v)=>'<span class="bestiaire-champ">'+k+'</span> : <span class="'+k.toLowerCase()+'">'+v+'</span><br>';
  const fields=field('Vitesse',500)+field('Dégâts',300);
  const scene='<div class="titre">Combat Aventuriers – Créatures aquatiques (T2)</div><br><br>'+
    '<strong class="djöllfulin">Shaoni Drajoll</strong> : <span class="vitalité">100</span><br>'+fields+
    '<span class="bestiaire-champ">Capacités spéciales</span> :<br>× <em>Pugiliste</em> : Action.<br>'+
    '<dl class="codebox spoiler"><dt>Les postures:</dt><dd>Défense</dd></dl>'+
    '× <em>Maevn</em> : Soin.<br><span class="bestiaire-champ">Malus</span> :<br>Effet.<br><br>'+
    '<div class="combat-séparation">Contre</div><br><span class="bestiaire-nom">Kelpi A</span> : MORT<br>'+fields;
  replayArchive(3030,88608,scene,(p,cards)=>{
    assert.equal(cards[0].querySelectorAll('li').length,2);
    assert.equal(cards[1].dataset.ko,'1');
    assert.equal(p.querySelector('.spoiler dd').textContent,'Défense');
    assert.equal(p.querySelector('.spoiler [data-fdc]'),null);
  },{expected:2});
});
