import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';

const racine = new URL('../../', import.meta.url);
const originaux = JSON.parse(readFileSync(new URL('outils/editeur/donnees/originaux.json', racine)));

// L’atelier reconnaît aussi les illustrations des anciennes sauvegardes.
// Les vérifications dans Chrome ne couvrent que les images encore affichées.
test('Portraits • originaux historiques et copies de diffusion de l’atelier', t => {
  const dossiers = ['art/', 'webp/'].map(path => new URL(path, racine));
  if (!process.env.GITHUB_ACTIONS && dossiers.every(dir => !existsSync(dir))) {
    return t.skip('Copie de travail sans images');
  }
  const entrees = Object.entries(originaux);
  assert.ok(entrees.length, 'Index des originaux vide');
  for (const [id, description] of entrees) {
    assert.match(id, /^[a-z0-9_-]+$/);
    assert.ok(Array.isArray(description) && description.length === 2, id);
    const [format, empreinte] = description;
    assert.match(format, /^(jpg|png|webp)$/, id);
    const source = image('art/' + id + '.' + format, format);
    if (empreinte !== '') {
      assert.equal(createHash('sha256').update(source).digest('hex'), empreinte, id);
    }
    image('webp/' + id + '.webp', 'webp');
  }
});

function image(chemin, format) {
  const octets = readFileSync(new URL(chemin, racine));
  if (format === 'webp') {
    assert.equal(octets.toString('latin1', 0, 4), 'RIFF', chemin);
    assert.equal(octets.toString('latin1', 8, 12), 'WEBP', chemin);
    assert.equal(octets.readUInt32LE(4) + 8, octets.length, chemin);
  } else {
    const debut = format === 'jpg' ? 'ffd8ff' : '89504e470d0a1a0a';
    assert.equal(octets.toString('hex', 0, debut.length / 2), debut, chemin);
  }
  return octets;
}
