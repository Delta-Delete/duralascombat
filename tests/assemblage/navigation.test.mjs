import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { inventaire } from './inventaire.mjs';

// Les guides utilisent des liens Markdown relatifs et des titres simples.
// Vérifier aussi les renvois à une rubrique quand on déplace un bilan.
test('Guides • liens locaux valides et adresses complètes des sujets du forum', () => {
  const root = new URL('../../', import.meta.url);
  const documents = inventaire(root).guides;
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
      // Forumactif sert une erreur 404 pour un numéro de sujet sans titre.
      if (/^(?:www\.)?lemondededuralas\.org$/.test(file.hostname) && /^\/t\d+(?:p\d+)?\/?$/.test(file.pathname))
        broken.push(href.slice(root.href.length) + ' → ' + link);
      if (file.protocol !== 'file:') continue;
      const anchor = decodeURIComponent(file.hash.slice(1));
      file.hash = file.search = '';
      if (!file.href.startsWith(root.href) || !existsSync(file) || (anchor && headers.has(file.href) && !headers.get(file.href).has(anchor)))
        broken.push(href.slice(root.href.length) + ' → ' + link);
    }
  }
  assert.deepEqual(broken, []);
});
