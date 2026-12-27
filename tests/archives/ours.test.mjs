import { test } from 'node:test';
import assert from 'node:assert/strict';
import { datedArchive, replayArchive } from '../archive.mjs';

const center = html => '<div align="center">' + html + '</div>';
const strong = (kind, text) => '<strong class="' + kind + '">' + text + '</strong>';
const label = text => '<span class="bestiaire-champ">' + text + '</span> : ';
const row = (title, state = '') => '<li class="capacité_spéciale' + state + '"><em>' + title + '</em> : Effet.</li>';
const list = (...powers) => label('Capacités spéciales') + '<ul>' + powers.join('<br>') + '</ul>';
const player = list(row('Corrompu', ' imblocable'), row('Malédiction', ' utilisée'), row('Riposte', ' active'),
  row('Butin', ' inactive'), row('Pendentif', ' utilisée'));
const comparison = 'beaucoup plus rapide que la gnome';
const win = 'Doemino gagne le combat et capture un Ours.';
const turns = [
  [154146, '4465 + 446 = 4911 (+ 5% = 245 / tour)', '5 (- 1 / tour)', '(4911 x 0,79) = 3879', '3 vies'],
  [154149, '2511 + 3879 + 245 = 6635 (+245 / tour)', '4 (- 1 / tour)', '3879', '2 vies'],
  [154152, '5435 + 3879 + 245 = 9559 (+245 / tour)', '3 (- 1 / tour)', '3879', '1 vies'],
  [154155, '11283 (+245 / tour)', '2 (- 1 / tour)', '3879', '0 vies KAPUT'],
];
function turn(i) {
  const [, hp, speed, damage, lives] = turns[i];
  return (i ? '<br>' : '') + center('[Capture] Doemino - Baloo, tour ' + (i + 1) + '<br><br>Initiative.') + '<br>' +
    center(strong('nain', 'Doemino') + '<br>' + strong('vitalité', hp) + '<br>' +
      label('Vitesse') + strong('vitesse', speed) + '<br>' + label('Dégâts') + strong('dégâts', damage)) +
    player + '<br><br>' + center('vs') + '<br>' +
    center(strong('hybride', 'Baloo') + '<br>' + strong('vitalité', lives) + '<br>' +
      strong('vitesse', (i ? 'toujours ' : '') + comparison) + '<br>' + label('Dégâts') + strong('dégâts', '600')) +
    list(row("Frappe de l'ours", i === 1 || i === 3 ? ' utilisée' : ''), row('Monture'), row('Rapidité')) +
    '<br><br>' + (i === 3 ? win : 'Résumé du tour.');
}
for (const [i, [id, hp, speed, damage, lives]] of turns.entries()) {
  test('Ours • jauge de capture, vitesse descriptive et opérations publiées #' + id, () => {
    let summary, abilities;
    replayArchive(6588, id, (doc, id) => {
      const post = datedArchive(turn(i), 'Jeu 25 Sep 2025 - 23:25')(doc, id);
      summary = post.firstElementChild.lastChild;
      abilities = [...post.querySelectorAll('li')];
      return post;
    }, (post, cards) => {
      const [hunter, bear] = cards;
      assert.deepEqual(cards.map(c => c.dataset.personnage), ['doemino', 'baloo']);
      assert.deepEqual(cards.map(c => !!c.dataset.ko), [false, i === 3]);
      assert.deepEqual([...hunter.querySelectorAll('.vitalité,.vitesse,.dégâts')].map(e => e.textContent),
        [hp, speed, damage]);
      const gauge = bear.querySelector('[data-fdc-gauge="capture"]');
      assert.equal(gauge.textContent, lives);
      assert.equal(gauge.getAttribute('aria-label'), 'Compteur de capture : ' + lives);
      assert.equal(bear.querySelector('.vitalité'), null);
      assert.equal(bear.querySelector('.vitesse').textContent, (i ? 'toujours ' : '') + comparison);
      assert.equal(bear.querySelector('.dégâts').textContent, '600');
      assert.deepEqual(cards.map(c => c.querySelectorAll('li').length), [5, 3]);
      assert.deepEqual([...post.querySelectorAll('[data-fdc] li')].map(n => n.dataset.fdcState),
        ['shield', 'used', 'normal', 'inactive', 'used', i % 2 ? 'used' : 'normal', 'normal', 'normal']);
      [...post.querySelectorAll('[data-fdc] li')].forEach((li, j) => assert.equal(li, abilities[j]));
      assert.equal(post.querySelector('[data-partial],[data-retired],[data-fdc-team],.fdc-warning-title'), null);
      assert.equal(summary.parentNode, post.firstElementChild);
      assert.equal(summary.data, i === 3 ? win : 'Résumé du tour.');
    }, { expected: 2 });
  });
}

const native = html => replayArchive(6588, 154155, html, null, { expected: 0 });
test('Ours • un nombre dans une capacité, une comparaison ou deux cadres seuls ne suffisent pas', () => {
  const html = turn(0);
  for (const invalid of [
    html.replace('[Capture]', 'Description'),
    html.replace('Doemino -', 'Autre -'),
    html.replace(center('vs'), center('Fin')),
    html.replace(center('vs'), 'vs'),
    html.replace('<div align="center"><strong class="hybride">', '<div><strong class="hybride">'),
    html.replace(strong('vitesse', comparison), comparison),
    html.replace(strong('vitesse', comparison), '<strong>' + comparison + '</strong>'),
    html.replace(strong('vitalité', '3 vies'), '').replace('Monture', 'Monture ' + strong('vitalité', '3 vies')),
    html.replace('Monture', 'Vitesse'),
    html.replace('Frappe', 'Autre frappe'),
    html.replace('>600<', '>incertain<'),
    html.replace('Capacités spéciales', 'Commentaire'),
    html.replace('class="hybride"', 'class="hybride" hidden'),
    html.replace('>3 vies<', '><span hidden>3 vies</span><'),
    '<blockquote>' + html + '</blockquote>', '[quote]' + html + '[/quote]',
    '<div class="spoiler_content">' + html + '</div>',
  ]) native(invalid);
});

test('Ours • un zéro isolé, une condition ou une capture masquée ne prouvent aucun K.O.', () => {
  const final = turn(3);
  for (const invalid of [
    final.replace('0 vies KAPUT', '0 vies'),
    final.replace('0 vies KAPUT', '1 vie KAPUT'),
    final.replace('0 vies KAPUT', '0 vies KAPUT si échec'),
    final.replace('tour 4', 'tour 2'),
    final.replace(win, 'Capture possible.'),
    final.replace(win, '<span hidden>' + win + '</span>'),
    final.replace(win, 'Autre juge gagne le combat et capture un Ours.'),
  ]) native(invalid);
});

test('Ours • la date du message délimite la reprise de cette structure', () => {
  native(datedArchive(turn(3), 'Dim 31 Déc 2023 - 23:59'));
  replayArchive(77, 9, datedArchive(turn(3), 'Lun 1 Jan 2024 - 00:01'), null, { expected: 2 });
});
