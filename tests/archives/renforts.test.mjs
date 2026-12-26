import assert from 'node:assert/strict';
import { test } from 'node:test';
import { replayArchive } from '../archive.mjs';

// Adresses de référence indépendantes du moteur. Les puces sont des exemples
// inventés où une capacité mal fermée englobe une ou plusieurs fiches.
const offspring = ['Rejeton rafistolé A', 'Rejeton rafistolé B', 'Rejeton rafistolé C', 'Rejeton rafistolé D'];
const nested = {
  topic: 4626, posts: [119919], names: offspring, first: 'Vitesse', next: 'Dans la fosse !'
};
const cases = [
  { ...nested, layout: 'deux puces imbriquées' },
  { ...nested, layout: 'une puce par fiche', separate: true },
  {
    topic: 4626, posts: [120045, 120240, 122970], names: offspring,
    first: 'Nuée de bric à brac', next: 'Dans la fosse !', crossed: true
  },
  {
    topic: 4212, posts: [112522, 113819, 114988],
    names: ['Diablotin 1', 'Diablotine A', 'Diablotin 2', 'Diablotine B'],
    first: 'Un pour tous', next: 'Dans la fosse', crossed: true
  },
  {
    topic: 4771, posts: [123269, 123357, 123851],
    names: ['Jeune diablotin A', 'Jeune diablotin B', 'Jeune diablotin C', 'Jeune diablotin D'],
    first: 'Rapidité', next: 'Encerclement', crossed: true
  },
  {
    topic: 6154, posts: [151425], names: ["Gig'gal Nam'kal"], first: 'Rapidité', separate: true
  }
];

function sample({ names, first, next, crossed, separate }) {
  // Aucun autre combattant avant ces puces. Une réparation ordinaire pourrait
  // sinon suffire à dégager Gig’gal et masquer l’absence de la règle ciblée.
  const cards = names.map((name, i) => {
    const speed = String(21 + i) + (separate && i === 0 ? ' ↑' : '');
    const actor = '<strong class="monstre">' + name + '</strong> : <strong class="vitalité">' + (101 + i) + '</strong><br>' +
      '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">' + speed + '</strong><br>' +
      '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">' + (11 + i) + '</strong>';
    if (crossed && i === 0) return actor + '<br><span class="bestiaire-champ">Capacités spéciales</span> : ';
    return crossed && i === 2 ? '<span><s>' + actor + '</s></span>' : actor;
  });
  const bullet = (label, body) => '<li class="capacité_spéciale"><em>' + label + '</em> : Effet.<br>' + body + '</li>';
  const [lead, ...others] = cards;
  const items = [bullet(first, '<div class="combat-séparation">Contre</div><br>' + lead)];
  if (separate) items.push(...others.map(actor => bullet(next, actor)));
  else items.push(bullet(next, others.join('<br>')));
  return '<div class="titre">Combat</div>' + items.join('<br>');
}

function inspect(post, cards, { names, first, next, crossed, separate }) {
  assert.ok(!post.querySelector('[data-fdc-anomalies], li [data-fdc], li .combat-séparation'));
  assert.equal(post.querySelector('.combat-séparation')?.textContent, 'Contre');
  assert.equal(post.querySelectorAll('.combat-séparation').length, 1);
  const items = [...post.querySelectorAll('li.capacité_spéciale')];
  assert.equal(items.length, separate ? names.length : 2);
  assert.equal(items[0].textContent, first + ' : Effet.');
  assert.equal(items[0].closest('[data-fdc]'), null);
  cards.forEach((card, i) => {
    assert.equal(card.querySelector('.fdc-head > strong')?.textContent, names[i]);
    assert.equal(card.querySelector('.vitalité')?.textContent, String(101 + i));
    assert.equal(card.querySelector('.vitesse')?.textContent, separate && !i ? '21 ↑' : String(21 + i));
    assert.equal(card.querySelector('.dégâts')?.textContent, String(11 + i));
    assert.equal(card.dataset.retired === '1', !!crossed && i === 2);
    assert.equal(card.dataset.ko, undefined);
    const abilities = [...card.querySelectorAll('li.capacité_spéciale')];
    assert.deepEqual(abilities.map(li => [li.dataset.fdcState, li.textContent]),
      i < items.length - 1 ? [['normal', next + ' : Effet.']] : []);
  });
}

function replay(topic, id, html, expected) {
  replayArchive(topic, id, html, (post, cards) => {
    if (expected) inspect(post, cards, expected);
  }, {expected: expected?.names.length ?? 0});
}

for (const group of cases) {
  const { topic, posts, names, first, layout } = group;
  const html = sample(group);
  for (const id of posts) {
    test('t' + topic + ' #' + id + ' • ' + names[0] + ' • ' + (layout || first), () => {
      replay(topic, id, html, group);
      replay(topic, id + 1, html);
      replay(topic + 1, id, html);
      replay(topic, id, '<blockquote>' + html + '</blockquote>');
      replay(topic, id, html.replace(names[0], 'Autre combattant'));
      replay(topic, id, html.replace('<em>' + first + '</em>', '<em>Autre effet</em>'));
    });
  }
}

// Les renforts imbriqués du sujet 4212 restent ciblés. Une fois les fiches
// séparées, une rubrique vide doit avoir les mêmes limites sur tout le forum.
test('Fin de liste • seul un triplet complet sur la ligne suivante borne la rubrique vide', () => {
  const stat = (cls, value) => '<strong class="' + cls + '">' + value + '</strong>';
  const field = name => '<br><span class="bestiaire-champ">' + name + '</span> : ';
  const start = name => stat('humain', name) + ' : ' + stat('vitalité', 125) + field('Vitesse') + stat('vitesse', 34);
  const actor = name => start(name) + field('Dégâts') + stat('dégâts', 56);
  const duel = '<div class="titre">Combat</div><br>' + actor('Vent') + '<br><div class="combat-séparation">Contre</div><br>';
  const heading = actor('Lune') + field('Capacités spéciales');
  for (const [topic, id] of [[4212,112522],[4212,113819],[4212,114988],[4212,112523],[4213,112522]]) {
    replayArchive(topic, id, duel + heading + '<br>' + actor('Aube'), (post, cards) => {
      assert.deepEqual(cards.map(c => c.dataset.personnage), ['vent', 'lune', 'aube']);
      assert.equal(cards[1].dataset.empty, '1');
      assert.ok(!post.querySelector('[data-fdc-anomalies], [data-fdc] li'));
    }, {expected: 3});
    const incomplete = heading + '<br>' + start('Aube');
    replayArchive(topic, id, duel + incomplete, (post, [card]) => {
      assert.equal(card.dataset.personnage, 'vent');
      assert.ok(post.innerHTML.includes(incomplete));
      assert.ok(post.querySelector('[data-fdc-anomalies]')?.textContent.includes('Lune · Fiche non convertie'));
    }, {expected: 1});
  }
});
