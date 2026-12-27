import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';

const acteur=(nom,classe='humain',mention='',extra='')=>
  '<strong class="'+classe+'">'+nom+'</strong> '+mention+' : <strong class="vitalité">81</strong><br>'+extra+
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">12</strong><br>'+
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">6</strong><br>';
const bonus='<span class="bestiaire-champ">Bonus</span> : ';
const contre='<div class="combat-séparation">Contre</div><br>';
const simple=bonus+'<i>Rapidité</i> : Deux attaques.<br>';
const invocation=nom=>acteur(nom,'perrack','{Invocation de Cthonyak}')+
  bonus+'<i>Ralliement</i> : Disparaît si le propriétaire est K.O.<br><br>';
const aura='<span class="bestiaire-champ">Aura exaltée</span> : <strong><font color="dodgerblue">200</font></strong><br>';
const contrat='<div class="titre">[Contrat S] Cthonyak Chathoth, Dame Ara - Sobek E. Grey, Saigo - Tour 1</div><br>'+
  acteur('Cthonyak Chathoth','djöllfulin')+bonus+'<span><strike><i>Animiste</i> : Appel.</strike></span><br>'+
  "<i>Robe de l'archi-mage</i> : Action.<br><i>Dé du destin</i> : Dé.<br>"+
  '<span><strike><i>Férocité [Vautour]</i> : Dégâts.</strike></span> [Utilisée]<br><br>'+
  invocation('Mort-vivant débile')+invocation('Zombie abruti')+
  contre+acteur('Sobek E. Grey','vampire','',aura)+simple;

test('Contrat • les rôles restent sur les invocations et l’aura sur le vampire',()=>{
  replayArchive(4141,113074,contrat,(post,cartes)=>{
    for(const c of cartes.slice(1,3)){
      assert.ok(c.querySelector('strong.perrack'));
      assert.equal(c.querySelector('.fdc-role').textContent.trim(),'{Invocation de Cthonyak} :');
      assert.equal(c.querySelector('li').dataset.fdcState,'shield');
      assert.ok(!c.querySelector('.aura'));
    }
    assert.equal(cartes[3].querySelector('.aura font').textContent,'200');
    assert.match(cartes[3].querySelector('.fdc-stats').textContent,/200 Exaltée/);
    assert.ok(!post.querySelector('[data-partial]'));
  },{expected:4});
});

test('Contrat • une mention incohérente, cachée ou hors adresse ne rattache aucune invocation',()=>{
  for(const [id,html] of [[113075,contrat],[113074,contrat.replace('de Cthonyak','de Sobek')],
    [113074,contrat.replace('class="perrack"','class="perrack" hidden')],[113074,'<blockquote>'+contrat+'</blockquote>']])
    replayArchive(4141,id,html,post=>assert.ok(!post.querySelector('[data-fdc] .perrack')));
  replayArchive(4141,113074,contrat.replace('color="dodgerblue"','color="red"'),post=>
    assert.ok(!post.querySelector('.aura')));
});

const mirage=nom=>'<strong class="invocation">'+nom+'</strong> : <strong class="vitalité">990</strong><br><br>';
const famille='<div class="titre">Début du combat Dame Ara, Cthonyak Chathoth, Kaïna - Famille kelpi - T1</div><br>'+
  acteur('Dame Ara','hybride')+bonus+'<i>Protectrice</i> : Protection.<br><i>Armes asiatiques</i> : Attaque.<br>'+
  '<i>Rhi Kantoné</i> : Défense.<br><span><strike><i>Mirage</i> : subit les dégâts à la place d’Ara.</strike></span><br><br>'+
  mirage('Mirage')+acteur('Kaïna Garnet')+simple+contre+acteur('Kelpi','bestiaire-créature')+simple;

test('Kelpis • le double anonyme exige la preuve de son porteur, même avec la ligne rayée',()=>{
  replayArchive(4141,115631,famille,(post,cartes)=>{
    assert.equal(cartes[0].querySelectorAll('li').length,4);
    assert.ok(cartes[0].querySelector('li strike'));
    const double=cartes[1];
    assert.equal(double.dataset.personnage,'mirage');
    assert.equal(double.querySelector('.vitalité').textContent,'990');
    assert.ok(!double.querySelector('.vitesse,.dégâts,.fdc-art'));
  },{expected:4});
  for(const html of [famille.replace('d’Ara.','de Sobek.'),famille.replace('>Mirage</i>','>Rumeur</i>'),
    famille.replace('>Mirage</i>',' hidden>Mirage</i>')])
    replayArchive(4141,115631,html,post=>assert.ok(!post.querySelector('[data-personnage="mirage"]')));
});

const apart='<div class="bestiaire-séparation"></div><br>';
const pouvoirs='<span class="bestiaire-champ">Capacités spéciales</span> :<br>';
const temple='<div class="titrerace">[TEMPLE KASHAY] Défi</div><br>'+
  acteur('Kaïna Garnet','humain','[Furtive]')+simple+apart+
  acteur('Elijah Arturson','humain','[Spéciale]')+simple+mirage("Mirage d'Elijah")+apart+
  acteur('Cthonyak Chathoth','djöllfulin','[Magique]')+pouvoirs+
  '<span><strike>* <em>Animiste</em> : Appel.</strike></span> [Imblocable] Tant que le compagnon agit.<br>'+
  "* <em>Robe de l'archi-mage</em> : Un dé.<br>* <em>Dé du destin</em> : Un second dé.<br>"+
  '<span class="bestiaire-champ">Bonus :</span> -25% de dégâts subis &nbsp;pendant deux tours.<br>'+apart+
  acteur('Dame Ara','hybride','[Aventurière]')+simple+mirage("Mirage d'Ara")+
  '<div class="bestiaire-séparation">VERSUS</div><br>'+acteur('Disciple du Maître','créature-bestiaire').replace('>6</strong>', '>6</strong> (8-25%) (Gagne 1 point de dégât tous les 10 points de vie perdus)')+
  pouvoirs+'* <em>Pugiliste</em> : Postures. [Imblocable]<br>'+
  '<dl class="codebox spoiler"><dt class="spoiler_title">Postures:</dt><dd><div class="spoiler_content">Description.</div></dd></dl>'+
  '* <em>Rapidité</em> : Deux attaques.';

test('Temple • chaque Mirage garde ses PV, le bonus et les postures conservent leurs porteurs',()=>{
  replayArchive(4707,127096,temple,(post,cartes)=>{
    assert.deepEqual(cartes.filter(c=>c.dataset.healthOnly).map(c=>c.dataset.personnage),["mirage d'elijah","mirage d'ara"]);
    assert.equal(cartes[3].querySelectorAll('li').length,3);
    assert.match(cartes[3].textContent,/Bonus : -25%/);
    assert.equal(cartes.at(-1).querySelectorAll('li').length,2);
    assert.ok(cartes.at(-1).querySelector('li .spoiler_content'));
    assert.match(cartes.at(-1).querySelector('.fdc-stats').textContent,/\(8-25%\)/);
    assert.doesNotMatch(post.textContent,/Tour partiellement converti|Lecture partielle/);
  },{expected:7});
});

test('Temple • l’alerte subsiste en cas de double contradictoire ou de PV incomplets',()=>{
  for(const html of [temple.replace("Mirage d'Elijah","Mirage d'Ara"),temple.replace('990','?')])
    replayArchive(4707,127096,html,post=>{
      assert.match(post.textContent,/Tour partiellement converti/);
      assert.equal(post.querySelectorAll('[data-health-only]').length,1);
    });
});
