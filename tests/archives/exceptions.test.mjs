import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse } from 'acorn';
import { assemble } from '../../scripts/assembler.mjs';
import { message, preview, read } from '../helpers.mjs';

const initial = JSON.parse(read('tests/fixtures/exceptions-4.20.json'));
const ref = initial.flatMap(({ topic, posts }) => posts.map(post => topic + '/' + post));
const version522 = [
  { topic:2242, posts:[66562,66577], rule:'duelEnveloppe', reason:'Duel coloré avec une enveloppe par ligne' },
  { topic:2249, posts:[66734], rule:'tourellesArretees', reason:'Tourelles hors service sans valeur de PV' },
  { topic:5258, posts:[131146,132321], rule:'capacitesItaliques', reason:'Capacités en italique après le libellé' }
];
const version525 = [
  { topic:2819, posts:[82635], rule:'joueursRitournelle', reason:'Joueurs et Barde de la Ritournelle' },
  { topic:2819, posts:[84698,86154], rule:'duelRitournelle', reason:'Duel de la Ritournelle' },
  { topic:3032, posts:[89499,91349,96775,100330,115303,115306,115318], rule:'donjonTempete', reason:'Grotte, section joueurs sans niveaux' },
  { topic:3041, posts:[86808,86903], rules:['degatsAvantVitesse','duelVs'], reason:'Dégâts avant vitesse et VS centré' },
  { topic:3094, posts:[87991,92060,92391], rule:'degatsAvantVitesse', reason:'Dégâts avec bonus avant vitesse' },
  { topic:3210, posts:[90558,90563,90591,90671,90727], rule:'vaguesSkarniennes', reason:'Vagues en deux camps avec effets sans rubrique' },
  { topic:3253, posts:[92047,92385], rule:'degatsAvantVitesse', reason:'Dégâts avant vitesse' },
  { topic:3732, posts:[103854,104378], rule:'auraNeivin', reason:'Aura et sous-listes des disciples' },
  { topic:3734, posts:[115084,129477,140893], rule:'donjonTempete', reason:'Grotte, invocations et compagnons' },
  { topic:4141, posts:[113074,115631], rule:'contratKelpis', reason:'Contrat et famille Kelpi' },
  { topic:4169, posts:[115101,115261,116858,118562,119057,119881,129479,140894,166931], rule:'donjonTempete', reason:'Grotte, niveaux, rôles et Mirage' },
  { topic:4338, posts:[117612,117804,117945,118019], rule:'libellesIsonade', reason:'Rubriques des Isonades' },
  { topic:4344, posts:[115896,116072,116149,116846,117138,117438], rule:'partitionsHoly', reason:'Partitions et listes imbriquées' },
  { topic:4707, posts:[123537,124427,127096], rule:'specialisationsKashay', reason:'Spécialisations du temple' },
  { topic:4834, posts:[126795], rule:'listesIsonade', reason:'Listes des Isonades' },
  { topic:5127, posts:[158091], rule:'kelpis', reason:'Séparation des Kelpis' },
  { topic:5306, posts:[131023,131119,131407,131521,131559], rule:'duelLivre', reason:'Duel dont les adversaires sont pris dans une puce' },
  { topic:6291, posts:[149706,149776,149787], rule:'captureManta', reason:'Capture aux vies multiples' }
];
const additions = [...version522, ...version525];
const reference = [...initial, ...additions];

// La liste de départ est conservée, y compris les formes désormais reconnues
// par leur structure. Une clé de contexte ne doit jamais devenir une règle globale.
const byFormat = new Set([4451, 5861, 6891, 6972, 7374]);
const retained = initial.filter(entry => !byFormat.has(entry.topic));
const kept = retained.flatMap(({ topic, posts }) => posts.map(post => topic + '/' + post));
const { archiveTargets, archiveHas } = new Function(
  "'use strict';\n" + read('src/legacy/adresses.js') + '\nreturn {archiveTargets, archiveHas};'
)();

test('Inventaire • préserver la référence 4.20 et distinguer les ajouts des 5.22 et 5.25', () => {
  assert.equal(new Set(initial.map(g => g.topic)).size, 43);
  assert.equal(ref.length, 113);
  assert.equal(new Set(ref).size, ref.length);
  assert.equal(kept.length, 99);
  assert.equal(new Set(retained.map(g => g.topic)).size, 38);
  const seen = new Set();
  for (const [topic, posts, ...rules] of archiveTargets) {
    assert.ok(rules.length && posts.length && Number.isSafeInteger(topic));
    assert.equal(new Set(rules).size, rules.length);
    for (const post of posts) {
      assert.ok(Number.isSafeInteger(post) && post > 0);
      const key = topic + '/' + post;
      assert.ok(!seen.has(key), 'Couple en double ' + key);
      seen.add(key);
    }
  }
  const extra = additions.flatMap(({topic, posts}) => posts.map(id => topic + '/' + id));
  assert.equal(version522.flatMap(g => g.posts).length, 5);
  assert.equal(version525.flatMap(g => g.posts).length, 61);
  assert.equal(extra.length, 66);
  assert.equal(seen.size, kept.length + extra.length);
  assert.deepEqual(seen, new Set([...kept, ...extra]));
});

// La référence 4.20 regroupait certaines décisions différentes sous la même
// description. Vérifier aussi les variantes et les cumuls, pas seulement les totaux.
function expectedRules({topic, reason, rule, rules: explicit}) {
  if (explicit) return explicit;
  if (rule) return [rule];
  if (byFormat.has(topic)) return [];
  const rules = [];
  if (reason.includes('Lecteur final')) rules.push('lectureFinale');
  if (topic === 3708) rules.push('captureFilet');
  if (topic === 6244) rules.push('ficheCentree');
  if (topic === 4840) rules.push('guerreFaction');
  if (topic === 5578) rules.push('invocationPartielle');
  if (reason.includes('Atomisé')) rules.push('fosse', 'atomise');
  if (reason.includes('colorées')) rules.push(topic === 1804 ? 'bonusBataille' : topic === 2039 ? 'bonusDartiques' : 'bonusKhali');
  if (reason.includes('Vynotyx')) rules.push('vynotyx');
  if (reason.includes('Mirage')) rules.push([4473,4883,4888].includes(topic) ? 'mirageAra' : 'mirageEhawee');
  if (reason.includes('Groupes d’archives')) rules.push(({4212:'diablotins',4626:'rejetons',4771:'jeunesDiablotins'})[topic]);
  if (reason.includes('rejetons imbriqué')) rules.push('rejetonsImbriques');
  if (reason.includes('Fin de groupe')) rules.push(topic === 4626 ? 'finRejetons' : 'finGig');
  if (reason.includes('liste ouverte')) rules.push(({
    6454:'listeCrepuscule',6957:'listeAlyena',7024:'listeGuivres',7344:'listeDuel',7349:'listeClique'
  })[topic]);
  if (reason.includes('Arène')) rules.push('arene');
  if (reason.includes('En-tête')) rules.push('titreBloque');
  if (reason.includes('Vaisseaux')) rules.push('vaisseaux');
  assert.ok(rules.length && rules.every(Boolean), reason);
  return rules;
}

test('Ciblage • les 45 règles sélectionnent uniquement leurs adresses, y compris sur les pages suivantes', () => {
  const keys = new Set(archiveTargets.flatMap(g => g.slice(2)));
  assert.equal(keys.size, 45);
  assert.equal(archiveTargets.reduce((sum, [, posts, ...rules]) => sum + posts.length * rules.length, 0), 181);
  assert.ok(!keys.has('finAvantFiche'));
  for (const entry of reference) {
    const expected = new Set(expectedRules(entry));
    for (const post of entry.posts) {
      const match = (path, id) => {
        const root = {
          ownerDocument: {location: {pathname:path}},
          closest: selector => selector === '.post[id]' && id ? {id} : null
        };
        return new Set([...keys].filter(rule => archiveHas(root, rule)));
      };
      const path = '/t' + entry.topic;
      const id = 'p' + post;
      for (const suffix of ['', '-combat', 'p25-essai', 'p50/']) {
        assert.deepEqual(match(path + suffix, id), expected, path + suffix + ' ' + id);
      }
      for (const wrong of [path+'0', path+'pabc', path+'autre', '/f'+entry.topic, '/x'+path]) {
        assert.equal(match(wrong, id).size, 0, wrong);
      }
      for (const wrong of [null, String(post), 'p0'+post, id+'a', id+'0']) {
        assert.equal(match(path, wrong).size, 0, path + ' ' + wrong);
      }
    }
  }
});

test('Les adresses des tours restent dans le registre unique', () => {
  // Comparer le fragment tel qu’il est livré, indépendamment des notes
  // de développement laissées dans les sources.
  const { code: file } = assemble(new Map([
    ['core/pilote.js', '// @include legacy/adresses.js\n'],
    ['legacy/adresses.js', read('src/legacy/adresses.js')]
  ]));
  const js = read('hud.js');
  assert.equal(js.split(file).length, 2);
  const rest = js.replace(file, '');
  const ids = new Set(reference.flatMap(g => g.posts));
  const names = new Set();
  const inspect = node => {
    if (!node?.type) return;
    if (node.type === 'Literal') {
      if (typeof node.value === 'number') assert.ok(!ids.has(node.value), 'Identifiant isolé ' + node.value);
      if (typeof node.value === 'string') names.add(node.value);
      if (node.regex) assert.doesNotMatch(node.regex.pattern, /\/t\d{4,}/);
    }
    for (const child of Object.values(node)) {
      if (Array.isArray(child)) child.forEach(inspect);
      else if (child?.type) inspect(child);
    }
  };
  inspect(parse(rest, {ecmaVersion:2023}));
  for (const rule of new Set(archiveTargets.flatMap(g => g.slice(2)))) {
    assert.ok(names.has(rule), 'Règle sans lecteur ' + rule);
  }
});

const person = name => '<strong class="humain">' + name + '</strong> : ' +
  '<strong class="vitalité">123</strong><br>' +
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">50</strong><br>' +
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">30</strong>';
const normal = '<div class="titre">Combat</div>' + person('Alpha') +
  '<div class="combat-séparation">Contre</div>' + person('Beta');

// Ces témoins garantissent qu'un identifiant seul ne force pas la conversion.
// Les messages historiques eux-mêmes ne sont pas répliqués dans le dépôt.
for (const { topic, posts, reason } of reference) {
  const { document, hud } = preview(undefined, '/t' + topic + 'p25-exemple');
  for (const id of posts) {
    test('t' + topic + ' #' + id + ' • ' + reason, () => {
      const text = message(document, 'Exemple de profil. ' + person('Alpha'), id);
      const native = text.outerHTML;
      assert.equal(hud.enhancePost(text), 0);
      assert.equal(text.outerHTML, native);
      const combat = message(document, normal, id);
      const before = combat.outerHTML;
      assert.equal(hud.enhancePost(combat), 2);
      assert.equal(combat.querySelectorAll('[data-fdc-legend]').length, 1);
      const rendered = combat.outerHTML;
      assert.equal(hud.enhancePost(combat), 2);
      assert.equal(combat.outerHTML, rendered);
      hud.restore(combat);
      assert.equal(combat.outerHTML, before);
    });
  }
}
