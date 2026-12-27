import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as flush } from 'node:timers/promises';
import { parseHTML, DOMParser } from '../dom.mjs';
import { preview as makePreview } from '../helpers.mjs';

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
    if (pages || stage === 'resources' || expected.body) wanted.push(versioned('moteur.js'));
    for (let i = 0; i < pages; i++) wanted.push(i ? `/f332p${25 * i}-fiche-de-statistiques` : directory);
    if (stage === 'resources') wanted.push(versioned('hud.css'), versioned('data/portraits.json'));
    assert.deepEqual(requests.sort(), wanted.sort(), 'Ressources, révision, pagination et chargement unique');
    assert.equal(warnings.length, expected.warning ? 1 : 0, warnings.join(' • '));
    if (expected.warning instanceof RegExp) assert.match(warnings[0], expected.warning);

    const query = selector => [...document.querySelectorAll(selector)];
    assert.equal(query('head script').length, 0, 'Suppression du script de chargement');
    assert.equal(query('head style[data-duralas-pilote]').length, Number(active));
    if (active) {
      const style = query('head style[data-duralas-pilote]')[0].textContent;
      const decor = css.match(/assets\/vahresh\.svg\?v=[0-9a-f]{16}/)[0];
      assert.ok(style.includes('url("' + assets + decor + '")'), 'Décor résolu depuis le site du HUD');
      assert.ok(!style.includes('url("assets/'), 'Aucun chemin relatif au forum');
    }
    assert.equal(query('[data-fdc]').length, names.length);
    assert.deepEqual(query('[data-fdc] .fdc-head > strong').map(n => n.textContent), names);
    assert.equal(query('.fdc-art img').length, names.length);
    assert.equal(query('[data-fdc-title]').length, titles);
    assert.equal(query('[data-fdc-legend]').length, legends);
    if (expected.notes) {
      assert.deepEqual(query('[data-fdc-legacy-note]').map(n => n.textContent), expected.notes);
    }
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
  check('Section paginée exclue f' + id, { nav: nav(id + 'p25') }, excluded);
  check('Lien absolu exclu f' + id, { nav: nav(id).replace('href="/', 'href="' + forum + '/') }, excluded);
}
for (const id of [20, 670, 460, 3421]) check('Section admise f' + id, { nav: nav(id) });
check('Lien de navigation dans un message', { html: nav(2) + combat });
check('Lien de navigation hors du fil', { nav: '<a class="nav" href="/f2-infos">Lire aussi</a>' });
check('Lien étranger vers une section de même numéro', { nav: nav(2).replace('/f2', 'https://ailleurs.invalid/f2') });
check('Lien non valide suivi d’un vrai forum exclu', {
  nav: nav(20, 2).replace('/f20-test', 'https://['),
}, excluded);
check('Parent paginé en adresse absolue avec paramètre et fragment', {
  nav: nav(67, 332).replace('/f67-test', forum + '/f67p50?test=1#suite'),
}, excluded);
check('Fil sans classe sur les liens', {
  nav: '<span class="nav"><a href="/f46p25-archives">Archives</a></span>',
}, excluded);
check('Chemin ressemblant à une section paginée', { nav: nav('2p25bis') });
check('Le sujet change pendant le chargement', { navigate: '/t7788-test' }, native);
check('Navigation • le titre change pendant le chargement des styles', {
  path: '/t6920p25-ancien', navigation: true, navigate: '/t6920p25-renomme'
});
check('Navigation • la page du même sujet change pendant le chargement des styles', {
  path: '/t6920p25-ancien', navigation: true, navigate: '/t6920p50-ancien'
}, native);
check('Navigation • une adresse ressemblante ne désigne plus un sujet', {
  navigate: '/t6920p25suite'
}, native);
check('Navigation • un sous-chemin ajouté au titre change de page', {
  navigate: '/t6920-test/suite'
}, native);
// Le lanceur installé a déjà retenu le sujet initial. Une mise à jour par
// history.pushState ou replaceState ne remplace ni le document ni le lanceur.
for (const stage of ['beforeConfig', 'beforeEngine']) {
  for (const mode of ['sujets', 'essai']) {
    const path = mode === 'essai' ? preview : topic;
    check('Navigation • ' + mode + ' • changement de sujet • ' + stage, {
      cfg: { mode }, path, navigation: true, [stage]: '/t7777-autre?hud=essai'
    }, excluded);
  }
  check('Navigation • sortie du sujet • ' + stage, { [stage]: '/f332-fiche-de-statistiques' }, excluded);
}
check('Navigation • la page initiale paginée reste admise avec un titre normalisé', {
  cfg: { mode: 'sujets' }, path: '/t6920p25-ancien', navigation: true,
  beforeEngine: '/t6920p25-renomme?suivi=oui#111'
});
check('Navigation • adresse canonique en repli si les mesures sont absentes', {
  cfg: { mode: 'sujets' }, canonical: topic, beforeConfig: '/t7777-autre'
}, excluded);
check('Navigation • adresse canonique en repli si les mesures sont refusées', {
  cfg: { mode: 'sujets' }, canonical: forum + topic, navigation: 'denied', beforeEngine: '/t7777-autre'
}, excluded);
check('Navigation • une adresse canonique sans pagination identifie le même sujet', {
  path: '/t6920p25-test', canonical: forum + topic, navigation: 'denied'
});
check('Navigation • une adresse canonique étrangère ne déclare pas de changement', {
  canonical: 'https://ailleurs.invalid/t7777-exemple'
});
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

check('Lecture interrompue entre deux messages puis reprise', { raw: post(combat) + post(combat, 2000), pause: true }, {
  names: [...duel.names, ...duel.names], titles: 2, legends: 2,
});
for (const pause of ['/t6920p25-suite', '/t7171-autre', '/t6920-test?hud=off']) {
  check('Restaurer le premier message si la page change pendant la pause • ' + pause,
    { raw: post(combat) + post(combat, 2000), pause }, { ...native, warning: /Navigation pendant la lecture/ });
}

check('Configuration inaccessible', { fail: 'config.json' }, disabled);
check('Moteur inaccessible après présélection', { fail:'moteur.js' }, {...excluded,body:true});
check('Navigation pendant le téléchargement du moteur', { beforeBody:'/t6920p25-test' }, {...excluded,body:true});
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
  check(label + ' · aucune ressource de rendu', { html: `<${tag}>${combat}</${tag.split(' ')[0]}>` }, excluded);
}

check('f332 · fiche ordinaire', inDirectory, ordinary);
check('f332 · titre seul', { ...inDirectory, html: '<div class="titre">Fiche de K.</div>' }, titleOnly);
check('f332 · fiche sans titre', { ...inDirectory, html: actor() }, { ...ordinary, titles: 0 });
check('f332 · sujet absent', { ...inDirectory, list: entry('', 7) }, marked);
check('f332 · réponse HTTP en échec', { ...inDirectory, refused: true }, marked);
check('f332 · entrée en double', { ...inDirectory, list: entry() + entry() }, marked);
check('f332 · lien dans un message', { html: nav(332) + sheet }, native);
check('f332 · autre forum plus profond', { ...inDirectory, nav: nav(332, 999) }, native);
check('f332 · fils contradictoires', { ...inDirectory, nav: nav(332) + nav(999) }, excluded);
check('f332 · un combat ne contourne pas une contradiction', { nav: nav(332) + nav(999) }, excluded);
check('f332 · deux fils concordants, dont un paginé', { ...inDirectory, nav: nav(332) + nav('332p25') }, ordinary);
check('f332 · un lien étranger ne qualifie pas la section', {
  ...inDirectory, nav: nav(332).replace('/f332', 'https://ailleurs.invalid/f332'),
}, native);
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
  check('f332 · mention dans h2 · ' + badge, {
    ...inDirectory, list: entry('', 6920, `<strong>${badge}</strong>`),
  }, marked);
  check('f332 · véritable combat marqué ' + badge, {
    ...inDirectory, html: combat, list: entry(`<b>${badge}</b>`),
  }, marked);
}
for (const pages of [2, 12, 13, 16]) {
  check('f332 · fiche en page ' + pages, { ...inDirectory, list: paged(pages) }, { ...ordinary, pages });
}
for (const page of [1, 2]) {
  const listing = { ...inDirectory, list: paged(2), canonical: topic };
  check('f332 • le titre change en page ' + page, {
    ...listing, directoryMove: { page, to: '/t6920-renomme?suivi=oui#111' }
  }, { ...ordinary, pages: 2 });
  for (const to of ['/t7777-autre', '/t6920p25-test', '?hud=off']) {
    check('f332 • arrêt au retour de la page ' + page + ' après navigation vers ' + to, {
      ...listing, directoryMove: { page, to }
    }, { ...marked, pages: page });
  }
}

check('f332 · une mention textuelle après le lien reste une annonce', {
  ...inDirectory, list: entry().replace('</h2>', ' IMPORTANT</h2>'),
}, marked);
check('f332 · le nom du sujet peut contenir le mot Important', {
  ...inDirectory, list: entry().replace('Sujet', 'Fiche de l’Important'),
}, ordinary);
check('f332 · commentaires et espaces ne sont pas des annonces', {
  ...inDirectory, list: entry(' <!-- en-tête --> ', 6920, ' <!-- lien --> ').replace('</a>', '</a> '),
}, ordinary);
check('f332 · entrée sans titre', { ...inDirectory, list: entry().replace('Sujet', '  ') }, marked);
check('f332 · lien de sujet externe ignoré', {
  ...inDirectory, list: entry().replace('/t6920-test', 'https://ailleurs.invalid/t6920-test'),
}, marked);
check('f332 · lien interne paginé vers le sujet', {
  ...inDirectory, list: entry().replace('/t6920-test', forum + '/t6920p25-test?x=3#suite'),
}, ordinary);
check('f332 · le titre est entièrement protégé', { ...inDirectory, html: '<blockquote>' + sheet + '</blockquote>' }, excluded);
check('f332 · le délai global interrompt la lecture', {
  ...inDirectory, interruptDirectory: true,
}, { ...marked, warning: /annuaire interrompu/ });
check('f332 · plafond de seize pages, sans forcer une fiche', {
  ...inDirectory, list: paged(17),
}, { ...marked, pages: 16, warning: /répertoire incomplet/ });
check('f332 · pas de requête en boucle ni vers des pages étrangères', {
  ...inDirectory,
  list: entry('', 45) +
    '<a href="/f332-fiche-de-statistiques">Accueil</a>' +
    '<a href="/f332p0-fiche-de-statistiques">Début</a>' +
    '<a href="/f332p25-fiche-de-statistiques?test=1">Suite</a>' +
    '<a href="' + forum + '/f332p25-fiche-de-statistiques#suite">Suite</a>' +
    '<a href="//ailleurs.invalid/f332p50-fiche-de-statistiques">Extérieur</a>' +
    '<a href="/f333p50-fiche-de-statistiques">Ailleurs</a>' +
    '<a href="https://[">Invalide</a>',
}, { ...marked, pages: 2 });

for (const kind of ['absorption', 'soin', 'soins']) {
  const html = actor().replace('Dégâts', kind).replace('class="dégâts"', 'class="' + kind + '"');
  check('Le préfiltre admet un triplet avec ' + kind + ' sans preuve de combat', { html }, native);
}

// Ces sections gardent le rendu normal et excluent uniquement les formes récentes.
const note = 'Disparaît si l’Abyssal est K.O.';
const withNote = combat.replace('<div class="combat-séparation">',
  '<br><span class="bestiaire-champ">Capacités spéciales</span> : ' + note + '<br><div class="combat-séparation">');
for (const id of [309, 310, 317, 337]) {
  check('Format récent non admis en f' + id + ' paginé', {
    nav: nav(id + 'p25', 119), html: withNote,
  }, { ...duel, notes: [] });
}
check('Un lien isolé vers f309 ne bloque pas une note', {
  nav: '<a class="nav" href="/f309-archives">Consulter</a>', html: withNote,
}, { ...duel, notes: [note] });
check('Le forum f318 conserve la note', { nav: nav(318), html: withNote }, { ...duel, notes: [note] });

// Un deuxième message ne doit ni offrir un faux repère, ni profiter du
// déclenchement légitime du moteur sur le premier message.
for (const attr of ['hidden', 'inert', 'aria-hidden="true"', 'style="display:none"', 'style="visibility:hidden"']) {
  check('Message masqué seul • ' + attr, { raw: '<div ' + attr + '>' + post(combat) + '</div>' }, excluded);
  check('Message masqué à côté du duel • ' + attr, {
    raw: post(combat) + '<div ' + attr + '>' + post(combat, 2000) + '</div>',
  });
  check('Titre de fiche masqué • ' + attr, {
    ...inDirectory, html: '<div ' + attr + '>' + sheet + '</div>',
  }, excluded);
}
for (const css of ['FdCBase', 'FdCVahresh', 'CV56', 'dr56']) {
  check('Ancienne carte seule • ' + css, { html: '<div class="' + css + '">' + combat + '</div>' }, excluded);
}
for (const tag of ['blockquote','div class="postbody"','div class="signature"','div data-fdc-ignore']) {
  const box = html => '<' + tag + '>' + html + '</' + tag.split(' ')[0] + '>';
  check('f332 • l’entrée protégée ne valide pas de fiche • ' + tag,
    {...inDirectory, list: entry('', 7) + box(entry())}, marked);
  check('f332 • pas de pagination depuis une zone protégée • ' + tag,
    {...inDirectory, list: page => page === 1 ? entry('', 7) + box('<a href="/f332p25-fiche-de-statistiques">Suite</a>') : entry()}, marked);
}
check('Un attribut de pilote copié dans un message ne désactive pas le HUD', {
  raw: post('<div data-duralas-pilote>Extrait</div>') + post(combat, 2000)
});
const outside = '<div class="titre">Hors combat</div>';
for (const label of [
  'Hors combat', '[HORS-COMBAT]', 'Stats hors&nbsp;combat', 'Hors&#8239;combat',
  'Hors‑combat', 'Hors – combat', 'Hors de combat', 'Hors du combat', 'Hors <b>combat</b>',
  'Précombat',
  'Hors combat · hors combat', 'Combattants hors combat', 'Hors combat • combatif',
]) {
  check('Titre narratif sans preuve de combat • ' + label, {
    html: '<div class="titre">' + label + '</div>' + actor(),
  }, native);
}
check('Deux profils hors combat sans opposition restent natifs', {
  html: outside + actor() + '<br>' + actor('Mammouth'),
}, native);
check('Une citation de combat ne valide pas le titre narratif', {
  html: outside + actor() + '<blockquote>' + combat + '</blockquote>',
}, native);
check('Le pilote isole les réponses du même sujet', {
  raw: post(outside + actor()) + post(combat, 2000),
});
check('Un titre hors combat et un titre de duel dans le même message', {
  html: outside + combat,
});
check('Une opposition explicite suffit sans décorer le titre hors combat', {
  html: combat.replace(title, outside),
}, {...duel, titles: 0});
check('Une ancienne séparation ne transforme pas le titre hors combat en titre de duel', {
  html: combat.replace(title, outside).replace('combat-séparation', 'bestiaire-séparation'),
}, {...duel, titles: 0});
check('La fiche f332 reste indépendante des indices de combat', {
  ...inDirectory, html: outside + actor(),
}, ordinary);
const coloredActor = name => name + ' : <font color="#009900">120</font><br>' +
  'Vitesse : <font color="#ffcc00">40</font><br>Dégâts : <font color="#ff0000">55</font>';
const coloredPair = '<br>' + coloredActor('Holith') + '<br>VERSUS<br>' + coloredActor('Mammouth');
check('Anciennes couleurs • hors combat ne déclenche pas le chargement du registre', {
  html: outside + coloredPair,
}, excluded);
check('Anciennes couleurs • un vrai titre active les deux fiches', { html: title + coloredPair });
test('Anciennes couleurs • la lecture directe refuse aussi le titre hors combat', () => {
  const {document, hud} = makePreview();
  document.body.innerHTML = post(outside + coloredPair);
  const root = document.querySelector('.postbody');
  const original = root.outerHTML;
  assert.equal(hud.enhancePost(root), 0);
  assert.equal(root.outerHTML, original);
});
for (const label of ['Combat', 'Début du combat', 'Duel • un joueur hors combat', 'Tour 4', 'Combat • deux hors combat']) {
  check('Conserver un indice de combat autonome • ' + label, {
    html: '<div class="titre">' + label + '</div>' + actor(),
  }, {names: ['Holith'], titles: 1, legends: 1});
}

check('Un titre narratif avec « contre » dans un combat reste natif', {
  html: '<div class="titre">Le vaccin contre le rhume</div>' + combat,
});
check('Un titre sans autre indice et deux noms mentionnés reste stylisé', {
  html: '<div class="titre"><a>@Holith</a> contre <a>@Mammouth</a></div>' + actor() + '<br>' + actor('Mammouth'),
});
check('Une demande de désactivation pendant le chargement est respectée', { offDuringLoad: true }, native);
check('Le fil masqué par un thème conserve sa section exclue', {
  nav: '<div hidden>' + nav(2) + '</div>',
}, excluded);
check('f332 • le fil masqué par un thème conserve le contrôle des annonces', {
  nav: '<div hidden>' + nav(332) + '</div>', list: entry('<strong>IMPORTANT</strong>'),
}, marked);
check('Une répétition du même nom avec et sans @ ne prouve pas un duel', {
  html: '<div class="titre">@Holith contre Holith</div>' + actor() + '<br>' + actor('Mammouth'),
}, native);
check('Un titre en display none prioritaire reste sans effet', {
  html: '<div style="display: none ! important">' + title + '</div>' + actor(),
}, native);

// SOC-006. L'indice et les éléments qui lui donnent son sens doivent être
// visibles dans le même message, y compris au retour des requêtes réseau.
for (const attr of [
  'hidden', 'aria-hidden="true"', 'inert', 'style="display:none!important"', 'style="visibility:hidden"',
  'class="quotecontent"', 'class="spoiler_content"', 'class="signature_div"', 'class="postprofile-info"',
  'class="ny-carte-tcg"', 'data-fdc-ignore', 'class="codebox"',
]) {
  const box = html => '<div ' + attr + '>' + html + '</div>';
  const inline = html => '<span ' + attr + '>' + html + '</span>';
  check('Titre contenant un mot protégé • ' + attr, {
    html: '<div class="titre">Fiche RP ' + inline('Combat') + '</div>' + actor(),
  }, native);
  check('Vitesse d’équipe protégée dans une emphase • ' + attr, {
    html: '<em>' + inline('Vitesse d’équipe : 90') + '</em>' + actor(),
  }, native);
  check('Séparateur protégé sous un titre avec tiret • ' + attr, {
    html: '<div class="titre">Holith - Mammouth</div>' + actor() +
      box('<div class="combat-séparation">Contre</div>') + actor('Mammouth'),
  }, native);
  check('Libellé de vitesse et deuxième fiche protégés • ' + attr, {
    html: box('Vitesse d’équipe : 90<br>' + actor('Mammouth')) + actor(),
  }, native);
  check('Seconde fiche protégée sous un titre2 • ' + attr, {
    html: '<div class="titre2">Contre</div>' + box(actor('Mammouth')) + actor(),
  }, native);
  check('Seconde vitalité protégée dans une balise visible • ' + attr, {
    html: '<div class="titre2">Contre</div>' + actor('Mammouth').replace('390', inline('390')) + actor(),
  }, native);
}
for (const attr of ['aria-hidden="TRUE"', 'aria-hidden="True"', 'aria-hidden="tRuE"']) {
  const hidden = '<div ' + attr + '>' + combat + '</div>';
  check('Message masqué seul • ' + attr, { html: hidden }, excluded);
  check('Message masqué en présence d’un duel • ' + attr, { raw: post(combat) + post(hidden, 2000) });
}
check('Un titre avec texte en ligne et pictogramme décoratif reste lisible', {
  html: '<div class="titre"><i aria-hidden="true"></i><span>Combat</span></div>' + actor(),
}, { names: ['Holith'], titles: 1, legends: 1 });

const gallery = '<div class="postbody" aria-label="Holith · 0 capacité">' +
  '<span class="titre" hidden>Combat</span>' + actor() + '</div>';
check('Un repère de galerie copié sur le forum ne prouve rien', { raw: gallery }, native);
test('Un aperçu de galerie garde sa carte sans légende', () => {
  const { document, hud } = makePreview();
  document.body.innerHTML = gallery;
  const root = document.querySelector('.postbody');
  const original = root.outerHTML;
  assert.equal(hud.enhancePost(root), 1);
  assert.equal(root.querySelector('[data-fdc-legend]'), null);
  hud.restore(root);
  assert.equal(root.outerHTML, original);
});

test('Le mode aperçu reste propre à chaque instance, même après retrait du script', async () => {
  const { scope } = await render({});
  const forumHUD = scope.DuralasHUD;
  assert.ok(forumHUD);
  assert.equal(forumHUD.abilityClasses, undefined);
  assert.equal(forumHUD.diagnose, undefined);
  const a = makePreview(), b = makePreview();
  a.document.currentScript.removeAttribute('data-simulateur');
  a.document.currentScript.remove();
  for (const { document, hud } of [a,b]) {
    document.body.innerHTML = gallery;
    const root = document.querySelector('.postbody');
    assert.equal(forumHUD.enhancePost(root, { preview:true }), 0);
    assert.equal(hud.enhancePost(root, { preview:false }), 1);
    assert.equal(root.querySelectorAll('[data-fdc]').length, 1);
    assert.equal(root.querySelector('[data-fdc-legend]'), null);
    hud.restore(root);
    assert.equal(root.outerHTML, gallery);
  }
});

test('Une capture dont seuls les libellés sont colorés peut activer le HUD à elle seule',async()=>{
  const fighter=name=>name+' : <font color="green">Vitalité</font> 220<br>Vitesse : <font color="orange">Vitesse</font> 50<br>'+
    'Dégâts : <font color="red">Dégâts</font> 75<br>Bonus : /<br>Malus : /<br>';
  const body='<div align="center">[Capture] Début du combat Vent - Terre</div><br>'+fighter('Vent')+
    '---VERSUS---<br>'+fighter('Terre')+'Butin : /';
  const page=html=>render({path:'/t3054-test',raw:post(html,87283)});
  const {document,scope,original}=await page(body);
  assert.equal(document.querySelectorAll('[data-fdc]').length,2);
  scope.DuralasHUD.restore(document.querySelector('.postbody'));
  assert.equal(document.body.outerHTML,original);
  for(const sample of [body.replace('VERSUS','puis'),body.replace('orange','red'),body.replace('> 220<','> ?<'),
    '<blockquote>'+body+'</blockquote>']){
    const {requests}=await page(sample);
    assert.ok(!requests.some(url=>url.includes('hud.css')));
  }
});

test('Filtre • origine, révision, chargement unique, expiration et réponse tardive', async () => {
  const { document } = parseHTML('<html><head></head><body>' + post(combat) + '</body></html>');
  const location = new URL(topic, forum), scope = {};
  const script = document.createElement('script');
  script.src = assets + 'hud.js?v=' + config.revision;
  Object.defineProperty(document, 'currentScript', {value:script});
  let expire, engine, hits = 0;
  const append = document.head.appendChild.bind(document.head);
  document.head.appendChild = node => { hits++; engine = node; return append(node) };
  const filter = new Function('window','document','location','setTimeout','clearTimeout',read('hud.js'));
  filter(scope,document,location,(fn, delay) => {assert.equal(delay,8000);expire=fn;return 5},
    handle => assert.equal(handle,5));
  const start = () => script.duralasStart(assets,config.revision);
  assert.equal(await script.duralasStart('https://autre.invalid/',config.revision),false);
  assert.equal(await script.duralasStart(assets,'1-ancien'),false);
  assert.equal(hits,0);
  const started = start();
  assert.equal(await start(),false);
  assert.equal(hits,1);
  assert.equal(engine.src,assets+'moteur.js?v='+config.revision);
  expire();
  assert.equal(await started,false);
  assert.equal(engine.parentNode,null);
  assert.equal(engine.onload,null);
  assert.equal(engine.onerror,null);
  const retry = start();
  assert.equal(hits,2);
  engine.onload();
  assert.equal(await retry,false);
  assert.equal(document.querySelector('[data-fdc]'),null);
});
