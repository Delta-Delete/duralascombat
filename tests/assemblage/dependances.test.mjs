import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assemble, sources } from '../../scripts/assembler.mjs';
import { build } from '../../scripts/build.mjs';
import { checkAccess, unusedAccess } from '../../scripts/portee.mjs';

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
  writeFileSync(join(root, 'src/core/filtre.js'), 'console.log(1);\n');
  const output = join(root, 'moteur.js');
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
    assert.ok(imports.get(name).get('detection/reperes.js')?.has('archiveMarkers'), name);
  }
  for (const name of ['stats/statut.js','render/titres.js']) {
    assert.ok(imports.get(name).get('core/libelles.js')?.has('outsideCombat'), name);
  }
  for (const [name, links] of imports) {
    if (name !== pilot) assert.equal(links.has(candidate), false, name);
  }
});

test('Portée • dépendance mutuelle entre deux fichiers sans inclusion circulaire', () => {
  const files = fixture('function lire(){ return local; }');
  files.set(pilot, files.get(pilot).replace('})();', 'lire();\n})();'));
  assert.throws(() => assemble(files), error => {
    assert.match(error.message, /Dépendance circulaire entre sources/);
    assert.ok(error.message.includes('src/' + pilot + ' → src/' + reader + ' • lire'));
    assert.ok(error.message.includes('src/' + reader + ' → src/' + pilot + ' • local'));
    return true;
  });
});

test('Portée • isoler la boucle indirecte sans y inclure l’appelant', () => {
  const files = new Map([
    [pilot, '// @include parser/a.js\n// @include parser/b.js\n// @include parser/c.js\na();\n'],
    ['parser/a.js', 'function a(){return b()}\n'],
    ['parser/b.js', 'function b(){return c()}\n'],
    ['parser/c.js', 'function c(){return a()}\n']
  ]);
  assert.throws(() => assemble(files), error => {
    assert.match(error.message, /Dépendance circulaire entre sources/);
    assert.doesNotMatch(error.message, /pilote/);
    for (const name of ['a','b','c']) assert.ok(error.message.includes('parser/' + name + '.js'));
    return true;
  });
  // Un même fournisseur par deux chemins et une récursion interne ne sont pas un cycle de fichiers.
  files.set('parser/c.js', 'function c(n=0){return n ? c(n-1) : 0}\n');
  files.set('parser/a.js', 'function a(){return b()+c()}\n');
  assert.doesNotThrow(() => assemble(files));
});

test('Portée • inspecter les dépendances dans les deux sens sans reconstruire le moteur', t => {
  const root = mkdtempSync(join(tmpdir(), 'duralas-graphe-'));
  t.after(() => rmSync(root, {recursive:true, force:true}));
  for (const [file, text] of fixture('const total = local + local;')) {
    mkdirSync(join(root, 'src', file.split('/')[0]), {recursive:true});
    writeFileSync(join(root, 'src', file), text);
  }
  writeFileSync(join(root, 'src/core/filtre.js'), 'console.log(1);\n');
  const output = join(root, 'moteur.js');
  writeFileSync(output, 'précédent');
  assert.deepEqual(JSON.parse(build(root, ['--source','--graphe'])), {
    'core/filtre.js': {}, [pilot]: {}, [reader]: {[pilot]: ['local']}
  });
  assert.equal(build(root, ['--source','--used-by', 'src/' + pilot]), 'src/' + reader + ' • local');
  assert.match(build(root, ['--source','--used-by',reader]), /aucune dépendance/);
  assert.throws(() => build(root, ['--source','--used-by','inconnu.js']), /Source inconnue/);
  assert.throws(() => build(root, ['--source','--graphe',pilot]), /Usage/);
  writeFileSync(join(root, 'src', pilot), fixture('').get(pilot).replace('})();','console.log(total);\n})();'));
  assert.throws(() => build(root, []), /Dépendance circulaire/);
  assert.equal(readFileSync(output,'utf8'), 'précédent');
});

function fragments(caller, provider, name, line = 'return ' + name + '();') {
  return new Map([
    [pilot, '// @include ' + provider + '\n// @include ' + caller + '\n'],
    [provider, 'function ' + name + '(){ return 1; }\n'],
    [caller, '// fragment\nfunction convertir(){\n  ' + line + '\n}\n']
  ]);
}

test('Formats • refuser toute référence historique, même dans un nouveau lecteur', () => {
  const caller = 'formats/nouveau.js';
  const files = fragments(caller, 'legacy/special.js', 'casParticulier');
  assert.throws(() => assemble(files), {
    message: 'Dépendance interdite • src/formats/nouveau.js L3 → src/legacy/special.js • casParticulier'
  });
  files.set(pilot, '// @include formats/nouveau.js\n');
  files.set(caller, '// @include legacy/special.js\n');
  assert.throws(() => assemble(files), /Dépendance interdite .*nouveau\.js L1 → src\/legacy\/special\.js • @include/);
  assert.throws(() => checkAccess({ name: 'formats/duels/prive.js', line: 8 }, 'legacy/duels/a.js', 'lire'),
    /Dépendance interdite/);
});

test('Formats • autoriser les règles communes, les homonymes locaux et le sens inverse', () => {
  assert.doesNotThrow(() => assemble(fragments('formats/nouveau.js', 'stats/valeur.js', 'lire')));
  assert.doesNotThrow(() => assemble(fragments('legacy/nouveau.js', 'formats/duel.js', 'lire')));
  const files = fragments('formats/nouveau.js', 'legacy/adresses.js', 'archiveHas',
    'const archiveHas = 2; return archiveHas;');
  assert.equal(assemble(files).imports.has('formats/nouveau.js'), false);
});

test('Ciblage • réserver chaque exception à son fichier et à son identifiant', () => {
  const registry = 'legacy/adresses.js', target = 'legacy/ciblage.js';
  assert.doesNotThrow(() => assemble(fragments('core/lecture.js', registry, 'withArchiveRules')));
  assert.doesNotThrow(() => assemble(fragments('legacy/reprise.js', registry, 'archiveHas')));
  for (const [file, provider, name] of [
    ['core/lecture.js', registry, 'archiveHas'],
    ['core/message.js', registry, 'withArchiveRules'],
    ['core/lecture.js', target, 'withArchiveRules'],
    ['render/fiche.js', target, 'exactTurn'],
    ['stats/lecture.js', target, 'autreRegle'],
    ['detection/futur.js', registry, 'archiveHas'],
    ['autre/nouveau.js', target, 'exactTurn']
  ]) {
    assert.throws(() => assemble(fragments(file, provider, name)), {
      message: 'Dépendance interdite • src/' + file + ' L3 → src/' + provider + ' • ' + name
    });
  }
});

test('Ciblage • les lecteurs réutilisables restent indépendants des adresses ciblées', () => {
  const { imports, included } = assemble(sources(fileURLToPath(new URL('../../src', import.meta.url))));
  assert.deepEqual(unusedAccess(imports), [], 'Retirer les dérogations devenues inutiles');
  const common = [...included].filter(name => name.startsWith('formats/'));
  assert.ok(common.includes('formats/tournoi.js'));
  for (const name of common) {
    for (const dependency of imports.get(name)?.keys() ?? []) {
      assert.ok(!dependency.startsWith('legacy/'), name + ' → ' + dependency);
    }
  }
  for (const name of ['detection/autonomie.js','detection/libelles.js','detection/triplets.js',
    'abilities/limites-texte.js','abilities/listes-libres.js',
    'abilities/effets-explicites.js','abilities/texte-brut.js','abilities/bonus-replies.js']) {
    assert.ok(included.has(name));
    for (const dependency of imports.get(name)?.keys() ?? []) {
      assert.ok(!['legacy/adresses.js','legacy/ciblage.js'].includes(dependency),name+' → '+dependency);
    }
  }
  const reduced = new Map(imports);
  reduced.delete('core/lecture.js');
  assert.deepEqual(unusedAccess(reduced), ['core/lecture.js → legacy/adresses.js • withArchiveRules']);
});

test('Architecture • les reprises historiques restent orchestrées par leurs points d’entrée', () => {
  const { imports } = assemble(sources(fileURLToPath(new URL('../../src', import.meta.url))));
  const entrypoints = new Map([
    ['core/lecture.js', ['legacy/adresses.js', 'legacy/reprise.js']],
    ['core/message.js', ['legacy/durees.js', 'legacy/preparation.js']],
    ['core/conversion.js', ['legacy/normalisation.js']]
  ]);
  for (const [file, dependencies] of imports) {
    if (!file.startsWith('core/')) continue;
    for (const provider of dependencies.keys()) {
      if (!provider.startsWith('legacy/')) continue;
      assert.ok(entrypoints.get(file)?.includes(provider),
        file + ' → ' + provider + ' • regrouper la règle dans la phase de lecture correspondante');
    }
  }
});
