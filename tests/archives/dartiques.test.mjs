import { test } from 'node:test';
import assert from 'node:assert/strict';
import { datedArchive, replayArchive } from '../archive.mjs';
import { message, registry } from '../helpers.mjs';

const turns = [
  [150300, 2, 2595, 700, [60, 60, 60, 60, 60, 60]],
  [150306, 3, 2025, 600, [70, 70, 70, 70, 70, 70]],
  [150311, 4, 1675, 500, [70, 80, 80, 80, 80, 80]],
  [150314, 6, 1465, 300, [70, 80, 80, 90, 90, 90]],
  [150317, 7, 1325, 200, [70, 80, 80, 90, 100, 100]],
  [150320, 8, 1255, 100, [70, 80, 80, 90, 100, 110]]
];
const player = "Gig'Gal Nam'Kal";
const label = text => '<span class="bestiaire-champ">' + text + '</span> : ';
const power = (name, state = '') => '<li class="capacité_spéciale' + state + '"><em>' + name + '</em> : effet.</li>';
const stats = (hp, speed, damage) => ' : <strong class="vitalité">' + hp + '</strong><br>' +
  label('Vitesse') + '<strong class="vitesse">' + speed + '</strong><br>' +
  label('Dégâts') + '<strong class="dégâts">' + damage + '</strong><br>' + label('Capacités spéciales') + '<br>';
const barred = body => '<span><strike>' + body + '</strike></span>';
function turn(index) {
  const [, count, hp, total, group] = turns[index];
  const creatures = [0, 0, 610, ...group].map((life, i) => i < 3 ?
    '<strong>Reine dartique</strong>' + stats(life, 100, 150) + power('Reine pondeuse') + '<br>' + power('Drain de vie royal') :
    '<strong>Dartique</strong>' + stats(life, 100, 70) + power('Drain de vie'));
  return '<div class="titre">[AUTO-DUEL] Reines dartique et Dartiques - ' + player + ' T' + (index + 2) + '</div><br><br>' +
    'Gilou commence (Vitesse des insectes ' + total + ')<br><br><strong class="entomothrope">' + player + '</strong>' +
    stats(hp, 681, 1381) + barred(power('Férocité')) + '<br>' + power('Schadenfreude') + '<br>' + power('Tetsubor') +
    '<br>' + power('Athlète', ' imblocable') + '<br><br><div class="bestiaire-séparation"></div><br>&nbsp;<br>' +
    barred(creatures.slice(0, count).join('<br><br>')) + '<br><br>' + creatures.slice(count).join('<br><br>');
}

for (const [index, [id, count, hp, total, group]] of turns.entries()) {
  test('Dartiques • distinguer les homonymes, les zéros et les retraits #' + id, () => {
    let source;
    replayArchive(6338, id, (doc, id) => {
      const post = message(doc, turn(index), id);
      source = [...post.querySelectorAll('.vitalité')];
      return post;
    }, (post, cards) => {
      assert.deepEqual(cards.map(card => Number(card.querySelector('.vitalité').textContent)), [hp, 0, 0, 610, ...group]);
      assert.equal(post.querySelectorAll('[data-fdc] li').length, 16);
      for (const [i, card] of cards.entries()) {
        assert.equal(card.querySelector('.vitalité'), source[i]);
        assert.equal(!!card.dataset.ko, i === 1 || i === 2);
        assert.equal(!!card.dataset.retired, i > 2 && i <= count);
        assert.equal(card.querySelector('.vitesse').textContent, !i ? '681' : '100');
        assert.equal(card.querySelector('.dégâts').textContent, !i ? '1381' : i <= 3 ? '150' : '70');
        const portrait = !i ? 'gig-gal-nam-kal' : i <= 3 ? 'reine-dartique' : 'dartique';
        assert.ok(card.querySelector('img')?.src.includes('/webp/' + portrait + '.webp'));
        assert.deepEqual([...card.querySelectorAll('li em')].map(em => em.textContent),
          !i ? ['Férocité', 'Schadenfreude', 'Tetsubor', 'Athlète'] : i <= 3 ? ['Reine pondeuse', 'Drain de vie royal'] : ['Drain de vie']);
      }
      assert.equal(cards[0].querySelector('li').dataset.fdcLegacyState, 'unknown');
      assert.ok(cards[0].querySelector('li s'));
      assert.ok(post.textContent.includes('(Vitesse des insectes ' + total + ')'));
      assert.ok(!post.querySelector('[data-fdc-team],[data-partial]'));
      assert.doesNotMatch(post.textContent, /partiellement converti/);
    }, {expected: 10, data: registry});
  });
}

test('Dartiques • les valeurs publiées décident du retrait, sans recalcul du total manuel', () => {
  const html = turn(5).replace('>0</strong>', '>37</strong>').replace('>610</strong>', '>0</strong>')
    .replace('>100</strong>', '>133</strong>').replace('insectes 100)', 'insectes 234)');
  replayArchive(6338, 150320, html, (post, cards) => {
    assert.equal(cards[1].dataset.retired, '1');
    assert.ok(!cards[1].dataset.ko && !cards[3].dataset.retired);
    assert.equal(cards[3].dataset.ko, '1');
    assert.equal(cards[1].querySelector('.vitesse').textContent, '133');
    assert.match(post.textContent, /Vitesse des insectes 234\)/);
  }, {expected: 10});
});

test('Dartiques • laisser toute la rayure native si une seule fiche est ambiguë', () => {
  const body = turn(5);
  for (const html of [
    body.replace('Reines dartique et Dartiques', 'Autres créatures'),
    body.replace(player, 'Autre joueur'),
    body.replace('<strong>Dartique', '<strong>Reine dartique'),
    body.replace('>610</strong>', '>0 si échec</strong>'),
    body.replace('>610</strong>', '><s>610</s></strong>'),
    body.replace('>610</strong>', '>610</strong> (condition)'),
    body.replace('>150</strong>', '>?</strong>'),
    body.replace('>100</strong>', '>100</strong><br>Note'),
    body.replace('>Reine pondeuse</em>', ' hidden>Reine pondeuse</em>'),
    body.replace('>Drain de vie</em>', '>[quote]Drain[/quote]</em>'),
    body.replace('>Drain de vie</em>', '><code>Drain</code></em>'),
    body.replace('<strong>Dartique', '<strong hidden>Dartique'),
    body.replace('<strike><strong>', '<strike hidden><strong>'),
    body.replace('<strike><strong>', '<strike>Notes<br><strong>'),
    body.replace('</li></strike></span><br><br>', '</li><br>Note</strike></span><br><br>'),
    '<blockquote>' + body + '</blockquote>', '<div class="spoiler">' + body + '</div>', '[code]' + body + '[/code]'
  ]) {
    replayArchive(6338, 150320, html, (post, cards) => {
      assert.ok(!cards.some(card => card.dataset.ko || card.dataset.retired));
      assert.ok(!post.querySelector('strike [data-fdc]'));
      assert.equal(post.querySelectorAll('strike .vitalité').length, 8);
    });
  }
});

test('Dartiques • respecter la date de publication du message', () => {
  for (const [date, expected] of [['Dim 31 Déc 2023 - 23:59', 0], ['Lun 1 Jan 2024 - 0:00', 10]]) {
    replayArchive(6338, 150320, datedArchive(turn(5), date), null, {expected});
  }
});
