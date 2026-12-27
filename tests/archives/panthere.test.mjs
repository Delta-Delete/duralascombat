import { test } from 'node:test';
import assert from 'node:assert/strict';
import { datedArchive, replayArchive } from '../archive.mjs';
import { message, registry } from '../helpers.mjs';

const value = (kind, text) => '<strong class="' + kind + '">' + text + '</strong>';
const label = text => '<span class="bestiaire-champ">' + text + '</span> : ';
const actor = (name, hp, speed, damage) => name + ' : ' + value('vitalité', hp) + '<br>' +
  label('Vitesse') + value('vitesse', speed) + '<br>' + label('Dégâts') + value('dégâts', damage) + '<br>';
const power = (name, state = '') => '<li class="capacité_spéciale' + state + '"><em>' + name + '</em> : effet.</li>';
const stolen = '<font color="#ff0000">(Volée)</font>';
const team = speed => '<em><font color="#FFFF00">Vitesse de l\'équipe : ' + speed + '</font></em><br>&nbsp;<br>';
const cat = '<ul>' + power('Approche furtive', ' annulée') + stolen + '</ul>';
function turn(index) {
  const beast = actor(value('bestiaire-nom', 'Hyène'), index ? 0 : 500, 450, 500) + '<ul>' + power('Appel charognard') + '</ul>';
  return '<div class="titre">Kahunaruku - Panthère' + (index ? ' T' + (index + 1) : '') + '</div><br><br>' +
    '<font color="#FFFF00">Utilisation du lasso amélioré</font><br><br>' + team(index ? 1561 : 2011) +
    actor(value('abyssal', 'Kahunaruku'), [1946, 1946, 1346, 746][index], 1561, 403) +
    label('Capacités spéciales') + '<ul>' + power('Hurlement', ' annulée') + power('Exorcisme', ' utilisée') +
    power('Exorcisme') + power('Télépathie', ' utilisée') + power('Besace') + power('Approche furtive', ' utilisée') +
    stolen + '</ul><br><br>' + (index ? '<span><strike>' + beast + '</strike></span>' : beast) + '<br><br>' +
    '<div class="bestiaire-séparation"></div><br><br>' + team(900) +
    actor(value('bestiaire-nom', 'Panthère'), index === 3 ? '1 vie' : '2 vies', 900, 600) + cat;
}

for (const [index, id] of [159405, 159408, 159411, 159414].entries()) {
  test('Panthère • conserver le compteur, le lasso, les deux mentions et la liste sans titre #' + id, () => {
    let list;
    replayArchive(6912, id, (doc, id) => {
      const post = message(doc, turn(index), id);
      list = post.querySelector('div > ul:last-child');
      return post;
    }, (post, cards) => {
      const [player, hyena, panther] = cards;
      assert.deepEqual(cards.map(c => c.dataset.personnage), ['kahunaruku', 'hyène', 'panthère']);
      assert.deepEqual(cards.map(c => !!c.dataset.ko), [false, !!index, false]);
      assert.equal(player.querySelectorAll('li').length, 6);
      assert.equal(hyena.querySelector('.vitalité').textContent, index ? '0' : '500');
      assert.equal(panther.querySelector('ul'), list);
      assert.equal(panther.querySelector('[data-fdc-gauge="capture"]').textContent, index === 3 ? '1 vie' : '2 vies');
      assert.equal(panther.querySelector('.vitesse').textContent, '900');
      assert.equal(panther.querySelector('.dégâts').textContent, '600');
      assert.ok(!panther.querySelector('.vitalité, :scope > .bestiaire-champ'));
      assert.doesNotMatch(panther.textContent, /undefined|Capacités spéciales|Compteur de capture/);
      assert.deepEqual([...post.querySelectorAll('[data-fdc] li')].map(li => li.dataset.fdcState),
        ['blocked', 'used', 'normal', 'used', 'normal', 'used', 'normal', 'blocked']);
      for (const card of [player, panther]) assert.equal(card.querySelector('ul > font').textContent, '(Volée)');
      assert.ok(player.querySelector('img')?.src.includes('/webp/kahunaruku.webp'));
      assert.ok(!panther.querySelector('img') && !hyena.querySelector('img'));
      assert.ok(!post.querySelector('[data-partial], [data-fdc-team], [data-retired], .fdc-warning-title'));
      assert.match(post.textContent, /Utilisation du lasso amélioré/);
      assert.deepEqual([...post.querySelectorAll('em > font')].map(el => el.textContent),
        [index ? 1561 : 2011, 900].map(speed => "Vitesse de l'équipe : " + speed));
    }, {expected: 3, data: registry});
  });
}

test('Panthère • lire les chiffres du juge sans modifier la vitesse de groupe', () => {
  const body = turn(1).replace('>900</strong>', '>820</strong>').replace('>600</strong>', '>540</strong>');
  replayArchive(6912, 159408, body, (post, cards) => {
    assert.equal(cards[2].querySelector('.vitesse').textContent, '820');
    assert.equal(cards[2].querySelector('.dégâts').textContent, '540');
    assert.match(post.textContent, /Vitesse de l'équipe : 900/);
  }, {expected: 3});
});

test('Panthère • refuser le compteur ambigu, la liste détachée et les marqueurs masqués', () => {
  const body = turn(1);
  for (const html of [
    ...['2', '0', '2 %', '2 vies (2 CR à réussir)', '2 vies si réussite', '2 vie', '{2 vies}'].map(s => body.replace('2 vies', s)),
    body.replace('Kahunaruku - Panthère', 'Kahunaruku - Jaguar'),
    body.replace('Utilisation du lasso amélioré', 'Récit'),
    body.replace('>Utilisation', ' hidden>Utilisation'),
    body.replace('>Panthère</strong>', '>Jaguar</strong>'),
    body.replace('>600</strong>', '>?</strong>'),
    body.replace('>900</strong>', ' hidden>900</strong>'),
    body.replace(cat, 'Note<br>' + cat),
    body.replace(cat, cat.replace('<ul>', '<ul hidden>')),
    body.replace(cat, cat.replace('<li ', '<li hidden ')),
    body.replace(cat, cat.replace('(Volée)', '(Inconnue)')),
    body.replace(cat, cat.replace('effet.', '<code>effet.</code>')),
    body.replace(cat, cat.replace('effet.', '[quote]effet.[/quote]')),
    body.replace(cat, cat.replace('effet.', value('vitalité', 20))),
    '<blockquote>' + body + '</blockquote>', '<div class="spoiler">' + body + '</div>'
  ]) {
    replayArchive(6912, 159408, html, post => {
      assert.ok(!post.querySelector('[data-fdc-gauge="capture"]'));
      assert.equal(post.querySelectorAll('[data-personnage="panthère"] li').length, 0);
    });
  }
});

test('Panthère • préserver le message incomplet avant 2024', () => {
  replayArchive(6912, 159408, datedArchive(turn(1), 'Dim 31 Déc 2023 - 23:59'), null, {expected: 0});
});
