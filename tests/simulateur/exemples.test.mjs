import { before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as flush } from 'node:timers/promises';
import { parseHTML } from '../dom.mjs';

// La sortie DOM est contrôlée ici. Les largeurs, polices et images distantes
// restent à vérifier en navigateur graphique sur le site effectivement servi.

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
const config = JSON.parse(read('config.json'));
const root = new URL('https://delta-delete.github.io/duralascombat/');
const location = new URL('simulateur/', root);
const run = file => new Function('window', 'document', 'location', 'fetch', read(file));

async function simulator(failPath='', {oldPage=false}={}) {
  const { document, window } = parseHTML(read('simulateur/index.html'));
  if(oldPage)document.querySelector('details.topic').remove();
  Object.defineProperty(document, 'location', { value: location });
  const $ = id => document.getElementById(id);
  const choice = $('example');
  // LinkeDOM expose un sélecteur en lecture seule. La sélection doit être unique.
  Object.defineProperty(choice, 'value', {
    get() { return this.querySelector('option[selected]')?.value ?? ''; },
    set(value) {
      for (const option of this.options) option.toggleAttribute('selected', option.value === value);
    },
  });
  const calls = [];
  async function fetch(url) {
    calls.push(url.href);
    const file = url.href.slice(root.href.length).split('?')[0];
    if (file !== 'config.json' && file !== 'data/portraits.json') throw Error('Ressource inattendue');
    return { ok: file !== failPath, json: async () => JSON.parse(read(file)) };
  }

  const scope = { document, fetch, location };
  const append = document.head.append.bind(document.head);
  const insert = document.head.insertBefore.bind(document.head);
  document.head.insertBefore = (node, sibling) => {
    const result = insert(node, sibling);
    if (node.localName === 'link') {
      calls.push(node.href);
      queueMicrotask(() => failPath==='hud.css' ? node.onerror?.() : node.onload?.());
    }
    return result;
  };
  let scriptError;
  document.head.append = node => {
    append(node);
    if (node.localName !== 'script') return;
    calls.push(node.src);
    queueMicrotask(() => {
      const file = node.src.slice(root.href.length).split('?')[0];
      if (file === failPath) return node.onerror?.();
      try {
        assert.ok(['moteur.js','simulateur/simulateur.js','simulateur/lecture.js'].includes(file));
        Object.defineProperty(document, 'currentScript', { value: node, writable: true });
        run(file)(scope, document, location, fetch);
      } catch (error) {
        scriptError = error;
        node.onerror();
        return;
      } finally {
        document.currentScript = null;
      }
      node.onload?.();
    });
  };

  const path = new URL(document.querySelector('script[defer][src]').getAttribute('src'), location);
  assert.equal(path.pathname, location.pathname + 'demarrage.js');
  run('simulateur/demarrage.js')(scope, document, location, fetch);
  await flush();
  if (scriptError) throw scriptError;
  const expected = ['config.json', ...['moteur.js', 'simulateur/lecture.js', 'simulateur/simulateur.js', 'data/portraits.json', 'hud.css']
    .map(name => name + '?v=' + config.revision)].map(name => root.href + name);
  if (!failPath) assert.deepEqual(calls, expected);
  const select = id => {
    choice.value = id;
    choice.dispatchEvent(new window.Event('change'));
    return $('frame');
  };
  return { $, choice, select, calls, expected, retry: async () => {
    failPath='';
    $('feedback').querySelector('button').click();
    await flush();
    if (scriptError) throw scriptError;
  } };
}

test('Simulateur • une page antérieure au diagnostic du forum charge les exemples actuels', async () => {
  const {select,$}=await simulator('',{oldPage:true});
  assert.equal($('topicUrl'),null);
  assert.equal(select('chasse').querySelectorAll('[data-fdc]').length,3);
});

// Comptages observés dans les 14 exemples publics en 4.20.
// Les totaux saisis conservent leur valeur même si le calcul diffère.
const cases = [
  ['chasse', 3, 'Vladimir Caladan', [136]],
  ['duel', 3, 'HOLITH', [191]],
  ['camps', 6, 'Nymeris', [520, 630, 210]],
  ['solo', 1, 'Elfe de passage'],
  ['legende', 2, 'Nymeris'],
  ['butin', 4, 'Dame Ara', [1050]],
  ['carmina', 6, 'Kli-Cti', [545, 3671]],
  ['constantin', 5, 'Constantïn', [1112]],
  ['ara', 3, 'Dame Ara'],
  ['nymeris', 2, 'Nymeris'],
  ['oasis', 2, 'Dougal Keane'],
  ['swen', 15, 'Nymeris', [1288, 3600]],
  ['sslo', 5, 'Le Pèlerin', [3030]],
  ['clairiere', 2, 'Eressëa Calenardhón'],
];

function checkExample(id, all, text, feedback) {
  switch (id) {
    case 'chasse':
      assert.deepEqual(all('.fdc-ward').map(icon => icon.dataset.ward), ['open']);
      break;
    case 'duel':
      assert.deepEqual(text('[data-fdc-title] .mentiontag'), ['@Holith', '@Vladimir Caladan', "@Kyrn'Vjaal"]);
      assert.deepEqual(all('[data-fdc], img[data-fdc-lame]').map(el =>
        el.tagName === 'IMG' ? el.getAttribute('src').split('/').at(-1) : el.querySelector('.fdc-head > strong').textContent
      ), [
        'HOLITH', '859530LameCarreaux.jpg',
        'Vladimir Caladan', '859282LamesCoeurs.jpg',
        "Kyrn'Vjaal", '854364LamePiques.jpg',
      ]);
      break;
    case 'camps':
      assert.equal(all('[data-ko]').length, 1);
      assert.match(feedback, /630.*600/);
      assert.deepEqual(all('.fdc-ward').map(icon => icon.dataset.ward), ['closed', 'upper']);
      break;
    case 'solo':
      assert.match(feedback, /Aperçu isolé/);
      assert.equal(all('.fdc-art img').length, 0);
      break;
    case 'legende':
      assert.equal(all('[data-fdc-legend] .fdc-states > span').length, 8);
      assert.deepEqual(text('summary .fdc-brief > span'), ['Actif', 'Imblocable', 'Utilisé', 'Bloqué']);
      break;
    case 'butin':
      assert.equal(all('[data-fdc-loot]').length, 3);
      assert.deepEqual(text('.fdc-loot-choice'), ['AU CHOIX']);
      break;
    case 'carmina':
      assert.deepEqual(text('.fdc-head > strong.invocation'), ['Cop-01', 'Poupée sanguine', 'Chaton 1']);
      break;
    case 'constantin':
      assert.equal(all('[data-ko]').length, 3);
      assert.deepEqual(text('.fdc-stats .aura'), ['brisée']);
      break;
    case 'ara':
      assert.equal(text('.fdc-stats .dégâts')[0], '1344');
      assert.deepEqual(text('li .vitalité'), ['1000']);
      break;
    case 'nymeris':
      assert.equal(text('.fdc-stats .vitesse')[0], '431{Immunité}');
      break;
    case 'oasis':
      assert.deepEqual(text('.fdc-stats .dégâts'), ['2378 (+232/tour)', '3701 (+219/tour)']);
      break;
    case 'swen':
      assert.equal(text('.fdc-head > strong').filter(name => name.includes('(Ralliement)')).length, 4);
      break;
    case 'sslo':
      assert.deepEqual(text('.fdc-stats .aura'), ['200 Exaltée']);
      break;
    case 'clairiere':
      assert.deepEqual(all('.fdc-head > strong i.icon').map(i => i.className),
        ['icon commandant', 'icon boss', 'icon commandant']);
      break;
  }
}

describe('Simulateur public', () => {
  let app;
  before(async () => {
    app = await simulator();
    const ids = [...app.choice.options].map(option => option.value).filter(Boolean);
    assert.deepEqual(ids, cases.map(([id]) => id), 'Chaque exemple public doit être couvert');
  });

  for (const [id, count, first, speeds = []] of cases) {
    test(id, () => {
      const { $, select, calls } = app;
      const frame = select(id);
      const all = selector => [...frame.querySelectorAll(selector)];
      const text = selector => all(selector).map(el => el.textContent.trim());
      const source = $('source').value;
      const rendered = frame.innerHTML;
      assert.ok(source.length > 0);
      assert.equal(all('[data-fdc]').length, count, $('feedback').textContent);
      assert.equal($('matches').children.length, count);
      assert.equal(all('[data-fdc-legend]').length, 1);
      assert.equal(text('.fdc-head > strong')[0], first);
      assert.deepEqual(text('[data-fdc-team] .vitesse'), speeds.map(String));
      if (id !== 'solo') {
        const portrait = frame.querySelector('.fdc-art img');
        assert.ok(portrait, 'Portrait attendu dans cet exemple');
        const src = new URL(portrait.getAttribute('src'));
        if (src.href.startsWith(root.href)) assert.equal(src.searchParams.get('v'), config.revision);
      }
      checkExample(id, all, text, $('feedback').textContent);

      $('small').click();
      assert.ok(frame.classList.contains('mobile'));
      $('wide').click();
      assert.ok(!frame.classList.contains('mobile'));
      $('native').click();
      assert.equal(all('[data-fdc], [data-fdc-legend], [data-fdc-team]').length, 0);
      assert.ok(frame.textContent.includes(first));
      $('draw').click();
      assert.equal(frame.innerHTML, rendered, 'Même rendu après passage par la version originale');
      assert.equal($('source').value, source, 'Le texte saisi reste intact');
      assert.equal(calls.length, app.expected.length, 'Aucune nouvelle requête en changeant d’exemple');
    });
  }
});

test('Simulateur • Hors combat reste un aperçu isolé, le même extrait avec un titre de duel est reconnu', async () => {
  const { $, select } = await simulator();
  const frame = select('solo');
  const actor = $('source').value;
  for (const title of ['Hors combat', 'Duel', 'Hors combat']) {
    const source = '<div class="titre">' + title + '</div>' + actor;
    $('source').value = source;
    $('source').oninput();
    $('draw').click();
    assert.equal(frame.querySelectorAll('[data-fdc]').length, 1);
    assert.equal(frame.querySelectorAll('[data-fdc-title]').length, Number(title === 'Duel'));
    assert.equal($('feedback').textContent.includes('Aperçu isolé'), title === 'Hors combat');
    $('native').click();
    assert.equal(frame.querySelector('[data-fdc]'), null);
    assert.equal($('source').value, source);
  }
});

for (const path of ['config.json','hud.css','moteur.js','simulateur/lecture.js','simulateur/simulateur.js','data/portraits.json']) {
  test('Simulateur • récupération après erreur sur ' + path, async () => {
    const app = await simulator(path);
    const { $, retry } = app;
    assert.equal($('feedback').hidden, false);
    assert.equal($('frame').querySelector('[data-fdc]'), null);
    $('source').value = 'Texte saisi pendant la panne';
    await retry();
    assert.equal($('source').value, 'Texte saisi pendant la panne');
    assert.equal(app.select('duel').querySelectorAll('[data-fdc]').length, 3);
    assert.deepEqual(app.calls.slice(-app.expected.length), app.expected);
    assert.equal([...app.choice.options].length, cases.length+1);
  });
}

test('Tournoi • le secours du HUD remplace une image cassée, le bilan suit un double échec', async () => {
  const { $ } = await simulator();
  const stats = '<strong class="vitalité">120</strong><br><span class="bestiaire-champ">Vitesse</span> : ' +
    '<strong class="vitesse">81</strong><br><span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">59</strong>';
  const html = '<div class="titre">[Duel] Holith CONTRE Sud</div><br><center><strong class="humain">Holith</strong><br>' +
    '<a href="https://forum.invalid/u123"><img src="https://i.imgur.com/nord.jpg" alt="Holith"></a></center><br>' +
    '<span class="bestiaire-champ">Vitalité</span> : ' + stats + '<br><div class="combat-séparation">Contre</div>' +
    '<br><strong class="humain">Sud</strong> : ' + stats;
  const frame = $('frame');
  function fail(image) {
    image.dispatchEvent(new image.ownerDocument.defaultView.Event('error'));
  }
  $('source').value = html;
  $('draw').click();
  fail(frame.querySelector('.image-combat'));
  await flush();
  assert.ok(!frame.querySelector('.image-indisponible'));
  const backup = frame.querySelector('.fdc-original img:not(.image-combat)');
  assert.ok(backup?.src.includes('holith.webp'));
  assert.match($('counts').textContent, /1 portrait/);
  fail(backup);
  await flush();
  assert.ok(!frame.querySelector('.fdc-original'));
  assert.match($('counts').textContent, /0 portrait/);
  assert.match($('matches').firstElementChild.textContent, /Sans portrait/);
  assert.equal(frame.querySelector('.fdc-head strong').textContent, 'Holith');
  assert.equal(frame.querySelectorAll('[data-fdc]').length, 2);
  $('native').click();
  assert.equal(frame.querySelectorAll('[data-fdc]').length, 0);
  fail(frame.querySelector('.image-combat'));
  assert.match(frame.textContent, /Image indisponible/);
  $('draw').click();
  const late = frame.querySelector('.image-combat');
  fail(late);
  const stale = frame.querySelector('.fdc-original img:not(.image-combat)');
  $('draw').click();
  fail(stale);
  await flush();
  assert.match($('counts').textContent, /1 portrait/);
  assert.equal($('source').value, html);
});

test('Simulateur • préparer le diagnostic du forum sans requête ni perte de saisie', async () => {
  const { $, calls, expected } = await simulator();
  const field = $('topicUrl'), link = $('topicLink'), source = $('source');
  const forum = 'https://www.lemondededuralas.org';
  const enter = value => {
    field.value = value;
    field.oninput();
  };
  assert.ok(field.closest('details:not([open])'));
  assert.equal(field.closest('form'), null);
  assert.equal(link.getAttribute('target'), '_blank');
  assert.equal(link.getAttribute('rel'), 'noopener noreferrer');
  assert.ok(link.hidden && !link.hasAttribute('href'));
  source.value = 'Mon brouillon de combat';
  source.oninput();
  $('draw').click();
  const preview = $('frame').innerHTML;
  for (const [url, result] of [
    ['/t6920', '/t6920?hud=diagnostic'],
    ['/t6920-duel#159929', '/t6920-duel?hud=diagnostic#159929'],
    ['/t6780p25-combat-entre-amis?sid=exemple&hud=off#162276', '/t6780p25-combat-entre-amis?hud=diagnostic#162276'],
    ['/t6780p50?hud=essai&retour=exemple', '/t6780p50?hud=diagnostic']
  ]) {
    enter(' ' + forum + url + ' ');
    assert.equal(link.href, forum + result);
    assert.equal(link.hidden, false);
    assert.equal(field.getAttribute('aria-invalid'), 'false');
    assert.doesNotMatch($('topicHint').textContent, /sid|exemple/);
  }
  for (const invalid of [
    '', '/t6920', 'http://www.lemondededuralas.org/t6920', 'https://www.lemondededuralas.org.invalid/t6920',
    'https://membre@www.lemondededuralas.org/t6920', forum + '@ailleurs.invalid/t6920',
    forum + ':8080/t6920', forum + '/admin', forum + '/f332', forum + '/t6920/../admin',
    forum + '/t6920-mal%2Fforme', forum + '/t6920p', forum + '/t6920#texte', forum + '/t6920#5?sid=exemple'
  ]) {
    enter(forum + '/t6920');
    enter(invalid);
    assert.ok(link.hidden && !link.hasAttribute('href'), invalid);
    assert.equal(field.getAttribute('aria-invalid'), String(!!invalid));
  }
  assert.deepEqual(calls, expected);
  assert.equal(source.value, 'Mon brouillon de combat');
  assert.equal($('frame').innerHTML, preview);
});

test('Simulateur • diagnostic actualisé lors du collage, du changement de vue et de l’effacement', async () => {
  const { $, select } = await simulator();
  const status = $('diagnostic');
  const render = source => {
    $('source').value = source;
    $('source').oninput();
    $('draw').click();
    assert.equal($('source').value, source);
  };
  select('solo');
  assert.match(status.textContent,/Lecture isolée/);
  const duel = '<div class="titre">Duel</div>' + $('source').value;
  render(duel);
  assert.match(status.textContent,/Lecteur · Combat standard/);
  assert.doesNotMatch(status.textContent,/Hors fiche/);
  $('native').click();
  assert.match(status.textContent,/Combat standard/);
  render('[spoiler]Ne pas afficher[/spoiler]<div class="vitalité">40</div>');
  assert.match(status.textContent,/Hors lecture · spoiler × 1/);
  assert.match(status.textContent,/Hors fiche · 1 valeur de vitalité/);
  assert.match($('feedback').textContent,/Vitalité n° 1.*strong ou span/);
  assert.doesNotMatch(status.textContent + $('feedback').textContent + $('frame').textContent,/Ne pas afficher/);
  render('[quote]Ne pas afficher[/quote]');
  assert.match($('frame').textContent,/Aucun contenu visible hors des zones protégées/);
  assert.doesNotMatch($('frame').textContent,/Ne pas afficher/);
  render('');
  assert.equal(status.hidden,true);
  assert.equal(status.textContent,'');
  assert.equal($('feedback').textContent,'');
});
