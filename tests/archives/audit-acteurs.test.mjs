import assert from 'node:assert/strict';
import { test } from 'node:test';
import { replayArchive, snapshot } from '../archive.mjs';
import { message } from '../helpers.mjs';

// Fragments synthétiques issus des observations AUD-002 et AUD-004.
// Les mêmes formes doivent être reconnues sans dépendance au numéro du tour.
const title = '<div class="titre">Combat</div><br>';
const versus = '<br><div class="combat-séparation">Contre</div><br>';
const cap = '<br><span class="bestiaire-champ">Capacités spéciales</span> :';
const header = label => '<span class="bestiaire-champ">' + label + '</span> : ';
const actor = (name, hp = 100, speed = 80, damage = 40, race = 'humain', aura = '') =>
  '<strong class="' + race + '">' + name + '</strong> : <strong class="vitalité">' + hp + '</strong><br>' +
  aura + header('Vitesse') + '<strong class="vitesse">' + speed + '</strong><br>' +
  header('Dégâts') + '<strong class="dégâts">' + damage + '</strong>';
const duel = (a, b = actor('Roi')) => title + a + versus + b;
const names = cards => cards.map(c => c.querySelector('.fdc-head > strong').textContent);
const stats = card => ['vitalité', 'vitesse', 'dégâts'].map(cls =>
  card.querySelector('.fdc-stats > .' + cls).textContent);

function audited(topic, id, html, expected, inspect) {
  for (const [t, p] of [[topic, id], [98765, 123456]]) {
    replayArchive(t, p, html, (post, cards, ref) => {
      assert.deepEqual(names(cards), expected, ref);
      assert.ok(!post.querySelector('[data-fdc-anomalies], [data-fdc][data-partial]'), ref);
      inspect?.(post, cards, ref);
    }, {expected: expected.length});
  }
}

const baseStats = 'Statistiques de base : Vitalité : 750 ; Vitesse : 1000 ; Dégâts : 150';
const giga = '<span class="bestiaire-nom">Giga-pède</span>: <strong class="vitalité">750</strong><br>' +
  header('Vitesse') + '<strong class="vitesse">1000</strong><br>' +
  header('Dégâts') + '<strong class="dégâts">150</strong><br>' + baseStats + '<br><u>Butin</u> : 10 pièces';
const player = aura => actor('Sslozmek Hann', 2750, 863, 1102, 'humain',
  header('Aura') + '<strong class="aura">' + aura + '</strong><br>');

for (const [id, aura] of [[127720, '200'], [127722, '50']]) {
  test('t5108 #' + id + ' • Giga-pède en span, lasso et statistiques de capture conservés', () => {
    const html = duel(player(aura) + '<br>Lasso de capture', giga);
    audited(5108, id, html, ['Sslozmek Hann', 'Giga-pède'], (post, cards) => {
      assert.deepEqual(stats(cards[0]), ['2750', '863', '1102']);
      assert.deepEqual(stats(cards[1]), ['750', '1000', '150']);
      assert.equal(cards[0].querySelector('.aura').textContent, aura);
      for (const text of ['Lasso de capture', baseStats, 'Butin : 10 pièces']) {
        assert.equal(post.textContent.split(text).length, 2, text);
        assert.ok(!cards.some(c => c.textContent.includes(text)));
      }
    });
  });
}

const rabclaw = hp => '<strong>Mercenaire Rabclaw</strong> : <span class="vitalité">' + hp + '</span><br>' +
  '<u>Vitesse</u> : <span class="vitesse">120</span><br><u>Dégâts</u> : <span class="dégâts">19</span><br>' +
  '<u>Butin</u> : 10 pièces';

for (const [id, hp] of [[76915, '100'], [77979, '33']]) {
  test('t2683 #' + id + ' • Rabclaw sans classe, libellés soulignés et butin séparé', () => {
    audited(2683, id, duel(actor('Lonann'), rabclaw(hp)), ['Lonann', 'Mercenaire Rabclaw'], (post, cards) => {
      assert.deepEqual(stats(cards[1]), [hp, '120', '19']);
      assert.equal(post.querySelector('[data-fdc-loot]').textContent, 'Butin : 10 pièces');
      assert.ok(!cards[1].textContent.includes('Butin'));
    });
  });
}

const sponk = actor('Sponk', 750, 500, 300, 'invocation');
const totem = '<li class="capacité_spéciale"><em>Totem</em> : <strong class="vitalité">100</strong></li>';
const trapped = (row, prior = '') => actor('Aube') + cap + prior +
  '<li class="capacité_spéciale bloquée">Effet<br>' + row + '</li>';

for (const id of [154472, 155295, 152504]) {
  test('t6502 #' + id + ' • Sponk sort de la capacité bloquée, le totem reste distinct', () => {
    const html = duel(trapped(sponk, totem));
    audited(6502, id, html, ['Aube', 'Sponk', 'Roi'], (post, cards) => {
      assert.deepEqual(stats(cards[1]), ['750', '500', '300']);
      assert.equal(cards[0].querySelector('li.bloquée[data-fdc-state="blocked"]').textContent, 'Effet');
      assert.equal(cards[0].querySelector('li .vitalité').textContent, '100');
      assert.ok(!post.querySelector('li [data-fdc]'));
    });
  });
}

test('t5925 #155802 • la tourelle de Kli-Cti reste dans la carte personnalisée intacte', () => {
  const turret = actor("Zap'py (Tourelle Curative)", 1000, 90, 120, 'invocation');
  const custom = '<div class="ny-carte-tcg"><div class="ny-carte-front">Kli-Cti</div>' +
    '<div class="ny-carte-back"><ul>' + turret + '</ul></div></div>';
  let original, check;
  audited(5925, 155802, (document, id) => {
    const post = message(document, duel(actor('Aube') + '<br>' + custom), id);
    original = post.querySelector('.ny-carte-tcg');
    check = snapshot(original);
    return post;
  }, ['Aube', 'Roi'], post => {
    assert.ok(post.querySelector('.ny-carte-tcg') === original);
    check();
  });
});

const oldAura = (hp, aura) => actor('Neivin', hp, 980, 2139, 'thérianthrope',
  '<u>Aura Exaltée</u> : <font color="#0094de">' + aura + '</font><br>');

for (const [id, hp, aura] of [[103616, '2666', '0'], [103547, '1777', '200']]) {
  test('t3763 #' + id + ' • Aura Exaltée en bleu et effet sous spoiler', () => {
    const spoiler = '<dl class="codebox spoiler"><dt>Effet</dt><dd class="spoiler_content">Description</dd></dl>';
    audited(3763, id, duel(oldAura(hp, aura) + '<br>' + spoiler), ['Neivin', 'Roi'], (post, cards) => {
      assert.deepEqual(stats(cards[0]), [hp, '980', '2139']);
      const value = cards[0].querySelector('.fdc-stats > .aura');
      assert.equal(value.textContent, aura + ' Exaltée');
      assert.equal(value.querySelector('font[color="#0094de"]').textContent, aura);
      assert.equal(post.querySelector('.spoiler_content').textContent, 'Description');
      assert.ok(!post.querySelector('.spoiler [data-fdc]'));
    });
  });
}

test('t4103 #116023 • six rubriques vides avant la fiche suivante ou une séparation', () => {
  const group = ['Mi 1', 'Mi 2', 'Mi 3', 'Mini-Mi A', 'Mini-Mi B', 'Mini-Mi C'];
  const swarm = group.map((name, i) =>
    actor(name, i < 3 ? 100 : 50, 80, 40, 'bestiaire-nom') + cap + '<br><br>').join('');
  audited(4103, 116023, duel(swarm), [...group, 'Roi'], (post, cards) => {
    assert.deepEqual(cards.slice(0, 6).map(c => stats(c)[0]), ['100', '100', '100', '50', '50', '50']);
    assert.ok(cards.slice(0, 6).every(c => c.dataset.empty === '1'));
    assert.ok(!post.querySelector('[data-fdc] li, [data-fdc-state]'));
  });
});

for (const [topic, id, name, marker] of [[3760, 103614, 'Rowtag', '/['], [5664, 137693, 'Alba', '.'], [4022, 109649, 'Ziggy', '/.']]) {
  test('t' + topic + ' #' + id + ' • ' + name + ' et le marqueur isolé « ' + marker + ' »', () => {
    const first = actor(name) + cap + ' ' + marker;
    audited(topic, id, duel(first), [name, 'Roi'], (post, cards) => {
      assert.equal(cards[0].dataset.empty, '1');
      assert.ok(!post.querySelector('[data-fdc] li, [data-fdc-state]'));
    });
    const note = ' Précision à conserver.';
    replayArchive(topic, id, duel(first + note), (post, cards) => {
      assert.equal(cards[0].dataset.partial, '1');
      assert.ok(post.querySelector('[data-fdc-anomalies]'));
      assert.ok(post.textContent.includes(marker + note));
    }, {expected: 2});
  });
}

test('Rubrique ambiguë • le texte reste visible avec une alerte, sans capacité inventée', () => {
  const text = 'Certains effets restent à déterminer.';
  const html = duel(actor('Mi 1') + cap + '<br>' + text + '<br>' + actor('Mini-Mi A'));
  replayArchive(4103, 116023, html, (post, cards) => {
    assert.deepEqual(names(cards), ['Mi 1', 'Mini-Mi A', 'Roi']);
    assert.equal(cards[0].dataset.partial, '1');
    assert.ok(post.querySelector('[data-fdc-anomalies]'));
    assert.ok(post.textContent.includes(text));
    assert.ok(!post.querySelector('[data-fdc] li'));
  });
});

test('Anciennes valeurs • aucun triplet déduit du butin ni d’une aura incertaine', () => {
  for (const fragment of [giga, rabclaw(100), oldAura(2666, 200), trapped(sponk)]) {
    replayArchive(98765, 123456, fragment, undefined, {expected: 0});
  }
  const invalid = [
    duel(player(200), giga.replace(header('Dégâts') + '<strong class="dégâts">150</strong>', '')),
    duel(actor('Lonann'), rabclaw(100).replace('<span class="dégâts">19</span>', '19')),
    duel(oldAura(2666, '200 si réussite')),
    duel(oldAura(2666, 200).replace('#0094de', 'red'))
  ];
  for (const html of invalid) {
    replayArchive(98765, 123456, html, (post, cards) => {
      assert.ok(!names(cards).some(n => ['Giga-pède', 'Mercenaire Rabclaw', 'Neivin'].includes(n)));
      assert.ok(!post.querySelector('[data-fdc] .aura font'));
    });
  }
});

test('Effet, exemple et citation • aucun combattant extrait sans limite prouvée', () => {
  for (const content of [
    '<blockquote>' + sponk + '</blockquote>', '<div class="spoiler_content">' + sponk + '</div>',
    sponk + '<br>Phrase à conserver.', sponk.replace('500', 'parfois'),
    'Vie de la créature : 750, vitesse : 500 et dégâts : 300.'
  ]) {
    replayArchive(6502, 154472, duel(trapped(content)), (post, cards) => {
      assert.ok(!names(cards).includes('Sponk'));
      assert.ok(!post.querySelector('li [data-fdc]'));
      assert.ok(post.querySelector('li.bloquée').textContent.includes('750'));
    });
  }
});
