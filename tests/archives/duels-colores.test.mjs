import assert from 'node:assert/strict';
import { test } from 'node:test';
import { replayArchive } from '../archive.mjs';

const field = (label, color, value) => label + ' : <font color="' + color + '">' + value + '</font>';
const actor = (name, hp, speed, damage) => [
  field(name, '#009900', hp), field('Vitesse', '#ffcc00', speed), field('Dégâts', '#ff0000', damage)
];
const wrap = line => '<span style="font-size: 11px; line-height: normal">' + line + '</span>';
const fields = card => ['.fdc-head > strong', '.vitalité', '.vitesse', '.dégâts']
  .map(css => card.querySelector(css).textContent);

const duel = '<div align="center">Début du combat Aube vs Ombre</div><br><br>' + [
  'Aube commence le combat', ...actor('Aube', 128, 31, 24),
  'Bonus : <i>Garde :</i> Protège [Imblocable]', '<i>Force :</i> Frappe',
  'VERSUS&nbsp;', ...actor('Ombre', 86, 45, 37),
  'Capacités spéciales ? Utilise le dé Elfe', '<i>Magie :</i> Soin'
].map(wrap).join('<br>');

for (const id of [66562, 66577]) {
  test('Duel avec une enveloppe par ligne • deux combattants et leurs capacités #' + id, () => {
    replayArchive(2242, id, duel, (post, cards) => {
      assert.deepEqual(cards.map(fields), [['Aube', '128', '31', '24'], ['Ombre', '86', '45', '37']]);
      assert.deepEqual(cards.map(card => [...card.querySelectorAll('li')].map(li => li.textContent)), [
        ['Garde : Protège [Imblocable]', 'Force : Frappe'], ['Utilise le dé Elfe', 'Magie : Soin']
      ]);
      assert.equal(cards[0].querySelector('li').dataset.fdcState, 'shield');
      assert.match(post.textContent, /Aube commence le combat.*VERSUS/);
      assert.ok(!post.querySelector('[data-fdc-anomalies], [data-partial]'));
    }, {expected: 2});
  });
}

test('Duel enveloppé • pas de conversion isolée, incomplète ou masquée', () => {
  for (const [topic, id] of [[2242, 66563], [2243, 66562]]) {
    replayArchive(topic, id, duel, null, {expected: 0});
  }
  for (const html of [
    duel.replace('Aube vs Ombre', 'Ombre vs Aube'),
    duel.replace('Aube commence', 'Ombre commence'),
    duel.replace('Ombre :', 'Soleil :'),
    duel.replace('VERSUS', 'Fin'),
    duel.replace('#ffcc00', '#ff0000'),
    duel.replace('>45<', '>45%<'),
    duel.replace(wrap(field('Dégâts', '#ff0000', 37)), ''),
    duel.replace(wrap('VERSUS&nbsp;'), '<span hidden>VERSUS</span>'),
    duel.replace('>86<', '><s>86</s><'),
    duel.replace('<i>Force :</i>', 'Un récit'),
    duel.replace('Utilise le dé Elfe', 'Cette histoire continue'),
    duel + '<br>' + actor('Autre', 8, 7, 2).map(wrap).join('<br>'),
    '<blockquote>' + duel + '</blockquote>',
    '<div class="spoiler_content">' + duel + '</div>',
    '[code]' + duel + '[/code]'
  ]) replayArchive(2242, 66562, html, null, {expected: 0});
});

test('Duel enveloppé • une statistique répétée ne devient pas une capacité', () => {
  for (const id of [66562, 66577]) {
    for (const extra of [
      '<i>Vitesse :</i> 89',
      '<i>Vitesse :</i><strong class="vitesse">90</strong>',
      '<i>Dégâts :</i><font color="red">12</font>',
      '<i>Vitalité :</i> + 100',
      '<i>Force :</i> Frappe <span class="dégâts">12</span>'
    ]) replayArchive(2242, id, duel.replace('<i>Force :</i> Frappe', extra), null, {expected: 0});
    for (const html of [
      duel.replace('<i>Garde :</i> Protège [Imblocable]', '<i>Vitesse :</i> 90'),
      duel.replace('<i>Magie :</i> Soin', '<i>Dégâts :</i> 38'),
      duel.replace('Bonus :', 'Bonus : Vitesse : 31')
    ]) replayArchive(2242, id, html, null, {expected: 0});
  }
});

test('Duel enveloppé • Vitesse suivie d’un effet textuel reste une capacité', () => {
  const html = duel.replace('<i>Force :</i> Frappe', '<i>Vitesse :</i> attaque deux fois.');
  replayArchive(2242, 66562, html, (post, [a, b]) => {
    assert.deepEqual(fields(a), ['Aube', '128', '31', '24']);
    assert.deepEqual(fields(b), ['Ombre', '86', '45', '37']);
    assert.equal(a.querySelectorAll('li')[1].textContent, 'Vitesse : attaque deux fois.');
    assert.equal(post.querySelectorAll('[data-fdc] .vitesse').length, 2);
    assert.ok(!post.querySelector('[data-fdc-anomalies], [data-partial]'));
  }, {expected: 2});
});

const heading = '<div align="center">[PNJ]Combat Aube - Artisan - T2</div><br>';
const summary = field('Vitesse du groupe', 'orange', 565);
const combat = heading + actor('Aube', 128, 31, 24).join('<br>') + '<br><br>-----VERSUS--------<br><br>' +
  summary + '<br><br>' + actor('Artisan', 600, 565, 92).join('<br>') + '<br>Bonus : Construction.<br><br>';
const turret = (name, status, speed, damage) => [
  '<strong>Tourelle ' + name + '</strong> : ' + status,
  field('Vitesse', 'orange', speed), field('Dégâts', 'red', damage), 'Bonus : Défend le groupe.'
].join('<br>');
const first = turret('Nord', 'HORS-SERVICE', 300, 500);
const second = turret('Sud', 'Hors service', 200, 0);
const machines = first + '<br><br>' + second;

test('Tourelles arrêtées • statut sans PV ni décès et vitesse de groupe conservée', () => {
  replayArchive(2249, 66734, combat + machines, (post, cards) => {
    assert.deepEqual(cards.slice(2).map(fields), [
      ['Tourelle Nord', 'HORS-SERVICE', '300', '500'], ['Tourelle Sud', 'Hors service', '200', '0']
    ]);
    assert.equal(post.querySelectorAll('[data-retired]').length, 2);
    for (const card of cards.slice(2)) {
      assert.equal(card.dataset.retired, '1');
      assert.equal(card.dataset.fdcEffect, 'auxiliaire');
      assert.ok(!card.hasAttribute('data-ko') && !card.querySelector('img'));
      assert.equal(card.querySelector('li').textContent, 'Défend le groupe.');
    }
    assert.ok(post.innerHTML.includes(summary));
    assert.ok(!post.querySelector('[data-fdc-team], [data-fdc-anomalies], [data-partial]'));
  }, {expected: 4});
});

test('Tourelles actives • conserver les PV numériques du tour précédent', () => {
  const active = machines.replace(/hors[- ]service/gi, '<font color="green">1200</font>');
  replayArchive(2249, 66692, combat + active, (post, cards) => {
    assert.deepEqual(cards.slice(2).map(card => fields(card)[1]), ['1200', '1200']);
    assert.ok(!post.querySelector('[data-retired], [data-partial]'));
  }, {expected: 4});
});

test('Tourelle ambiguë, hors contexte ou sans combat • garder la source visible', () => {
  replayArchive(2249, 66734, heading + machines, null, {expected: 0});
  for (const [topic, id, body, extra] of [
    [2248, 66734, combat, machines],
    [2249, 66735, combat, machines],
    [2249, 66734, combat.replace('[PNJ]', ''), machines],
    [2249, 66734, combat, first.replace('Tourelle', 'Archère')],
    [2249, 66734, combat, first.replace('HORS-SERVICE', 'HORS-SERVICE si elle perd')],
    [2249, 66734, combat, first.replace('orange', 'red')],
    [2249, 66734, combat, first.replace('300', '?')],
    [2249, 66734, combat, first.replace('<strong>', '<strong hidden>')]
  ]) {
    replayArchive(topic, id, body + extra, (post, cards) => {
      assert.deepEqual(cards.map(card => fields(card)[0]), ['Aube', 'Artisan']);
      assert.ok(post.innerHTML.includes(extra));
      assert.ok(!post.querySelector('[data-retired]'));
    }, {expected: 2});
  }
});
