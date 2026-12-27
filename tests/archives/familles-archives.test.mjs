import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { inventaire, registre } from '../../scripts/familles-archives.mjs';

test('Familles • chaque règle a une seule cause et le rapport est reproductible sans les corpus', () => {
  const tableau = registre();
  const rapport = inventaire(tableau);
  const couples = new Set(tableau.flatMap(([t, ids]) => ids.map(id => t + '/' + id)));
  assert.equal(rapport.total.adresses, couples.size);
  assert.equal(rapport.total.sujets, new Set(tableau.map(([sujet]) => sujet)).size);
  assert.deepEqual(new Set(rapport.parRegle.map(r => r.nom)), new Set(tableau.flatMap(g => g.slice(2))));
  assert.equal(rapport.total.associations, tableau.reduce((n, [,ids,...r]) => n + ids.length * r.length, 0));
  for (const champ of ['associations', 'regles']) {
    assert.equal(rapport.parFamille.reduce((n, f) => n + f[champ], 0), rapport.total[champ]);
  }
  assert.equal(Object.values(rapport.cumuls).reduce((a,b) => a+b, 0), rapport.total.plusieursRegles);
  assert.equal(rapport.total.dansCorpus, undefined);
  const script = fileURLToPath(new URL('../../scripts/familles-archives.mjs', import.meta.url));
  assert.deepEqual(JSON.parse(execFileSync(process.execPath, [script, '--json'])), rapport);
});

test('Familles • compter une adresse une fois par famille et ne jamais confondre deux sujets', () => {
  const exemple = [
    [10,[1,2],'a','b'],
    [10,[3],'b','a'],
    [20,[1],'a','b','c']
  ];
  const familles = { Alpha:'a b', Beta:'c' };
  const corpus = new Set(['10/1', '20/2', '30/3']);
  const rapport = inventaire(exemple, familles, corpus);
  assert.deepEqual(rapport.total, {
    sujets:2, adresses:4, dansCorpus:1, regles:3, associations:9,
    plusieursRegles:4, plusieursFamilles:1, reglesSurPlusieursSujets:2, reglesDansCorpus:2
  });
  assert.deepEqual(rapport.parFamille, [
    { famille:'Alpha', regles:2, sujets:2, adresses:4, dansCorpus:1, associations:8 },
    { famille:'Beta', regles:1, sujets:1, adresses:1, dansCorpus:0, associations:1 }
  ]);
  assert.deepEqual(rapport.cumuls, {'a + b':3,'a + b + c':1});
  assert.equal(rapport.parRegle.find(r => r.nom === 'a').cumuls, 4);
  assert.equal(inventaire(exemple, familles, new Set()).total.dansCorpus, 0);
});

test('Familles • un ajout non classé, une suppression ou un doublon doivent être visibles en CI', () => {
  const exemple = [[10,[1],'a']];
  assert.throws(() => inventaire(exemple, {}), /à classer/);
  assert.throws(() => inventaire(exemple, {Alpha:'a b'}), /sans règle/);
  assert.throws(() => inventaire(exemple, {Alpha:'a',Beta:'a'}), /deux fois/);
  assert.throws(() => inventaire([...exemple, ...exemple], {Alpha:'a'}), /Adresse répétée/);
  for (const groupe of [[0,[1],'a'],[10,[],'a'],[10,[0],'a'],[10,[1]],[10,[1],'a','a']]) {
    assert.throws(() => inventaire([groupe], {Alpha:'a'}), /Groupe invalide/);
  }
});
