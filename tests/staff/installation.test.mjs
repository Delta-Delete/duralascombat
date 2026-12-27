import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { config, read } from '../helpers.mjs';

const path = 'installation/index.html';
const original = read(path);
const marker = /^const revisionInitiale="[^"]+";$/m;

test('Installation • le lanceur reste identique et sa racine exclut les deux scripts', t => {
  const { window } = new JSDOM(original, {
    url: 'https://delta-delete.github.io/duralascombat/installation/', runScripts: 'outside-only'
  });
  t.after(() => window.close());
  const doc = window.document;
  for (const script of doc.querySelectorAll('script:not([src])')) window.eval(script.textContent);
  const root = doc.getElementById('root'), launcher = doc.getElementById('launcher');
  assert.equal(launcher.value, read('forumactif.js'));
  const base = root.value;
  for (const path of ['hud.js','moteur.js','moteur%2Ejs','MOTEUR.JS/','config.json']) {
    root.value = new URL(path,base).href;
    root.dispatchEvent(new window.Event('input'));
    assert.equal(launcher.value, '', path);
    assert.ok(doc.getElementById('downloadLauncher').disabled);
  }
  root.value = base;
  root.dispatchEvent(new window.Event('input'));
  assert.equal(launcher.value, read('forumactif.js'));
});

// Le contrôle et la reconstruction s'exécutent sur une copie. Les autres
// pages ne contiennent aucune référence à réviser, pour isoler l'installation.
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'duralas-installation-'));
  t.after(() => rmSync(root, {recursive:true, force:true}));
  for (const dir of ['scripts','installation','joueurs','bestiaire','renforts','editeur','maintenance','simulateur','suivi-joueurs']) {
    mkdirSync(join(root, dir));
    if (dir !== 'scripts') writeFileSync(join(root, dir, 'index.html'), '');
  }
  writeFileSync(join(root, 'scripts/versions.mjs'), read('scripts/versions.mjs'));
  writeFileSync(join(root, path), original);
  writeFileSync(join(root, 'config.json'), JSON.stringify(config));
  return {
    page: () => readFileSync(join(root, path), 'utf8'),
    edit: html => writeFileSync(join(root, path), html),
    revision: value => writeFileSync(join(root, 'config.json'), JSON.stringify({...config,revision:value})),
    run: (...args) => execFileSync(process.execPath, ['scripts/versions.mjs', ...args], {cwd:root,stdio:'pipe'})
  };
}

test('Installation • le contrôle signale le décalage et seul le build actualise le modèle', t => {
  const f = fixture(t);
  f.revision('version-test.2');
  assert.throws(() => f.run(), /Révision obsolète dans installation\/index.html/);
  assert.equal(f.page(), original);
  f.run('--write');
  const expected = original.replace(marker, 'const revisionInitiale="version-test.2";');
  assert.notEqual(expected, original);
  assert.equal(f.page(), expected);
  f.run();
  f.run('--write');
  assert.equal(f.page(), expected);
});

test('Installation • une publication de portraits seule ne nécessite aucune reconstruction', t => {
  const f = fixture(t);
  f.revision(config.revision.replace(/-p[a-f0-9]{16}$/, '') + '-p0123456789abcdef');
  f.run();
  f.run('--write');
  assert.equal(f.page(), original);
});

test('Installation • une déclaration manquante ou répétée bloque la mise à jour', t => {
  const f = fixture(t);
  for (const page of [original.replace(marker, ''), original.replace(marker, '$&\n$&')]) {
    f.edit(page);
    assert.throws(() => f.run('--write'), /Révision initiale absente ou ambiguë/);
    assert.equal(f.page(), page);
  }
});

test('Installation • une révision invalide ne doit jamais entrer dans le script embarqué', t => {
  const f = fixture(t);
  f.revision('x";</script>');
  assert.throws(() => f.run('--write'), /Révision invalide/);
  f.revision('-p0123456789abcdef');
  assert.throws(() => f.run('--write'), /Version du moteur absente/);
  assert.equal(f.page(), original);
});
