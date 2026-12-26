import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { catalogue, selection } from '../../scripts/test-domaine.mjs';

const racine = new URL('../../', import.meta.url);
const fichiers = readdirSync(new URL('tests/', racine), { recursive: true })
  .map(f => f.replaceAll('\\', '/'));
const index = catalogue(fichiers);
const scripts = JSON.parse(readFileSync(new URL('package.json', racine))).scripts;

// Reprendre les arguments réels des scripts npm et démarrer depuis un autre
// dossier pour vérifier la résolution du dépôt, sans relancer les tests.
function liste(nom, ...args) {
  const [node, chemin, ...options] = scripts[nom].split(' ');
  assert.equal(node, 'node');
  return execFileSync(process.execPath, [fileURLToPath(new URL(chemin, racine)), ...options, ...args, '--liste'],
    { cwd: new URL('tests/', racine), encoding: 'utf8' }).trim().split(/\s+/);
}

test('Tests par domaine • le lanceur complet sélectionne chaque suite une seule fois', () => {
  const attendus = fichiers.filter(f => f.endsWith('.test.mjs')).map(f => 'tests/' + f).sort();
  assert.deepEqual(selection(index, index.keys()), attendus);
  assert.deepEqual(liste('test'), attendus);
});

test('Tests par domaine • les deux commandes d’archives couvrent les mêmes fichiers', () => {
  const archives = liste('test:archives');
  assert.deepEqual(archives, liste('test:domaine', 'archives'));
  const attendus = fichiers.filter(f => f.startsWith('archives/') && f.endsWith('.test.mjs'));
  assert.ok(attendus.length >= 23, 'La collection d’archives de référence compte déjà 23 suites');
  assert.deepEqual(archives, ['archives', ...attendus.map(f => 'tests/' + f).sort()]);
});

test('Tests par domaine • conserver les appartenances croisées sans doublon et refuser un choix inconnu', () => {
  const commun = 'tests/staff/editeur.test.mjs';
  for (const nom of ['portraits', 'staff']) assert.ok(selection(index, [nom]).includes(commun));
  for (const nom of ['portraits', 'staff', 'capacites']) {
    assert.ok(selection(index, [nom]).includes('tests/staff/suivi-joueurs.test.mjs'));
  }
  for (const nom of ['archives', 'capacites']) {
    assert.ok(selection(index, [nom]).includes('tests/archives/lames.test.mjs'), nom);
  }
  const union = selection(index, ['staff', 'portraits', 'staff']);
  assert.equal(union.filter(f => f === commun).length, 1);
  assert.ok(union.includes('tests/portraits/profils.test.mjs'));
  assert.ok(!union.includes('tests/stats/calcul.test.mjs'));
  assert.throws(() => selection(index, ['staff', 'indéfini']), /Domaine inconnu/);
});

test('Tests par domaine • inclure les sous-dossiers et détecter les oublis de classement', () => {
  const chemin = 'archives/nouveau/cas.test.mjs';
  const ajout = catalogue([...fichiers, chemin.replaceAll('/', '\\'), 'archives/aide.mjs']);
  assert.deepEqual(selection(ajout, ['archives']), [...selection(index, ['archives']), 'tests/' + chemin].sort());
  for (const malClasse of ['oubli.test.mjs', 'inconnu/oubli.test.mjs'])
    assert.throws(() => catalogue([...fichiers, malClasse]), /Suite sans domaine reconnu/);
  assert.throws(() => catalogue([...fichiers, 'archives/oubli.test.js']), /Extension attendue/);
  assert.throws(() => catalogue(fichiers.filter(f => f !== 'staff/editeur.test.mjs')), /Suite partagée introuvable/);
  assert.throws(() => catalogue(fichiers.filter(f => !f.startsWith('archives/'))), /Domaine vide/);
});
