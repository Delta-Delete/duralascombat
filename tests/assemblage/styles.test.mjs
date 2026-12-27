import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { assembleStyles } from '../../scripts/styles.mjs';

const css = assembleStyles();
const url = /url\("(assets\/vahresh\.svg\?v=[0-9a-f]{16})"\)/;
const read = path => readFileSync(new URL('../../' + path, import.meta.url));

test('Styles • la feuille livrée est reproductible et ne réintègre pas le décor', () => {
  assert.equal(css, read('hud.css').toString());
  const plume = read('assets/vitesse.png').toString('base64');
  assert.equal(css.split(plume).length,2,'Une seule copie de la plume');
  assert.equal(css.split('var(--fdc-plume)').length,3,'Statistiques et équipes');
  assert.ok(gzipSync(css).length < 65_000, 'Surveiller le poids des images embarquées');
  assert.match(css, /\/\* duralas-hud:2\.6 \*\/\s*$/);
  const external = [...css.matchAll(/url\("(?!data:)([^"]+)"\)/g)].map(m => m[1]);
  const hash = createHash('sha256').update(read('assets/vahresh.svg')).digest('hex').slice(0,16);
  assert.deepEqual(external, ['assets/vahresh.svg?v=' + hash]);
  assert.match(css, /div\[data-fdc\]\.FdCVahresh::before\{[^}]*url\("assets\/vahresh\.svg/);
});

function copy(t) {
  const dir = mkdtempSync(join(tmpdir(), 'duralas-styles-'));
  t.after(() => rmSync(dir, {recursive:true, force:true}));
  for (const name of ['styles', 'assets'])
    cpSync(new URL('../../' + name, import.meta.url), join(dir, name), {recursive:true});
  return dir;
}

test('Styles • le cache du décor dépend uniquement de son contenu', t => {
  const root = copy(t);
  const file = join(root, 'assets/vahresh.svg');
  writeFileSync(file, '<svg xmlns="http://www.w3.org/2000/svg"/>');
  const updated = assembleStyles(root);
  assert.notEqual(updated.match(url)[1], css.match(url)[1]);
  assert.equal(updated.replace(url, ''), css.replace(url, ''));
  rmSync(file);
  assert.throws(() => assembleStyles(root), /vahresh\.svg/);
});

test('Styles • une feuille oubliée ou une dépendance distante échoue à la construction', t => {
  const root = copy(t);
  const extra = join(root, 'styles/oubli.css');
  writeFileSync(extra, 'div{}');
  assert.throws(() => assembleStyles(root), /oubli\.css/);
  rmSync(extra);
  writeFileSync(join(root, 'styles/base.css'), 'div{background:url("https://exemple.invalid/a.png")}');
  assert.throws(() => assembleStyles(root), /Ressource CSS inattendue/);
});

test('Styles • une feuille dans un sous-dossier ne disparaît pas silencieusement', t => {
  const root = copy(t);
  const dossier = join(root, 'styles', 'mobile');
  mkdirSync(dossier);
  writeFileSync(join(dossier, 'base.css'), 'div{}');
  assert.throws(() => assembleStyles(root), /mobile[/\\]base\.css/);
});
