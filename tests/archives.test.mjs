import assert from 'node:assert/strict';
import { test } from 'node:test';
import { preview, message } from './helpers.mjs';

// Exemples inventés. Le même HTML est rejoué en changeant uniquement ses identifiants.
const fighter = (name, hp = '14') =>
  name + ' : <strong class="vitalité">' + hp + '</strong><br>' +
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">12</strong><br>' +
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">11</strong>';
const duel = (first, second) => '<div class="titre">Combat</div><br>' + first +
  '<br><div class="combat-séparation">Contre</div><br>' + second;

function replay(topic, id, html, inspect) {
  const { document, hud } = preview(undefined, '/t' + topic + 'p25-essai');
  const post = message(document, html, id);
  const before = post.outerHTML;
  const count = hud.enhancePost(post);
  const rendered = post.outerHTML;
  const cards = [...post.querySelectorAll('[data-fdc]')];
  assert.equal(cards.length, count);
  if (!count) assert.equal(rendered, before, 'Un message refusé doit rester intact');
  inspect(post, cards);
  assert.equal(hud.enhancePost(post), count);
  assert.equal(post.outerHTML, rendered, 'Le second passage doit conserver le rendu');
  hud.restore(post);
  assert.equal(post.outerHTML, before, 'Le message doit retrouver son HTML original');
}

test('t5861 #141349 • la disparition de l’Abyssal reste une note sans état', () => {
  const note = 'Disparaît si l’Abyssal est K.O.';
  const html = duel(
    fighter('<strong class="humain">Roi</strong>') +
      '<br><span class="bestiaire-champ">Capacités spéciales</span> : ' + note,
    fighter('<strong class="humain">Aube</strong>')
  );
  replay(5861, 141349, html, (post, cards) => {
    assert.equal(cards.length, 2);
    const line = cards[0].querySelector('[data-fdc-legacy-note]');
    assert.equal(line?.textContent, note);
    assert.ok(!line.hasAttribute('data-fdc-state'));
    assert.equal(post.querySelector('[data-fdc-anomalies]'), null);
  });
  for (const [topic, id] of [[5861, 141350], [5862, 141349]]) {
    replay(topic, id, html, (post, cards) => {
      assert.equal(cards.length, 2);
      assert.equal(cards[0].querySelector('[data-fdc-legacy-note]'), null);
      assert.ok(post.textContent.includes(note));
      assert.ok(post.querySelector('[data-fdc-anomalies]'));
    });
  }
});

test('t4632 #119986 • la précision avant les PV appartient au bon combattant', () => {
  const html = duel(
    fighter('<strong class="humain">Roi</strong> (garde)'),
    fighter('<strong class="humain">Aube</strong> (soin)')
  );
  replay(4632, 119986, html, (_post, cards) => {
    assert.equal(cards.length, 2);
    assert.deepEqual(cards.map(c => c.querySelector('.fdc-head > strong').textContent), ['Roi', 'Aube']);
    assert.deepEqual(cards.map(c => c.textContent.includes('(garde)')), [true, false]);
    assert.deepEqual(cards.map(c => c.textContent.includes('(soin)')), [false, true]);
  });
  for (const [topic, id] of [[4632, 119987], [4633, 119986]]) {
    replay(topic, id, html, (_post, cards) => assert.equal(cards.length, 0));
  }
});

test('t4212 #115550 • « atomisé » barré ne vaut K.O. que sur ce tour', () => {
  const url = 'https://www.lemondededuralas.org/t173-types-de-combats#';
  const link = name => '<a href="' + url + name + '">' + name + '</a>';
  const html = duel(fighter(link('Roi'), '<s>atomisé</s>'), fighter(link('Aube')));
  // Témoin admis dans le lecteur d’archives, sans exception sur « atomisé ».
  for (const [topic, id, defeated] of [[4212, 115550, true], [4632, 119986, false]]) {
    replay(topic, id, html, (post, cards) => {
      assert.equal(cards.length, 2);
      assert.deepEqual(cards.map(c => c.querySelector('.pnj a').getAttribute('href')), [url + 'Roi', url + 'Aube']);
      assert.equal(cards[0].querySelector('.vitalité s').textContent, 'atomisé');
      assert.deepEqual(cards.map(c => c.dataset.ko === '1'), [defeated, false]);
      assert.equal(!!post.querySelector('[data-fdc-anomalies]'), !defeated);
    });
  }
  replay(4212, 115551, html, (_post, cards) => assert.equal(cards.length, 0));
});
