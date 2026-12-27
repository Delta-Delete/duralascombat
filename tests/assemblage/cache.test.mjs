import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifierCache } from '../../scripts/cache.mjs';
import { versionMoteur } from '../../scripts/versions.mjs';
import { config, read } from '../helpers.mjs';

const publie = '5.46-p0123456789abcdef';
const retouche = '5.46-pfedcba9876543210';
function site(revision, fichiers = {}) {
  const contenu = {
    'config.json': JSON.stringify({revision}),
    'hud.js': 'filtre()', 'moteur.js': 'moteur()', 'hud.css': '.hud{}',
    'styles/diagnostic.css': '.diag{}', 'simulateur/simulateur.js': 'simuler()',
    ...fichiers
  };
  return nom => Buffer.from(contenu[nom]);
}

test('Cache • reconstruction identique, correction des portraits et nouvelle révision', () => {
  for (const candidate of ['5.46', publie, retouche]) {
    assert.doesNotThrow(() => verifierCache(site(publie), site(candidate, {'data/portraits.json': '[]'})));
  }
  assert.doesNotThrow(() => verifierCache(site(publie), site('5.47', {'moteur.js': 'autre()'})));
});

for (const nom of ['hud.js', 'moteur.js', 'hud.css', 'styles/diagnostic.css', 'simulateur/simulateur.js']) {
  test('Cache • une retouche de portraits ne valide pas un changement de ' + nom, () => {
    for (const candidate of ['5.46', publie, retouche]) {
      const modifie = site(candidate, {[nom]: site(publie)(nom).toString() + '\n'});
      assert.throws(() => verifierCache(site(publie), modifie), e =>
        e.message.includes('Clé de cache 5.46 réutilisée pour ' + nom));
    }
  });
}

test('Cache • refuser les révisions invalides des deux côtés et signaler toutes les ressources modifiées', () => {
  assert.throws(() => verifierCache(site(''), site('5.47')), /Révision invalide/);
  assert.throws(() => verifierCache(site('5.46'), site('5.47?')), /Révision invalide/);
  const modifie = site(publie, {'hud.js': 'f()', 'hud.css': 'div{}'});
  assert.throws(() => verifierCache(site('5.46'), modifie), /pour hud\.js, hud\.css/);
});

test('Cache • la commande de la CI exige une référence complète', t => {
  const dir = mkdtempSync(join(tmpdir(), 'duralas-cache-'));
  t.after(() => rmSync(dir, {recursive:true, force:true}));
  const script = fileURLToPath(new URL('../../scripts/cache.mjs', import.meta.url));
  const lancer = () => execFileSync(process.execPath, [script, dir], {cwd:dir, encoding:'utf8', stdio:'pipe'});
  for (const nom of ['config.json', 'hud.js', 'moteur.js']) writeFileSync(join(dir, nom), read(nom));
  assert.throws(lancer, /hud\.css/);
  writeFileSync(join(dir, 'hud.css'), read('hud.css'));
  assert.throws(lancer, /diagnostic\.css/);
  for (const nom of ['styles/diagnostic.css', 'simulateur/simulateur.js']) {
    mkdirSync(join(dir, nom.split('/')[0]));
    writeFileSync(join(dir,nom), read(nom));
  }
  assert.ok(lancer().includes('version publiée ' + versionMoteur(config.revision)));
});
