import assert from 'node:assert/strict';
import { test } from 'node:test';
import { read } from '../helpers.mjs';
import { replayArchive } from '../archive.mjs';

// Le DOM de ces exemples inventés reproduit deux erreurs de fermeture de liste.
// Chaque combattant a un triplet distinct, y compris les deux Guivres homonymes.
const turns = JSON.parse(read('tests/fixtures/exceptions-4.20.json'))
  .filter(({ reason }) => reason.includes('Fiches prises dans une liste ouverte'))
  .flatMap(({ topic, posts }) => posts.map(id => [topic, id]));
const groups = new Map([
  [6454, ['Crépuscule', 'Milena', 'Tapis volant']],
  [6957, ['Alyena Ombrenuit', 'Milena', 'Tapis volant']],
  [7024, ['Guivre', 'Guivre', 'Raziël']],
  [7344, ['Shelzee', 'Constantïn']],
  [7349, ['Shelzee', 'Kli-Cti', 'Cop-01', 'Ki-Gar', "Armement d'épaule de Ki-Gar"]],
]);
const title = '<div class="titre">Combat</div><br>';
const abilities = '<br><span class="bestiaire-champ">Capacités spéciales</span> : ';
const divider = '<div class="bestiaire-séparation"></div>';
const actor = (name, i) =>
  '<strong class="humain">' + name + '</strong> : <strong class="vitalité">' + (11 + i) + '</strong><br>' +
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">' + (21 + i) + '</strong><br>' +
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">' + (31 + i) + '</strong>';

// Les deux fiches suivantes commencent dans la description de la capacité précédente.
function nestedItems(names, labels, guivres) {
  function item(i) {
    return abilities + '<li class="capacité_spéciale"><em>' + labels[i - 1] + '</em> : Effet ' + i + '.<br>' +
      (guivres && i === 2 ? divider + '<br>' : '') + actor(names[i], i) + '</li>';
  }
  return title + '<em>' + actor(names[0], 0) + item(1) + item(2) + '</em>';
}

// La liste de Shelzee reste ouverte jusqu’à la fin du camp adverse.
function openList(names) {
  const spoiler = '<dl class="codebox spoiler"><dt>Apparence</dt><dd class="spoiler_content">Description.</dd></dl>';
  return title + actor(names[0], 0) + abilities + '<ul><li class="capacité_spéciale">' +
    '<em>Vigilance</em> : Observe.' + spoiler + '</li><br><div class="titre">Contre</div><br>' +
    names.slice(1).map((name, i) => actor(name, i + 1)).join('<br>') + '</ul>';
}

function replay(topic, id, html, names, inspect) {
  replayArchive(topic, id, html, (post, cards, ref) => {
    assert.deepEqual(cards.map(card => card.querySelector('.fdc-head > strong').textContent), names, ref);
    inspect?.(post, cards);
  }, {expected: names.length});
}

test('Listes ouvertes • treize couples répartis sur cinq sujets', () => {
  assert.equal(turns.length, 13);
  assert.equal(new Set(turns.map(pair => pair.join('/'))).size, 13);
  assert.deepEqual(new Set(turns.map(([topic]) => topic)), new Set(groups.keys()));
});

for (const [topic, id] of turns) {
  const names = groups.get(topic);
  const shelzee = names[0] === 'Shelzee';
  const guivres = names[0] === 'Guivre';
  const labels = guivres ? ['Enfouissement', 'Enfouissement'] : ['Spécialisation', 'Dague de vif-argent'];
  const html = shelzee ? openList(names) : nestedItems(names, labels, guivres);
  test('t' + topic + ' #' + id + ' • extraction des fiches (' + names.join(', ') + ')', () => {
    replay(topic, id, html, names, (post, cards) => {
      assert.ok(!post.querySelector('[data-fdc-anomalies], li [data-fdc], ul [data-fdc]'));
      for (const [i, card] of cards.entries()) {
        const stats = ['.vitalité', '.vitesse', '.dégâts'].map(css => card.querySelector(css).textContent);
        assert.deepEqual(stats, [String(11 + i), String(21 + i), String(31 + i)]);
      }
      if (shelzee) {
        assert.equal(cards[0].querySelector('li em').textContent, 'Vigilance');
        assert.equal(cards[0].querySelector('li .spoiler_content').textContent, 'Description.');
        assert.ok(cards.slice(1).every(card => !card.querySelector('li')));
      } else {
        assert.deepEqual(cards.map(c => c.querySelector('li')?.textContent),
          [labels[0] + ' : Effet 1.', labels[1] + ' : Effet 2.', undefined]);
        if (guivres) {
          const rule = post.querySelector('.bestiaire-séparation[data-fdc-rule]');
          assert.ok(cards[1].compareDocumentPosition(rule) & 4);
          assert.ok(rule.compareDocumentPosition(cards[2]) & 4);
        }
      }
    });

    // Hors exception, le moteur ordinaire laisse Shelzee de côté et signale
    // les fiches restées dans sa liste. Les autres cas restent intacts.
    const altered = shelzee ? html.replace('codebox spoiler', 'codebox') : html.replace(labels[0], 'Esquive');
    for (const [t, p, source] of [[topic, id + 1, html], [topic + 1, id, html], [topic, id, altered]]) {
      if (shelzee) {
        replay(t, p, source, names.slice(1), (post, cards) => {
          assert.ok(post.querySelector('[data-fdc-anomalies]'));
          assert.ok(cards.every(card => card.closest('ul')));
        });
      } else {
        replay(t, p, source, []);
      }
    }
    replay(topic, id, '<blockquote>' + html + '</blockquote>', []);
  });
}
