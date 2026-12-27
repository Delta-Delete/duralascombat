import { test } from 'node:test';
import assert from 'node:assert/strict';
import { replayArchive } from '../archive.mjs';
import { registry } from '../helpers.mjs';

const stat=(key,text)=>'<strong class="'+key+'">'+text+'</strong>';
const label=text=>'<span class="bestiaire-champ">'+text+'</span>';
const vs='<div class="combat-séparation">Contre</div><br>';
const gauge='[data-fdc-gauge="duree"]';
const stone=turn=>'<div class="titre">Les alliées CONTRE la Pierre carnivore - T'+turn+'</div><br>'+
  'Une pierre roule.<br>'+stat('humain','Louve')+' : '+stat('vitalité','120')+'<br>'+
  stat('géant','Ours')+' : '+stat('vitalité','180')+(turn===3?' (Avalée)':'')+'<br>'+vs+
  stat('bestiaire-nom','Pierre carnivore')+' : '+stat('vitalité',(4-turn)+(turn===3?' tour':' tours'))+
  '<br>'+label('Capacités spéciales')+' :<br><em>Faim</em> : Un dé par tour.<br><br>'+
  'Le combat se termine si les deux sont avalées ou si les trois tours sont terminés.<br>'+label('Butin')+' : une pierre.';

test('Pierre • deux PV et une durée, jamais de vitesse, dégât ou K.O. inventé',()=>{
  for(const [turn,id] of [[1,125841],[2,126635],[3,130770]]){
    replayArchive(4837,id,stone(turn),(post,[first,second,enemy])=>{
      assert.equal(first.querySelector('.vitalité').textContent,'120');
      assert.equal(second.querySelector('.vitalité').textContent,turn===3?'180 (Avalée)':'180');
      assert.equal(post.querySelector('[data-ko],[data-fdc-team],.vitesse,.dégâts'),null);
      assert.equal(enemy.querySelector('.vitalité'),null);
      assert.equal(enemy.querySelector(gauge).textContent,'Durée : '+(4-turn)+(turn===3?' tour':' tours'));
      assert.equal(enemy.querySelectorAll('li[data-fdc-legacy-state="unknown"]').length,1);
      assert.match(enemy.textContent,/Faim.+se termine/);
      assert.doesNotMatch(enemy.textContent,/Butin/);
      assert.match(post.textContent,/une pierre\./);
      assert.match(post.textContent,/Une pierre roule\./);
    },{expected:3});
  }
});

test('Pierre • valider le tour et la cause de fin uniquement sur les trois messages',()=>{
  const text=stone(1);
  for(const [topic,id] of [[4837,125842],[4838,125841]])replayArchive(topic,id,text,null,{expected:0});
  for(const html of [text.replace('3 tours','3'),text.replace('3 tours','3 vies'),text.replace('3 tours','2 tours'),
    text.replace('3 tours','300').replace('Un dé par tour','Un dé pendant 3 tours'),
    text.replace('Le combat se termine','Le combat continue'),text.replace('CONTRE','raconte'),
    text.replace('class="géant"','hidden class="géant"'),text.replace('<em>','<em hidden>'),
    text.replace('>Contre<','>Ou<'),'<blockquote>'+text+'</blockquote>','[quote]'+text+'[/quote]',
    '<div class="bestiaire-fiche">'+text+'</div>'])replayArchive(4837,125841,html,null,{expected:0});
});

const sheet=(actor,hp,speed,damage)=>actor+' : '+hp+'<br>'+label('Vitesse')+' : '+stat('vitesse',speed)+
  '<br>'+label('Dégâts')+' : '+stat('dégâts',damage);
const powers=content=>'<div class="sans_br">'+content+'</div>';
const normal=skill=>label('Capacité spéciale')+' : <ul><li class="capacité_spéciale">'+skill+'</li></ul>';
const curse=label('Malus')+' : <ul><li><em class="convergence">Marque de la citrouille</em> : Invoque '+
  stat('vitalité','45')+' | '+stat('vitesse','80')+' | '+stat('dégâts','20')+'.</li></ul>';
const battle=(turn,hero,extras='')=>'<div class="convergence-combat">Début du combat (T'+turn+')</div><br>'+
  hero+'<br>'+vs+sheet(stat('convergence','Soldat spectral'),stat('vitalité',(4-turn)+' tours'),'-','25%')+
  ' (56)<br>'+powers(normal('<em>Intangible</em> : Le spectre s’efface avec le temps.'))+'<br>'+extras+
  '<u>Butin</u> : un éclat.';
const mage=turn=>sheet(stat('elfe','Nuage'),stat('vitalité','250'),'30','20')+'<br>'+
  powers((turn===1?normal('<em>Élan</em> : Deux frappes.'):'')+curse);
const squash=sheet(stat('invocation','Citrouille de la Convergence A'),stat('vitalité','45'),'80','20')+'<br>';

test('Spectre • rattacher le malus sans créer de combattant à partir des valeurs citées',()=>{
  for(const turn of [1,2,3]){
    const spoiler='<dl class="codebox spoiler"><dd><code>'+squash+'</code></dd></dl>';
    replayArchive(3858,105586,battle(turn,mage(turn),squash)+spoiler,(post,[player,enemy])=>{
      assert.equal(player.querySelectorAll(':scope > ul > li').length,turn===1?2:1);
      assert.equal(player.querySelectorAll('li .vitalité').length,1);
      assert.match(player.querySelector('[data-fdc-legacy-state="unknown"]').textContent,/Marque de la citrouille/);
      assert.match(player.textContent,/Malus/);
      assert.equal(enemy.querySelector(gauge).textContent,'Durée : '+(4-turn)+' tours');
      assert.equal(enemy.querySelector('.vitalité'),null);
      assert.equal(enemy.querySelector('.fdc-head .vitesse').textContent,'-');
      assert.equal(enemy.querySelector('.fdc-head .dégâts').textContent,'25% (56)');
      assert.ok(enemy.querySelector('.fdc-art img'));
      assert.match(enemy.textContent,/Intangible/);
      assert.equal(post.querySelector('[data-ko],.spoiler [data-fdc]'),null);
      assert.match(post.textContent,/Butin/);
    },{expected:3,data:registry});
  }
});

test('Spectre • conserver la formule barrée, les notes et les valeurs non numériques du juge',()=>{
  for(const turn of [2,3]){
    const hp=turn===2?'<span><strike>90 - 40 = 50</strike></span><br>90 - 30 = 80<br>90 - 40 = 50':'80';
    const value=turn===2?'45':"on s'en fout";
    const hero=sheet(stat('hybride','Quartz'),'<br>'+label('Points de vie :')+' '+stat('vitalité',hp),value,value)+
      ' (valeur publiée)<br>'+powers(normal('<em>Parade</em> : Défense.').replace('spéciale"','spéciale utilisée"')+curse);
    replayArchive(3853,105671,battle(turn,hero),(post,[first])=>{
      assert.equal(first.querySelector('.vitesse').textContent,value);
      assert.equal(first.querySelector('.dégâts').textContent,value+' (valeur publiée)');
      assert.equal(first.querySelectorAll('li[data-fdc-state="used"]').length,1);
      assert.equal(first.querySelectorAll('strike').length,turn===2?1:0);
      if(turn===2)assert.match(first.querySelector('.vitalité').textContent,/90 - 30 = 80.*90 - 40 = 50/);
      assert.equal(post.querySelector('[data-ko]'),null);
    },{expected:2});
  }
});

test('Spectre • le nom, les tours ou une mention dans un sort ne suffisent pas',()=>{
  const text=battle(1,mage(1));
  for(const bad of [text.replace('3 tours','3 vies'),text.replace('3 tours','1 tour'),
    text.replace('avec le temps','dans la nuit'),text.replace('Intangible','Mirage'),
    text.replace('class="convergence">Soldat','class="invocation">Soldat'),
    text.replace('class="convergence-combat"','class="titre"'),text.replace('>25%<','>250<'),
    text.replace('<em>Intangible','<em hidden>Intangible'),'<pre>'+text+'</pre>']){
    replayArchive(3858,105586,bad,post=>{
      assert.equal(post.querySelector(gauge),null);
      assert.equal(post.querySelector('[data-personnage="soldat spectral"] img'),null);
    },{data:registry});
  }
});
