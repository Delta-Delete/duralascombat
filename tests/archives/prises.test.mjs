import { test } from 'node:test';
import assert from 'node:assert/strict';
import { replayArchive } from '../archive.mjs';

const stat=(kind,n)=>'<strong class="'+kind+'">'+n+'</strong>';
const label=name=>'<span class="bestiaire-champ">'+name+'</span> : ';
const fields='<br>'+label('Vitesse')+stat('vitesse',160)+'<br>'+label('Dégâts')+stat('dégâts',40);
const actor=name=>stat('bestiaire-nom',name)+' : '+stat('vitalité',300)+fields;
const versus='<div class="combat-séparation">Contre</div>';
const outcome='<br>'+label('Capture')+'En cas de victoire, conserver la récompense.';
const victory='<div class="titre">[Capture] Écume</div><br>'+actor('Vent')+versus+actor('Écume')+outcome;
test('Capture • une condition de victoire reste une rubrique native',()=>{
  replayArchive(3579,100046,victory,(post,cards)=>{
    assert.equal(cards[1].querySelectorAll('li').length,0);
    assert.ok(!cards[1].textContent.includes('victoire'));
    assert.ok(post.textContent.includes('Capture : En cas de victoire'));
    assert.doesNotMatch(post.textContent,/Lecture partielle|Fiche non convertie/);
    assert.equal(post.querySelectorAll('[data-ko]').length,0);
  },{expected:2});
});
const title='<div class="titre">[DUEL] Vent contre Terre</div>';
const dead=hp=>title+'<em>Vitesse de l’équipe : '+stat('vitesse','auto')+'</em><br>'+actor('Vent')+
  '<br><div class="combat-vaincu">'+stat('bestiaire-nom','Brume')+' : '+hp+fields+'<br>'+
  label('Butin')+'<span class="butin">Une pierre</span></div>'+versus+actor('Terre')+'<br>[/quote]';
test('K.O. brut • conserver les valeurs mais exclure le vaincu du total automatique',()=>{
  replayArchive(3548,103474,dead('0'),(post,cards)=>{
    const card=cards[1];
    assert.equal(card.dataset.ko,'1');
    assert.equal(card.querySelector('.vitalité').textContent,'0');
    assert.equal(card.querySelector('.vitesse').textContent,'160');
    assert.equal(card.querySelector('.dégâts').textContent,'40');
    assert.equal(post.querySelector('[data-fdc-team] .vitesse').textContent,'160');
    assert.ok(post.textContent.includes('[/quote]'));
    assert.ok(post.textContent.includes('Une pierre'));
  },{expected:3});
});
const powers=inside=>'<br>'+label('Capacités spéciales')+'<div class="sans_br"><ul>'+inside+'</ul></div>';
const normal='<li><em>Nuage</em> : Un effet.</li>';
const text=actor('Vent')+powers(normal)+'<div class="bestiaire-séparation"></div>'+
  stat('bestiaire-nom','Lievre')+' : '+stat('vitalité',120)+'<br>'+label('Vitesse')+'-<br>'+
  label('Dégâts')+'Tue en un coup'+powers('<li><em>Élan</em> : <span><strike>Effet</strike></span>. <strong>{Bloquée}</strong></li>'+normal);
test('Capture • vitesse absente, dégâts non numériques et capacité bloquée',()=>{
  replayArchive(3229,91473,'<br>'+text,(post,cards)=>{
    assert.equal(cards[1].querySelector('.vitesse').textContent,'-');
    assert.equal(cards[1].querySelector('.dégâts').textContent,'Tue en un coup');
    assert.equal(cards[1].querySelector('li').dataset.fdcState,'blocked');
    assert.equal(post.querySelectorAll('[data-ko],[data-fdc-team]').length,0);
  },{expected:2});
});
const colored=(key,name,value)=>'<font color="'+key+'">'+name+'</font> '+value+'<br>';
const old=name=>name+' : '+colored('green','Vitalité',340)+'Vitesse : '+colored('orange','Vitesse',150)+
  'Dégâts : '+colored('red','Dégâts',120)+'Bonus : /<br>Malus : /<br>';
const colors='<div align="center">[Capture] Début du combat Vent - Écume</div><br>Un lasso.<br>'+
  old('Vent')+'---VERSUS---<br>'+old('Écume')+'Butin : /';
test('Capture • les couleurs des intitulés confirment les valeurs adjacentes',()=>{
  replayArchive(3054,87283,colors,(post,cards)=>{
    assert.deepEqual(cards.map(c=>c.dataset.personnage),['vent','écume']);
    assert.equal(cards[0].querySelector('.vitesse').textContent,'150');
    assert.equal(cards[1].querySelector('.dégâts').textContent,'120');
    assert.equal(post.querySelectorAll('[data-fdc] li').length,0);
    assert.ok(post.textContent.includes('Un lasso.'));
  },{expected:2});
});
test('Captures • ne pas généraliser à une mention ambiguë, masquée ou à une autre adresse',()=>{
  for(const sample of [dead('10'),dead('0 %'),dead('0 si échec'),dead('<s>0</s>'),dead('0').replace('combat-vaincu','autre')]){
    replayArchive(3548,103474,sample,(_,cards)=>assert.ok(!cards.some(c=>c.dataset.personnage==='brume')));
  }
  for(const sample of [colors.replace('orange','green'),colors.replace('340','340 si échec'),colors.replace('VERSUS','puis'),
    colors.replace('font color','font hidden color'),colors.replace('Vent - Écume','Vent - Nuit')]){
    replayArchive(3054,87283,sample,null,{expected:0});
  }
  replayArchive(3054,87284,colors,null,{expected:0});
  replayArchive(3229,91473,'<br>'+text.replace('Tue en un coup','Inconnu'),(_,cards)=>{
    assert.ok(!cards.some(c=>c.dataset.personnage==='lievre'));
  });
});
