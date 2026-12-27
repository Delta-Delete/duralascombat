import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as flush } from 'node:timers/promises';
import { parseHTML, DOMParser } from '../dom.mjs';

// Exécuter les trois scripts livrés au navigateur, sans réseau ni réécriture du moteur.
const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
const launch = new Function('window', 'document', 'fetch', 'location', read('forumactif.js'));
const gate = new Function('window', 'document', 'location', read('hud.js'));
const loadHUD = new Function('window', 'document', 'fetch', 'location', 'DOMParser', 'console', 'setTimeout', read('moteur.js'));
const css = read('hud.css');
const config = JSON.parse(read('config.json'));
const forum = 'https://www.lemondededuralas.org';
const assets = 'https://delta-delete.github.io/duralascombat/';
const directory = '/f332-fiche-de-statistiques';
const topic = '/t6920-test';

function actor(name = 'Holith') {
  return `<strong class="géant">${name}</strong> : <strong class="vitalité">390</strong><br>` +
    '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">90</strong><br>' +
    '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">330</strong>';
}

const title = '<div class="titre">Combat contre deux mammouths</div>';
const combat = title + actor() + '<div class="combat-séparation">Contre</div>' + actor('Mammouth');
const sheet = '<div class="titre">Fiche de Test</div>' + actor();
const post = (body, id = 1000) => `<div id="p${id}" class="post"><div class="postbody"><div>${body}</div></div></div>`;
const nav = (...ids) => '<span class="nav">' +
  ids.map(id => `<a class="nav" href="/f${id}-test">Forum</a>`).join(' / ') + '</span>';
const inDirectory = { nav: nav(10, 332), html: sheet };

function entry(before = '', id = 6920, inside = '') {
  return `<div class="topictitle">${before}<h2 class="topic-title">${inside}` +
    `<a class="topictitle" href="/t${id}-test">Sujet</a></h2></div>`;
}

// Les données de test restent identiques si le staff change de mode ou de portraits.
const registry = {
  version: 1,
  portraits: ['Holith', 'Mammouth'].map(name => ({
    name, id: name.toLowerCase(), src: 'webp/' + name.toLowerCase() + '.webp',
    ratio: 1.5, x: 50, y: 28, zoom: 100, category: name === 'Holith' ? 'joueur' : 'bestiaire',
  })),
};

async function render(input) {
  const raw = input.raw ?? post(input.html ?? combat);
  const { document, window } = parseHTML('<html><head></head><body>' +
    (input.nav ?? '') + raw + '</body></html>');
  const location = new URL(input.path ?? topic, forum);
  const initialURL = location.href;
  if (input.canonical) {
    const link = document.createElement('link');
    link.rel = 'canonical';
    link.href = input.canonical;
    document.head.append(link);
  }
  Object.defineProperties(document, {
    location: { value: location },
    readyState: { value: input.pending ? 'loading' : 'complete', writable: true },
    currentScript: { value: null, writable: true },
  });
  const original = document.body.outerHTML;
  const nodes = [...document.querySelectorAll('body *')];
  const cfg = { ...config, mode: 'forum', sujets: [6920], ...input.cfg };
  const requests = [];
  const warnings = [];
  const log = { warn: (...args) => warnings.push(String(args.at(-1))) };
  let pages = 0;
  async function fetch(url, options) {
    requests.push(String(url));
    const file = String(url).replace(assets, '').split('?')[0];
    if (input.fail === file) throw new Error('interruption simulée');
    if (file.startsWith('/f332')) {
      pages++;
      if (input.directoryMove?.page === pages) location.href = new URL(input.directoryMove.to, location).href;
      if (input.interruptDirectory) {
        return new Promise((resolve, reject) => {
          options.signal.addEventListener('abort', () => reject(new Error('annuaire interrompu')), { once: true });
        });
      }
      const html = typeof input.list === 'function' ? input.list(pages) : input.list ?? entry();
      return { ok: !input.refused, text: async () => '<html><body>' + html + '</body></html>' };
    }
    if (file === 'config.json') {
      if (input.beforeConfig) location.href = new URL(input.beforeConfig, location).href;
      return { ok: true, json: async () => cfg };
    }
    if (file === 'hud.css') {
      if (input.navigate) location.pathname = input.navigate;
      if (input.offDuringLoad) location.search = '?hud=off';
      return { ok: true, text: async () => input.emptyCSS ? '' : css };
    }
    if (file === 'data/portraits.json') {
      const first = registry.portraits[0];
      return { ok: true, json: async () => input.duplicate ? { version: 1, portraits: [first, first] } : registry };
    }
    throw new Error('Ressource inattendue ' + file);
  }

  const scope = { AbortController, fetch };
  if (input.navigation) scope.performance = {
    getEntriesByType(type) {
      if (input.navigation === 'denied') throw Error('Mesures indisponibles');
      return type === 'navigation' ? [{ name: initialURL }] : [];
    }
  };
  let pauses = 0;
  if (input.pause) {
    let ms = 0;
    scope.performance = { now: () => (ms += 35) };
    scope.scheduler = { async yield() {
      pauses++;
      assert.ok(document.querySelector('#p1000 [data-fdc]'));
      assert.ok(!document.querySelector('#p2000 [data-fdc]'));
      if (input.pause !== true) location.href = new URL(input.pause, location).href;
    }};
  }
  const append = document.head.appendChild.bind(document.head);
  document.head.appendChild = script => {
    append(script);
    if (script.localName === 'script') {
      requests.push(script.src);
      queueMicrotask(() => {
        const path = new URL(script.src).pathname.split('/').at(-1);
        assert.ok(['hud.js','moteur.js'].includes(path));
        assert.equal(script.referrerPolicy,'no-referrer');
        assert.equal(script.crossOrigin,'anonymous');
        if (input.fail === path) return script.onerror();
        if (input.beforeBody && path === 'moteur.js') location.href = new URL(input.beforeBody, location).href;
        if (input.beforeEngine) location.href = new URL(input.beforeEngine, location).href;
        document.currentScript = script;
        // Déclencher le délai d’annuaire sans attendre 6,5 secondes ni modifier les horloges globales.
        if (path === 'hud.js') gate(scope,document,location);
        else loadHUD(scope, document, fetch, location, DOMParser, log, input.interruptDirectory ? queueMicrotask : setTimeout);
        document.currentScript = null;
        script.onload();
      });
    }
    return script;
  };

  let interrupted = false;
  if (input.interrupt) {
    // Une exception DOM au deuxième message survient après le rendu du premier.
    const second = document.querySelector('#p2000 .postbody');
    const query = second.querySelectorAll.bind(second);
    second.querySelectorAll = selector => {
      if (!interrupted && document.querySelector('#p1000 [data-fdc]')) {
        interrupted = true;
        throw new Error('incident dans la deuxième réponse');
      }
      return query(selector);
    };
  }

  const start = () => launch(scope, document, fetch, location);
  start();
  if (input.repeat) start();
  if (input.pending) {
    assert.deepEqual(requests, [], 'Le lancement doit attendre le DOM');
    document.readyState = 'interactive';
    document.dispatchEvent(new window.Event('DOMContentLoaded'));
  }
  // Toutes les réponses simulées se résolvent dans la file des microtâches.
  await flush();
  if (input.pause) assert.equal(pauses, 1);
  if (input.interrupt) assert.ok(interrupted, 'Le premier message devait déjà être rendu');
  if (input.repeat) {
    start();
    await flush();
  }
  return { document, scope, requests, warnings, original, nodes, cfg };
}

export {
  actor, assets, combat, config, css, directory, entry, forum, inDirectory, nav,
  post, read, render, sheet, title, topic
};
