import { test } from 'node:test';
import assert from 'node:assert/strict';
import { datedArchive, replayArchive } from '../archive.mjs';
import { message, registry } from '../helpers.mjs';

const label = name => '<span class="bestiaire-champ">' + name + '</span> : ';
const value = (type, text) => '<strong class="' + type + '">' + text + '</strong>';
const strike = text => '<span><strike>' + text + '</strike></span>';
const stats = label('Vitesse') + value('vitesse', 120) + '<br>' + label('Dégâts') + value('dégâts', 60);
const powers = '<br>' + label('Capacités spéciales');
const title = '<div class="titre">[Combat PVE] Le duo naga CONTRE Essaim de guêpes [T3]</div><br>';
const actor = (name, more = '') => value('naga', name) + ' : ' + value('vitalité', 300) + '<br>' + more + stats;
const allies = actor('Nord') + powers + '<br>* <em>Élan</em> : Bond.<br><br>';
const vs = '<br><br><div class="combat-séparation">Contre</div><br><br>';
const queen = 'Reine des guêpes géante';
const bee = 'Guêpe géante';
const unit = (name, hp) => '<font color="white"><strong>' + name + '</strong></font> : ' + value('vitalité', hp) +
  '<br>' + stats + powers + (name === queen ?
    '<br><li class="capacité_spéciale bloquée"><em>' + name + '</em> : Escorte.</li>' : '/');
const turns = [[133107, 2, 0, 1320], [140740, 5, 3, 600], [142869, 8, 0, 600]];

function swarm(count, retired, speed) {
  const group = Array.from({length: 10}, (_, i) => unit(i < 2 ? queen : bee, i < count - retired ? 0 : 200));
  return title + allies + actor('Sud') + powers + '/' + vs + 'Vitesse des ennemis : ' + value('vitesse', speed) +
    '<br><br>' + strike(group.slice(0, count).join('<br><br>')) + '<br><br>' + group.slice(count).join('<br><br>');
}

for (const [id, count, retired, speed] of turns) {
  test('Essaim • le groupe barré conserve les zéros et les retraits positifs #' + id, () => {
    let names, values;
    replayArchive(5158, id, (doc, id) => {
      const post = message(doc, swarm(count, retired, speed), id);
      names = [...post.querySelectorAll('font > strong')];
      values = [...post.querySelectorAll('.vitalité')].slice(-10);
      return post;
    }, (post, cards) => {
      assert.equal(post.querySelector('[data-fdc-team] .vitesse').textContent, String(speed));
      assert.equal(post.querySelectorAll('[data-fdc] li[data-fdc-state]').length, 3);
      assert.equal(post.querySelector('.fdc-warning-title,[data-partial]'), null);
      for (const [i, card] of cards.slice(-10).entries()) {
        assert.ok(card.contains(names[i]) && card.contains(values[i]));
        assert.equal(!!card.dataset.ko, i < count - retired);
        assert.equal(!!card.dataset.retired, i >= count - retired && i < count);
        assert.equal(card.querySelector('.vitalité').textContent, i < count - retired ? '0' : '200');
        if (i < 2) {
          assert.equal(card.querySelector('li').dataset.fdcState, 'blocked');
          assert.equal(card.querySelector('img'), null);
        } else {
          assert.equal(card.querySelector('li'), null);
          assert.ok(card.querySelector('img').src.includes('/guepes-geantes.webp'));
        }
      }
    }, {expected: 12, data: registry});
  });
}

const mixed = swarm(5, 3, 600);
test('Essaim • une plage ambiguë reste intacte, même au milieu du groupe', () => {
  for (const body of [mixed.replace('Essaim de guêpes', 'Balade'), mixed.replace('white', 'red'),
    mixed.replace('Vitesse des ennemis', 'Annonce'), mixed.replace(queen, bee),
    mixed.replace('bloquée', 'utilisée'), mixed.replace('>0<', '>200<'),
    mixed.replace(' : /</strike>', ' : / et autre effet</strike>'),
    mixed.replace('</strike>', '<br><span hidden>Note</span></strike>'),
    mixed.replace('<strike>', '<strike hidden>'), '<blockquote>' + mixed + '</blockquote>']) {
    assert.notEqual(body, mixed);
    replayArchive(5158, 140740, body, post => {
      assert.equal(post.querySelectorAll('strike font > strong').length, 5);
      assert.equal(post.querySelector('[data-retired]'), null);
    });
  }
});

const note = ' (T1 avec le livre)';
const aura = strike(label('Aura exaltée') + value('aura', 0) + note) + '<br>';
const spoiler = '<dl class="codebox spoiler"><dt>Effets</dt><dd><div class="spoiler_content">Page 1</div></dd></dl>';
const book = '<br><li class="capacité_spéciale"><i>Livre magique</i> : lecture.' + spoiler + '</li>';
const duel = title + allies + actor('Sud', aura) + powers + book + vs + actor('Est');

test('Aura exaltée • seuls les chiffres restent rayés, le livre et son volet restent sur leur fiche', () => {
  let original, bar, detail;
  replayArchive(5158, 140740, (doc, id) => {
    const post = message(doc, duel, id);
    original = post.querySelector('.aura').nextSibling;
    bar = post.querySelector('strike');
    detail = post.querySelector('dl');
    return post;
  }, (post, [, card]) => {
    assert.equal(card.querySelector('.aura strike'), bar);
    assert.equal(bar.textContent, '0');
    assert.equal(card.querySelector('.aura').textContent, '0 Exaltée' + note);
    assert.ok(card.querySelector('.aura .fdc-note').contains(original));
    assert.equal(card.querySelector('li dl'), detail);
    assert.equal(card.querySelector('.vitalité').textContent, '300');
    assert.ok(!card.dataset.ko && !card.dataset.retired);
  }, {expected: 3});
});

test('Aura exaltée • ne pas déplacer une autre annotation ou une valeur masquée', () => {
  for (const body of [duel.replace(note, ' Note de combat'), duel.replace(note, '<em>' + note + '</em>'),
    duel.replace('>0<', '>50<'), duel.replace('class="aura"', 'class="aura" hidden'),
    duel.replace('</strike>', '<br>Récit</strike>')]) {
    replayArchive(5158, 140740, body, post => {
      assert.equal(post.querySelector('[data-fdc] .aura'), null);
      assert.ok(post.querySelector('strike .aura'));
    });
  }
});

test('Essaim et Livre • seule la date de publication du message délimite la reprise', () => {
  for (const [html, count] of [[mixed, 12], [duel, 3]]) {
    replayArchive(5158, 140740, datedArchive(html, 'Dim 31 Déc 2023 - 23:59'), null, {expected: 0});
    replayArchive(5158, 140740, datedArchive(html, 'Lun 1 Jan 2024 - 0:00'), null, {expected: count});
  }
});
