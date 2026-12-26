import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { parseHTML } from '../dom.mjs';

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
const config = JSON.parse(read('config.json'));

// Exécuter les scripts livrés avec les pages, sans extraire de fonctions par
// leurs numéros de ligne. Seule la simulation locale est exposée comme fetch.
function page(name, fetch) {
  const { document } = parseHTML(read(name + '/index.html'));
  const window = {
    document, location: new URL('https://test.invalid/' + name + '/'), fetch,
    URL, URLSearchParams, TextEncoder, TextDecoder, AbortController,
    setTimeout, clearTimeout, addEventListener() {}
  };
  window.window = window;
  for (const script of document.querySelectorAll('script:not([src])')) {
    runInNewContext(script.textContent, window, { filename: name + '/index.html' });
  }
  return window;
}

describe('Installation Forumactif', () => {
  function installer() {
    const { document } = page('installation');
    return id => document.getElementById(id);
  }

  async function load(get, cfg) {
    const input = get('file');
    Object.defineProperty(input, 'files', { configurable: true, value: [new Blob([JSON.stringify(cfg)])] });
    await input.onchange();
  }

  test('Le lanceur généré correspond au fichier du dépôt, caractère pour caractère', () => {
    const get = installer();
    assert.equal(get('downloadLauncher').disabled, false);
    assert.equal(get('launcher').value, read('forumactif.js'));
  });

  test('L’import restitue tous les réglages publiés et un fichier invalide les laisse intacts', async () => {
    const get = installer();
    await load(get, config);
    assert.deepEqual(JSON.parse(get('json').value), config);
    assert.equal(get('downloadConfig').disabled, false);
    await load(get, { ...config, revision: 'version invalide/' });
    assert.deepEqual(JSON.parse(get('json').value), config);
    assert.match(get('loadStatus').textContent, /incompatible/);
  });

  test('Le démarrage et la réinitialisation reprennent la version du moteur, l’import conserve sa révision', async () => {
    const get = installer();
    const initial = JSON.parse(get('json').value);
    assert.equal(initial.revision, config.revision.replace(/-p[a-f0-9]{16}$/, ''));
    assert.equal(get('revision').value, initial.revision);
    assert.equal(get('versionMoteur').textContent, initial.revision);
    assert.equal(get('downloadConfig').disabled, false);
    const custom = {schema:1, mode:'essai', revision:'autre-p0123456789abcdef', sujets:[321,765]};
    await load(get, custom);
    assert.deepEqual(JSON.parse(get('json').value), custom);
    get('reset').click();
    assert.deepEqual(JSON.parse(get('json').value), initial);
    assert.equal(get('downloadConfig').disabled, false);
  });
});

// Le relevé embarqué est distinct des portraits du registre. Sa taille devra
// être revue explicitement lors du prochain renouvellement des références.
test('Maintenance • relevé embarqué de la 4.20 et repli si le registre est indisponible', async () => {
  const app = page('maintenance', async () => new Response(null, { status: 503 }));
  await app.DuralasSuiviPret;
  assert.equal(app.ReleveHUD.joueurs.length, 124);
  assert.equal(app.ReleveHUD.creatures.length, 212);
  assert.equal(app.document.getElementById('title').textContent, 'Registre indisponible');
  assert.equal(app.document.getElementById('run').disabled, false);
});

const endpoint = 'https://api.github.com/repos/Delta-Delete/duralascombat/';
const message = 'Dùralas · Portraits · simulation locale';
const before = 'a'.repeat(40), after = 'b'.repeat(40), concurrent = 'e'.repeat(40);
const oldTree = 'c'.repeat(40), newTree = 'd'.repeat(40);
const settings = { schema: 1, revision: '4.20', mode: 'forum', sujets: [110] };
const registry = { version: 1, portraits: [], opacity: 38 };
const nextConfig = { ...settings, revision: '4.20-p0000000000001111' };
const nextRegistry = { ...registry, opacity: 34 };
const files = [
  { path: 'config.json', text: JSON.stringify(nextConfig) },
  { path: 'data/portraits.json', text: JSON.stringify(nextRegistry) }
];

// Chaque scénario dispose de branches, de réponses et d'un journal isolés.
// Les lectures portent sur le commit demandé, y compris lors de la reprise.
async function repository(t, options = {}) {
  const refs = { main: options.main ?? before, 'gh-pages': options.pages ?? before };
  const writes = [], unexpected = [];
  let interrupt = options.interrupt;
  const responses = new Map([
    ['contents/config.json?ref=' + before, settings],
    ['contents/data/portraits.json?ref=' + before, registry],
    ['contents/config.json?ref=' + after, nextConfig],
    ['contents/data/portraits.json?ref=' + after, nextRegistry]
  ]);

  async function simulate(url, { method = 'GET', body } = {}) {
    const address = String(url);
    if (address === 'https://test.invalid/data/fiches.json') return Response.json({ version: 1, fiches: {} });
    if (address === 'https://test.invalid/data/portraits.json') return Response.json(registry);

    const path = address.startsWith(endpoint) ? address.slice(endpoint.length) : address;
    if (method === 'GET') {
      if (path === 'commits/gh-pages') return Response.json({ sha: refs['gh-pages'] });
      if (path === 'commits/main') {
        return Response.json({
          sha: refs.main,
          commit: { tree: { sha: refs.main === before ? oldTree : newTree }, message: options.subject ?? message },
          parents: [{ sha: refs.main === before ? '0'.repeat(40) : before }],
          files: files.map(file => ({ filename: file.path, status: 'modified' }))
        });
      }
      if (responses.has(path)) return Response.json(responses.get(path));
    } else {
      writes.push({ method, path, data: JSON.parse(body) });
      if (method === 'POST' && path === 'git/trees') return Response.json({ sha: newTree });
      if (method === 'POST' && path === 'git/commits') {
        if (options.race) refs.main = refs['gh-pages'] = concurrent;
        return Response.json({ sha: after });
      }
      const branch = /^git\/refs\/heads\/(main|gh-pages)$/.exec(path)?.[1];
      if (method === 'PATCH' && branch) {
        if (branch === 'gh-pages' && interrupt) {
          interrupt = false;
          return Response.json(null, { status: 409 });
        }
        refs[branch] = JSON.parse(body).sha;
        return Response.json({ ref: 'refs/heads/' + branch, object: { sha: refs[branch] } });
      }
    }
    unexpected.push(method + ' ' + address);
    return Response.json(null, { status: 404 });
  }

  t.after(() => {
    assert.deepEqual(unexpected, [], 'Appels non prévus par la simulation');
    for (const call of writes.filter(call => call.method === 'PATCH')) {
      assert.deepEqual(call.data, { sha: after, force: false }, 'Chaque branche avance sans forçage');
    }
  });
  const app = page('editeur', simulate);
  await app.AtelierPret;
  const client = app.DuralasGit.connect('github_pat_' + 'SIMULATION_LOCALE');
  return { client, refs, writes };
}

describe('Publication des portraits • GitHub simulé', () => {
  test('Un seul commit est créé puis publié sur main et gh-pages dans cet ordre', async t => {
    const { client, refs, writes } = await repository(t);
    const snapshot = await client.read();
    assert.equal(snapshot.pending, false);
    const result = await client.publish(snapshot, files, message);
    assert.equal(result.sha, after);
    assert.deepEqual(refs, { main: after, 'gh-pages': after });
    assert.deepEqual(writes.map(item => item.path),
      ['git/trees', 'git/commits', 'git/refs/heads/main', 'git/refs/heads/gh-pages']);
    assert.deepEqual(writes[0].data, {
      base_tree: oldTree,
      tree: files.map(file => ({ path: file.path, mode: '100644', type: 'blob', content: file.text }))
    });
    assert.deepEqual(writes[1].data, { tree: newTree, parents: [before], message });
  });

  test('Une modification isolée de gh-pages bloque la publication', async t => {
    const { client, writes } = await repository(t, { pages: after });
    await assert.rejects(client.read(), /divergé/);
    assert.deepEqual(writes, []);
  });

  test('Après interruption, la reprise avance uniquement gh-pages sans recréer de commit', async t => {
    const { client, refs, writes } = await repository(t, { interrupt: true });
    const snapshot = await client.read();
    await assert.rejects(client.publish(snapshot, files, message), /gh-pages/);
    assert.deepEqual(refs, { main: after, 'gh-pages': before });
    const pending = await client.read();
    assert.equal(pending.pending, true);
    assert.equal(pending.config.revision, nextConfig.revision);
    assert.equal(pending.registry.opacity, nextRegistry.opacity);
    const result = await client.finish(pending);
    assert.equal(result.sha, after);
    assert.deepEqual(refs, { main: after, 'gh-pages': after });
    assert.deepEqual(writes.map(item => item.path), [
      'git/trees', 'git/commits', 'git/refs/heads/main', 'git/refs/heads/gh-pages', 'git/refs/heads/gh-pages'
    ]);
  });

  test('Un changement concurrent après création du commit empêche les deux mises à jour', async t => {
    const { client, refs, writes } = await repository(t, { race: true });
    const snapshot = await client.read();
    await assert.rejects(client.publish(snapshot, files, message), /changé/);
    assert.deepEqual(refs, { main: concurrent, 'gh-pages': concurrent });
    assert.deepEqual(writes.map(item => item.path), ['git/trees', 'git/commits']);
  });

  test('Une demande de désactivation du HUD dans un lot de portraits est refusée avant écriture', async t => {
    const { client, writes } = await repository(t);
    const snapshot = await client.read();
    const changed = [{ path: 'config.json', text: JSON.stringify({ ...nextConfig, mode: 'off' }) }, files[1]];
    await assert.rejects(client.publish(snapshot, changed, message), /révision/);
    assert.deepEqual(writes, []);
  });

  test('Un déploiement incomplet du moteur ne peut pas être repris comme un lot de portraits', async t => {
    const { client, writes } = await repository(t, { main: after, subject: 'Mise à jour du HUD' });
    await assert.rejects(client.read(), /divergé/);
    assert.deepEqual(writes, []);
  });
});
