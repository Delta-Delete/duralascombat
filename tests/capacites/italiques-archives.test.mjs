import assert from 'node:assert/strict';
import { test } from 'node:test';
import { message } from '../helpers.mjs';
import { replayArchive } from '../archive.mjs';

// Tours fictifs avec un séparateur en texte brut entre deux alliés.
const title = '<div class="titre">Combat</div><br>';
const actor = (name, hp, speed, damage) =>
  '<strong class="humain">' + name + '</strong> : <strong class="vitalité">' + hp + '</strong><br>' +
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">' + speed + '</strong><br>' +
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">' + damage + '</strong>';
const team = speed => '<span class="bestiaire-champ">Vitesse du groupe</span> : <strong class="vitesse">' + speed + '</strong><br><br>';
const powers = '<br><span class="bestiaire-champ">Capacités spéciales</span> : ';
const split = '<br><br>---<br><br>';
const bare = '<i>Écho</i> : peut chanter.<br><i>Hâte</i> : attaque deux fois.';
const mark = '<font color="green">[Activé]</font>';
const shield = '<i>Appel</i> : invoque un allié (34/8/7). [Imblocable] ' + mark;
const pair = (lines, sep = split, end = actor('Vent', 18, 9, 23)) =>
  actor('Aube', 73, 37, 19) + powers + lines + sep + end;

for (const [id, ko] of [[131146, false], [132321, true]]) {
  test('t5258 #' + id + ' — pouvoirs sans état et bouclier explicite, y compris sur la fiche barrée', () => {
    const hp = ko ? 0 : 56;
    const foe = actor('Roi', hp, 16, 22) + powers + shield;
    const html = title + team(46) + pair(bare) + '<br><div class="combat-séparation">Contre</div><br>' +
      team(ko ? 8 : 24) + (ko ? '<span><strike>' + foe + '</strike></span>' : foe) + split + actor('Lune', 34, 8, 7);
    let originals;
    replayArchive(5258, id, (document, id) => {
      const post = message(document, html, id);
      originals = [...post.querySelectorAll('i, font')];
      return post;
    }, (post, cards) => {
      assert.ok(!post.querySelector('[data-partial]'));
      assert.deepEqual([...post.querySelectorAll('[data-fdc-team] .vitesse')].map(e => e.textContent), ['46', ko ? '8' : '24']);
      assert.deepEqual(cards.map(c => ['.fdc-head > strong', '.vitalité', '.vitesse', '.dégâts'].map(css => c.querySelector(css)?.textContent)), [
        ['Aube', '73', '37', '19'], ['Vent', '18', '9', '23'], ['Roi', String(hp), '16', '22'], ['Lune', '34', '8', '7']
      ]);
      const [a, b, c, d] = cards;
      const lines = [...a.querySelectorAll('li')];
      assert.deepEqual(lines.map(li => li.textContent), ['Écho : peut chanter.', 'Hâte : attaque deux fois.']);
      assert.ok(lines.every(li => li.dataset.fdcLegacyState === 'unknown' && !li.dataset.fdcState));
      assert.ok(!b.querySelector('li') && !d.querySelector('li'));
      assert.equal(c.dataset.ko === '1', ko);
      assert.equal(c.querySelectorAll('li').length, 1);
      const li = c.querySelector('li');
      assert.equal(li.dataset.fdcState, 'shield');
      assert.equal(li.textContent, 'Appel : invoque un allié (34/8/7). [Imblocable] [Activé]');
      assert.equal(!!li.querySelector('s'), ko);
      assert.equal(post.querySelectorAll('.fdc-warning-title').length, 1);
      for (const node of originals) assert.ok(node.closest('[data-fdc] li'));
    }, {expected: 4});
  });
}

function reject(content, topic = 5258, id = 131146) {
  replayArchive(topic, id, title + content, post => {
    assert.ok(!post.querySelector('[data-fdc] li'), content);
    assert.ok(post.querySelector('i') && !post.querySelector('i').closest('[data-fdc]'), content);
  });
}

test('la reprise des italiques avant trois tirets reste limitée aux deux adresses du sujet', () => {
  for (const text of [bare, shield]) {
    reject(pair(text), 5258, 131147);
    reject(pair(text), 5259, 132321);
  }
});

test('une ligne ambiguë, une interruption ou une fiche suivante incomplète laissent le bloc en place', () => {
  for (const text of [
    bare + '<br>Récit libre.',
    bare + '<br><i>Vitesse</i> : 110',
    bare + '<br><i>Suite</i> sans description',
    bare + '<br><i>Suite : chapitre</i> : récit.',
    bare + '<br><i>Suite</i> : [quote]un récit[/quote]',
    shield.replace(mark, '<a href="#">[Activé]</a>'),
    shield.replace(mark, '<font color="green" hidden>[Activé]</font>'),
    shield.replace(mark, '<font color="green">[Activé] demain</font>'),
    shield.replace(mark, '<span class="spoiler">[Activé]</span>')
  ]) reject(pair(text));
  reject(pair(bare, '<br>--- Suite du récit<br>'));
  reject(pair(bare, split, '<strong class="humain">Soleil</strong> : <strong class="vitalité">46</strong>'));
});

test('un bouclier cité dans le texte sans marqueur final ne donne aucun état', () => {
  replayArchive(5258, 132321, title + pair(shield.replace(mark, 'au prochain tour.')), (post, [a]) => {
    assert.equal(a.querySelector('li')?.dataset.fdcLegacyState, 'unknown');
    assert.ok(!post.querySelector('[data-fdc-state]'));
  }, {expected: 2});
});
