import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { batches, validateAll } from '../../scripts/lots-corpus.mjs';

test('La validation complète exige les trois lots dans le bon dossier avant tout rejeu', t => {
  const root = mkdtempSync(join(tmpdir(), 'duralas-lots-'));
  t.after(() => rmSync(root, {recursive:true, force:true}));
  const folders = batches.map(batch => join(root, batch.directory));
  assert.equal(new Set(folders).size, 3);
  assert.equal(new Set(batches.map(b => b.manifest)).size, 3);
  assert.equal(batches.reduce((n, batch) => n + batch.size, 0), 1887);
  const visits = [];
  const execute = folder => { visits.push(folder); return 0; };
  for (const args of [[], [''], [root, root]]) assert.throws(() => validateAll(args, execute), /parent/);
  // Les témoins synthétiques remplacent seulement les empreintes de ce processus de test.
  for (const [index, batch] of batches.entries()) {
    const hash = batch.manifest;
    t.after(() => { batch.manifest = hash; });
    batch.manifest = createHash('sha256').update(batch.name).digest('hex');
    mkdirSync(folders[index]);
    if (index < 2) writeFileSync(join(folders[index], 'manifest.json'), batch.name);
  }
  assert.throws(() => validateAll([root], execute), /ENOENT/);
  const last = join(folders[2], 'manifest.json');
  writeFileSync(last, batches[0].name);
  assert.throws(() => validateAll([root], execute), /Manifeste incorrect/);
  assert.deepEqual(visits, []);
  writeFileSync(last, batches[2].name);
  assert.throws(() => validateAll([root], folder => execute(folder) || 2), /code 2/);
  assert.deepEqual(visits, folders.slice(0, 1));
  visits.length = 0;
  validateAll([root], execute);
  assert.deepEqual(visits, folders);
});
