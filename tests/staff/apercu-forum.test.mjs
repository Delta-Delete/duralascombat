import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apercu } from '../../scripts/apercu-forum.mjs';
import { config, read } from '../helpers.mjs';

const topic = 'https://www.lemondededuralas.org/t6920-duel';
const base = 'https://delta-delete.github.io/duralascombat/';
const v = '?v=' + config.revision;

async function session() {
  let serve, current = topic;
  const frame = {}, logs = [];
  const page = {
    mainFrame: () => frame, url: () => current,
    route(mask, handler) { assert.equal(mask, base + '**'); serve = handler }
  };
  await apercu(page, entry => logs.push(entry));
  return {
    logs,
    async request(file, { url = topic, method = 'GET', subframe = false } = {}) {
      current = url;
      return serve({
        request: () => ({ url: () => base + file, method: () => method, frame: () => subframe ? {} : frame }),
        fallback: () => 'normal', abort: () => 'refus',
        fulfill(response) {
          assert.equal(response.body.toString(), read(file.split('?')[0]));
          assert.equal(response.headers['cache-control'], 'no-store');
          assert.equal(response.headers['access-control-allow-origin'], new URL(topic).origin);
        }
      });
    }
  };
}

test('Aperçu • seul le HUD du sujet prend les fichiers locaux, avec la bonne révision', async () => {
  const { request, logs } = await session();
  for (const path of ['config.json', 'hud.js' + v, 'moteur.js' + v, 'hud.css' + v, 'data/portraits.json' + v, 'assets/vahresh.svg?v=decor']) {
    await request(path, { url: topic + '?suivi=oui' });
  }
  assert.equal(logs.length, 6);
  assert.ok(logs.every(entry => entry.startsWith(config.revision) && !entry.includes('?')));
  await request('styles/diagnostic.css' + v, { url: topic + '?hud=diagnostic' });
  assert.equal(logs.at(-1), config.revision + ' · styles/diagnostic.css');
  assert.equal(await request('styles/diagnostic.css?v=ancien'), 'refus');
  assert.equal(await request('moteur.js?v=ancien'), 'refus');
  assert.equal(await request('hud.js?v=ancien'), 'refus');
  assert.equal(logs.length, 10);
  assert.ok(logs.slice(7).every(entry => entry.startsWith('Révision inattendue')));
});

test('Aperçu • aucune substitution sur les autres pages, sous-cadres, portraits et écritures', async () => {
  const { request, logs } = await session();
  for (const url of ['https://ailleurs.invalid/t6920', 'https://www.lemondededuralas.org/login',
    'https://www.lemondededuralas.org/tags', 'https://www.lemondededuralas.org/t6920test',
    'https://www.lemondededuralas.org.example.org/t6920']) {
    assert.equal(await request('config.json', { url }), 'normal');
  }
  for (const path of ['webp/test.webp', 'forumactif.js', 'editeur/', 'src/core/pilote.js']) {
    assert.equal(await request(path), 'normal');
  }
  assert.equal(await request('config.json', { subframe: true }), 'normal');
  assert.equal(await request('config.json', { method: 'POST' }), 'normal');
  assert.deepEqual(logs, []);
});
