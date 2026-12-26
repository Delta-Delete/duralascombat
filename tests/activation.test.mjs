import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as flush } from 'node:timers/promises';
import { parseHTML, DOMParser } from './dom.mjs';

// Exécuter les deux scripts livrés au navigateur, sans réseau ni réécriture du moteur.
const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const launch = new Function('window', 'document', 'fetch', 'location', read('forumactif.js'));
const loadHUD = new Function('window', 'document', 'fetch', 'location', 'DOMParser', 'console', read('hud.js'));
const css = read('hud.css');
const config = JSON.parse(read('config.json'));
const forum = 'https://www.lemondededuralas.org';
const assets = 'https://delta-delete.github.io/duralascombat/';
const directory = '/f332-fiche-de-statistiques';
const topic = '/t6920-test';
const preview = topic + '?hud=essai';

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

function paged(target) {
  return page => page === target ? entry() :
    entry('', page) + `<a href="/f332p${25 * page}-fiche-de-statistiques">Suivante</a>`;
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
  async function fetch(url) {
    requests.push(String(url));
    const file = String(url).replace(assets, '').split('?')[0];
    if (input.fail === file) throw new Error('interruption simulée');
    if (file.startsWith('/f332')) {
      pages++;
      const html = typeof input.list === 'function' ? input.list(pages) : input.list ?? entry();
      return { ok: !input.refused, text: async () => '<html><body>' + html + '</body></html>' };
    }
    if (file === 'config.json') return { ok: true, json: async () => cfg };
    if (file === 'hud.css') return { ok: true, text: async () => input.emptyCSS ? '' : css };
    if (file === 'data/portraits.json') {
      const first = registry.portraits[0];
      return { ok: true, json: async () => input.duplicate ? { version: 1, portraits: [first, first] } : registry };
    }
    throw new Error('Ressource inattendue ' + file);
  }

  const scope = { AbortController, fetch };
  const append = document.head.appendChild.bind(document.head);
  document.head.appendChild = script => {
    append(script);
    if (script.localName === 'script') {
      requests.push(script.src);
      queueMicrotask(() => {
        if (input.fail === 'hud.js') return script.onerror();
        document.currentScript = script;
        loadHUD(scope, document, fetch, location, DOMParser, log);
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
  if (input.interrupt) assert.ok(interrupted, 'Le premier message devait déjà être rendu');
  if (input.repeat) {
    start();
    await flush();
  }
  return { document, scope, requests, warnings, original, nodes, cfg };
}

// Étape atteinte dans la chaîne de chargement, même si aucune fiche n’apparaît.
const skipped = { stage: 'none' };
const disabled = { stage: 'config' };
const excluded = { stage: 'engine' };
const native = { stage: 'resources' };
const marked = { ...excluded, pages: 1 };
const duel = { names: ['Holith', 'Mammouth'], titles: 1, legends: 1 };
const ordinary = { names: ['Holith'], pages: 1, titles: 1, legends: 1 };
const titleOnly = { pages: 1, titles: 1 };

function check(label, input = {}, expected = duel) {
  test(label, async () => {
    const { document, scope, requests, warnings, original, nodes, cfg } = await render(input);
    const { stage = 'resources', pages = 0, names = [], titles = 0, legends = 0 } = expected;
    const active = names.length > 0 || titles > 0;
    const versioned = name => assets + name + '?v=' + cfg.revision;
    const wanted = [];
    if (stage !== 'none') wanted.push(assets + 'config.json');
    if (stage === 'engine' || stage === 'resources') wanted.push(versioned('hud.js'));
    for (let i = 0; i < pages; i++) wanted.push(i ? `/f332p${25 * i}-fiche-de-statistiques` : directory);
    if (stage === 'resources') wanted.push(versioned('hud.css'), versioned('data/portraits.json'));
    assert.deepEqual(requests.sort(), wanted.sort(), 'Ressources, révision, pagination et chargement unique');
    assert.equal(warnings.length, expected.warning ? 1 : 0, warnings.join(' • '));
    if (expected.warning instanceof RegExp) assert.match(warnings[0], expected.warning);

    const query = selector => [...document.querySelectorAll(selector)];
    assert.equal(query('head script').length, 0, 'Suppression du script de chargement');
    assert.equal(query('head style[data-duralas-pilote]').length, Number(active));
    assert.equal(query('[data-fdc]').length, names.length);
    assert.deepEqual(query('[data-fdc] .fdc-head > strong').map(n => n.textContent), names);
    assert.equal(query('.fdc-art img').length, names.length);
    assert.equal(query('[data-fdc-title]').length, titles);
    assert.equal(query('[data-fdc-legend]').length, legends);
    assert.equal(query('blockquote [data-fdc], blockquote [data-fdc-title]').length, 0);
    assert.equal(Boolean(scope.DuralasHUD), active, 'Activation du moteur');
    if (active) {
      for (const root of query('.postbody')) scope.DuralasHUD.restore(root);
    }

    assert.equal(document.body.outerHTML, original, 'HTML original après refus ou restauration');
    const after = query('body *');
    assert.equal(after.length, nodes.length);
    assert.ok(after.every((node, i) => node === nodes[i]), 'Identité et ordre des éléments restaurés');
  });
}

check('Combat standard');
check('Démarrage à la fin du chargement', { pending: true });
check('Lancements répétés pendant et après le chargement', { repeat: true });
for (const path of ['/t6920p25-test', preview, '/t999999-combat', '/t1', '/t1p25/']) {
  check('URL admise ' + path, { path });
}
for (const path of ['/t6920-test?hud=off', '/privmsg', '/post', '/f332-fiche', '/t6920autre', '/t6920-test?x=3&hud=off']) {
  check('Arrêt immédiat ' + path, { path }, skipped);
}
for (const path of ['/t556-bestiaire', '/t556p25-bestiaire']) {
  check('Bestiaire exclu ' + path, { path }, excluded);
}
for (const [mode, path, result] of [
  ['off', topic, disabled], ['off', preview, disabled],
  ['essai', preview, duel], ['essai', topic, disabled], ['essai', '/t7777-test?hud=essai', disabled],
  ['sujets', topic, duel], ['sujets', '/t7777-test', disabled], ['inconnu', topic, disabled],
]) {
  check('Mode ' + mode + ' · ' + path, { cfg: { mode }, path }, result);
}

const protectedForums = [2, 67, 46, 342];
for (const id of protectedForums) {
  check('Section exclue f' + id, { nav: nav(id) }, excluded);
  check('Parent exclu f' + id, { nav: nav(id, 810) }, excluded);
  check('Lien absolu exclu f' + id, { nav: nav(id).replace('href="/', 'href="' + forum + '/') }, excluded);
}
for (const id of [20, 670, 460, 3421]) check('Section admise f' + id, { nav: nav(id) });
check('Lien de navigation dans un message', { html: nav(2) + combat });
check('Sans fil d’Ariane', { html: combat });
check('Stàralas sans exclusion générale', {
  nav: '<span class="nav"><a class="nav" href="/c11-objectif-staralas">Stàralas</a>' +
    '<a class="nav" href="/f242-systeme-solaire-de-staralas">Système</a></span>',
});
check('Le sujet t5560 reste distinct de t556', { path: '/t5560-test' });
check('Combat suivi d’une citation', { raw: post(combat) + post('<blockquote>' + combat + '</blockquote>', 2000) });
check('Deux combats distincts', { raw: post(combat) + post(combat, 2000) }, {
  names: [...duel.names, ...duel.names], titles: 2, legends: 2,
});

check('Configuration inaccessible', { fail: 'config.json' }, disabled);
check('Script inaccessible', { fail: 'hud.js' }, excluded);
for (const fail of ['hud.css', 'data/portraits.json']) {
  check('Ressource inaccessible · ' + fail, { fail }, { ...native, warning: /interruption simulée/ });
}
check('Feuille de style vide', { emptyCSS: true }, { ...native, warning: true });
check('Registre ambigu', { duplicate: true }, { ...native, warning: true });
check('Révision invalide', { cfg: { revision: 'test/' } }, disabled);
check('Schéma invalide', { cfg: { schema: 0 } }, disabled);
check('Une erreur au deuxième message restaure la page entière en 4.20', {
  raw: post(combat) + post(combat, 2000) + post(combat, 3000), interrupt: true,
}, { ...native, warning: /incident dans la deuxième réponse/ });

check('Récit ordinaire', { html: 'Tour 1, combat ouvert.' }, excluded);
check('Titre sans fiche', { html: title }, excluded);
check('Triplet sans repère', { html: actor() }, native);
check('Fiche sans combat hors annuaire', { html: sheet }, native);
for (const [label, tag] of [
  ['Exclusion explicite', 'div data-fdc-ignore'], ['Bestiaire', 'div class="bestiaire-fiche"'],
  ['Signature', 'div class="signature_div"'], ['Profil', 'div class="postprofile"'], ['Code', 'code'],
  ['Citation', 'blockquote'], ['Spoiler', 'div class="spoiler_content"'], ['Éditeur', 'div contenteditable="true"'],
]) {
  check(label, { html: `<${tag}>${combat}</${tag.split(' ')[0]}>` }, native);
}

check('f332 · fiche ordinaire', inDirectory, ordinary);
check('f332 · titre seul', { ...inDirectory, html: '<div class="titre">Fiche de K.</div>' }, titleOnly);
check('f332 · fiche sans titre', { ...inDirectory, html: actor() }, { ...ordinary, titles: 0 });
check('f332 · sujet absent', { ...inDirectory, list: entry('', 7) }, marked);
check('f332 · réponse HTTP en échec', { ...inDirectory, refused: true }, marked);
check('f332 · entrée en double', { ...inDirectory, list: entry() + entry() }, marked);
check('f332 · lien dans un message', { html: nav(332) + sheet }, native);
check('f332 · autre forum plus profond', { ...inDirectory, nav: nav(332, 999) }, native);
check('f332 · fils contradictoires', { ...inDirectory, nav: nav(332) + nav(999) }, native);
check('f332 · sujet paginé', { ...inDirectory, path: '/t6920p25-test' }, ordinary);
check('f332 · détection normale d’un combat hors section', { nav: nav(119), html: combat });
check('f332 · exclusion du titre cité', {
  ...inDirectory,
  html: '<blockquote><div class="titre">Préserver</div></blockquote><div class="titre">Fiche</div>',
}, titleOnly);
check('f332 · répertoire inaccessible', { ...inDirectory, fail: directory }, {
  ...marked, warning: /interruption simulée/,
});

const badges = ['IMPORTANT', 'CRIÉE PUBLIQUE', 'Annonce'];
for (const badge of badges) {
  check('f332 · ' + badge, { ...inDirectory, list: entry(`<strong>${badge}</strong>`) }, marked);
  check('f332 · véritable combat marqué ' + badge, {
    ...inDirectory, html: combat, list: entry(`<b>${badge}</b>`),
  }, marked);
}
for (const pages of [2, 12]) {
  check('f332 · fiche en page ' + pages, { ...inDirectory, list: paged(pages) }, { ...ordinary, pages });
}

// Neuf écarts de l’audit. Ils doivent reproduire exactement la 4.20 pendant le découpage.
// Lors du correctif, déplacer chaque cas vers le groupe normal et exiger le comportement visé.
for (const id of protectedForums) {
  check('Écart 4.20 · exclusion contournée par le fil paginé f' + id, { nav: nav(id + 'p25') }, duel);
}
check('Écart 4.20 · lien hors fil bloquant un combat autorisé', {
  nav: '<a class="nav" href="/f2-infos">Lire aussi</a>',
}, excluded);
for (const badge of badges) {
  check('Écart 4.20 · fiche spéciale admise avec marque dans h2 · ' + badge, {
    ...inDirectory, list: entry('', 6920, `<strong>${badge}</strong>`),
  }, ordinary);
}
check('Écart 4.20 · fiche introuvable après le plafond de douze pages', {
  ...inDirectory, list: paged(13),
}, { ...marked, pages: 12 });
