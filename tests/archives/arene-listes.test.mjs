import assert from 'node:assert/strict';
import test from 'node:test';
import { datedArchive, replayArchive } from '../archive.mjs';

// Tours entièrement fictifs. L'identité de chaque nœud est contrôlée par replayArchive.
const val = (type, text) => '<strong class="' + type + '">' + text + '</strong>';
const label = text => '<span class="bestiaire-champ">' + text + '</span> : ';
const head = (name, hp, cls = 'humain') => val(cls, name) + ' : ' + val('vitalité', hp);
const strike = text => '<span><strike>' + text + '</strike></span>';
const stats = (annotation = '') => '<br>' + label('Vitesse') + val('vitesse', 30) + annotation +
  '<br>' + label('Dégâts') + val('dégâts', 6) + '<br>';
const actor = (name, cls) => head(name, 80, cls) + stats() + '<br>';
const title = '<div class="titre">Combat fictif A et B contre C</div><br><br>';
const sep = '<div class="combat-séparation">Contre</div><br><br>';
const powers = label('Capacités spéciales') + '<br>';
const item = '<li class="capacité_spéciale">';
const effect = '<li class="capacité_spéciale imblocable"><em>Signe</em> : Effet fictif.</li>';
const date = 'Lun 1 Jan 2024 - 00:01';
const old = 'Dim 31 Déc 2023 - 23:59';
const spoiler = '<dl class="codebox spoiler"><dt>Série d’effets</dt><dd>' +
  '<div class="spoiler_content hidden" hidden="until-found">Information fictive conservée.</div></dd></dl>';
const retire = strike(head('Renfort', 'Dé-invoqué', 'invocation'));
const carrier = strike(head('Cendre', 'K.O'));
const speed = '<em>Vitesse des créatures</em> : ' + val('vitesse', 50);
const intro = 'Les créatures affrontent les autres camps.';
const guard = head('Créature A', 50, 'bestiaire-nom');
const battle = count => title + actor('Aube') + sep + actor('Bise') +
  Array.from({length: count}, (_, i) => actor('Allié ' + (i + 1), 'invocation')).join('') +
  carrier + stats() + powers + item + spoiler + '<br>' + retire + stats() + '<br>' + sep +
  intro + '<br><br>' + speed + '<br><br>' +
  (count === 5 ? guard : strike(head('Créature A', 'K.O', 'bestiaire-nom'))) + stats() + powers +
  '</li>' + effect + '<br><br>' + actor('Créature B', 'bestiaire-nom');

for (const n of [5, 8]) {
  test('Arène · rétablir les ' + (n + 6) + ' fiches après le volet du porteur K.O.', () => {
    const source = datedArchive(battle(n), date);
    let box, contents;
    const prepare = (doc, id) => {
      const post = source(doc, id);
      box = post.querySelector('.spoiler');
      contents = box.outerHTML;
      return post;
    };
    replayArchive(77, 9, prepare, (post, cards) => {
      const [owner, ally, foe] = cards.slice(-4);
      assert.equal(owner.dataset.ko, '1');
      assert.equal(owner.querySelector(':scope > ul > li > .spoiler'), box);
      assert.equal(box.outerHTML, contents);
      assert.equal(ally.dataset.personnage, 'renfort');
      assert.equal(ally.querySelector('.vitalité').textContent, 'Dé-invoqué');
      assert.equal(ally.dataset.ko, undefined);
      assert.equal(ally.querySelector('li'), null);
      assert.equal(foe.dataset.personnage, 'créature a');
      assert.equal(foe.querySelector('li').dataset.fdcState, 'shield');
      assert.equal(foe.dataset.ko, n === 5 ? undefined : '1');
      assert.equal(post.querySelectorAll('[data-ko]').length, n === 5 ? 1 : 2);
      assert.ok(post.innerHTML.includes(speed) && post.textContent.includes(intro));
      assert.ok(cards.every(c => !c.textContent.includes(intro) && !c.textContent.includes('Vitesse des créatures')));
      assert.equal(post.querySelector('.fdc-warning-title'), null);
    }, {expected: n + 6});
  });
}

test('Arène · un spoiler seul ou une séparation douteuse ne libèrent aucune fiche', () => {
  const turn = battle(5);
  for (const [i, html] of [
    datedArchive(turn, old),
    turn.replace(spoiler, '<em>Garde</em> : ' + spoiler),
    turn.replace(spoiler, spoiler + '<br>Rappels du tour.'),
    turn.replace('class="codebox spoiler"', 'class="codebox spoiler" hidden'),
    turn.replace('class="codebox spoiler"', 'class="codebox"'),
    turn.replace('Dé-invoqué', 'Dé-invoqué si la cible est K.O.'),
    turn.replace('Dé-invoqué', '0'),
    turn.replace('K.O', 'K.O si la cible tombe'),
    turn.replace('K.O', '30'),
    turn.replace(sep + intro, sep.replace('Contre', 'Fin') + intro),
    turn.replace(sep + intro, sep.replace('<div ', '<div hidden ') + intro),
    turn.replace(speed, speed.replace('50', 'auto')),
    turn.replace(speed, '<blockquote>' + speed + '</blockquote>'),
    turn.replace(guard, guard.replace('>50<', '>??<')),
    turn.replace(guard + stats(), guard + stats().replace('>30<', '>??<')),
    turn.replace(guard + stats(), guard),
    turn.replace(effect, '<em>Récit</em>'),
    '<blockquote>' + turn + '</blockquote>',
    '[quote]' + turn + '[/quote]',
  ].entries()) replayArchive(77, 101 + i, html, (post, cards) => {
    assert.ok(!cards.some(c => c.dataset.personnage === 'renfort'), 'variante ' + i);
    assert.ok(post.querySelector('.codebox').closest('li').textContent.includes('Renfort'), 'variante ' + i);
  });
});

const list = n => powers + '<ul>' + effect.repeat(n) + '</ul>';
const first = head('Pointe', 0) + stats() + list(6);
const second = head('Dard', 0) + stats(' (24+6)') + list(3);
const inside = '<em><br><br>' + second + '</em>';
const story = '<em>Récit fictif.</em>';
const pair = title + actor('Bise') + sep + speed + '<br><br>' + strike(first + inside) + '<br>' + story;

test('Arène · deux fiches à zéro dans la même barre, seule la seconde est en italique', () => {
  replayArchive(77, 10, datedArchive(pair, date), (post, cards) => {
    assert.deepEqual(cards.map(c => c.dataset.personnage), ['bise', 'pointe', 'dard']);
    assert.deepEqual(cards.map(c => c.dataset.ko), [undefined, '1', '1']);
    assert.deepEqual(cards.map(c => c.querySelectorAll(':scope > ul > li').length), [0,6,3]);
    assert.equal(post.querySelectorAll('[data-fdc-state="shield"]').length, 9);
    assert.equal(cards[2].querySelector('.vitesse').textContent, '30 (24+6)');
    assert.ok(post.innerHTML.includes(speed) && post.innerHTML.includes(story));
    assert.ok(cards.every(c => !c.textContent.includes('Récit fictif.')));
  }, {expected: 3});
});

test('Arène · protéger les récits en italique, les barres partielles et les cartes personnalisées', () => {
  for (const [i, html] of [
    datedArchive(pair, old),
    pair.replace(inside, inside.replace('<em>', '<em class="récit">')),
    pair.replace(inside, inside.replace('<em>', '<em hidden>')),
    pair.replace(inside, inside.replace('<em>', '<em>Exemple à suivre.')),
    pair.replace(inside, inside + story),
    pair.replace(inside, '<em><br>' + second + '<br>' + story + '</em>'),
    pair.replace(second, second.replace('>0<', '>15<')),
    pair.replace(first, first.replace('>0<', '>15<')),
    pair.replace(second, second.replace(stats(' (24+6)'), '')),
    pair.replace(second, second.replace(list(3), '')),
    pair.replace(second, second + '<br>' + actor('Autre')),
    pair.replace(second, '<blockquote>' + second + '</blockquote>'),
    pair.replace(inside, '<span class="ny-carte-tcg">' + inside + '</span>'),
    '[quote]' + pair + '[/quote]',
  ].entries()) replayArchive(77, 201 + i, html, (post, cards) => {
    assert.ok(!cards.some(c => c.dataset.personnage === 'dard'), 'variante ' + i);
    assert.ok(post.innerHTML.includes(story));
  });
});
