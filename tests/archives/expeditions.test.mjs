import { test } from 'node:test';
import assert from 'node:assert/strict';
import { replayArchive } from '../archive.mjs';

const title = text => '<div class="titre">' + text + '</div>';
const part = text => '<div class="titre2">' + text + '</div>';
const stat = (name, value) => '<span class="' + name + '">' + value + '</span>';
const label = text => stat('bestiaire-champ', text) + ' : ';
const speed = '<br>' + label('Vitesse') + stat('vitesse', '150');
const damage = '<br>' + label('Dégâts') + stat('dégâts', '31');
const actor = (who, role = '', type = 'humain') =>
  '<br><br><strong class="' + type + '">' + who + '</strong> ' + role + ' : ' + stat('vitalité', '620');
const fighter = name => actor(name, '', 'bestiaire-nom abyssal') + speed + damage;
const note = n => ' (+' + stat('stats-bonus', n) + '/tour)';
const heading = title('Expédition contre les Skarniens - Vague 1');
const wave = heading + 'Vitesse cumulée des Sitlantéens : <strong class="vitesse">563</strong>' +
  fighter('Aube') + '<br>× <em>Écume</em> : <span><strike>Gain de vitesse</strike></span>. <strong>{Utilisée}</strong>' +
  '<br><hr><br>Vitesse cumulée des Skarniens : <strong class="vitesse">409</strong>' +
  actor('Vague', '', 'bestiaire-nom skarnien') + speed + note(45) + damage + note(25) +
  '<br>× <em>Lance</em> (lourde) : Gagne de la vitesse.' +
  '<br>× <em>Vitesse</em> : Peut attaquer deux fois.<br><br>Le juge attend.';
const values = (c, kind) => c.querySelector('.fdc-head .' + kind).textContent.trim();
const warnings = p => [...p.querySelectorAll('.fdc-warning-title')].map(e => e.textContent).join(' ');

test('Vague • associer chaque puce au bon combattant sans recalculer les totaux écrits', () => {
  replayArchive(3210, 90558, wave, (p, [left, right]) => {
    assert.equal(left.querySelectorAll('li').length, 1);
    assert.equal(left.querySelector('li').dataset.fdcState, 'used');
    assert.equal(right.querySelectorAll('li[data-fdc-legacy-state="unknown"]').length, 2);
    assert.equal(values(right, 'vitesse'), '150 (+45/tour)');
    assert.equal(values(right, 'dégâts'), '31 (+25/tour)');
    assert.ok(!p.querySelector('[data-fdc-team],[data-partial]'));
    assert.equal(p.querySelectorAll('hr').length, 1);
    assert.doesNotMatch(right.textContent, /Le juge|Écume/);
    assert.match(p.textContent, /Le juge attend/);
  }, {expected:2});
});
test('Vague • une croix suivie de contenu caché reste native et signalée', () => {
  replayArchive(3210, 90563, wave.replace('<em>Lance', '<em hidden>Lance'), (p, [,right]) => {
    assert.ok(right.hasAttribute('data-partial'));
    assert.ok(!right.querySelector('li'));
    assert.ok(p.querySelector('em[hidden]'));
  }, {expected:2});
});
const dungeon = title('La Grotte sous-marine de la Tempête') + part('Événement') +
  '<i>Récit et restrictions de niveau.</i>' + part('Joueurs / Fiche de combat') +
  actor('Aube','(20)') + speed + damage + '<br>' + label('Bonus') + '<ul><li><i>Lune</i> : Réduit le coût.</li></ul>' +
  actor('Brume','(Compagnon)','compagnon') + speed + damage +
  '<br><br><div align="center">-------------CONTRE------------</div><br>';
const loot = '<br><br>' + part('Butins amassés') + 'Vingt pièces.';
const foe = '<br><strong>Homme-requin A</strong> : <font color="green"><span><strike>800</strike></span> 640</font>' +
  '<br>Vitesse : <font color="orange">400</font> &nbsp;(-272/t)<br>Dégâts : <font color="red">50</font>' +
  '<br>Bonus : <i>Abyssal</i> : Lance un dé.<br><i>Télépathie</i> : Annulée. [Bloqué par Equinoxe]<br>Butin : /<br>';
const spoiler = '<dl class="codebox spoiler"><dt class="spoiler_title">Calcul</dt>' +
  '<dd><div class="spoiler_content" hidden>Autre effet</div></dd></dl>';

test('Tempête • distinguer noms, niveaux, rôles, corrections et récompenses', () => {
  replayArchive(4169, 115101, dungeon + foe + spoiler + foe + loot, (p, [a,b,c,d]) => {
    assert.deepEqual([a.dataset.personnage,b.dataset.personnage], ['aube','brume']);
    assert.match(a.querySelector('.fdc-role').textContent, /\(20\)/);
    assert.match(b.querySelector('.fdc-role').textContent, /Compagnon/);
    assert.equal(c.dataset.personnage, d.dataset.personnage);
    assert.equal((warnings(p).match(/Nom répété/g) || []).length, 1);
    assert.equal(c.querySelector('.vitalité font[color="green"] strike').textContent, '800');
    assert.match(values(c, 'vitesse'), /^400\s+\(-272\/t\)$/);
    assert.equal(c.querySelectorAll('li').length, 2);
    assert.equal(c.querySelector('li:last-child').dataset.fdcState, 'blocked');
    assert.doesNotMatch(c.textContent, /Vingt pièces|Butin|Autre effet/);
    assert.equal(p.querySelectorAll('dl.spoiler').length, 1);
    assert.doesNotMatch(warnings(p), /partiel/i);
  }, {expected:4});
});
test('Tempête • aucun adversaire à déduire pendant un intermède', () => {
  replayArchive(4169, 119057, dungeon + '...' + loot, p => {
    assert.ok(!p.querySelector('[data-fdc-team],[data-fdc-versus]'));
    assert.doesNotMatch(warnings(p), /partiel/i);
  }, {expected:2});
});
test('Tempête • signaler la fiche contradictoire sans perdre le second adversaire', () => {
  replayArchive(4169, 118562, dungeon + foe.replace('"orange"', '"red"') + foe + loot, p => {
    assert.match(warnings(p), /partiel/i);
    assert.equal(p.querySelectorAll('[data-fdc] .vitalité font').length, 1);
  }, {expected:3});
});
const duel = title('[PNJ] Aube CONTRE Brume') + actor('Aube') + damage + note(25) + speed +
  '<br><div class="combat-séparation">Contre</div>' + actor('Brume') + damage + speed;
test('Duel • inverser les champs complets et conserver les notes sur les dégâts', () => {
  replayArchive(3253, 92047, duel, (p,[a]) => {
    assert.equal(values(a, 'vitesse'), '150');
    assert.equal(values(a, 'dégâts'), '31 (+25/tour)');
    assert.ok(a.querySelector('.vitesse').compareDocumentPosition(a.querySelector('.dégâts')) & 4);
  }, {expected:2});
});
for (const [desc,t,id,html] of [
  ['autre sujet',3211,90558,wave], ['autre message',3210,90559,wave],
  ['deux séparateurs',3210,90558,wave.replace('<hr>','<hr><hr>')],
  ['titre caché',3210,90558,wave.replace('<div class="titre"','<div hidden class="titre"')],
  ['autre donjon',4169,115101,dungeon.replace('Tempête','Pluie') + foe + loot],
  ['butin manquant',4169,115101,dungeon + foe],
  ['citation',4169,115101,'<blockquote>' + dungeon + foe + loot + '</blockquote>'],
  ['champs inversés hors registre',3253,92048,duel]
]) test('Ciblage • ' + desc, () => replayArchive(t,id,html,null,{expected:0}));

test('Vague • une seconde puce reste à la même fiche après une ligne vide', () => {
  replayArchive(3210, 90671, wave.replace('vitesse.<br>×','vitesse.<br><br>×'), (p,[a,b]) => {
    assert.equal(a.querySelectorAll('li').length,1);
    assert.equal(b.querySelectorAll('li').length,2);
  }, {expected:2});
});
test('Tempête • ignorer le triplet du butin et les états rayés, garder le rôle hors de la clé', () => {
  const withRole = foe.replace('Homme-requin A','Requin renard {Invocation}')
    .replace('[Bloqué par Equinoxe]','<span><strike>[Bloqué par Equinoxe]</strike></span>');
  // Le contrôle global refuse un tour qui laisse un triplet surnuméraire.
  // Le passage aux cartes doit donc être annulé à l'identique.
  replayArchive(4169, 118562, dungeon + withRole + loot + fighter('Trophée'), null, {expected:0});
  replayArchive(4169, 118562, dungeon + withRole + loot, (p,[a,b,c]) => {
    assert.equal(c.dataset.personnage, 'requin renard');
    assert.match(c.querySelector('.fdc-head').textContent, /\{Invocation\}/);
    assert.equal(c.querySelector('li:last-child').dataset.fdcLegacyState, 'unknown');
    assert.doesNotMatch(c.textContent, /Butins/);
  }, {expected:3});
});
test('Tempête • Mirage sans vitesse et requin vaincu, aucun KO déduit sur une valeur positive', () => {
  const mirage = actor('Ehawee') + speed + damage + actor("Mirage d'Ehawee",'(Invocation)','invocation');
  const allies = dungeon.replace('<div align',mirage+'<br><br><div align');
  const shark = '<br><span><strike><strong>Petit requin marteau</strong> {Invocation} : <font color="green">0</font>' +
    '<br>Vitesse : <font color="orange">0</font><br>Dégâts : <font color="red">0</font><br>Bonus : /</strike></span><br>Butin : x1 Os doré';
  replayArchive(4169, 129479, allies + shark + loot, (p,cards) => {
    assert.equal(cards[3].dataset.healthOnly, '1');
    assert.equal(cards[4].dataset.ko, '1');
    assert.ok(!cards[4].textContent.includes('Os doré'));
    assert.match(p.textContent,/Os doré/);
  }, {expected:5});
  replayArchive(4169, 129479, allies + shark.replace('>0<','>40<') + loot, p => {
    assert.match(warnings(p), /partiel/i);
    assert.ok(!p.querySelector('[data-ko]'));
  }, {expected:4});
});
test('Duel • un effet Vitesse se termine avant le VS en gras', () => {
  const text = actor('Aube') + damage + speed + '<br>' + label('Capacités spéciales') +
    '<br>* <em>Résistance</em> : <span><strike>Retire 100</strike></span>.' +
    '<br>* <em>Vitesse</em> : Lance deux dés.<br><br>&nbsp;<br><div align="center"><strong>VS </strong></div>' +
    actor('Brume') + speed + damage;
  replayArchive(3041, 86808, text, (p,[a,b]) => {
    assert.equal(a.querySelectorAll('li').length,2);
    assert.equal(a.querySelectorAll('li strike').length,1);
    assert.equal(b.querySelectorAll('li').length,0);
    assert.doesNotMatch(a.textContent, /VS|Brume/);
    assert.equal(values(a, 'vitesse'), '150');
  }, {expected:2});
  replayArchive(3041, 86808, text.replace('>VS ', '>Exemple '), null, {expected:0});
});
