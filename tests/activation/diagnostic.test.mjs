import { test } from 'node:test';
import assert from 'node:assert/strict';
import { datedArchive } from '../archive.mjs';
import { parseHTML } from '../dom.mjs';
import { actor, assets, combat, entry, forum, inDirectory, nav, post, render, title, topic } from './forum.mjs';

const path = topic + '?hud=diagnostic';
const panelSelector = '[data-fdc-diagnostic]';
const protectedText = 'FrelonPourpre';
const divider = '<br><div class="combat-séparation">Contre</div><br>';
const caption = '<br><span class="bestiaire-champ">Capacités spéciales</span> : ';
const power = '<ul><li class="capacité_spéciale"><em>Élan</em> : Action.</li></ul>';
const duel = (extra, opponent = actor('Vent')) => title + actor(protectedText) + extra + divider + opponent;
const refused = duel('', actor('Vent').replace('class="vitesse"', 'class="x"'));
const partial = duel(caption + power + '<dl class="codebox spoiler"><dt>Apparence</dt><dd>Note.</dd></dl>' + power);
const malformed = title + actor().replace('<strong class="vitalité">390</strong>', '<i class="vitalité">390</i>');

function checkOriginal({ document, scope, original, nodes }) {
  assert.equal(document.querySelector(panelSelector), null);
  for (const root of document.querySelectorAll('.postbody')) scope.DuralasHUD?.restore(root);
  assert.equal(document.body.outerHTML, original);
  const after = [...document.querySelectorAll('body *')];
  assert.equal(after.length, nodes.length);
  assert.ok(after.every((element, index) => element === nodes[index]), 'Identité des éléments du forum');
}

// Le panneau est extérieur aux messages, y compris si aucun n’a été converti.
async function diagnose(input, expected) {
  const page = await render({ path, ...input });
  const { document, scope, warnings } = page;
  assert.deepEqual(warnings, []);
  const panels = [...document.querySelectorAll(panelSelector)];
  assert.equal(panels.length, 1);
  const [panel] = panels;
  assert.ok(document.body.contains(panel) && !panel.closest('.postbody'));
  const results = [...panel.querySelectorAll('[data-fdc-result]')];
  assert.deepEqual(results.map(n => n.dataset.fdcResult), expected);
  assert.doesNotMatch(panel.outerHTML, /FrelonPourpre|Holith|Mammouth|privé-|\/t6920|456789|987654/i);
  assert.equal(scope.DuralasHUD?.diagnose, undefined);
  assert.equal(scope.DuralasHUD?.diagnoseForum, undefined);
  const styles = panel.querySelectorAll('link[rel="stylesheet"]');
  assert.equal(styles.length, 1);
  assert.equal(styles[0].href, assets + 'styles/diagnostic.css?v=' + page.cfg.revision);
  assert.equal(styles[0].referrerPolicy, 'no-referrer');
  return { ...page, panel, results };
}

function cause(result, expected) {
  const note = result.querySelector('[data-fdc-cause="' + expected + '"]');
  assert.ok(note?.textContent.trim(), 'Explication absente pour ' + expected);
}

for (const query of ['', '?hud=essai', '?x=diagnostic', '?hud=diagnostic&hud=diagnostic', '?hud=diagnostic&hud=off',
  '?hud=off&hud=diagnostic', '#hud=diagnostic']) {
  test('Diagnostic • aucune ouverture implicite ou ambiguë • ' + (query || 'mode normal'), async () => {
    checkOriginal(await render({path: topic + query}));
  });
}

for (const [label, input] of [
  ['section exclue', {nav: nav(2, 810)}],
  ['bestiaire', {path: '/t556-bestiaire?hud=diagnostic'}],
  ['mode désactivé', {cfg: {mode: 'off'}}],
  ['annonce', {...inDirectory, list: entry('<strong>IMPORTANT</strong>')}],
  ['annuaire indisponible', {...inDirectory, refused: true}],
  ['changement de page', {beforeBody: '/t6920p25-suite?hud=diagnostic'}],
  ['fin du diagnostic pendant le chargement du moteur', {beforeBody: topic}],
  ['désactivation en cours de chargement', {offDuringLoad: true}],
  ['échec du moteur', {fail: 'moteur.js'}],
  ['échec du registre', {fail: 'data/portraits.json'}],
  ['navigation entre deux messages', {raw: post(combat) + post(combat, 2000), pause: '/t9999-autre?hud=diagnostic'}]
]) {
  test('Diagnostic • garder toutes les protections du pilote • ' + label, async () => {
    const page = await render({path, ...input});
    assert.equal(page.scope.DuralasHUD, undefined);
    checkOriginal(page);
  });
}

test('Diagnostic • Stàralas conserve le fonctionnement ordinaire, sans panneau', async () => {
  const page = await render({path, nav: '<span class="nav"><a href="/c11-objectif-staralas">Stàralas</a>' +
    '<a href="/f242-systeme-solaire-de-staralas">Système</a></span>'});
  assert.equal(page.document.querySelectorAll('[data-fdc]').length, 2);
  checkOriginal(page);
});

test('Diagnostic • rendu et requêtes identiques à la lecture normale, fermeture sans perte', async () => {
  const raw = post('Un récit ordinaire.') + post(combat, 456789);
  const normal = await render({raw});
  const page = await diagnose({raw, path: topic + '?x=1&hud=diagnostic#456789', repeat: true}, ['ok']);
  assert.deepEqual(page.requests, normal.requests);
  assert.equal(page.document.querySelector('#p456789').outerHTML, normal.document.querySelector('#p456789').outerHTML);
  assert.equal(page.document.querySelectorAll('[data-fdc]').length, 2);
  page.panel.querySelector('[data-fdc-dismiss]').click();
  assert.equal(page.document.querySelectorAll('[data-fdc]').length, 2);
  checkOriginal(page);
});

test('Diagnostic • atteindre le bon message, réduire, rouvrir et quitter sans perdre l’ancre', async () => {
  const raw = post('Un récit ordinaire.') + post(combat, 456789);
  const page = await diagnose({raw, path: '/t6920p25-test?x=1&hud=diagnostic#456789'}, ['ok']);
  const {panel, document, scope} = page;
  const state = {pagination: 25}, changes = [];
  scope.history = {state, replaceState: (...args) => changes.push(args)};
  const toggle = panel.querySelector('[data-fdc-toggle]');
  const locate = page.results[0].querySelector('[data-fdc-locate]');
  const target = document.querySelector('#p456789 .postbody');
  let scrolled;
  target.scrollIntoView = function () { scrolled = this; };
  assert.equal(toggle.getAttribute('aria-expanded'), 'true');
  assert.ok(locate.getAttribute('aria-label'));
  locate.click();
  assert.equal(scrolled, target);
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  toggle.click();
  assert.equal(toggle.getAttribute('aria-expanded'), 'true');
  assert.deepEqual(changes, []);
  panel.querySelector('[data-fdc-dismiss]').click();
  assert.deepEqual(changes, [[state, '', forum + '/t6920p25-test?x=1#456789']]);
  checkOriginal(page);
});

test('Diagnostic • récit sans combat, aucun chargement du registre ou des styles de combat', async () => {
  const page = await diagnose({html: 'Mon combat aurait pu tourner autrement.', repeat: true}, []);
  assert.ok(page.panel.textContent.trim());
  assert.equal(page.scope.DuralasHUD, undefined);
  assert.ok(!page.requests.some(url => /hud\.css|portraits\.json/.test(url)));
  page.panel.querySelector('[data-fdc-dismiss]').click();
  checkOriginal(page);
});

test('Diagnostic • un échec du relevé ne doit pas annuler le rendu du combat', async () => {
  const raw = post(combat) + post(combat, 2000);
  const page = await render({path, raw, interrupt: true});
  assert.equal(page.document.querySelectorAll('[data-fdc]').length, 4);
  assert.equal(page.document.querySelectorAll('[data-fdc-result="ok"]').length, 1);
  page.document.querySelector('[data-fdc-dismiss]').click();
  checkOriginal(page);
});

for (const [label, html, status, causes] of [
  ['triplet sans contexte, sans lecture isolée du simulateur', actor(), 'native', ['context']],
  ['balise de vitalité incorrecte avant le chargement ordinaire', malformed, 'native', ['prefilter', 'tag']],
  ['vitesse non lue sur la deuxième fiche', refused, 'refused', ['incomplete', 'speed']],
  ['balise de capacité mal fermée', duel(caption + power.replace('spéciale"', 'spéciale&lt;em"')), 'refused', ['markup']]
]) {
  test('Diagnostic • ' + label, async () => {
    const page = await diagnose({html}, [status]);
    for (const code of causes) cause(page.results[0], code);
    assert.equal(page.scope.DuralasHUD, undefined);
    assert.equal(page.document.querySelector('style[data-duralas-pilote],[data-fdc]'), null);
    page.panel.querySelector('[data-fdc-dismiss]').click();
    checkOriginal(page);
  });
}

test('Diagnostic • aucun résultat tiré d’un bloc protégé, même quand les balises BBCode restent brutes', async () => {
  const hidden = '<blockquote>' + refused + '</blockquote><div class="signature">' + combat + '</div>' +
    '<div hidden>' + malformed + '</div><div class="spoiler">' + partial + '</div>' +
    '<code>' + combat + '</code><div data-fdc-ignore>' + refused + '</div>' +
    '[quote="privé-Auteur"]' + combat + '[/quote][spoiler]' + refused + '[/spoiler][code]' + malformed + '[/code]';
  const page = await diagnose({html: hidden}, []);
  assert.ok(page.panel.textContent.trim());
  assert.equal(page.panel.querySelector('[data-fdc-cause]'), null);
  assert.equal(page.scope.DuralasHUD, undefined);
  page.panel.querySelector('[data-fdc-dismiss]').click();
  checkOriginal(page);
});

test('Diagnostic • les zones protégées ne décalent pas les positions indiquées pour un même refus', async () => {
  const normal = await diagnose({html: refused}, ['refused']);
  const prefix = '[quote]' + refused + '[/quote]<div hidden>' + malformed + '</div>' +
    '<blockquote>' + actor() + '</blockquote>';
  const quoted = await diagnose({html: prefix + refused}, ['refused']);
  const causes = page => [...page.results[0].querySelectorAll('[data-fdc-cause]')]
    .map(n => [n.dataset.fdcCause, n.textContent]);
  cause(quoted.results[0], 'speed');
  assert.deepEqual(causes(quoted), causes(normal));
});

test('Diagnostic • isoler refus, lecture partielle, doublon et lecture complète sur une même page', async () => {
  const raw = post(refused) + post(partial, 456789) +
    post(duel(caption + caption + power) + '<a href="https://privé-zone.invalid/">privé-note</a>', 987654) +
    post('<blockquote>' + partial + '</blockquote>' + combat, 4000);
  const page = await diagnose({raw}, ['refused', 'partial', 'notice', 'ok']);
  cause(page.results[0], 'incomplete');
  cause(page.results[1], 'partial');
  assert.equal(page.document.querySelectorAll('[data-fdc][data-partial]').length, 1);
  assert.match(page.results[2].textContent, /doublon/i);
  assert.equal(page.results[3].querySelector('[data-fdc-cause]'), null);
  const filter = page.panel.querySelector('[data-fdc-filter]');
  assert.equal(filter.getAttribute('aria-pressed'), 'true');
  assert.deepEqual(page.results.map(n => n.hidden), [false, false, false, true]);
  filter.click();
  assert.equal(filter.getAttribute('aria-pressed'), 'false');
  assert.ok(page.results.every(n => !n.hidden));
  const normal = await render({raw});
  const messages = doc => [...doc.querySelectorAll('.postbody')].map(n => n.outerHTML);
  assert.deepEqual(messages(page.document), messages(normal.document));
  page.panel.querySelector('[data-fdc-dismiss]').click();
  checkOriginal(page);
});

test('Diagnostic • une fiche validée par l’annuaire conserve son unique combattant', async () => {
  const page = await diagnose(inDirectory, ['ok']);
  assert.equal(page.document.querySelectorAll('[data-fdc]').length, 1);
  page.panel.querySelector('[data-fdc-dismiss]').click();
  checkOriginal(page);
});

test('Diagnostic • atteindre directement la fiche partielle sans altérer la présentation', async () => {
  const page = await diagnose({html:partial}, ['partial']);
  const [target] = page.document.querySelectorAll('[data-fdc][data-partial]');
  const link = page.panel.querySelector('[data-fdc-card]');
  assert.equal(link.textContent, 'Fiche 1');
  const before = target.outerHTML;
  let destination;
  target.scrollIntoView = function () { destination = this; };
  link.click();
  assert.equal(destination, target);
  assert.equal(target.outerHTML, before);
  page.panel.querySelector('[data-fdc-dismiss]').click();
  checkOriginal(page);
});

test('Diagnostic • un tour incomplet de 2023 garde son format et ne demande aucune correction', async () => {
  const {document} = parseHTML('<html><body></body></html>');
  datedArchive(partial, 'Mar 19 Déc 2023 - 10:11')(document, 456789);
  const page = await diagnose({raw: document.body.innerHTML}, []);
  assert.equal(page.document.querySelector('[data-fdc]'), null);
  page.panel.querySelector('[data-fdc-dismiss]').click();
  checkOriginal(page);
});
