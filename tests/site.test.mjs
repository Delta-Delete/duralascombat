import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { Script } from 'node:vm';
import { config, read } from './helpers.mjs';
import { parseHTML } from './dom.mjs';

test('La révision 4.20 ne doit pas servir un autre moteur sous la même clé de cache', () => {
  assert.equal(config.schema, 1);
  assert.ok(['forum', 'sujets', 'essai', 'off'].includes(config.mode));
  assert.match(config.revision, /^[a-zA-Z0-9._-]{1,80}$/);
  if (/^4\.20(?:-p[a-f0-9]+)?$/.test(config.revision)) {
    assert.equal(createHash('sha256').update(read('hud.js')).digest('hex'),
      '0bcae58e94150db32e4016447e2509899cb520f5f62701515d6a446ff149c0ce',
      'Moteur 4.20 modifié. Préparer une nouvelle révision avant diffusion.');
  }
});

test('Accueil et maintenance • les en-têtes ne figent aucune version du HUD', () => {
  for (const path of ['index.html', 'maintenance/index.html']) {
    const { document } = parseHTML(read(path));
    const header = document.querySelector('header')?.textContent;
    assert.match(header, /Dùralas/, path);
    assert.doesNotMatch(header, /\bV(?:ersion)?\s*\d/i, path);
  }
});

test('Les scripts distribués compilent et les identifiants HTML sont uniques par page', () => {
  const root = new URL('../', import.meta.url);
  const pages = [];
  function scan(dir) {
    for (const file of readdirSync(new URL(dir, root), {withFileTypes: true})) {
      if (file.name.startsWith('.') || ['node_modules','tests','src','scripts','coverage'].includes(file.name)) continue;
      const path = dir + file.name;
      if (file.isDirectory()) scan(path + '/');
      else if (file.name.endsWith('.html')) pages.push(path);
      else if (file.name.endsWith('.js')) new Script(read(path), {filename:path});
    }
  }
  scan('');
  assert.ok(pages.includes('editeur/index.html'));
  assert.ok(pages.includes('simulateur/index.html'));
  for (const path of pages) {
    const { document } = parseHTML(read(path));
    const ids = [...document.querySelectorAll('[id]')].map(e => e.id);
    assert.equal(ids.length, new Set(ids).size, path);
    for (const js of document.querySelectorAll('script:not([src])')) {
      if (!js.type || js.type === 'text/javascript') new Script(js.textContent, {filename:path});
    }
  }
});
