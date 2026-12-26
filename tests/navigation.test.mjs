import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { noms, selection } from '../scripts/test-domaine.mjs';

test('Tests par domaine • chaque suite du clone figure dans au moins un domaine', () => {
  const fichiers = readdirSync(new URL('./', import.meta.url));
  const index = new Set(selection(fichiers, noms));
  const manquants = fichiers.filter(f => f.endsWith('.test.mjs') && !index.has(f));
  assert.deepEqual(manquants, [], 'Classer les nouvelles suites dans scripts/test-domaine.mjs ' + manquants.join(', '));
});

test('Tests par domaine • conserver les phases, dédupliquer les suites et refuser un choix inconnu', () => {
  const fichiers = ['phase57-editeur.test.mjs', 'profils.test.mjs', 'stats.test.mjs', 'editeur.mjs', 'editeur.test.mjs'];
  assert.deepEqual(selection(fichiers, ['staff', 'portraits', 'staff']),
    ['editeur.test.mjs', 'phase57-editeur.test.mjs', 'profils.test.mjs']);
  assert.throws(() => selection(fichiers, ['staff', 'indéfini']), /Domaine inconnu/);
});
