import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';
import {registry} from '../helpers.mjs';

const lire = (topic,id,html,expected,inspect) =>
  replayArchive(topic,id,html,inspect,{data:registry,expected});
const natif = (topic,id,html) => lire(topic,id,html,0);
const valeurs = carte => ['vitalité','vitesse','dégâts'].map(classe =>
  carte.querySelector('.fdc-head .' + classe)?.textContent.trim());
const volet = (nom,corps) => '<dl class="codebox spoiler"><dt class="spoiler_title">' + nom +
  '</dt><dd><div class="spoiler_content" hidden>' + corps + '</div></dd></dl>';
const acteur = (nom,pv,note='',soulignes=false,effet='') => {
  const champ = libelle => soulignes ? '<u>' + libelle + '</u>' : libelle;
  return '<strong>' + nom + '</strong> : <span class="vitalité">' + pv + '</span>' + note + '<br>' +
    champ('Vitesse') + ' : <span class="vitesse">12</span><br>' +
    champ('Dégâts') + ' : <span class="dégâts">17</span>' + effet + '<br>';
};
const bonus = nb => 'Bonus :<br><div style="padding: 0 30px;">' +
  Array.from({length:nb},(_,i) => '<em>Effet ' + (i+1) + ' : exemple.</em>').join('<br>') + '</div><br>';

for (const [id,tour] of [[65995,1],[68594,2]]) {
  test('Bateau • notes du tour ' + tour + ', requin invoqué distinct de l’adversaire et huit bonus', () => {
    const titre = tour===1 ? 'Combat Aventuriers du Bâteau Pas Perdu' : 'Tour 2 - Combat Aventuriers du Bateau Pas Perdu';
    const poison = tour===2 ? ' <span class="poison">-15/tour</span>' : '';
    const html = '<center>' + titre + ' VS Monstres Aquatiques</center><br>' +
      acteur('Dougal Keane',31) + bonus(2) +
      acteur('Yuli Sibly',32,' <span class="exotique">Invisible</span> (' + (3-tour) + ' tours restants)') + bonus(4) +
      acteur('Requin abyssal',33,' (invoqué)') + acteur('Shakti Vhaweyar',34) + bonus(2) +
      '<hr>' + acteur('Kelpi des mers',35,poison) + 'Butin : 9 pièces<br>' +
      acteur('Teeban',36,poison) + acteur('Requin abyssal',37,poison) + volet('Précisions','Note du juge');
    lire(1918,id,html,7,(post,cartes) => {
      assert.deepEqual(cartes.map(c => c.querySelectorAll('li').length),[2,4,0,2,0,0,0]);
      assert.equal(post.querySelectorAll('li[data-fdc-legacy-state="unknown"]').length,8);
      assert.equal(valeurs(cartes[1])[0],'32 Invisible (' + (3-tour) + ' tours restants)');
      assert.equal(valeurs(cartes[2])[0],'33 (invoqué)');
      assert.ok(!cartes[2].querySelector('.fdc-art'));
      assert.equal(valeurs(cartes[6])[0],tour===1?'37':'37 -15/tour');
      assert.equal(post.querySelectorAll('.poison').length,tour===1?0:3);
      assert.ok(post.querySelector('.spoiler_content[hidden]'));
      assert.match(post.textContent,/9 pièces/);
    });
    natif(1918,id,html.replace('Invisible','Récit'));
    natif(1918,id,html.replace(' (invoqué)',''));
    natif(1918,id,html.replace('Teeban','Inconnu'));
    natif(1918,id,'<blockquote>' + html + '</blockquote>');
  });
}

test('Barde • les sept choix du volet restent dans une seule des six capacités', () => {
  const options = '<ol>' + '<li>Au choix</li>'.repeat(7) + '</ol>';
  const html = '<div class="titrerace">Rencontre avec le barde monté sur un éléphant</div><br>' +
    acteur('Dougal Keane',80,'',true,' (<em>+12 de dégâts / tour</em>)') +
    '<ul><li>Bonus A</li><li>Bonus B</li></ul><br>' +
    acteur('Shakti Vhahweyar',81,'',true) + '<ul><li>Bonus C</li></ul><br>' +
    acteur('Barde monté sur éléphant',82,' <strong>{BOSS}</strong>',true) +
    '<ul><li>Bonus D</li><li><em>Choix</em> : une option' + volet('Options',options) + '</li>' +
    '<li><em>Règle</em> : <span style="text-decoration: line-through">Ancienne</span> <strong>Actuelle</strong></li></ul>' +
    volet('Annexe','Autre note');
  lire(2422,76216,html,3,(post,cartes) => {
    assert.equal(valeurs(cartes[0])[2],'17 (+12 de dégâts / tour)');
    assert.equal(valeurs(cartes[2])[0],'82 {BOSS}');
    assert.equal(post.querySelectorAll('.spoiler_content[hidden]').length,2);
    assert.equal(cartes[2].querySelectorAll('ol > li').length,7);
    assert.equal(post.querySelectorAll('li[data-fdc-legacy-state="unknown"]').length,6);
    assert.equal(post.querySelectorAll('ol > li[data-fdc-state],ol > li[data-fdc-legacy-state]').length,0);
    assert.equal(cartes[2].querySelector('span[style]').textContent,'Ancienne');
    assert.match(cartes[2].textContent,/Actuelle/);
  });
  natif(2422,76216,html.replace('<li>Au choix</li>',''));
  natif(2422,76216,html.replace('line-through','none'));
});

const colore = (nom,note='') => '<strong>' + nom + '</strong><br><font color="green">40</font><br>' +
  'Vitesse : <font color="orange">30</font><br>Dégâts : <font color="red">20</font>' + note + '<br>';

test('Anciennes valeurs • Tarolex reste masqué et les notes suivent les valeurs en couleur', () => {
  const html = '<div align="center">Début du combat Songe Syrzyal &amp; Azriel VS Elementaire d\'air</div><br>' +
    colore('Songe Syrzyal',' (-20/tour)') + colore('Azriel',' (-20/tour)') +
    '<u>Capacité spéciale :</u><br>' + volet('Effet du tarolex :','♠ ♥ ♦ ♣') +
    '<br><strong>-------------------</strong><br>' + colore("Élementaire d'Air") +
    '<u>Capacités spéciales</u> : <i>Effet</i> : note d’essai.<br><u>Butin</u> : 3 pièces';
  lire(2947,86247,html,3,(post,cartes) => {
    assert.deepEqual(valeurs(cartes[0]),['40','30','20 (-20/tour)']);
    assert.equal(cartes[1].querySelector('.spoiler_content[hidden]').textContent,'♠ ♥ ♦ ♣');
    assert.equal(cartes[2].querySelector('li').dataset.fdcLegacyState,'unknown');
    assert.match(post.textContent,/3 pièces/);
  });
  natif(2947,86247,html.replace('orange','red'));
  natif(2947,86247,html.replace('Effet du tarolex','Autre rubrique'));
  natif(2947,86247,html.replace('<u>Capacité spéciale', '<u>Récit'));
  natif(2947,86247,html.replace('<u>Capacité spéciale', '<u hidden>Capacité spéciale'));
  natif(2947,86247,html.replace('<dl class=', '<dl hidden class='));
  natif(2947,86248,html);
});

test('Reine fée • Mirage garde ses seuls PV, sa note et son propre emplacement', () => {
  const label = '<span class="bestiaire-champ">Capacités spéciales</span> : ';
  const complet = nom => acteur(nom,70) + label + '<br><em>Chance</em> : une carte.<br><em>Parade</em> : deux cartes.<br>';
  const html = '<div class="titre">Aventuriers de la Guilde de magie - Reine fée nordique</div><br>' +
    complet('Svetlana') + complet("Mowgl'ia") + complet('Corbeau') +
    '<strong>Mirage</strong> : <strong class="vitalité">40</strong><br>' + label +
    '<li class="capacité_spéciale"><em>Mirage :</em> protège Corbeau.</li><br><hr><br>' +
    complet('Reine Fée Nordique');
  lire(4291,114407,html,5,(_,cartes) => {
    assert.deepEqual(cartes.map(c => c.querySelectorAll('li').length),[2,2,2,1,2]);
    assert.deepEqual(valeurs(cartes[3]),['40',undefined,undefined]);
    assert.ok(!cartes[3].querySelector('.fdc-art'));
    assert.match(cartes[3].textContent,/protège Corbeau/);
    assert.ok(cartes[3].querySelector('li[data-fdc-legacy-state="unknown"]'));
  });
  natif(4291,114407,html.replace('<hr>',''));
  natif(4291,114407,html.replace('protège Corbeau','protège une autre personne'));
  natif(4291,114407,html.replace('protège Corbeau','ne protège pas Corbeau'));
  natif(4291,114407,html.replace('<li class=', '<li hidden class='));
  natif(4291,114407,html.replace('>Mirage</strong>','>Autre</strong>'));
});

test('Archives • les enveloppes de présentation des statistiques ne déballent pas le volet', () => {
  const ligne = contenu => '<span style="font-size: 11px; line-height: normal">' + contenu + '</span>';
  const groupe = nom => [nom + ' : <font color="green">60</font>','Vitesse : <font color="orange">12</font>',
    'Dégâts : <font color="red">35</font>'].map(ligne).join('<br>') + '<br>';
  const html = '<div align="center">Début du combat Yuli, Styx &amp; Hevoria - Ennemi(s)</div><br>' +
    groupe('Yuli Sibly') + ligne(volet('Notes',groupe('Exemple'))) + '<br>' + groupe('Styx');
  lire(1658,52957,html,2,(post,cartes) => {
    assert.deepEqual(cartes.map(c => c.dataset.personnage),['yuli sibly','styx']);
    assert.equal(post.querySelectorAll('.spoiler_content[hidden] span[style]').length,3);
    assert.ok(!cartes[1].querySelector('.fdc-art'));
  });
  natif(1658,52958,html);
  natif(1658,52957,html.replaceAll('11px','17px'));
  natif(1658,52957,'<blockquote>' + html + '</blockquote>');
});
