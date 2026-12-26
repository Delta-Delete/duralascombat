import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { noms, selection } from '../scripts/test-domaine.mjs';

test('Tests par domaine • chaque suite du clone figure dans au moins un domaine', () => {
  const fichiers = readdirSync(new URL('./', import.meta.url));
  const index = new Set(selection(fichiers, noms));
  const manquants = fichiers.filter(f => f.endsWith('.test.mjs') && !index.has(f));
  assert.deepEqual(manquants, [], 'Classer les nouvelles suites dans scripts/test-domaine.mjs ' + manquants.join(', '));
});

test('Tests par domaine • conserver les phases, dédupliquer les suites et refuser un choix inconnu', () => {
  const fichiers = ['phase57-editeur.test.mjs', 'profils.test.mjs', 'stats.test.mjs', 'editeur.mjs', 'editeur.test.mjs'];
  assert.deepEqual(selection(fichiers, ['staff', 'portraits', 'staff']),
    ['editeur.test.mjs', 'phase57-editeur.test.mjs', 'profils.test.mjs']);
  assert.throws(() => selection(fichiers, ['staff', 'indéfini']), /Domaine inconnu/);
});

// Les guides utilisent des liens Markdown relatifs et des titres simples.
// Vérifier aussi les renvois à une rubrique quand on déplace un bilan.
test('Guides • les renvois locaux mènent à un fichier ou à une rubrique existante', () => {
  const root = new URL('../', import.meta.url);
  const documents = ['README.md'];
  for (const dir of ['docs', 'src', 'tests', 'styles', 'outils']) {
    for (const name of readdirSync(new URL(dir + '/', root), {recursive:true})) {
      if (name.endsWith('.md')) documents.push(dir + '/' + name.replaceAll('\\', '/'));
    }
  }
  const headers = new Map();
  for (const path of documents) {
    const body = readFileSync(new URL(path, root), 'utf8');
    const titles = [...body.matchAll(/^#{1,6} (.+)$/gm)].map(([, title]) =>
      title.toLowerCase().replace(/[^\p{L}\p{N}_ -]/gu, '').replaceAll(' ', '-'));
    headers.set(new URL(path, root).href, new Set(titles));
  }
  const broken = [];
  for (const href of headers.keys()) {
    const body = readFileSync(new URL(href), 'utf8').replace(/^```[^\n]*\n[^]*?^```$/gm, '');
    for (const [, link] of body.matchAll(/\]\(([^)\s]+)\)/g)) {
      const file = new URL(link, href);
      if (file.protocol !== 'file:') continue;
      const anchor = decodeURIComponent(file.hash.slice(1));
      file.hash = '';
      if (!existsSync(file) || (anchor && headers.has(file.href) && !headers.get(file.href).has(anchor)))
        broken.push(href.slice(root.href.length) + ' → ' + link);
    }
  }
  assert.deepEqual(broken, []);
});
