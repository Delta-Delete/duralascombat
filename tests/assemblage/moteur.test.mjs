import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs, { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assemble, sources } from '../../scripts/assembler.mjs';
import { build } from '../../scripts/build.mjs';

const entry = 'core/pilote.js';
const part = 'stats/lecture.js';
const directive = '// @include ' + part + '\n';
const sample = (a, b) => new Map([[entry,a], ...(b === undefined ? [] : [[part,b]])]);

test('Assemblage • fichier réellement distribué et correspondance de chaque ligne', () => {
  const input = sources(fileURLToPath(new URL('../../src', import.meta.url)));
  const { code, origins, included } = assemble(input);
  const bytes = readFileSync(new URL('../../moteur.js', import.meta.url));
  assert.ok(bytes.equals(Buffer.from(code)), 'Revoir le diff et reconstruire moteur.js');
  const filter = assemble(input,'core/filtre.js');
  assert.equal(readFileSync(new URL('../../hud.js', import.meta.url),'utf8'),filter.code);
  assert.ok(Buffer.byteLength(filter.code)<20000);
  assert.ok(!filter.included.has('core/moteur.js'));
  for(const name of ['detection/activation.js','detection/candidat.js','detection/exclusions.js']){
    assert.ok(filter.included.has(name) && included.has(name), name);
  }
  assert.equal(new Set([...included,...filter.included]).size,input.size);
  const lines = code.slice(0,-1).split('\n');
  const originals = new Map([...input].map(([name, text]) => [name, text.split('\n')]));
  assert.equal(lines.length, origins.length);
  for (const [i, {name, line}] of origins.entries()) {
    assert.equal(lines[i], originals.get(name)[line-1], name + ' L' + line);
  }
});

test('Assemblage • une directive dans une chaîne de texte reste du texte', () => {
  const text = 'const html = `\n' + directive + '`;\n';
  assert.equal(assemble(sample(text)).code, text);
});

test('Assemblage • les notes de développement restent dans les sources, avec les bons numéros de ligne', () => {
  const { code, origins } = assemble(sample('// pilote\n' + directive + 'agir();\n',
    '  // aide interne\nfunction agir(){\n  // explication\n  return 42;\n}\n'));
  assert.equal(code, 'function agir(){\n  return 42;\n}\nagir();\n');
  assert.deepEqual(origins, [
    { name: part, line: 2 }, { name: part, line: 4 }, { name: part, line: 5 }, { name: entry, line: 3 }
  ]);
});

test('Assemblage • protection des chaînes, des notices et des commentaires en fin de ligne', () => {
  const source = [
    '//! Dùralas', '// @license Exemple', '// Copyright Dùralas', '/* notice */',
    'const texte = `', '  // contenu conservé', 'https://exemple.org/`;',
    'const valeur = 2; // indication', '//# sourceURL=exemple.js', ''
  ].join('\n');
  assert.equal(assemble(sample(source)).code, source);
});

test('Assemblage • refus des directives qui feraient perdre des instructions', () => {
  assert.throws(() => assemble(sample('agir(); ' + directive, 'lire();\n')), /incorrecte/);
});

test('Assemblage • inclusion récursive et conservation des portées', () => {
  const files = sample('(function(){\n  ' + directive + '})();\n', '// @include core/util.js\n');
  files.set('core/util.js', '  function f() {}\n');
  const { code, origins } = assemble(files);
  assert.equal(code, '(function(){\n  function f() {}\n})();\n');
  assert.deepEqual(origins[1], { name:'core/util.js', line:1 });
});

for (const [label, files, pattern] of [
  ['source absente', sample(directive), /introuvable/],
  ['source inutilisée', sample('agir();\n', 'lire();\n'), /non assemblées/],
  ['source vide', sample(directive, '\n'), /retour LF/],
  ['fins de ligne incohérentes', sample('agir();\r\n'), /retour LF/],
  ['chemin sortant', sample('// @include ../moteur.js\n'), /introuvable/],
  ['inclusion répétée', sample(directive.repeat(2), 'lire();\n'), /répétée/],
  ['référence circulaire', sample(directive, '// @include core/pilote.js\n'), /circulaire/],
  ['source non autonome', sample(directive, 'if (true) {\n'), /stats\/lecture.js/],
  ['conflit de déclarations', sample('const a=0;\n'+directive, 'const a=1;\n'), /moteur.js/],
  ['fonction remplacée en silence', sample('function ko(){}\n'+directive, 'function ko(){}\n'),
    /ko.*core\/pilote.js L1.*stats\/lecture.js L1/]
]) test('Assemblage • rejet • ' + label, () => assert.throws(() => assemble(files), pattern));

test('Assemblage • deux fonctions locales distinctes peuvent porter le même nom', () => {
  assert.doesNotThrow(() => assemble(sample('function a(){function ko(){}}\n' + directive,
    'function b(){function ko(){}}\n')));
});

const valid = 'function agir(){} agir();\n';
function project(t) {
  const root = mkdtempSync(join(tmpdir(), 'duralas-build-'));
  t.after(() => rmSync(root, {recursive:true, force:true}));
  mkdirSync(join(root, 'src/core'), {recursive:true});
  const source = join(root, 'src', entry);
  writeFileSync(join(root, 'src/core/filtre.js'), 'console.log(1);\n');
  writeFileSync(source, valid);
  return { root, source, output: join(root, 'moteur.js'), filter: join(root, 'hud.js') };
}

test('Assemblage • vérification sans écriture et conservation du dernier résultat valide', t => {
  const {root, source, output} = project(t);
  writeFileSync(output, 'ancien();\n');
  assert.throws(() => build(root, ['--check']), /diffère/);
  assert.equal(readFileSync(output, 'utf8'), 'ancien();\n');
  build(root, []);
  assert.match(build(root, ['--check']), /vérifié/);
  assert.match(build(root, ['--line', '1']), /pilote.js L1/);
  assert.throws(() => build(root, ['--line', '2']), /Ligne attendue/);
  writeFileSync(source, directive);
  assert.throws(() => build(root, []), /introuvable/);
  assert.equal(readFileSync(output, 'utf8'), valid);
});

test('Assemblage • les deux destinations sont contrôlées avant tout remplacement', t => {
  const {root, output, filter} = project(t);
  writeFileSync(output, 'ancien();\n');
  mkdirSync(filter);
  const rename = t.mock.method(fs, 'renameSync');
  assert.throws(() => build(root, []), /Fichier ordinaire attendu pour hud\.js/);
  assert.equal(rename.mock.callCount(), 0);
  assert.equal(readFileSync(output, 'utf8'), 'ancien();\n');
  assert.deepEqual(readdirSync(filter), []);
});

for (const existing of [true, false]) {
  test('Assemblage • échec du second renommage • ' + (existing ? 'mise à jour' : 'première construction'), t => {
    const {root, output, filter} = project(t);
    if (existing) {
      writeFileSync(output, 'ancien();\n');
      writeFileSync(filter, 'filtre();\n');
    }
    const before = readdirSync(root).sort();
    const rename = fs.renameSync;
    const failure = Error('Filtre occupé');
    const mock = t.mock.method(fs, 'renameSync', (from, to) => {
      if (to === filter) {
        assert.equal(readFileSync(output, 'utf8'), valid);
        throw failure;
      }
      if (existing) assert.ok(fs.existsSync(output), 'Le moteur reste accessible');
      rename(from, to);
    });
    assert.throws(() => build(root, []), error => error === failure);
    assert.deepEqual(readdirSync(root).sort(), before);
    if (existing) {
      assert.equal(readFileSync(output, 'utf8'), 'ancien();\n');
      assert.equal(readFileSync(filter, 'utf8'), 'filtre();\n');
    }
    mock.mock.restore();
    build(root, []);
    assert.match(build(root, ['--check']), /vérifié/);
  });
}

test('Assemblage • la copie reste récupérable si la restauration échoue aussi', t => {
  const {root, output, filter} = project(t);
  writeFileSync(output, 'ancien();\n');
  writeFileSync(filter, 'filtre();\n');
  const rename = fs.renameSync;
  t.mock.method(fs, 'renameSync', (from, to) => {
    if (to === filter) throw Error('Filtre occupé');
    if (fs.existsSync(output) && readFileSync(output, 'utf8') === valid) throw Error('Moteur occupé');
    rename(from, to);
  });
  assert.throws(() => build(root, []), error => {
    assert.ok(error instanceof AggregateError);
    assert.match(error.message, /Filtre occupé.*Moteur occupé/);
    const saved = join(root, readdirSync(root).find(name => name.startsWith('.hud-build-')), 'ancien-moteur.js');
    assert.ok(error.message.includes(saved));
    assert.equal(readFileSync(saved, 'utf8'), 'ancien();\n');
    return true;
  });
  assert.equal(readFileSync(filter, 'utf8'), 'filtre();\n');
});
