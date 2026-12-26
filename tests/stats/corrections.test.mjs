import { test } from 'node:test';
import assert from 'node:assert/strict';
import { preview, message } from '../helpers.mjs';
import { emptyRegistry, snapshot } from '../archive.mjs';

// SOC-006. Une valeur saisie est toujours conservée. Le contrôle porte aussi
// sur le calcul interne, qui alimente les éventuelles alertes de l'arbitre.
const { document, hud } = preview(emptyRegistry);
const banner = value => '<em>Vitesse totale de l’équipe : <strong class="vitesse">' + value + '</strong></em><br>';
function fighter(name, hp, speed, protection = '') {
  return '<strong class="humain">' + name + '</strong> : <strong class="vitalité' + protection + '">' + hp +
    '</strong><br><span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse' + protection + '">' +
    speed + '</strong><br><span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">110</strong>';
}

function check({hp = '135', speed = '23', between = '', protection = '', manual = '918', inspect}, total, out = false) {
  for (const published of ['auto', manual]) {
    const source = '<div class="titre">Combat contre deux groupes</div><br>' +
      banner(published) + fighter('Alpha', hp, speed, protection) + '<br>' + between +
      fighter('Beta', '135', '34') + '<br><div class="combat-séparation">Contre</div><br>' +
      banner('auto') + fighter('Gamma', '135', '100');
    const ref = [hp, speed, protection, between, published].join(' • ');
    const root = message(document, source);
    const restore = snapshot(root, ref);
    const health = root.querySelector('.vitalité').textContent;
    assert.equal(hud.enhancePost(root), 3, ref);
    const first = root.querySelector('[data-fdc]');
    const teams = [...root.querySelectorAll('[data-fdc-team]')];
    assert.equal(teams.length, 2, ref);
    const result = hud.compare(teams[0]);
    assert.equal(first.dataset.ko === '1', out, ref);
    assert.equal(first.querySelector('.vitalité').textContent, health, ref);
    assert.equal(result.total, total, ref);
    assert.equal(result.published, published, ref);
    assert.equal(teams[0].querySelector('.vitesse').textContent,
      published === 'auto' && total !== null ? String(total) : published, ref);
    if (published === 'auto') assert.equal(teams[0].dataset.calcul, total === null ? 'indisponible' : 'auto', ref);
    if (total === null || String(total) === published) {
      assert.doesNotMatch(root.querySelector('.fdc-warning-list')?.textContent || '', /Écart à vérifier/, ref);
    }
    assert.equal(teams[1].querySelector('.vitesse').textContent, '100', ref);
    inspect?.(first, root, published);
    const drawn = root.outerHTML;
    assert.equal(hud.enhancePost(root), 3, ref);
    assert.equal(root.outerHTML, drawn, ref);
    hud.restore(root);
    restore();
  }
}

function revisions(previous, arrow) {
  for (const [current, total, out] of [
    ['KO', 34, true], ['0 (K.O.)', 34, true], ['Morte au tour 3', 34, true],
    ['135', 57], ['KO au prochain tour', 57], ['', null]
  ]) check({hp: previous + ' ' + arrow + ' ' + current}, total, out);
}

for (const tag of ['s', 'del', 'strike']) {
  for (const value of ['157', '157 PV', '157 (+25%)']) {
    test('PV corrigés • ' + tag + ' • ' + value, () => revisions('<' + tag + '>' + value + '</' + tag + '>', '→'));
  }
}
for (const arrow of ['➽', '➤', '➜', '⇒', '»', '⟶', '>', '->']) {
  test('Flèche de correction • ' + arrow, () => revisions('<s>157</s>', arrow));
}
test('Un total exact de 34 ou une correction incomplète ne déclenchent pas de fausse alerte', () => {
  for (const hp of ['<s>157</s> → KO', '<s>157 PV</s> → KO', '<s>157</s> ➜ KO']) {
    check({hp, manual:'34'}, 34, true);
  }
  for (const hp of ['<s>157</s> →', '<s>157</s>']) check({hp, manual:'34'}, null);
  check({manual:'34', inspect(first, root, published) {
    if (published === '34') assert.match(root.querySelector('.fdc-warning-list')?.textContent || '', /Écart à vérifier/);
  }}, 57);
});
test('Les annotations, flèches et balises ne suffisent pas à inventer un K.O.', () => {
  check({hp:'<s><b>1 234</b> PV (météo)</s> ➜ <i>K.O.</i>'}, 34, true);
  check({hp:'<del>200 points de vie</del> -> 0'}, 34, true);
  check({hp:'<s>157</s> ➤ KO si échec'}, 57);
  check({hp:'<s>157</s> ➤ <span hidden>KO</span>'}, null);
  check({hp:'<s><span hidden>157</span></s> → KO'}, null);
  check({hp:'<s>1<br>57</s> → KO'}, null);
  check({hp:'<s>157</s> ➤ K<br>O'}, null);
  check({hp:'157 → KO'}, 57);
  check({hp:'→ KO'}, 57);
  check({hp:'<br>→ KO<s>157</s>'}, 57);
});

for (const attr of ['aria-hidden="true"', 'aria-hidden="True"', 'aria-hidden="TRUE"', 'aria-hidden="false"',
  'hidden', 'inert', 'style="display:none"', 'style="opacity:0"', 'style="font-size:0px"',
  'style="visibility:hidden"', 'style="opacity:0.75"']) {
  test('Visibilité commune aux PV, limite et vitesse • ' + attr, () => {
    const visible = attr === 'aria-hidden="false"' || attr === 'style="opacity:0.75"';
    check({between:'<span ' + attr + '>Contre</span>'}, visible ? 23 : null);
    check({between:'<hr ' + attr + '>'}, visible ? 23 : null);
    check({speed:'<i ' + attr + '>23</i>'}, visible ? 57 : null);
    check({hp:'<span ' + attr + '>KO</span>'}, visible ? 34 : null, visible);
  });
}

for (const protection of ['', ' all', ' anti-bonus', ' anti-malus', ' anti-bonus anti-malus']) {
  test('Boucliers et calcul du camp • ' + (protection || 'aucun'), () => {
    for (const hp of ['135', '0 (+21/t)', 'KO']) {
      for (const [speed, total] of [['1 223', 1257], ['<i>23</i>', 57], ['<del>30</del>23', null],
        ['<span>23</span> (+10%)', null], ['9 007 199 254 740 990', null], ['<b><i>23</i></b>', 57]]) {
        check({hp, speed, protection}, hp === 'KO' ? 34 : total, hp === 'KO');
      }
    }
  });
}
