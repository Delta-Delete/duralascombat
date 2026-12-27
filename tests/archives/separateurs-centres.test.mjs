import { test } from 'node:test';
import assert from 'node:assert/strict';
import { datedArchive, replayArchive } from '../archive.mjs';
import { registry } from '../helpers.mjs';

const value = (type, text) => '<strong class="' + type + '">' + text + '</strong>';
const label = text => '<span class="bestiaire-champ">' + text + '</span> : ';
const actor = (name, hp, speed, damage) => name + ' : ' + value('vitalité', hp) + '<br>' +
  label('Vitesse') + value('vitesse', speed) + '<br>' + label('Dégâts') + value('dégâts', damage) + '<br>';
const power = (name, state = '') => '<li class="capacité_spéciale' + state + '"><em>' + name + '</em> : effet.</li>';
const center = text => '<div align="center">' + text + '</div>';
const strike = text => '<span><strike>' + text + '</strike></span>';
const old = html => datedArchive(html, 'Dim 31 Déc 2023 - 23:59');
const skills = label('Capacités spéciales') + '<br>';
const rule = center('__________________________');
const double = "Mirage d'Holith";
function duel(ko) {
  return center('HOLITH - VAUTOUR / T' + (ko ? 2 : 1)) + '<br>' +
    actor(value('géant', 'Holith'), 1310, ko ? '486 (324+162)' : 324, 1194) + skills +
    power('Garde', ' utilisée') + '<br>' + power('Mirage', ' utilisée') + '<br>' +
    power('Char', ' utilisée') + '<br>' + power('Respiration', ' active') + '<br><br>' +
    value('invocation', ko ? strike(double) : double) + ' : ' + value('vitalité', ko ? 0 : 555) +
    (ko ? ' KO' : '') + '<br><br>' + rule + '<br>' +
    actor(value('bestiole', 'Vautour géant'), ko ? '1 vie' : '2 vies', 800, 700) +
    power('Appel charognard', ' bloquée') + '<br><br>' + rule + '<br>Le Vautour attaque en 1er.';
}

for (const [ko, id] of [[false, 162999], [true, 163001]]) {
  test('Vautour • les deux traits bornent le double sans lui attribuer de capacité #' + id, () => {
    replayArchive(7112, id, duel(ko), (post, [owner, copy, bird]) => {
      assert.equal(owner.querySelectorAll('li').length, 4);
      assert.equal(copy.dataset.fdcEffect, 'auxiliaire');
      assert.equal(copy.hasAttribute('data-ko'), ko);
      assert.equal(copy.querySelector('.invocation').textContent, double);
      assert.equal(!!copy.querySelector('strike'), ko);
      assert.equal(copy.querySelector('.vitalité').textContent, ko ? '0 KO' : '555');
      assert.equal(copy.querySelector('img,li,.vitesse,.dégâts'), null);
      const gauge = bird.querySelector('[data-fdc-gauge="vies"]');
      assert.equal(gauge.textContent, ko ? '1 vie' : '2 vies');
      assert.equal(gauge.getAttribute('aria-label'), 'Vies : ' + gauge.textContent);
      assert.equal(bird.querySelector('.vitalité'), null);
      assert.equal(bird.querySelector('.vitesse').textContent, '800');
      assert.equal(bird.querySelector('.dégâts').textContent, '700');
      assert.equal(bird.querySelector('li').dataset.fdcState, 'blocked');
      assert.equal(post.querySelectorAll('[data-fdc] li').length, 5);
      assert.equal(post.querySelectorAll('div[align="center"]').length, 3);
      assert.equal(post.querySelector('.fdc-warning-title,[data-fdc-team]'), null);
    }, {expected: 3, data: registry});
  });
}

test('Vautour • refuser le double ambigu, les bornes décoratives et les tours incomplets', () => {
  const turn = duel(true);
  for (const html of [
    old(turn), '<blockquote>' + turn + '</blockquote>', turn.replace(rule, ''),
    turn.replace(rule, center('____________')), turn.replace(rule, '<div hidden>' + rule + '</div>'),
    turn.replace('HOLITH - VAUTOUR', 'AUTRE - VAUTOUR'), turn.replace(' / T2', ''), turn.replace(double, "Mirage d'Orion"),
    turn.replace(strike(double), double), turn.replace(' KO', ''), turn.replace('>0<', '>555<'),
    turn.replace('<em>Mirage', '<em>Reflet'), turn.replace('1 vie', '1 PV'),
    turn.replace('Appel charognard', 'Garde'), turn.replace(' bloquée', ' active'),
    turn.replace(value('dégâts', 700), ''), turn.replace(value('vitesse', '486 (324+162)'), ''),
    duel(false).replace('>555<', '>0<')
  ]) replayArchive(7112, 163001, html, null, {expected: 0});
});

const recap = '<dl class="codebox spoiler"><dt>Récap</dt><dd><div class="spoiler_content" hidden>Tour 1</div></dd></dl>';
const allies = actor(value('elfe', 'Aube'), 800, 210, 100) + skills + power('Garde');
const enemy = actor(value('bestiaire-nom', 'Goule'), 300, 175, 150) + skills + power('Morsure');
const defeated = strike(actor(value('vampire', 'Rédempteur'), 0, 320, 100) + skills +
  power('Cri') + '<br>' + label('Butin') + '12 minerais');
const versus = center('---Contre---');
const banner = "Vitesse de l'équipe : " + strike(495) + ' 175';
const hunt = recap + '<br><div class="titre">Aube contre les rédempteurs</div><br>' +
  "Vitesse de l'équipe : 210<br>" + allies + '<br><br>' + versus + '<br><br>' +
  banner + '<br><br>' + enemy + '<br><br>' + defeated;

test('Rédempteurs • séparer deux camps attestés et garder le butin, les vitesses et le récapitulatif', () => {
  replayArchive(6112, 148154, datedArchive(hunt, 'Lun 1 Jan 2024 - 0:00'), (post, cards) => {
    assert.deepEqual(cards.map(c => !!c.dataset.ko), [false, false, true]);
    assert.equal(cards[2].querySelector('.vitalité').textContent, '0');
    assert.equal(post.querySelectorAll('[data-fdc] li').length, 3);
    assert.equal(post.querySelector('[data-fdc-versus]').textContent, '---Contre---');
    assert.equal(post.querySelector('[data-fdc-team] .vitesse').textContent, '210');
    assert.ok(post.innerHTML.includes(banner));
    assert.equal(post.querySelector('.spoiler_content[hidden]').textContent, 'Tour 1');
    assert.equal(post.textContent.split('12 minerais').length, 2);
    assert.equal(post.querySelector('.fdc-warning-title'), null);
  }, {expected: 3});
});

test('Rédempteurs • ne pas dégager une fiche rayée sur une simple décoration', () => {
  for (const html of [
    old(hunt), hunt.replace(versus, rule), hunt.replace(versus, '<div hidden>' + versus + '</div>'),
    hunt.replace(versus, versus + versus), hunt.replace(enemy, ''), hunt.replace(allies, ''),
    hunt.replace(value('vitalité', 0), value('vitalité', 1))
  ]) replayArchive(6112, 148154, html, post => {
    assert.equal(post.querySelector('[data-personnage="rédempteur"]'), null);
  });
});
