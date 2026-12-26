import assert from 'node:assert/strict';
import { test } from 'node:test';
import { message } from '../helpers.mjs';
import { replayArchive } from '../archive.mjs';

// Exemples inventés d’après AUD-001, hors des adresses des archives.
const title = '<div class="titre">Combat</div><br>';
const versus = '<br><div class="combat-séparation">Contre</div><br>';
const banner = '<em>Vitesse totale de l’équipe : <strong class="vitesse">auto</strong></em><br>';
const fighter = (name, hp, speed, damage) =>
  '<strong class="humain">' + name + '</strong> : <strong class="vitalité">' + hp + '</strong><br>' +
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">' + speed + '</strong><br>' +
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">' + damage + '</strong>';
const first = fighter('Aube', 128, 31, 24);
const second = fighter('Roi', 86, 45, 37);
const cap = '<br><span class="bestiaire-champ">Capacités spéciales</span> : ';
const duel = content => title + banner + first + cap + content + versus + second;
const spoiler = (name, body) => '<dl class="codebox spoiler"><dt>' + name + '</dt><dd>' + body + '</dd></dl>';
const naga = 'Utilise le dé naga.<br>Vitesse : attaque deux fois sur la cible.';
const therian = 'Utilise le dé Thérianthrope.<br><span class="bestiaire-champ">Spécialisation</span>' +
  ' : Maîtrise parfaite : les frappes sont doublées.';
const book = '*Livre magique<br>' + spoiler('Effets du livre', 'Au tour suivant.');
const partitions = spoiler('Partitions de Lune', '<ul><li class="capacité_spéciale utilisée">Chant</li></ul>') +
  '<br><li class="capacité_spéciale imblocable utilisée"><em>Élan</em> : au tour 2.</li>';
const water = '* Eau de Jouvence +10% de vitalité/tour [Imblocable] (35)';
const speed = '* Vitesse : peut lancer deux dés sur la cible.';
const deck = '* Deck d’invocation : tirage [Imblocable]<br><s>Tour 1 : invoque un robot.</s>' +
  '<br>Tour 2 : invoque deux robots.<br>10 Robots sournois maximum en même temps.';

const colored = (name, hp, speed, damage) => name + ' : <font color="green">' + hp + '</font><br>' +
  'Vitesse : <font color="orange">' + speed + '</font><br>' +
  'Dégâts : <font color="red">' + damage + '</font>';
const coloredDuel = title + colored('Aube', 128, 31, 24) +
  '<br>Bonus :<br>Vitesse : peut lancer deux dés sur la cible.' + versus + colored('Roi', 86, 45, 37);

// L’aide commune vérifie aussi le second passage et restitue tous les nœuds
// à leur place. Pendant le rendu, les spoilers conservent leurs objets DOM.
function checkDuel(html, inspect) {
  let spoilers;
  replayArchive(9777, 55555, (document, id) => {
    const post = message(document, html, id);
    spoilers = [...post.querySelectorAll('dl.spoiler')].map(node => [node, node.outerHTML]);
    return post;
  }, (post, [a, b]) => {
    const fields = ['.fdc-head > strong', '.vitalité', '.vitesse', '.dégâts'];
    assert.deepEqual([a, b].map(card => fields.map(css => card.querySelector(css)?.textContent)), [
      ['Aube', '128', '31', '24'], ['Roi', '86', '45', '37']
    ]);
    assert.ok(!b.querySelector('li, dl'));
    assert.ok(!post.querySelector('[data-partial]'));
    assert.equal(post.querySelector('[data-fdc-team] .vitesse')?.textContent, '31');
    assert.equal(post.querySelectorAll('dl.spoiler').length, spoilers.length);
    for (const [node, original] of spoilers) {
      assert.ok(a.contains(node));
      assert.equal(node.outerHTML, original);
    }
    const items = [...a.querySelectorAll('li')].filter(li => li.parentElement.parentElement === a);
    inspect(items, a);
    const warnings = items.some(li => li.hasAttribute('data-fdc-legacy-state')) ? ['Aube · État non renseigné'] : [];
    assert.deepEqual([...post.querySelectorAll('.fdc-warning-title')].map(n => n.textContent), warnings);
  }, {expected: 2});
}

function unclassified(item, attr) {
  assert.equal(item.dataset.fdcState, undefined);
  assert.equal(item.dataset.fdcLegacyNote, attr === 'note' ? '1' : undefined);
  assert.equal(item.dataset.fdcLegacyState, attr === 'unknown' ? 'unknown' : undefined);
}

test('Le point seul termine les capacités sans créer d’effet', () => {
  checkDuel(duel('.'), (items, card) => {
    assert.equal(card.dataset.empty, '1');
    assert.equal(items.length, 0);
  });
});

for (const [label, content, ability] of [
  ['naga', naga, 'Vitesse : attaque deux fois sur la cible.'],
  ['Thérianthrope', therian, 'Spécialisation : Maîtrise parfaite : les frappes sont doublées.']
]) {
  test('Dé ' + label + ' • la note et la capacité sans état restent distinctes', () => {
    checkDuel(duel(content), items => {
      assert.equal(items.length, 2);
      assert.equal(items[0].textContent, 'Utilise le dé ' + label + '.');
      unclassified(items[0], 'note');
      assert.equal(items[1].textContent, ability);
      unclassified(items[1], 'unknown');
    });
  });
}

for (const [label, content] of [
  ['Livre magique à la ligne', '<br>' + book],
  ['Livre magique sur la même ligne', book],
  ['Livre magique et spoiler sans titre précis', '<br>' + book.replace('Effets du livre', 'Spoiler')],
  ['Litanies du sacrifice', '<br>* Litanies du sacrifice<br>' + spoiler('Effets des litanies', 'Au tour suivant.')]
]) {
  test(label + ' • le spoiler d’origine reste dans la capacité', () => {
    checkDuel(duel(content), items => {
      assert.equal(items.length, 1);
      unclassified(items[0], 'unknown');
      assert.ok(items[0].textContent.includes(content.includes('Litanies') ? 'Litanies du sacrifice' : 'Livre magique'));
      assert.equal(items[0].querySelector('dl.spoiler dd')?.textContent, 'Au tour suivant.');
    });
  });
}

test('Partitions • le contenu masqué reste natif entre des puces de statuts différents', () => {
  checkDuel(duel(partitions + '<br>' + spoiler('Effets', 'Au troisième tour.')), items => {
    assert.equal(items.length, 3);
    unclassified(items[0], 'note');
    assert.equal(items[0].querySelector('li.utilisée')?.textContent, 'Chant');
    assert.equal(items[1].dataset.fdcState, 'shield-used');
    assert.equal(items[1].querySelector('em')?.textContent, 'Élan');
    unclassified(items[2], 'note');
    assert.equal(items[2].querySelector('dd')?.textContent, 'Au troisième tour.');
  });
});

test('Une fiche dans un spoiler de partitions ne devient ni une carte ni une vitesse d’équipe', () => {
  const hidden = fighter('Tiers', 15, 22, 32);
  checkDuel(duel(partitions.replace('Chant', hidden)), items => {
    assert.equal(items.length, 2);
    unclassified(items[0], 'note');
    assert.equal(items[0].querySelector('dl.spoiler .vitesse')?.textContent, '22');
    assert.equal(items[1].dataset.fdcState, 'shield-used');
  });
});

test('Partitions • une puce directe conserve son état bloqué et sa sous-liste native', () => {
  const part = spoiler('Partitions', '<ul><li class="capacité_spéciale utilisée">Chant</li></ul>');
  const loose = '<br><li class="capacité_spéciale bloquée">Concert ' + part + '</li>';
  checkDuel(title + banner + first + loose + versus + second, items => {
    assert.equal(items.length, 1);
    assert.equal(items[0].dataset.fdcState, 'blocked');
    assert.equal(items[0].querySelector('li.utilisée')?.textContent, 'Chant');
  });
});

const guard = '* <em>Garde</em> : Une fois. [Bloquée]';
const native = '<li class="capacité_spéciale volée">Frappe</li>';
for (const [label, rows, guardIndex] of [
  ['livre en tête', [book, guard, native], 1],
  ['puce italique en tête', [guard, book, native], 0]
]) {
  test('Puces mixtes • ordre et états avec ' + label, () => {
    checkDuel(duel('<br>' + rows.join('<br>')), items => {
      assert.equal(items.length, 3);
      unclassified(items[1 - guardIndex], 'unknown');
      assert.equal(items[guardIndex].dataset.fdcState, 'blocked');
      assert.equal(items[guardIndex].querySelector('em')?.textContent, 'Garde');
      assert.equal(items[2].dataset.fdcState, 'stolen');
      assert.equal(items[2].textContent, 'Frappe');
    });
  });
}

test('Eau de Jouvence • le bouclier et le montant publié restent visibles', () => {
  checkDuel(duel(water), items => {
    assert.equal(items.length, 1);
    assert.equal(items[0].dataset.fdcState, 'shield');
    assert.ok(items[0].textContent.endsWith('Eau de Jouvence +10% de vitalité/tour [Imblocable] (35)'));
  });
});

test('Vitesse • l’effet textuel ne compte pas comme un second nombre dans l’équipe', () => {
  checkDuel(duel(speed), items => {
    assert.equal(items.length, 1);
    unclassified(items[0], 'unknown');
    assert.ok(items[0].textContent.endsWith('Vitesse : peut lancer deux dés sur la cible.'));
  });
});

for (const turn of ['invoque deux robots.', 'retour au tour 1.']) {
  test('Deck • les tours restent ordonnés sous le même bouclier, tour 2 ' + turn, () => {
    checkDuel(duel(deck.replace('invoque deux robots.', turn)), items => {
      assert.equal(items.length, 1);
      const [item] = items;
      assert.equal(item.dataset.fdcState, 'shield');
      assert.equal(item.querySelector('s')?.textContent, 'Tour 1 : invoque un robot.');
      assert.equal(item.querySelectorAll('br').length, 3);
      assert.ok(item.textContent.endsWith('Tour 1 : invoque un robot.Tour 2 : ' + turn +
        '10 Robots sournois maximum en même temps.'));
    });
  });
}

for (const [label, content] of [
  ['un point suivi de texte', '. Texte libre'],
  ['un dé suivi d’un récit', naga.replace('attaque deux fois', 'raconte une histoire')],
  ['une spécialisation inconnue', therian.replace('Maîtrise parfaite', 'Récit libre')],
  ['une spécialisation masquée', therian.replace('<span class=', '<span hidden class=')],
  ['un spoiler de discussion', '<br>' + book.replace('Effets du livre', 'Discussion')],
  ['un spoiler lui-même masqué', '<br>' + book.replace('<dl class=', '<dl hidden class=')],
  ['une formule de Jouvence incomplète', water.replace(' [Imblocable]', '')],
  ['une valeur numérique concurrente', speed.replace('peut lancer deux dés sur la cible.', '74')],
  ['un récit collé à la limite du deck', deck + ' Il repart.'],
  ['un spoiler ignoré via ARIA', '<br>' + book.replace('<dl class=', '<dl aria-hidden="true" class=')],
  ['une phrase libre dans le deck', deck.replace('10 Robots sournois maximum en même temps.', 'Il repart.')]
]) {
  test('Lecture partielle conservée pour ' + label, () => {
    replayArchive(9777, 55555, duel(content), (post, [a, b]) => {
      assert.equal(a.dataset.partial, '1');
      assert.ok(!a.querySelector('li'));
      assert.ok(!b.querySelector('li'));
      assert.ok(post.innerHTML.includes(content));
      assert.ok(post.textContent.includes('Aube · Lecture partielle'));
    }, {expected: 2});
  });
}

// AUD-002, HUD-2356. Une capacité en toutes lettres ne signale pas une fiche
// manquante. Une vraie ligne de vitesse orpheline doit toujours la signaler.
for (const [label, extra] of [
  ['deux fiches complètes', ''],
  ['une troisième fiche incomplète', '<br>Faon : <font color="green">55</font><br>Vitesse : <font color="orange">42</font>']
]) {
  test('Vitesse dans un bonus historique • ' + label, () => {
    replayArchive(9777, 55555, coloredDuel + extra, (post, cards) => {
      assert.deepEqual(cards.map(card => card.querySelector('.vitesse').textContent), ['31', '45']);
      assert.equal(cards[0].querySelector('li')?.textContent, 'Vitesse : peut lancer deux dés sur la cible.');
      assert.equal(post.textContent.includes('Tour partiellement converti'), Boolean(extra));
      if (extra) assert.ok(post.innerHTML.includes(extra));
    }, {expected: 2});
  });
}

for (const [label, html, state] of [
  ['Bloquée', '<br>' + guard, 'blocked'],
  ['Volée', '<br><i>Riposte</i> : Une fois. [Volée]', 'stolen'],
  ['Imblocable utilisée', '<br><em>Riposte : Une fois. [Imblocable] [Utilisée]</em>', 'shield-used'],
  ['Inactif', '<br>* <em>Voix</em> : Silence. [Inactif]', 'inactive'],
  ['État initial sans mention', '<br>* <em>Voix</em> : Silence.', 'normal']
]) {
  test('Ancienne mise en italique • ' + label, () => {
    checkDuel(duel(html), items => {
      assert.equal(items.length, 1);
      assert.equal(items[0].dataset.fdcState, state);
    });
  });
}

const armor = '<li class="capacité_spéciale bloquée">Armure</li>';
const list = text => '<ul>' + text + '</ul>';
for (const [label, html, states] of [
  ['deux puces nues', armor + native, ['blocked', 'stolen']],
  ['liste puis puce', list(armor) + '<br>' + native, ['blocked', 'stolen']],
  ['puce puis liste', armor + '<br>' + list(native), ['blocked', 'stolen']],
  ['listes séparées par une puce', list(armor) + native + list(armor), ['blocked', 'stolen', 'blocked']],
  ['puce après une étoile', '<br>' + guard + '<br>' + native, ['blocked', 'stolen']],
  ['liste après une étoile', '<br>' + guard + '<br>' + list(native), ['blocked', 'stolen']],
  ['61 puces du forum', armor.repeat(60) + native, [...Array(60).fill('blocked'), 'stolen']]
]) {
  test('Capacités successives • ' + label, () => {
    let source;
    replayArchive(9777, 55555, (document, id) => {
      const post = message(document, duel(html), id);
      source = [...post.querySelectorAll('li')];
      return post;
    }, (post, [a, b]) => {
      const rendered = [...a.querySelectorAll('li')];
      assert.deepEqual(rendered.map(n => n.dataset.fdcState), states);
      assert.ok(!post.querySelector('[data-fdc-anomalies]'));
      assert.ok(!b.querySelector('li'));
      source.forEach((node, i) => assert.ok(rendered[rendered.length - source.length + i] === node));
      assert.equal(post.querySelector('[data-fdc-team] .vitesse')?.textContent, '31');
    }, {expected: 2});
  });
}

for (const [label, gap] of [
  ['texte', 'Le groupe reprend la route.'],
  ['malus', '<span class="bestiaire-champ">Malus</span> :'],
  ['spoiler', spoiler('Apparence', 'Description du lieu.')]
]) {
  test('Capacités successives • le rattachement s’arrête devant ' + label, () => {
    replayArchive(9777, 55555, duel(armor + '<br>' + gap + '<br>' + list(native)), (post, [a]) => {
      assert.equal(a.querySelectorAll('li').length, 1);
      assert.ok(post.innerHTML.includes(list(native)));
      assert.ok(post.innerHTML.includes(gap));
      assert.equal(a.dataset.partial === '1', label === 'spoiler');
    }, {expected: 2});
  });
}
