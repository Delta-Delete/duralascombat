import assert from 'node:assert/strict';
import { test } from 'node:test';
import { read } from '../helpers.mjs';
import { replayArchive } from '../archive.mjs';

const addresses = JSON.parse(read('tests/fixtures/exceptions-4.20.json'))
  .filter(entry => entry.reason === 'Anciennes lignes de capacités colorées')
  .flatMap(({ topic, posts }) => posts.map(id => [topic, id]));

function actor(name, hp, speed, damage) {
  return name + ' : <font color="green">' + hp + '</font><br>' +
    'Vitesse : <font color="orange">' + speed + '</font><br>' +
    'Dégâts : <font color="red">' + damage + '</font>';
}
const first = actor('Aube', 128, 31, 24);
const second = actor('Roi', 86, 45, 37);
const duel = bonus => '<div class="titre">Combat</div><br>' + first + '<br>' + bonus +
  '<br><div class="combat-séparation">Contre</div><br>' + second;
const battle = 'Bonus : Éclat : Vitesse doublée [Imblocable]<br>' +
  '<dl class="codebox spoiler"><dt>Effets</dt><dd>Au deuxième tour.</dd></dl>';
const dart = 'Reine pondeuse : Appel [Utilisée]<br>Drain de vie royal : Soin [Inactif]';
const khali = 'Bonus : Garde : Protection [Bloquée]<br>N’utilise pas de dé.';

// Seule la lecture du bonus est ciblée. Les deux séries de statistiques
// colorées restent reconnues même dans un message voisin.
function replay([topic, id], bonus, inspect) {
  replayArchive(topic, id, duel(bonus), (post, cards, ref) => {
    const fields = ['.fdc-head > strong', '.vitalité', '.vitesse', '.dégâts'];
    assert.deepEqual(cards.map(card => fields.map(css => card.querySelector(css)?.textContent)), [
      ['Aube', '128', '31', '24'], ['Roi', '86', '45', '37']
    ], ref);
    assert.ok(!cards[1].querySelector('li, dl'), ref);
    if (inspect) {
      assert.ok(!post.querySelector('[data-fdc-anomalies], [data-partial]'), ref);
      inspect([...cards[0].querySelectorAll('li')]);
    } else {
      assert.equal(cards[0].dataset.partial, '1', ref);
      assert.ok(!cards[0].querySelector('li, dl'), ref);
      assert.ok(post.querySelector('[data-fdc-anomalies]')?.textContent.includes('Aube · Lecture partielle'), ref);
      assert.ok(post.innerHTML.includes(bonus), 'Le bonus non reconnu doit rester intact sur ' + ref);
    }
  }, {expected: 2});
}

function inspectBattle(items) {
  assert.equal(items.length, 1);
  assert.equal(items[0].dataset.fdcState, 'shield');
  assert.equal(items[0].firstChild.textContent, 'Éclat : Vitesse doublée [Imblocable]');
  const spoiler = items[0].querySelector('dl.codebox.spoiler');
  assert.equal(spoiler?.querySelector('dt')?.textContent, 'Effets');
  assert.equal(spoiler?.querySelector('dd')?.textContent, 'Au deuxième tour.');
}

function inspectDart(items) {
  assert.deepEqual(items.map(item => [item.textContent, item.dataset.fdcState]), [
    ['Reine pondeuse : Appel [Utilisée]', 'used'],
    ['Drain de vie royal : Soin [Inactif]', 'inactive']
  ]);
}

function inspectKhali(items) {
  assert.equal(items.length, 2);
  assert.equal(items[0].textContent, 'Garde : Protection [Bloquée]');
  assert.equal(items[0].dataset.fdcState, 'blocked');
  assert.equal(items[1].textContent, 'N’utilise pas de dé.');
  assert.equal(items[1].dataset.fdcLegacyNote, '1');
  assert.ok(!items[1].hasAttribute('data-fdc-state'));
}

// Le bonus explicite de Khali est également permis dans les deux autres
// familles. Les refus croisés empêchent d’élargir par erreur sa portée.
const examples = {
  1804: [battle, inspectBattle, [dart]],
  2039: [dart, inspectDart, [battle]],
  2445: [khali, inspectKhali, [battle, dart]],
  2488: [khali, inspectKhali, [battle, dart]]
};

test('Archives colorées • quinze adresses de référence réparties sur les quatre sujets', () => {
  assert.equal(new Set(addresses.map(pair => pair.join('/'))).size, 15);
  for (const [topic, expected] of [[1804, 4], [2039, 6], [2445, 3], [2488, 2]]) {
    assert.equal(addresses.filter(([t]) => t === topic).length, expected);
  }
});

for (const [topic, id] of addresses) {
  test('t' + topic + ' #' + id + ' • bonus intégré ici, conservé hors fiche chez les voisins', () => {
    const [bonus, inspect, forbidden] = examples[topic];
    replay([topic, id], bonus, inspect);
    replay([topic, id + 1], bonus);
    replay([topic + 1, id], bonus);
    for (const other of forbidden) replay([topic, id], other);
  });
}

test('Bataille • un spoiler narratif reste hors de la capacité', () => {
  replay([1804, 53822], battle.replace('Effets', 'Récit'));
});

test('Dartiques • une ligne non reconnue interdit la reprise du groupe sans intitulé', () => {
  replay([2039, 62820], dart.replace('Drain de vie royal', 'Récit'));
});

test('Khali • une phrase de récit ne devient pas une note de combat', () => {
  replay([2445, 71147], khali.replace('N’utilise pas de dé.', 'Le combat continue.'));
});
