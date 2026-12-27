import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';
import {registry} from '../helpers.mjs';

const fiche = (nom, classe, libelle='bestiaire-champ', vitesse='15', degats='25') =>
  '<strong class="' + classe + '">' + nom + '</strong> : <strong class="vitalité">80</strong><br>' +
  '<span class="' + libelle + '">Vitesse</span> : <strong class="vitesse">' + vitesse + '</strong><br>' +
  '<span class="' + libelle + '">Dégâts</span> : <strong class="dégâts">' + degats + '</strong><br>' +
  '<span class="' + libelle + '">Capacités spéciales</span> : ';
const natif = (topic,id,html) => replayArchive(topic,id,html,null,{data:registry,expected:0});
const images = cartes => cartes.map(c => c.querySelector('.fdc-art img')?.src.split('/').pop().split('?')[0]);
const titre = texte => '<div class="titre">' + texte + '</div><br>';

test('Ancien modèle • le PNJ lié garde son butin après une rubrique vide', () => {
  const lien = (url,nom) => '<a href="https://www.lemondededuralas.org/' + url + '">' + nom + '</a>';
  const html = titre('[PNJ] Urua CONTRE Mercenaire Rabclaw') +
    fiche(lien('rpg_sheet_edit?u=536','Urua'),'thérianthrope') + '/<br>' +
    '<div style="border-bottom: 1px solid grey">Contre</div><br>' +
    fiche(lien('t173-types-de-combats#rabclaw','Mercenaire Rabclaw'),'RACE_PARTICIPANT_B') +
    '<br><span class="bestiaire-champ">Butin</span> : 10po';
  replayArchive(3006,86255,html,(post,cartes) => {
    assert.deepEqual(images(cartes),['urua.webp',undefined]);
    assert.equal(post.querySelectorAll('a[href]').length,2);
    assert.equal(post.querySelector('.fdc-loot-content').textContent.trim(),'10po');
    assert.ok(!cartes[1].querySelector('li'));
    assert.ok(!post.querySelector('.fdc-warning-title'));
  }, {data:registry,expected:2});
  natif(3006,86255,html.replace('u=536','u=537'));
  natif(3006,86255,html.replace('#rabclaw','#autre'));
  // Le lecteur ordinaire conserve ce texte avec une alerte. Cette variante
  // ne doit surtout pas être traitée comme une rubrique vide du modèle.
  replayArchive(3006,86255,html.replace(' : <br><span',' : effet inattendu<br><span'),(post,cartes) => {
    assert.match(post.textContent,/effet inattendu/);
    assert.ok(post.querySelector('.fdc-warning-title'));
    assert.ok(!cartes[1].querySelector('.pnj'));
  }, {data:registry,expected:2});
  natif(3006,86255,html.replace('10po', '10po<br>' + fiche('Tierce personne','elfe') + '/'));
  natif(3006,86255,'<blockquote>' + html + '</blockquote>');
});

test('Libellés de race • les couleurs, formules et vitesses collectives restent celles du juge', () => {
  const html = titre('[Duel] Greil contre Ehawee et Holy T3') +
    'Vitesse de Greil : <strong class="vitesse">505</strong><br><br>' +
    fiche('Greil','humain','humain','505') + '/<br>' +
    '<div class="combat-séparation">Contre</div><br>' +
    'Vitesse de Holy/ehawee : <strong class="vitesse">1209</strong><br><br>' +
    fiche('Ehawee','elfe','elfe','609(359+250)') + '/<br>' +
    fiche('Holy','theriantrope','theriantrope','560(310+250)') + '<br>* <em>Chance</em> : tire une carte.';
  replayArchive(3519,99164,html,(post,cartes) => {
    assert.ok(cartes[1].querySelector('.elfe.bestiaire-champ'));
    assert.equal(cartes[1].querySelector('strong.vitesse').textContent,'609(359+250)');
    assert.match(post.textContent,/Vitesse de Holy\/ehawee : 1209/);
    assert.ok(cartes[2].querySelector('[data-fdc-legacy-state="unknown"]'));
    assert.ok(!cartes[2].querySelector('[data-fdc-state="normal"]'));
  }, {data:registry,expected:3});
  natif(3519,99164,html.replace('elfe">Vitesse','humain">Vitesse'));
  natif(3519,99164,html.replace('Vitesse</span>', 'Vitesse estimée</span>'));
  natif(3519,99164,'<div class="spoiler">' + html + '</div>');
  natif(3519,99164,'<div class="signature">' + html + '</div>');
});

test('Modèle de duel • seule la deuxième fiche complète sort de la dernière puce', () => {
  const ligne = (i,texte) => '<li class="capacité_spéciale"><em>NOM CAPACITE SPECIALE ' + i +
    '</em> : ' + texte;
  const entree = i => ligne(i,'Effet présent') + '</li>';
  const html = '<i>Jack Moinow vs Toz<br>Tour de test</i><br><br>' +
    fiche('Jack Moinow','RACE JOUEUR','bestiaire-champ','-128','(933) -20% fracture&gt;&gt;747') +
    '<br>' + entree(1) + entree(2) + entree(3) + ligne(4,'Description') + '<br><br>' +
    fiche('Toz','RACE JOUEUR','bestiaire-champ','227','33% (752)') +
    '<br></li>' + entree(1) + entree(2) + entree(3);
  replayArchive(5166,128928,html,(_,cartes) => {
    assert.deepEqual(images(cartes),['jack-moinow.webp','toz.webp']);
    assert.deepEqual(cartes.map(c => c.querySelectorAll('li').length),[4,3]);
    assert.equal(cartes[0].querySelector('strong.vitesse').textContent,'-128');
    assert.equal(cartes[0].querySelector('strong.dégâts').textContent,'(933) -20% fracture>>747');
    assert.equal(cartes[1].querySelector('strong.dégâts').textContent,'33% (752)');
    assert.ok(cartes[0].querySelector('[data-fdc-legacy-state="empty"]'));
    assert.ok(!cartes[0].querySelector('[data-fdc-state="normal"]'));
  }, {data:registry,expected:2});
  natif(5166,128928,html.replaceAll('Effet présent','Description'));
  natif(5166,128928,html.replace('vs Toz','vs Autre'));
  natif(5166,128928,html.replace('>Toz</strong>', '>Personnage B</strong>'));
  natif(5166,128928,html.replace('33% (752)','Dégâts à remplir'));
  natif(5166,128928,'<blockquote>' + html + '</blockquote>');
  natif(5166,128928,'<div class="signature">' + html + '</div>');
  natif(5166,128929,html);
});
