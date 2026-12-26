import { test } from 'node:test';
import assert from 'node:assert/strict';
import { replayArchive, snapshot } from '../archive.mjs';
import { message } from '../helpers.mjs';

// Extraits synthétiques des deux structures du forum. Les intitulés ne sont
// pas des preuves autonomes et les spoilers restent des blocs Forumactif.
const title = '<div class="titre">Les plus forts CONTRE des dinos</div><br>';
const divider = '<div class="combat-séparation">Contre</div>';
const cap = '<br><span class="bestiaire-champ">Capacités spéciales</span> : ';
const actor = (name, race, hp) =>
  '<strong class="' + race + '">' + name + '</strong> : <strong class="vitalité">' + hp + '</strong><br>' +
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">95</strong><br>' +
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">37</strong>';
const holy = actor('Holy', 'thérianthrope', 2389);
const lune = actor('Lune (compagnon)', 'abyssal', 1629);
const renard = actor('Renard (invocation)', 'bestiaire-nom', 112);
const opposite = actor('Amphicoelias', 'bestiaire-nom', 10000);
const music = '<em>Utilise les partitions magiques.</em><br>';
const spoiler = note => '<dl class="codebox spoiler"><dt class="spoiler_title"><b>Liste des partitions magiques:</b></dt>' +
  '<dd><div class="spoiler_content hidden" hidden="until-found"><li class="capacité_spéciale"><em>Refrain</em> ' +
  note + '</li></div></dd></dl>';
const effect = html => '<li class="capacité_spéciale">' + html + '</li>';
const swallowed = (note, following) => effect(music + spoiler(note) + '<br>' + following + cap);
const summon = '<li class="capacité_spéciale utilisée"><em>Abyssal</em> : Appel</li>';
const rage = effect('<em>Rage</em> : Morsure');
const names = cards => cards.map(c => c.querySelector('.fdc-head > strong').textContent);
const skills = card => [...card.querySelectorAll(':scope > ul > li')].map(li => li.firstElementChild.textContent);
const body = title + holy + cap + swallowed('première', lune) + summon + swallowed('seconde', renard) + rage;
const swarm = ['Mi 1', 'Mini-Mi A'].map(n => '<br>' + actor(n, 'bestiaire-nom', 100) + cap).join('');

test('t4103 #114871 • deux puces successives, deux spoilers intacts et deux invocations sans effet', () => {
  for (const [topic, post] of [[4103, 114871], [98765, 123456]]) {
    let boxes, checks;
    replayArchive(topic, post, (document, id) => {
      const root = message(document, body + swarm + '<br>' + divider + '<br>' + opposite, id);
      boxes = [...root.querySelectorAll('dl.spoiler')];
      checks = boxes.map(box => snapshot(box));
      return root;
    }, (root, cards) => {
      assert.deepEqual(names(cards), ['Holy', 'Lune (compagnon)', 'Renard (invocation)', 'Mi 1', 'Mini-Mi A', 'Amphicoelias']);
      assert.deepEqual(skills(cards[0]), ['Utilise les partitions magiques.']);
      assert.deepEqual(skills(cards[1]), ['Abyssal', 'Utilise les partitions magiques.']);
      assert.deepEqual(skills(cards[2]), ['Rage']);
      assert.ok(cards[1].querySelector('li.utilisée[data-fdc-state="used"]'));
      assert.ok(cards.slice(3, 5).every(c => c.dataset.empty === '1'));
      assert.ok(!root.querySelector('[data-fdc-anomalies], li [data-fdc], .spoiler [data-fdc-state]'));
      boxes.forEach((box, i) => {
        assert.ok(box.closest('[data-fdc]') === cards[i]);
        checks[i]();
      });
    }, { expected: 6 });
  }
});

test('t4554 #120496 • Rapidité revient à Azriel et la formule du juge reste inchangée', () => {
  const adjusted = '2059 - 10% (206) = 1853';
  const azriel = actor('Azriel', 'vampire', adjusted);
  const html = title + holy + cap + effect(music) + effect('<i>Rapidité</i> : Holy') +
    '<br> ' + spoiler('première') + '<br> ' + lune + cap + summon +
    swallowed('seconde', azriel).replace(cap + '</li>', cap + '<br></li>') +
    effect('<i>Rapidité</i> : Azriel') + '<br>* <em>Bluff</em> : Parole<br>' + divider + '<br>' + opposite;
  replayArchive(4554, 120496, html, (root, cards) => {
    assert.deepEqual(names(cards), ['Holy', 'Lune (compagnon)', 'Azriel', 'Amphicoelias']);
    assert.equal(cards[2].querySelector('.fdc-stats .vitalité').textContent, adjusted);
    assert.deepEqual(skills(cards[1]), ['Abyssal', 'Utilise les partitions magiques.']);
    assert.match(cards[1].querySelector('.spoiler_content').textContent, /seconde/);
    assert.match(cards[2].querySelector('li').textContent, /Rapidité : Azriel/);
    assert.match(cards[0].textContent, /Rapidité : Holy/);
    assert.equal(root.textContent.split('Bluff').length, 2);
    assert.ok(!root.querySelector('li [data-fdc]'));
    assert.ok(![...root.querySelectorAll('.fdc-warning-title')].some(n => /partielle|non convertie/i.test(n.textContent)));
  }, { expected: 4 });
});

for (const [kind, { sep = divider, tail = lune, following = summon }] of [
  ['absence de séparation', { sep: '' }],
  ['séparation masquée', { sep: divider.replace('<div ', '<div aria-hidden="TRUE" ') }],
  ['en-tête sous citation', { tail: lune.replace('class="abyssal"', 'class="abyssal quotecontent"') }],
  ['triplet masqué', { tail: lune.replace('class="vitesse"', 'class="vitesse" hidden') }],
  ['triplet incomplet', { tail: lune.replace('class="dégâts"', 'class="inconnue"') }],
  ['exemple dans le spoiler', { tail: '<span class="spoiler_content">' + lune + '</span>' }],
  ['texte entre le spoiler et la fiche', { tail: 'Exemple<br>' + lune }],
  ['annotation après les stats', { tail: lune + '<br>suite de la partition' }],
  ['puce suivante cachée', { following: summon.replace('<li ', '<li inert ') }],
]) {
  test('Partitions • aucune extraction ambiguë • ' + kind, () => {
    const html = title + holy + cap + swallowed('première', tail) + following + '<br>' + sep + '<br>' + opposite;
    replayArchive(4103, 114871, html, (root, cards) => {
      assert.ok(!names(cards).includes('Lune (compagnon)'));
      assert.ok(root.textContent.includes('première'));
      assert.ok(root.textContent.includes('Lune (compagnon)'));
    });
  });
}
