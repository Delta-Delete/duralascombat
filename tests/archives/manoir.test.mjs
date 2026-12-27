import {test} from 'node:test';
import assert from 'node:assert/strict';
import {datedArchive,replayArchive} from '../archive.mjs';

const dated=html=>datedArchive(html,'Lun 1 Jan 2024 - 00:01');
const old=html=>datedArchive(html,'Dim 31 Déc 2023 - 23:59');
const label=text=>'<span class="bestiaire-champ">'+text+'</span> : ';
const attack=label('Capacités spéciales');
const name=(text,kind='invocation')=>'<strong class="'+kind+'">'+text+'</strong>';
const stat=(kind,value)=>'<strong class="'+kind+'">'+value+'</strong>';
const triplet=(title,hp,kind='invocation')=>name(title,kind)+' : '+stat('vitalité',hp)+'<br>'+
  label('Vitesse')+stat('vitesse',25)+'<br>'+label('Dégâts')+stat('dégâts',15)+'<br>'+attack;
const bar=html=>'<span><strike>'+html+'</strike></span>';
const spoiler='<dl class="codebox spoiler"><dt>Image:</dt><dd><div class="spoiler_content">Illustration, crédit X</div></dd></dl>';
const base=hp=>label('Statistiques de base')+'Vitalité : <span class="vitalité">'+hp+'</span> ; '+
  'Vitesse : <span class="vitesse">28</span> ; Dégâts : <span class="dégâts">9</span><br>'+attack;
const loot='<br>'+label('Butin')+'+2 points<br>'+label('Malus en cas de défaite')+'-2 points';
const dice="Aucun dé d'attaque.";
const separator='<div class="combat-séparation">Contre</div><br>';
const allies='<div class="titre">Aventuriers contre Les Lunatiques</div><br>'+
  'Vitesse totale de l’équipe : '+stat('vitesse',101)+'<br><br>'+
  ['Alfa','Bêta','Gamma','Delta'].map(n=>triplet(n,31,'humain')+'/<br><br>').join('')+
  separator+'Vitesse totale des Lunatiques : '+stat('vitesse',bar(130)+' 50')+'<br><br>';
const beast=name('Malfaisance')+'<br>'+spoiler+label('Race - Classe')+'Esprit<br>'+base(19)+dice+loot;
const herald=triplet('Héraut Lunatique',29,'bestaire-nom')+'Utilise le dé - humain<br>'+
  '<em>Accueil mouvementé</em> : Appelle une sentinelle.'+loot;
const manor=allies+beast+'<br><br>'+herald;

test('Manoir • le bestiaire reste qualifié, les dés sont des notes et les totaux restent manuels',()=>{
  replayArchive(5731,139076,dated(manor),(post,cards)=>{
    const [foe,last]=cards.slice(-2);
    assert.equal(foe.querySelector('.fdc-role').textContent,'Statistiques de base');
    assert.match(foe.textContent,/Race - Classe : Esprit/);
    assert.equal(foe.querySelector('dl .spoiler_content').textContent,'Illustration, crédit X');
    assert.equal(foe.querySelector('.vitalité').textContent,'19');
    assert.equal(post.querySelectorAll('li[data-fdc-legacy-note]').length,2);
    assert.equal(last.querySelector('[data-fdc-legacy-state="unknown"]').textContent,'Accueil mouvementé : Appelle une sentinelle.');
    assert.equal(post.querySelectorAll('li[data-fdc-state],dl [data-fdc]').length,0);
    const teams=[...post.querySelectorAll('[data-fdc-team]')];
    assert.equal(teams.length,2);
    assert.match(teams[1].textContent,/Vitesse totale des Lunatiques.*130 50/);
    assert.equal(teams[1].querySelector('strike').textContent,'130');
  },{expected:6});
});

test('Manoir • une seule rayure peut englober deux fiches, leurs gains et un malus pris dans la dernière puce',()=>{
  const item=s=>'<li class="capacité_spéciale">'+s+'</li>';
  const foes=bar(triplet('Malfaisance',0)+'/'+loot+'<br><br>'+triplet('Héraut Lunatique',50)+
    item('Stryge gris : Combine les dés.')+item('Accueil mouvementé : Double les rangs.'+loot));
  replayArchive(5736,138999,dated(allies+foes+'<br>Bonus final +8 XP'),(post,cards)=>{
    assert.ok(cards[4].hasAttribute('data-ko'));
    assert.ok(cards[5].hasAttribute('data-retired'));
    assert.equal(cards[5].querySelector('.vitalité').textContent,'50');
    assert.equal(post.querySelectorAll('[data-ko]').length,1);
    assert.equal(cards[5].querySelectorAll('li').length,2);
    for(const c of cards)assert.doesNotMatch(c.textContent,/Butin|Malus|XP/);
    assert.equal([...post.querySelectorAll('s')].filter(n=>n.textContent.includes('Malus')).length,2);
    assert.match(post.textContent,/Bonus final \+8 XP/);
  },{expected:6});
});

test('Manoir • conserver le delta et son auteur entre les deux rayures',()=>{
  const hp=stat('vitalité',0);
  const foe=triplet('Malfaisance de Thur 1',0).replace(hp+'<br>',hp+'</strike></span> <font color="red">-60 - Tué par Alfa</font><br><span><strike>');
  replayArchive(5736,141533,dated(allies+bar(foe+dice+loot)+'<br>'+herald),(_post,cards)=>{
    assert.equal(cards[4].querySelector('.vitalité font').textContent,'-60 - Tué par Alfa');
    assert.ok(cards[4].hasAttribute('data-ko'));
  },{expected:6});
});

test('Manoir • ne pas ouvrir un bestiaire isolé, mal identifié, masqué ou antérieur à 2024',()=>{
  replayArchive(5731,139076,old(manor),null,{expected:0});
  for(const [topic,id,html] of [[5731,139076,dated(beast)],
    [5732,139076,dated(manor)],[5731,139077,dated(manor)],
    [5731,139076,dated(manor.replace('class="vitalité">19','hidden class="vitalité">19'))],
    [5731,139076,dated(manor.replace(dice,'Récit à conserver.'))]]){
    replayArchive(topic,id,html,post=>assert.equal(post.querySelectorAll('.fdc-role>.bestiaire-champ').length,0));
  }
});

const item=(title,body='Effet fictif.')=>'<li class="capacité_spéciale"><em>'+title+'</em> : '+body+'</li>';
const wrapped=html=>'<div class="sans_br"><ul>'+html+'</ul></div>';
const two=wrapped(item('Source rouge'))+wrapped(item('Source bleue'));
const intro='<div class="bestiaire-séparation"></div><br>';
const boss=hp=>separator+name('Chevalier Georges Ramsay II','bestiaire-nom')+'<br>'+spoiler+
  label('Famille')+'Chevalier<br>'+label('Description')+'Cuisinier.<br>'+base(hp)+'<br>';
const duel=intro+triplet("Gig'Gal Nam'Kal",78,'entomothrope')+'<br>'+item('Chaleur')+'<br>'+bar(item('Froid'))+
  '<br>'+item('Vent')+'<br>'+boss(86)+two+wrapped(item('Festin Cataclysmique'))+loot;
const theft=intro+triplet('Baalumeth',37,'hybride')+'<ul>'+item('Amorce')+
  bar(item('Exorcisme','annule et vole deux capacités.'))+['A','B','C','D','E'].map(t=>item(t)).join('')+
  two+'<br>'+boss(0)+bar(two)+wrapped(bar(item('Festin Cataclysmique')))+
  '<div align="center"><strong>[Baalumeth gagne le combat]</strong></div></ul>';

test('Taverne • les trois puces de chaque camp gardent leur texte et leur rayure',()=>{
  replayArchive(6295,149760,dated(duel),(post,cards)=>{
    assert.deepEqual(cards.map(c=>c.querySelectorAll('li').length),[3,3]);
    assert.match(cards[0].querySelector('li[data-fdc-legacy-state="unknown"] s').textContent,/Froid/);
    assert.equal(cards[1].querySelector('.vitalité').textContent,'86');
    assert.match(cards[1].textContent,/Description : Cuisinier/);
    assert.doesNotMatch(cards[1].textContent,/Butin/);
    assert.match(post.textContent,/Malus/);
  },{expected:2});
});

test('Taverne • séparer le suffixe de liste et distinguer les copies du vol et la victoire confirmée',()=>{
  replayArchive(6303,149918,dated(theft),(post,cards)=>{
    assert.deepEqual(cards.map(c=>c.querySelectorAll('li').length),[9,3]);
    assert.equal(cards[0].querySelectorAll('[data-fdc-state="stolen"]').length,0);
    assert.equal(cards[1].querySelectorAll('li[data-fdc-state="stolen"] s').length,2);
    assert.equal(cards[1].querySelectorAll('li s').length,3);
    assert.ok(cards[1].hasAttribute('data-ko'));
    assert.equal(post.querySelectorAll('dl').length,1);
    assert.match(post.textContent,/Baalumeth gagne le combat/);
    assert.doesNotMatch(cards[0].textContent,/Contre|Chevalier/);
  },{expected:2});
  replayArchive(6303,149918,dated(theft.replace('gagne le combat','attend')),post=>assert.equal(post.querySelectorAll('[data-ko]').length,0));
});

test('Taverne • écarter un vol non prouvé, une copie masquée et une date antérieure à 2024',()=>{
  for(const html of [old(theft),dated(theft.replace('Source rouge','Autre effet')),
    dated(theft.replace('annule et vole','ne vole pas')),dated(theft.replace('<ul>','<ul hidden>'))]){
    replayArchive(6303,149918,html,post=>assert.equal(post.querySelectorAll('[data-fdc-state="stolen"],[data-fdc] dl').length,0));
  }
});
