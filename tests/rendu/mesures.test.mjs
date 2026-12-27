import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { preview } from '../helpers.mjs';
import { emptyRegistry } from '../archive.mjs';

// SOC-006. Les mêmes scénarios tournent dans Node et dans la page de contrôle.
// Seul Chrome peut mesurer les styles, le focus et les largeurs de colonne.
function measure(document, hud, browser) {
  const title = '<div class="titre">Combat</div><br>';
  const vs = '<br><div class="combat-séparation">Contre</div><br>';
  const cap = '<br><span class="bestiaire-champ">Capacités spéciales</span> : ';
  const team = value => '<em>Vitesse totale de l’équipe : <strong class="vitesse">' + value + '</strong></em><br>';
  const fighter = (name = 'Aube', hp = '157', speed = '23') =>
    '<strong class="humain">' + name + '</strong> : <strong class="vitalité">' + hp + '</strong><br>' +
    '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">' + speed + '</strong><br>' +
    '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">1344</strong>';
  const duel = body => title + fighter() + cap + body + vs + fighter('Nuit');
  const stats = { posts: 0, hidden: 0, focus: 0, speed: 0, labels: 0, widths: 0, colors: 0 };
  let scenario;
  function expect(actual, expected, what) {
    if (actual !== expected) throw Error(scenario + ' • ' + what + ' • attendu ' + expected + ', obtenu ' + actual);
  }
  function probe(label, html, inspect, expected = 2) {
    scenario = label;
    const post = document.createElement('div');
    post.className = 'postbody';
    post.innerHTML = '<div>' + html + '</div>';
    document.body.replaceChildren(post);
    const tree = [post, ...post.querySelectorAll('*')].map(n => [n, Array.from(n.childNodes)]);
    const before = post.outerHTML;
    const marker = post.querySelector('#marker');
    if (marker && label.startsWith('Masquage')) expect(visible(marker), false, 'témoin initialement masqué');
    expect(hud.enhancePost(post), expected, 'nombre de fiches');
    expect(post.querySelectorAll('[data-fdc]').length, expected, 'fiches présentes');
    expect(post.querySelectorAll('[data-fdc-legend]').length, 1, 'légende unique');
    const drawn = post.outerHTML;
    expect(hud.enhancePost(post), expected, 'second passage');
    expect(post.outerHTML === drawn, true, 'stabilité du rendu');
    inspect(post, marker);
    hud.restore(post);
    expect(post.outerHTML === before, true, 'restauration HTML');
    expect(tree.every(([n, children]) => n.childNodes.length === children.length &&
      children.every((node, i) => n.childNodes[i] === node)), true, 'identité et ordre des nœuds restaurés');
    stats.posts++;
  }

  function visible(el) {
    return el.getClientRects().length > 0 && getComputedStyle(el).visibility === 'visible';
  }
  if (browser) {
    for (const attr of ['hidden', 'style="display:none"', 'style="display:none!important"', 'style="visibility:hidden"', 'class-css']) {
      const style = attr === 'class-css' ? '' : attr;
      const cls = attr === 'class-css' ? ' masque' : '';
      for (const kind of ['ligne', 'butin', 'liste']) {
        const row = '<li class="capacité_spéciale' + (kind === 'liste' ? '' : cls) + '" id="marker" ' +
          (kind === 'liste' ? '' : style) + '>' + (kind === 'butin' ? 'Butin : 2 os' : '<em>Veille</em> : Test.') + '</li>';
        const ul = kind === 'liste' ? '<ul ' + style + ' class="' + cls.trim() + '">' : '<ul>';
        probe('Masquage • ' + attr + ' • ' + kind, duel(ul + row + '</ul>'), (post, li) => {
          expect(post.querySelector('[data-fdc] #marker') === li, true, 'ligne d’origine conservée');
          expect(visible(li), false, 'ligne toujours masquée');
          expect(li.matches('[data-fdc-state],[data-fdc-loot-item],[tabindex],[aria-description]'), false, 'ligne intacte');
          expect(!!li.querySelector('[data-fdc-loot]'), false, 'absence de décoration du butin');
          stats.hidden++;
        });
      }
    }
    const activeLink = 'href="#lien"';
    for (const attr of ['', activeLink, 'hidden href="#lien"', 'href="#lien" tabindex="-1"',
      'href="#lien" style="display:none"', 'href="#lien" inert']) {
      const link = attr ? '<a ' + attr + '>lien</a>' : '';
      const li = '<li class="capacité_spéciale utilisée" id="marker"><em>Feinte</em> : Effet. ' + link + '</li>';
      probe('Clavier • ' + (attr || 'sans lien'), duel('<ul>' + li + '</ul>'), (post, item) => {
        expect(item.dataset.fdcState, 'used', 'état');
        const usable = [item, ...item.querySelectorAll('a')].filter(n => n.tabIndex >= 0 && visible(n) && !n.closest('[inert]'));
        expect(usable.length, 1, 'arrêt de tabulation unique');
        expect(usable[0].localName, attr === activeLink ? 'a' : 'li', 'cible de tabulation');
        usable[0].focus();
        expect(document.activeElement === usable[0] && item.matches(':focus-within'), true, 'focus effectif');
        stats.focus++;
      });
    }
  }

  // Un K.O. retire 23 points de vitesse. Une correction incomplète empêche
  // toute somme. La valeur de l’arbitre reste affichée même en cas d’écart.
  const vitality = [
    ['157', 57, false], ['KO', 34, true], ['<s>157</s> → KO', 34, true],
    ['<s>157 PV</s> → KO', 34, true], ['<s>157 (+25%)</s> → KO', 34, true],
    ['<s>157</s> →', null, false], ['<s>157</s>', null, false], ['<span aria-hidden="TRUE">KO</span>', null, false]
  ];
  for (const [hp, total, ko] of vitality) {
    for (const published of ['auto', '34']) {
      const html = title + team(published) + fighter('Aube', hp) + '<br>' + fighter('Nuit', '200', '34') + vs + fighter('Gamma');
      probe('Vitesse • ' + published + ' • ' + hp, html, post => {
        expect(post.querySelectorAll('[data-fdc-team]').length, 1, 'bandeau unique');
        const banner = post.querySelector('[data-fdc-team]');
        const comparison = hud.compare(banner);
        const auto = published === 'auto';
        expect(comparison.total, total, 'somme');
        expect(comparison.published, published, 'valeur publiée');
        expect(comparison.automatic, auto, 'mode');
        expect(banner.querySelector('.vitesse').textContent, auto && total !== null ? String(total) : published, 'valeur affichée');
        expect(banner.dataset.calcul, auto ? (total === null ? 'indisponible' : 'auto') : undefined, 'statut du bandeau');
        expect(post.querySelector('[data-fdc]').dataset.ko === '1', ko, 'statut du premier combattant');
        const warnings = post.querySelector('.fdc-warning-list')?.textContent || '';
        expect(warnings.includes('Calcul indisponible'), auto && total === null, 'alerte de calcul');
        expect(warnings.includes('Écart à vérifier'), !auto && total === 57, 'alerte de valeur manuelle');
        stats.speed++;
      }, 3);
    }
  }
  for (const [label, state, description] of [['Bloquée', 'blocked', 'Bloqué'], ['Volée', 'stolen', 'Volé'], ['Utilisée', 'used', 'Utilisé']]) {
    for (const suffix of ['', '.']) {
      const tag = '[' + label + ']' + suffix;
      probe(tag, duel('<br>* <em>Garde</em> : Une fois. ' + tag), post => {
        const row = post.querySelector('[data-fdc] li');
        expect(row.dataset.fdcState, state, 'état historique');
        expect(row.getAttribute('aria-description'), description, 'libellé accessible');
        expect(row.textContent.endsWith(tag), true, 'texte initial conservé');
        stats.labels++;
      });
    }
  }

  const sizes = [280, 300, 319, 320, 321, 360, 374, 375, 376, 419, 420, 421, 479, 480, 481, 519, 520, 521,
    549, 550, 551, 594, 595, 596, 640, 730, 810, 900];
  const states = ['', 'imblocable', 'inactive', 'imblocable inactive', 'utilisée', 'imblocable utilisée', 'bloquée', 'volée'];
  const list = '<ul>' + states.map(k => '<li class="capacité_spéciale ' + k + '"><em>Garde</em> : Effet.</li>').join('') + '</ul>';
  const loot = '<br><u>Butin ?</u> <a href="#objet">' + 'Fragment'.repeat(14) + '</a>';
  const cases = [
    ['simple', fighter()],
    ['long', fighter('Orage'.repeat(15)) + cap + list + loot],
    ['météo', fighter('Dame Ara', '<s>2875</s> → 2300 (météo glaciale)', '<s>229</s> → 183 (météo glaciale)') + cap + list],
    ['aura', fighter('Avatar de la guerrière de Magnésie').replace('class="vitesse"', 'class="vitesse all"') +
      '<br><span class="bestiaire-champ">Aura</span> : <strong class="aura">2000</strong>' + cap + list + loot]
  ];
  for (const [label, html] of cases) probe(label, title + html + vs + fighter('Nuit'), post => {
    const first = post.querySelector('[data-fdc]');
    const legend = post.querySelector('details[data-fdc-legend]');
    const rewards = post.querySelector('[data-fdc-loot]');
    expect(!!rewards, html.includes(loot), 'présence du butin');
    expect(first.querySelectorAll('li[data-fdc-state]').length, label === 'simple' ? 0 : 8, 'capacités présentes');
    if (!browser) return;
    const nodes = [post, first, first.querySelector('.fdc-head'), first.querySelector('.fdc-stats'), legend.querySelector('summary')];
    if (rewards) nodes.push(rewards);
    const expanded = [...nodes, legend.querySelector('.fdc-states'), legend.querySelector('.fdc-values')];
    for (const width of sizes) {
      document.body.style.width = width + 'px';
      for (const open of [false, true]) {
        scenario = label + ' • ' + width + ' px • légende ' + (open ? 'ouverte' : 'repliée');
        legend.open = open;
        for (const n of open ? expanded : nodes) {
          expect(!!n && n.clientWidth > 0, true, 'bloc mesurable ' + n?.className);
          expect(n.scrollWidth <= n.clientWidth + 1, true, n.className + ' • ' + n.scrollWidth + ' px dans ' + n.clientWidth + ' px');
        }
        stats.widths++;
        expect(getComputedStyle(first.querySelector('.humain')).color, 'rgb(135, 101, 43)', 'couleur de race du forum');
        stats.colors++;
      }
    }
    document.body.removeAttribute('style');
  });
  return stats;
}

test('SOC-006 • valeurs publiées, sommes automatiques, libellés, stabilité et restauration', () => {
  const {document, hud} = preview(emptyRegistry);
  assert.deepEqual(measure(document, hud, false), {posts: 26, hidden: 0, focus: 0, speed: 16, labels: 6, widths: 0, colors: 0});
});

test('SOC-006 • Chrome • 47 scénarios, 224 contrôles de largeur et de couleur', t => {
  const chrome = process.env.CHROME_BIN || 'google-chrome';
  try {
    execFileSync(chrome, ['--version'], {encoding: 'utf8', timeout: 10000});
  } catch (e) {
    if (process.env.GITHUB_ACTIONS === 'true' || process.env.CI === 'true' || process.env.CHROME_BIN || e.code !== 'ENOENT') throw e;
    return t.skip('Chrome absent localement. Le contrôle est obligatoire en CI.');
  }
  const folder = mkdtempSync(join(tmpdir(), 'duralas-soc006-'));
  try {
    for (const file of ['moteur.js', 'hud.css']) copyFileSync(new URL('../../' + file, import.meta.url), join(folder, file));
    const page = join(folder, 'controle.html');
    writeFileSync(page, `<!doctype html><meta charset="utf-8">
      <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src file:; style-src file: 'unsafe-inline'; font-src data:; img-src data:">
      <style>.postbody .humain{color:rgb(135,101,43)}.postbody .masque{display:none}</style>
      <link rel="stylesheet" href="hud.css"><script data-simulateur src="moteur.js"></script>
      <body><script src="mesure.js"></script></body>`);
    writeFileSync(join(folder, 'mesure.js'), `${measure.toString()}
      try {
        const script = document.querySelector('script[data-simulateur]');
        const hud = script.duralasPreview({version:1, portraits:[]}, 'https://hud.invalid/', 'test');
        document.body.textContent = 'SOC006/' + encodeURIComponent(JSON.stringify(measure(document, hud, true)));
      } catch (e) { document.body.textContent = e.stack; }`);
    const html = execFileSync(chrome, [
      '--headless', '--disable-background-networking', '--no-first-run', '--user-data-dir=' + join(folder, 'profil'),
      '--dump-dom', pathToFileURL(page).href
    ], {encoding: 'utf8', timeout: 45000, stdio: ['ignore', 'pipe', 'pipe']});
    const result = html.match(/>SOC006\/([^<]+)</);
    if (!result) throw Error('Contrôle Chrome incomplet • ' + html.slice(-950));
    assert.deepEqual(JSON.parse(decodeURIComponent(result[1])),
      {posts: 47, hidden: 15, focus: 6, speed: 16, labels: 6, widths: 224, colors: 224});
  } finally {
    rmSync(folder, {recursive: true, force: true, maxRetries: 3});
  }
});
