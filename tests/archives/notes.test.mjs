import assert from 'node:assert/strict';
import { test } from 'node:test';
import { registry } from '../helpers.mjs';
import { replayArchive } from '../archive.mjs';

// Chaque variante reprend les mêmes combattants fictifs. Seul le champ testé change.
const fighter = name => '<strong class="humain">' + name + '</strong> : <strong class="vitalité">150</strong><br>' +
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">50</strong><br>' +
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">10</strong>';
const heading = (content, title = 'Capacités spéciales') =>
  '<span class="bestiaire-champ">' + title + '</span> : ' + content;
const duel = (content, title) => '<div class="titre">Combat</div><br>' +
  fighter('Aube') + '<br>' + heading(content, title) + '<br>' +
  '<div class="combat-séparation">Contre</div><br>' + fighter('Roi');
const skill = '<li class="capacité_spéciale active"><em>Frappe</em> : +2</li>';
const list = '<ul>' + skill + '<li class="capacité_spéciale imblocable utilisée"><em>Élan</em> : +3</li></ul>';
const blocked = 'Capacités spéciales bloquée';
const entomo = '<strong class="entomothrope">Entomothrope</strong><br>' + skill;
const mercenary = 'N’utilise pas de dé.';
const abyssal = 'Disparaît si l’Abyssal est K.O.';

function replay(topic, id, html, inspect) {
  replayArchive(topic, id, html, inspect, {data: registry});
}

function names(cards) {
  return cards.map(card => card.querySelector('.fdc-head > strong')?.textContent);
}

function checkNote(note) {
  return (post, cards) => {
    assert.deepEqual(names(cards), ['Aube', 'Roi']);
    assert.equal(post.querySelectorAll('[data-fdc-legacy-note]').length, 1);
    const line = cards[0].querySelector('[data-fdc-legacy-note]');
    assert.equal(line?.textContent, note);
    assert.ok(!line.hasAttribute('data-fdc-state'));
    assert.ok(!post.querySelector('[data-fdc-anomalies]'));
  };
}

function checkPreface(post, cards) {
  assert.deepEqual(names(cards), ['Aube', 'Roi']);
  assert.equal(post.querySelectorAll('strong.entomothrope').length, 1);
  const preface = cards[0].querySelector('strong.entomothrope');
  assert.equal(preface?.textContent, 'Entomothrope');
  const line = preface.nextElementSibling?.querySelector('li');
  assert.equal(line?.textContent, 'Frappe : +2');
  assert.equal(line.dataset.fdcState, 'normal');
  assert.ok(!post.querySelector('[data-fdc-anomalies]'));
}

function checkRefusal(post, cards) {
  assert.deepEqual(names(cards), ['Roi']);
  assert.ok(post.textContent.includes('Aube'));
  assert.ok(post.textContent.includes('Fiche non convertie'));
  assert.ok(!cards[0].querySelector('[data-fdc-state], .entomothrope'));
}

// Paires historiques, message voisin et même numéro de message dans un autre sujet.
for (const [topic, ids, content, inspect] of [
  [6891, [159085, 159108, 159094, 159101, 159105], mercenary, checkNote(mercenary)],
  [6972, [160596, 160593], mercenary, checkNote(mercenary)],
  [5861, [141349, 141312, 141320, 141345], abyssal, checkNote(abyssal)],
  [7374, [167692, 167733], entomo, checkPreface]
]) {
  const label = content === entomo ? 'Préambule Entomothrope' : content;
  for (const id of ids) {
    test('t' + topic + ' #' + id + ' • ' + label, () => {
      replay(topic, id, duel(content), inspect);
    });
  }
  test('t' + topic + ' • même rendu dans les messages voisins et les autres sujets', () => {
    replay(topic, ids[0] + 1, duel(content), inspect);
    replay(topic + 1, ids[0], duel(content), inspect);
    replay(9999, 123456, duel(content), inspect);
  });
}

for (const [label, content, title] of [
  ['Mercenaire', mercenary], ['Abyssal', abyssal], ['Entomothrope', entomo], ['Titre ambigu', list, blocked]
]) {
  test(label + ' • les fiches isolées, citations et zones ignorées restent intactes', () => {
    const untouched = (_post, cards) => assert.equal(cards.length, 0);
    for (const html of [
      fighter('Aube') + '<br>' + heading(content, title),
      '<blockquote>' + duel(content, title) + '</blockquote>',
      '<div data-fdc-ignore>' + duel(content, title) + '</div>',
      '<div class="bestiaire-fiche">' + duel(content, title) + '</div>'
    ]) replay(7364, 167305, html, untouched);
  });
}

for (const note of [mercenary, abyssal]) {
  test('Note « ' + note + ' » • le texte prolongé ou placé sous Bonus reste libre', () => {
    for (const html of [
      duel(note + ' Au tour 4.'),
      duel(note + '<span>Au tour 4.</span>'),
      duel(note, 'Bonus')
    ]) {
      replay(9999, 123456, html, (post, cards) => {
        assert.deepEqual(names(cards), ['Aube', 'Roi']);
        assert.ok(!post.querySelector('[data-fdc-legacy-note]'));
        assert.ok(post.textContent.includes(note));
        if (html.includes('Au tour 4.')) assert.ok(post.textContent.includes('Au tour 4.'));
        assert.ok(post.querySelector('[data-fdc-anomalies]'));
      });
    }
  });
}

for (const [label, content] of [
  ['nom prolongé', entomo.replace('Entomothrope', 'Entomothrope Junior')],
  ['texte balisé', entomo.replace('Entomothrope', '<i>Entomothrope</i>')],
  ['attribut supplémentaire', entomo.replace('class=', 'hidden class=')],
  ['saut de ligne manquant', entomo.replace('<br>', '')],
  ['liste interposée', entomo.replace(skill, '<ul>' + skill + '</ul>')],
  ['élément sans classe', entomo.replace(skill, '<li>Frappe</li>')],
  ['statistiques imbriquées', entomo.replace(skill, '<li class="capacité_spéciale">' + fighter('Tiers') + '</li>')]
]) {
  test('Entomothrope • refus pour ' + label, () => {
    replay(7374, 167692, duel(content), checkRefusal);
    replay(9999, 123456, duel(content), checkRefusal);
  });
}

test('t7364 #167305 • le titre ambigu signale la contradiction et conserve les états des capacités', () => {
  replay(7364, 167305, duel(list, blocked), (post, cards) => {
    assert.deepEqual(names(cards), ['Aube', 'Roi']);
    assert.equal(cards[0].dataset.fdcAmbiguousHeading, '1');
    assert.deepEqual([...cards[0].querySelectorAll('[data-fdc-state]')].map(li => li.dataset.fdcState),
      ['normal', 'shield-used']);
    assert.ok(post.textContent.includes('Aube · État contradictoire'));
  });
  replay(7364, 167306, duel(list, blocked), checkRefusal);
  replay(7365, 167305, duel(list, blocked), checkRefusal);
  replay(7364, 167305, duel(list, 'Capacités spéciales bloquées'), checkRefusal);
});

for (const [label, content, nativeNote] of [
  ['Abyssal', abyssal, undefined],
  ['Mercenaire', mercenary, ': ' + mercenary],
  ['Entomothrope', entomo, undefined]
]) {
  test(label + ' • le répertoire de statistiques conserve sa lecture habituelle', () => {
    const html = fighter('Aube') + '<br>' + heading(content);
    replayArchive(9998, 123456, html, (post, cards) => {
      assert.equal(post.querySelector('[data-fdc-legacy-note]')?.textContent.trim(), nativeNote);
      assert.ok(!cards[0].querySelector('strong.entomothrope'));
      assert.ok(post.textContent.includes(content === entomo ? 'Entomothrope' : content));
    }, {expected: 1, fiche: true});
  });
}
