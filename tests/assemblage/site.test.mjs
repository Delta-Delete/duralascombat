import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { inventaire } from './inventaire.mjs';
import { versionMoteur } from '../../scripts/versions.mjs';
import { setImmediate as tick } from 'node:timers/promises';
import { Script } from 'node:vm';
import { JSDOM, requestInterceptor, VirtualConsole } from 'jsdom';
import { config, read } from '../helpers.mjs';
import { parseHTML } from '../dom.mjs';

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

// Conserver le chemin de l'accueil. Une URL de sujet du forum masquerait
// une régression qui déclenche le pilote à la place du moteur d'aperçu.
async function accueil(t, { query = '', panne = '' } = {}) {
  const base = 'https://site.invalid/duralascombat/';
  const fichiers = new Map([
    ['config.json', 'application/json'], ['data/portraits.json', 'application/json'],
    ['moteur.js', 'application/javascript'], ['hud.css', 'text/css']
  ]);
  function servir(input) {
    const url = new URL(input, base);
    const path = url.href.slice(base.length).split('?')[0];
    if (!url.href.startsWith(base) || !fichiers.has(path) || path === panne) {
      return new Response('', { status: 404 });
    }
    return new Response(read(path), { headers: { 'Content-Type': fichiers.get(path) + '; charset=utf-8' } });
  }
  const erreurs = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', e => erreurs.push(e.message));
  const { window } = new JSDOM(read('index.html'), {
    url: base + query, virtualConsole, runScripts: 'dangerously',
    resources: { interceptors: [requestInterceptor(req => servir(req.url))] },
    beforeParse(w) { w.fetch = async input => servir(input); }
  });
  t.after(() => window.close());
  const get = id => window.document.getElementById(id);
  const original = get('combat').innerHTML;
  for (let i = 0; i < 100 && get('status').textContent.startsWith('Chargement'); i++) await tick();
  assert.doesNotMatch(get('status').textContent, /^Chargement/);
  assert.deepEqual(erreurs, []);
  return { get, original };
}

test('Accueil • le duel affiche deux cartes et revient au message original', async t => {
  const { get, original } = await accueil(t);
  const cartes = () => get('combat').querySelectorAll('[data-fdc]').length;
  assert.equal(cartes(), 2, get('status').textContent);
  assert.equal(get('draw').disabled, false);
  get('native').click();
  assert.equal(get('combat').innerHTML, original);
  assert.equal(get('native').getAttribute('aria-pressed'), 'true');
  get('draw').click();
  assert.equal(cartes(), 2);
  assert.equal(get('draw').getAttribute('aria-pressed'), 'true');
});

test('Accueil • le message reste lisible sans registre ou avec ?hud=off', async t => {
  for (const options of [{ panne: 'data/portraits.json' }, { query: '?hud=off' }]) {
    const { get, original } = await accueil(t, options);
    assert.equal(get('draw').disabled, true);
    assert.equal(get('combat').innerHTML, original);
    assert.equal(get('native').getAttribute('aria-pressed'), 'true');
  }
});

test('Les scripts distribués compilent et les identifiants HTML sont uniques par page', () => {
  const {pages, scripts} = inventaire();
  for (const path of scripts) new Script(read(path), {filename:path});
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

// Résoudre comme Pages sous le nom du dépôt, y compris les renvois SVG
// et les chemins de dossier. Le serveur ne corrige pas un fichier déplacé.
function liensLocaux(pages, fichiers, version) {
  const base = new URL('https://delta-delete.github.io/duralascombat/');
  const erreurs = [];
  for (const [path, document] of pages) {
    for (const el of document.querySelectorAll('[src],[href]')) {
      const ref = el.getAttribute('src') ?? el.getAttribute('href');
      const url = new URL(ref, new URL(path, base));
      if (url.origin !== base.origin) continue;
      const cible = decodeURIComponent(url.pathname.slice(base.pathname.length)) +
        (url.pathname.endsWith('/') ? 'index.html' : '');
      const id = decodeURIComponent(url.hash.slice(1));
      const asset = el.matches('script[src], link[rel~="stylesheet"]');
      if (!url.href.startsWith(base.href) || !fichiers.has(cible) ||
          (id && pages.has(cible) && !pages.get(cible).getElementById(id)) ||
          (asset && url.searchParams.get('v') !== version))
        erreurs.push(path + ' → ' + ref);
    }
  }
  return erreurs;
}

test('Site • les pages, les ancres et les ressources versionnées sont accessibles sous /duralascombat/', () => {
  const {pages, fichiers} = inventaire();
  const documents = new Map(pages.map(path => [path, parseHTML(read(path)).document]));
  assert.deepEqual(liensLocaux(documents, fichiers, versionMoteur(config.revision)), []);
});

test('Site • distinguer sous-dossier, ancre absente, sortie du dépôt et script périmé', () => {
  const page = parseHTML('<html><body><a href="../">Accueil</a><a href="#absente">Aide</a>' +
    '<a href="../../">Racine</a><a href="./perdu/">Suite</a>' +
    '<script src="../hud.js?v=1"></script><a href="https://forum.invalid/">Forum</a></body></html>');
  const pages = new Map([['a/index.html', page.document]]);
  const fichiers = new Set(['index.html', 'a/index.html', 'hud.js']);
  assert.deepEqual(liensLocaux(pages, fichiers, '2'),
    ['#absente', '../../', './perdu/', '../hud.js?v=1'].map(ref => 'a/index.html → ' + ref));
});
