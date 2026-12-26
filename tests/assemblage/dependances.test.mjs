import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assemble, sources } from '../../scripts/assembler.mjs';
import { build } from '../../scripts/build.mjs';

const pilot = 'core/pilote.js';
const reader = 'legacy/lecture.js';
const fixture = line => new Map([
  [pilot, '(function(){\n  const local = 1;\n  // @include legacy/lecture.js\n})();\n'],
  [reader, '// extrait\n' + line + '\n']
]);

for (const [label, line] of [
  ['appel dans une fermeture', 'const lire = () => absent(local);'],
  ['nom propre à une autre fonction', 'function f(){let absent;} absent();'],
  ['nom propre à un bloc', '{const absent=1;} const n = absent;'],
  ['valeur par défaut hors du corps', 'function f(n=absent){ const absent=0; }'],
  ['clé calculée', 'const index = {[absent]: 1};'],
  ['propriété abrégée', 'const ligne = {absent};'],
  ['nom après la fin du bloc catch', 'try{}catch(absent){} console.log(absent);'],
  ['affectation sans déclaration', 'absent = 3;'],
  ['accès conditionnel', 'if(typeof absent !== "undefined"){}']
]) test('Portée • rejet au bon emplacement • ' + label, () => {
  assert.throws(() => assemble(fixture(line)), /Référence inconnue « absent » dans src\/legacy\/lecture.js L2/);
});

test('Portée • les noms globaux du navigateur ne sont pas des variables du moteur', () => {
  assert.throws(() => assemble(fixture('const node = process.env;')), /Référence inconnue « process »/);
  assert.throws(() => assemble(fixture('({x: location} = {});')), /Écriture globale « location »/);
  assert.doesNotThrow(() => assemble(fixture('function f(location){ location++; return document.title; }')));
});

test('Portée • alias, paramètres, méthodes et noms masqués se résolvent dans leur propre bloc', () => {
  const { imports } = assemble(fixture([
    'const objet = {local: 1, lire(){return this.local}};',
    'const {local: valeur} = objet;',
    'function f(x = valeur){ return objet?.lire(x) + arguments.length; }',
    'for (const local of [1]) { console.log(local); }',
    'function g({local}) { return f(local); }'
  ].join('\n')));
  assert.equal(imports.has(reader), false);
});

test('Portée • plusieurs usages et fonctions déclarées plus bas ont une source unique', () => {
  const files = fixture('const total = somme(local, local);');
  files.set(pilot, files.get(pilot).replace('})();', 'function somme(a,b) { return a+b; }\n})();'));
  const { imports } = assemble(files);
  assert.deepEqual(imports.get(reader), new Map([[pilot, new Set(['local','somme'])]]));
});

test('Portée • consultation sans écriture et conservation du dernier moteur après une faute', t => {
  const root = mkdtempSync(join(tmpdir(), 'duralas-scope-'));
  t.after(() => rmSync(root, {recursive:true, force:true}));
  for (const dir of ['core','legacy']) mkdirSync(join(root, 'src', dir), {recursive:true});
  for (const [name,text] of fixture('console.log(local);')) writeFileSync(join(root, 'src', name), text);
  const output = join(root, 'hud.js');
  writeFileSync(output, 'ancien();\n');
  assert.equal(build(root, ['--uses', 'src/' + reader]), 'src/core/pilote.js • local');
  assert.match(build(root, ['--uses', pilot]), /aucune dépendance/);
  const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
  const cli = pkg.scripts.source.split(' ').slice(2);
  assert.equal(build(root, [...cli, '--uses', reader]), 'src/core/pilote.js • local');
  assert.match(build(root, [...cli, '1']), /pilote.js L1/);
  assert.throws(() => build(root, cli), /Usage/);
  assert.equal(readFileSync(output, 'utf8'), 'ancien();\n');
  assert.throws(() => build(root, ['--uses', 'stats/inconnu.js']), /Source inconnue/);
  writeFileSync(join(root, 'src', reader), 'console.log(inconnu);\n');
  for (const args of [[], ['--check']]) assert.throws(() => build(root, args), /Référence inconnue « inconnu »/);
  assert.equal(readFileSync(output, 'utf8'), 'ancien();\n');
});

test('Portée • titres, PV et archives lisent leurs règles communes hors du préfiltre', () => {
  const { imports } = assemble(sources(fileURLToPath(new URL('../../src', import.meta.url))));
  const candidate = 'detection/candidat.js';
  for (const name of [candidate, 'legacy/couleurs.js', 'legacy/captures.js']) {
    assert.ok(imports.get(name).get('legacy/reperes.js')?.has('archiveMarkers'), name);
  }
  for (const name of ['stats/statut.js','render/titres.js']) {
    assert.ok(imports.get(name).get('core/libelles.js')?.has('outsideCombat'), name);
  }
  for (const [name, links] of imports) {
    if (name !== pilot) assert.equal(links.has(candidate), false, name);
  }
});
