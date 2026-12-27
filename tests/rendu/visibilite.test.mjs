import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// Ces règles proviennent d'une feuille du thème. Le HTML seul ne permet pas
// de connaître leur effet, qui peut disparaître dès le premier déplacement.
function scenarios(document, hud) {
  const title = '<div class="titre">Combat contre deux groupes</div><br>';
  const versus = '<div class="combat-séparation">Contre</div><br>';
  const banner = value => '<em>Vitesse totale de l’équipe : <strong class="vitesse">' + value + '</strong></em><br>';
  const fighter = (name, value) =>
    '<strong class="humain">' + name + '</strong> : <strong class="vitalité">100</strong><br>' +
    '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">' + value + '</strong><br>' +
    '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">20</strong><br>';
  const alpha = fighter('Alpha', 190), beta = fighter('Beta', 305), gamma = fighter('Gamma', 76);
  const teams = (first = alpha, published = 'auto') => title + banner(published) + first + beta + versus + banner('auto') + gamma;
  const marked = (field, css) => alpha.replace('class="' + field + '"', 'class="' + field + ' ' + css + '"');
  const nested = marked('vitesse', 'secret-combined').replace('190', '<span>901234</span>');
  const hidden = [
    ['vitesse dépendante du parent', marked('vitesse', 'secret-context'), '.secret-context'],
    ['texte de vitesse dépendant du parent', nested, '.secret-combined span'],
    ['vitesse masquée en permanence', marked('vitesse', 'permanent'), '.permanent'],
    ['vitesse avec un chiffre caché', alpha.replace('190', '<span class="permanent">9</span>190'), '.permanent'],
    ['vitalité invisible', marked('vitalité', 'invisible'), '.invisible'],
    ['dégâts transparents', marked('dégâts', 'transparent'), '.transparent'],
    ['nom invisible', marked('humain', 'secret-context'), '.secret-context'],
    ['taille de police nulle', marked('vitesse', 'zero'), '.zero'],
    ['copie cachée', '<span class="permanent">' + alpha + '</span>' + alpha, '.permanent .vitesse'],
    ['ancêtre transparent', '<span class="transparent">' + alpha + '</span>', '.transparent .vitesse'],
    ['contenu masqué', '<div class="masked">' + alpha + '</div>', '.masked .vitesse']
  ];
  const crossed = [
    ['vitesse barrée', marked('vitesse', 'crossed')],
    ['nom barré', marked('humain', 'crossed')],
    ['vitalité barrée', marked('vitalité', 'crossed')],
    ['ancêtre barré', '<span class="crossed">' + alpha + '</span>'],
    ['limite barrée', alpha + '<span class="crossed">Contre</span><br>'],
    ['bandeau barré', alpha + banner('140').replace('<em>', '<em class="crossed">')]
  ];
  let count = 0;
  function postOf(html, detached = false) {
    const post = document.createElement('div');
    post.className = 'postbody';
    post.innerHTML = html;
    if (!detached) document.body.replaceChildren(post);
    return post;
  }
  function isHidden(el) {
    for (let n = el; n; n = n.parentElement) {
      const css = getComputedStyle(n);
      if (css.display === 'none' || css.visibility !== 'visible' || css.opacity === '0' ||
          css.fontSize === '0px' || css.contentVisibility === 'hidden') return true;
    }
    return false;
  }
  function check(label, post, method, selector = '', published = 'auto', options = {}) {
    const {after = false, expected = after ? null : 495, strike = false, verify} = options;
    function expect(ok, issue) {
      if (!ok) throw Error(label + ' • ' + method + ' • ' + issue);
    }
    const before = post.outerHTML;
    const tree = [post, ...post.querySelectorAll('*')].map(n => [n, Array.from(n.childNodes)]);
    const target = selector && post.querySelector(selector);
    if (strike) expect(getComputedStyle(target).textDecorationLine.includes('line-through'), 'témoin initialement barré');
    else if (selector) expect(target && isHidden(target), 'le témoin CSS doit être caché avant la lecture');
    const original = post.querySelector('em > .vitesse');
    const changed = post.querySelector('.apres-hud,.barree-hud');
    const crossedOut = el => getComputedStyle(el).textDecorationLine.includes('line-through');
    if (after) expect(changed && !isHidden(changed) && !crossedOut(changed), 'vitesse lisible avant conversion');
    const observer = new MutationObserver(() => {});
    if (target) observer.observe(post, {subtree: true, childList: true});
    const number = hud[method](post);
    const rendered = post.outerHTML;
    expect(hud[method](post) === number && post.outerHTML === rendered, 'deuxième lecture différente');
    const banners = [...post.querySelectorAll('[data-fdc-team]')];
    if (target) {
      const detached = observer.takeRecords().some(record =>
        [...record.removedNodes].some(n => n === target || n.contains(target)));
      observer.disconnect();
      if (strike) {
        expect(post.contains(target) && getComputedStyle(target).textDecorationLine.includes('line-through'), 'barre CSS perdue');
      } else {
        expect(!detached, 'la valeur a été déplacée avant le contrôle de visibilité');
        expect(post.contains(target) && isHidden(target), 'une donnée est devenue visible');
        expect(!target.closest('[data-fdc]'), 'la cible cachée a été convertie');
      }
      if (!original) expect(number === 0, 'bloc ambigu transformé');
      if (original) {
        expect(post.contains(original) && original.textContent === published, 'bandeau ambigu écrasé');
        const team = original.closest('[data-fdc-team]');
        if (team) expect(hud.compare(team).total === null, 'somme ambiguë calculée');
      }
    } else if (options.cards) {
      expect(number === options.cards, 'nombre de fiches visibles');
      if (verify) verify(expect, post);
    } else {
      expect(number === 3 && banners.length === 2, 'trois fiches et deux équipes attendues');
      const result = hud.compare(banners[0]);
      expect(result.published === published && result.total === expected, 'somme du premier groupe');
      if (after) expect(after === 'barre' ? crossedOut(changed) : isHidden(changed), 'règle du thème après conversion sans effet');
      if (expected === null) {
        expect(banners[0].dataset.calcul === (published === 'auto' ? 'indisponible' : undefined), 'état de la somme');
      }
      expect(original.textContent === (expected !== null && published === 'auto' ? String(expected) : published), 'valeur publiée remplacée');
      expect(hud.compare(banners[1]).total === 76, 'second groupe modifié');
    }
    hud.restore(post);
    expect(before === post.outerHTML, 'restauration HTML');
    expect(tree.every(([el, children]) => el.childNodes.length === children.length &&
      children.every((node, i) => el.childNodes[i] === node)), 'identité et ordre des nœuds restaurés');
    count++;
  }

  // Le rendu initial ne doit pas relire les vitesses pour le diagnostic.
  // Une comparaison ultérieure doit néanmoins observer le thème actuel.
  for (const published of ['auto', '500']) {
    const post = postOf(teams(alpha, published)), before = post.outerHTML;
    const value = [...post.querySelectorAll('.vitesse')].find(n => n.textContent === '190');
    const view = document.defaultView, original = view.getComputedStyle;
    let reads = 0;
    view.getComputedStyle = function (node, ...args) {
      if (node === value && node.closest('[data-fdc]')) reads++;
      return original.call(this, node, ...args);
    };
    try {
      if (hud.enhancePost(post) !== 3 || reads !== 1) throw Error(published + ' • lectures de vitesse ' + reads);
    } finally {
      view.getComputedStyle = original;
    }
    const group = post.querySelector('[data-fdc-team]');
    if (hud.compare(group).total !== 495) throw Error('vitesse initiale');
    value.classList.add('permanent');
    if (hud.compare(group).total !== null) throw Error('vitesse masquée après rendu');
    value.classList.remove('permanent');
    if (hud.compare(group).total !== 495) throw Error('vitesse rétablie après rendu');
    hud.restore(post);
    if (post.outerHTML !== before) throw Error('restauration après changement du thème');
    count++;
  }

  for (const [label, html, selector] of hidden) {
    check(label, postOf(teams(html)), 'enhancePost', selector);
    check(label + ' avec valeur du juge', postOf(teams(html, '777')), 'enhancePost', selector, '777');
  }
  // Reproduire les deux pertes de contexte aussi sans bandeau de vitesse.
  for (const [label, html, selector] of hidden.slice(0, 2)) {
    const post = postOf(title + html + versus + beta);
    check(label, post, 'enhancePost', selector);
    check(label, post, 'enhance', selector);
  }
  const hiddenTitle = postOf(title + alpha);
  hiddenTitle.classList.add('story');
  check('preuve de combat cachée', hiddenTitle, 'enhancePost', '.titre');
  const old = name => name + ' : <font color="green">390</font><br>Vitesse : <font color="orange">90</font><br>' +
    'Dégâts : <font color="red">330</font><br>';
  const archive = postOf(title + old('Alpha') + old('Beta'));
  archive.classList.add('archive');
  check('vitesse historique', archive, 'enhancePost', 'font[color="orange"]');
  for (const published of ['auto', '777']) {
    const gap = '<span class="permanent">Contre</span><br>';
    check('limite masquée', postOf(teams(alpha + gap, published)), 'enhancePost', '.permanent', published);
    const caption = teams(alpha, published).replace('Vitesse totale de l’équipe', '<span class="permanent">Vitesse totale de l’équipe</span>');
    check('libellé masqué', postOf(caption), 'enhancePost', '.permanent', published);
    const after = postOf(teams(marked('vitesse', 'apres-hud'), published));
    check('vitesse masquée par le thème après conversion', after, 'enhancePost', '', published, {after: true});
    const struck = postOf(teams(marked('vitesse', 'barree-hud'), published));
    check('vitesse barrée par le thème après conversion', struck, 'enhancePost', '', published, {after: 'barre'});
    for (const [label, html] of crossed)
      check(label, postOf(teams(html, published)), 'enhancePost', '.crossed', published, {strike: true});
    // Une révision structurée des PV reste interprétable, même si le navigateur
    // applique visuellement une barre au premier nombre via sa feuille par défaut.
    for (const tag of ['s', 'del']) {
      const updated = alpha.replace('100', '<' + tag + '>100</' + tag + '> → 0 PV');
      check('PV rectifiés avec ' + tag, postOf(teams(updated, published)), 'enhancePost', '', published, {expected: 305});
    }
    const changed = alpha.replace('190', '<s>190</s> → 200');
    check('vitesse avec deux valeurs', postOf(teams(changed, published)), 'enhancePost', '', published, {expected: null});
  }
  // Deux lecteurs acceptent aussi un nom non classé et une fiche complète
  // absorbée par la puce d'introduction d'un ancien arbitrage.
  const plain = postOf(teams(alpha.replace(' class="humain"', '')));
  check('nom libre visible', plain, 'enhancePost');
  plain.classList.add('hide-name');
  check('nom libre caché', plain, 'enhancePost', 'strong:not([class])');
  const intro = '<li class="capacité_spéciale"><em>Alpha commence le combat.</em><br>' + alpha +
    '<span class="bestiaire-champ">Capacités spéciales</span> : </li>' +
    '<li class="capacité_spéciale"><em>Feu</em> : Effet.</li><br>';
  const trapped = postOf(title + intro + versus + beta);
  check('fiche dans la puce', trapped, 'enhancePost', '', 'auto', {cards: 2});
  trapped.classList.add('hide-field');
  check('vitesse dans la puce', trapped, 'enhancePost', 'li .vitesse');
  trapped.classList.replace('hide-field', 'hide-intro');
  check('puce d’introduction cachée', trapped, 'enhancePost', 'li .vitesse');
  const dynamic = postOf(teams(alpha.replace('class="vitesse"', 'class="vitesse dynamic"')));
  check('avant changement de thème', dynamic, 'enhancePost');
  dynamic.classList.add('hide');
  check('après changement de thème', dynamic, 'enhancePost', '.dynamic');
  dynamic.classList.remove('hide');
  check('retour au thème initial', dynamic, 'enhancePost');
  check('aperçu détaché', postOf(teams(), true), 'enhance');
  check('aperçu détaché du simulateur', postOf(teams(), true), 'enhancePost');
  check('publication du juge', postOf(teams(alpha, '777')), 'enhancePost', '', '777');
  check('conteneur sans boîte', postOf(teams(marked('vitesse', 'no-box'))), 'enhancePost');
  check('citation masquée sans rapport', postOf('<blockquote class="permanent">' + alpha + '</blockquote>' + teams()), 'enhancePost');
  // Le forum barre le conteneur de l'effet. Aucun nombre de cet effet
  // ne doit être confondu avec la vitesse ou les PV d’un combattant.
  const power = status => '<li class="capacité_spéciale ' + status + '"><em>Réserve</em> : ' +
    '<strong class="vitalité">1000</strong></li>';
  for (const status of ['utilisée', 'bloquée', 'non_applicable', 'annulée', 'non_réalisable']) {
    const post = postOf(title + alpha + '<span class="bestiaire-champ">Capacités spéciales</span> : ' +
      power(status) + versus + beta);
    const item = post.querySelector('li');
    if (!getComputedStyle(item).textDecorationLine.includes('line-through')) throw Error('État sans barre CSS');
    check('capacité ' + status, post, 'enhancePost', '', '', {cards: 2, verify(expect, root) {
      expect(root.contains(item) && item.querySelector('.vitalité').textContent === '1000', 'valeur du pouvoir perdue');
      expect(root.querySelector('.fdc-stats .vitalité').textContent === '100', 'PV du pouvoir attribués au joueur');
    }});
  }
  const reserve = status => alpha + '<span class="bestiaire-champ">Capacités spéciales</span> : ' +
    power(status).replace('</li>', ' et <strong class="vitalité">1500</strong></li><br>');
  for (const status of ['utilisée', 'bloquée', 'non_applicable', 'annulée', 'non_réalisable',
    'imblocable utilisée', 'active utilisée', 'partition utilisée', 'partition non_réalisable',
    'imblocable bloquée', 'imblocable annulée']) {
    const post = postOf(teams(reserve(status)));
    const item = post.querySelector('li');
    check('deux valeurs dans ' + status, post, 'enhancePost', '', 'auto', {cards: 3, verify(expect, root) {
      expect(item.closest('[data-fdc]') === root.querySelector('[data-fdc]'), 'puce détachée du combattant');
      expect(item.querySelectorAll('.vitalité').length === 2, 'PV imbriqués perdus');
      expect(hud.compare(root.querySelector('[data-fdc-team]')).total === 495, 'vitesse du camp modifiée');
      if (status === 'imblocable utilisée') expect(item.dataset.fdcState === 'shield-used', 'double état perdu');
    }});
  }
  check('classe étrangère dans une capacité barrée', postOf(teams(reserve('utilisée autre'))),
    'enhancePost', 'li.autre', 'auto', {strike:true});
  check('valeur masquée dans une capacité composée', postOf(teams(reserve('imblocable utilisée')
    .replace('class="vitalité">1500', 'class="vitalité permanent">1500'))), 'enhancePost', '.permanent');
  check('correction individuelle dans une capacité composée', postOf(teams(reserve('imblocable utilisée')
    .replace('class="vitalité">1500', 'class="vitalité crossed">1500'))), 'enhancePost', '.crossed', 'auto', {strike:true});
  const defeated = html => '<div class="combat-vaincu">' + html + '</div>';
  for (const value of ['0','MORT','110']) {
    const post = postOf(title + defeated(alpha.replace('100',value)) + versus + beta);
    const box = post.querySelector('.combat-vaincu');
    if (!getComputedStyle(box).textDecorationLine.includes('line-through')) throw Error('Vaincu sans barre CSS');
    check('vaincu avec ' + value, post, 'enhancePost', '', '', {cards:2, verify(expect, root) {
      const card = box.querySelector('[data-fdc]');
      expect(card.querySelector('.fdc-stats .vitalité').textContent.trim() === value, 'PV modifiés');
      expect(card.dataset[value === '110' ? 'retired' : 'ko'] === '1', 'état du vaincu perdu');
      expect(!card.dataset[value === '110' ? 'ko' : 'retired'], 'état contradictoire');
      expect(root.querySelectorAll('[data-ko],[data-retired]').length === 1, 'adversaire affecté');
    }});
  }
  for (const published of ['auto','495']) {
    check('retrait avec PV positifs et vitesse ' + published, postOf(teams(defeated(alpha), published)),
      'enhancePost', '', published, {expected:null});
  }
  check('vitesse masquée dans un vaincu', postOf(title + defeated(marked('vitesse','permanent')) + versus + beta),
    'enhancePost', '.permanent');
  check('valeur barrée dans un vaincu', postOf(title + defeated(marked('vitesse','crossed')) + versus + beta),
    'enhancePost', '.crossed', '', {strike:true});
  check('deux fiches dans un seul bloc vaincu', postOf(title + defeated(alpha + beta) + versus + gamma),
    'enhancePost', '.combat-vaincu', '', {strike:true});
  // Les listes des deux camps du tour 102483 sont barrées par le thème.
  // Les pertes restent à leur place, indépendamment des combattants encore en jeu.
  const loss = '<li><strong class="bestiaire-nom skarnien">Corsaire A</strong> : ' +
    '<strong class="vitalité" data-base="2100">0</strong></li>';
  const losses = items => '<div class="sans_br combat-vaincu"><ul>' + items + '</ul></div>';
  const post = postOf(title + alpha + losses(loss + loss.replace('A<','B<')) + versus + beta + losses(loss));
  const groups = [...post.querySelectorAll('.combat-vaincu')];
  check('listes de vaincus à zéro', post, 'enhancePost', '', '', {cards:2, verify(expect, root) {
    expect(groups.every(el => root.contains(el) && !el.closest('[data-fdc]') &&
      getComputedStyle(el).textDecorationLine.includes('line-through')), 'liste déplacée ou barre perdue');
    expect(root.querySelectorAll('.combat-vaincu [data-base="2100"]').length === 3, 'perte ou valeur altérée');
  }});
  for (const [label, invalid] of [
    ['PV positifs', loss.replace('>0<', '>42<')],
    ['autre valeur', loss.replace('</li>', '<strong class="vitesse">30</strong></li>')],
    ['acteur imbriqué', loss + '<li>' + gamma + '</li>'],
    ['annotation concurrente', loss.replace('>0<', '>0 si échec<')]
  ]) check(label, postOf(title + alpha + losses(invalid) + versus + beta),
    'enhancePost', '.combat-vaincu', '', {strike:true});
  check('perte masquée par le thème', postOf(title + alpha +
    losses(loss.replace('vitalité', 'vitalité permanent')) + versus + beta), 'enhancePost', '.permanent');
  check('correction sur une capacité utilisée', postOf(title + alpha +
    power('utilisée').replace('vitalité','vitalité crossed') + versus + beta),
    'enhancePost', '.crossed', '', {strike:true});
  // Restaurer avant toute sérialisation HTML. Lire le DOM intermédiaire
  // masquerait le résidu style="" que Chromium laissait sur le nom.
  const colored = postOf(title + alpha.replace('<strong class="humain">Alpha</strong>',
    '<font color="#FFFFFF"><strong>Alpha</strong></font>') + versus + beta);
  const initial = colored.outerHTML, name = colored.querySelector('font strong');
  if (hud.enhancePost(colored) !== 2) throw Error('Nom en couleur non converti');
  hud.restore(colored);
  if (initial !== colored.outerHTML || name !== colored.querySelector('font strong'))
    throw Error('Restauration immédiate du nom coloré');
  count++;
  return count;
}

test('Visibilité CSS des statistiques avant déplacement et prudence des sommes • Chrome', t => {
  const chrome = process.env.CHROME_BIN || 'google-chrome';
  try {
    execFileSync(chrome, ['--version'], {encoding: 'utf8', timeout: 10000});
  } catch (e) {
    if (process.env.GITHUB_ACTIONS === 'true' || process.env.CI === 'true' || process.env.CHROME_BIN || e.code !== 'ENOENT') throw e;
    return t.skip('Chrome absent localement. Le contrôle est obligatoire en CI.');
  }
  const folder = mkdtempSync(join(tmpdir(), 'duralas-visibilite-'));
  try {
    for (const file of ['moteur.js', 'hud.css']) copyFileSync(new URL('../../' + file, import.meta.url), join(folder, file));
    const page = join(folder, 'controle.html');
    writeFileSync(page, `<!doctype html><meta charset="utf-8">
      <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src file:; style-src file: 'unsafe-inline'; font-src data:; img-src data:">
      <style>
        .postbody > .secret-context,.hide > .dynamic{display:none}
        .postbody > .secret-combined span,.transparent{opacity:0}
        .permanent{display:none!important}.invisible{visibility:hidden}.zero{font-size:0}
        .hide-name > strong:not([class]),.hide-field > li > .vitesse,.hide-intro > li{display:none}
        .masked{content-visibility:hidden}.no-box{display:contents}
        .story > .titre,.archive > font[color="orange"]{display:none}
        [data-fdc] .apres-hud{opacity:0}.crossed,[data-fdc] .barree-hud{text-decoration:line-through!important}
        .capacité_spéciale.annulée,.capacité_spéciale.bloquée,.capacité_spéciale.non_applicable,
        .capacité_spéciale.non_réalisable,.capacité_spéciale.utilisée,.combat-vaincu{text-decoration:line-through}
        .combat-vaincu span:first-child,.combat-vaincu strong:first-child{text-decoration:none}
      </style>
      <link rel="stylesheet" href="hud.css"><script data-simulateur src="moteur.js"></script>
      <body><script src="mesure.js"></script></body>`);
    writeFileSync(join(folder, 'mesure.js'), `${scenarios.toString()}
      try {
        const script = document.querySelector('script[data-simulateur]');
        const hud = script.duralasPreview({version:1, portraits:[]}, 'https://hud.invalid/', 'test');
        document.body.textContent = 'VISIBILITE/' + scenarios(document, hud);
      } catch (e) { document.body.textContent = e.stack; }`);
    const html = execFileSync(chrome, [
      '--headless', '--disable-background-networking', '--no-first-run', '--user-data-dir=' + join(folder, 'profil'),
      '--dump-dom', pathToFileURL(page).href
    ], {encoding: 'utf8', timeout: 45000, stdio: ['ignore', 'pipe', 'pipe']});
    assert.ok(html.includes('>VISIBILITE/104</body>'), html.slice(-950));
  } finally {
    rmSync(folder, {recursive: true, force: true, maxRetries: 3});
  }
});
