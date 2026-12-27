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
  assert.ok(gzipSync(css).length < 65_000, 'Surveiller le poids des images embarquées');
  assert.match(css, /\/\* duralas-hud:2\.6 \*\/\s*$/);
  const external = [...css.matchAll(/url\("(?!data:)([^"]+)"\)/g)].map(m => m[1]);
  const hash = createHash('sha256').update(read('assets/vahresh.svg')).digest('hex').slice(0,16);
  assert.deepEqual(external, ['assets/vahresh.svg?v=' + hash]);
  assert.match(css, /div\[data-fdc\]\.FdCVahresh::before\{[^}]*url\("assets\/vahresh\.svg/);
});

test('Styles • les fiches, boucliers, équipes et légendes partagent chaque image de statistique', () => {
  for (const [file, field, key] of [
    ['vitalite.png', '.vitalité', 'v'], ['vitesse.png', '.vitesse', 's'],
    ['degats.png', '.dégâts', 'd'], ['aura.svg', '.aura', 'a']
  ]) {
    const data = read('assets/' + file).toString('base64');
    const parts = css.split(data);
    assert.equal(parts.length, 2, 'Une seule copie de ' + file);
    const [selectors, declaration] = parts[0].split('}').at(-1).split('{');
    assert.ok(/background(?:-image)?\s*:\s*url\("data:[^"]+;base64,$/.test(declaration), file + ' sans variable héritée');
    const lines = selectors.split('::before').slice(0, -1);
    assert.ok(lines.some(line => line.includes('.fdc-stats') && line.includes(field)), 'Valeur ' + field);
    assert.ok(selectors.includes('.fdc-' + key + '::before'), 'Légende ' + field);
    if (key !== 'a') assert.ok(selectors.includes('.fdc-ward::after'), 'Protection ' + field);
    if (key === 's') assert.ok(selectors.includes('[data-fdc-team]'), 'Vitesse d’équipe');
  }
});

function copy(t) {
  const dir = mkdtempSync(join(tmpdir(), 'duralas-styles-'));
  t.after(() => rmSync(dir, {recursive:true, force:true}));
  for (const name of ['styles', 'assets'])
    cpSync(new URL('../../' + name, import.meta.url), join(dir, name), {recursive:true});
  return dir;
}

test('Styles • seul le diagnostic charge sa feuille, sans import ni image distante', t => {
  const root = copy(t);
  const panel = join(root, 'styles/diagnostic.css');
  assert.ok(!css.includes('[data-fdc-diagnostic]'));
  writeFileSync(panel, read('styles/diagnostic.css') + '\n@import "https://exemple.invalid/a.css";');
  assert.throws(() => assembleStyles(root), /diagnostic\.css/);
  rmSync(panel);
  assert.throws(() => assembleStyles(root), /diagnostic\.css/);
});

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
