import assert from 'node:assert/strict';
import {test} from 'node:test';
import {replayArchive} from '../archive.mjs';
import {message} from '../helpers.mjs';

const actor = name => '<strong class="humain">' + name + '</strong> : <strong class="vitalité">85</strong><br>' +
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">13</strong><br>' +
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">27</strong>';
const start = '<div class="titre">Combat</div><br>' + actor('Aube') + '<br>' +
  '<span class="bestiaire-champ">Capacités spéciales</span> :<br>';
const end = '<br><br><div class="combat-séparation">Contre</div><br>' + actor('Nuit');
const ability = (title, effect) => '* <em>' + title + '</em> : ' + effect;
const spoiler = title => '<dl class="codebox spoiler"><dt class="spoiler_title">' + title +
  ' :</dt><dd><div class="spoiler_content" hidden>Choix [Volée]</div></dd></dl>';
const choice = ability('Appel de la nature', 'Deux compétences au choix :') + '<br>' + spoiler('Spoiler') +
  ability('Mirage', 'Crée une image rémanente protectrice.') + '<br>' + ability('Rapidité', 'Peut attaquer deux fois la cible.');
const guide = ability("Petit guide de l’apprenti alchimiste", '- Effets des potions doublés.') +
  '<br>- <span><strike>Augmente les stats de 2% en début de combat.</strike></span> <font color="green">[Appliqué]</font><br>' +
  ability('Livre magique', '- <font color="blue">Tour 1 : Bouclier : Absorbe dix points.</font>') +
  [2,3,4,5].map(i => '<br>- Tour ' + i + ' : Soin : Ajoute dix points.').join('');
const deck = ability("Légions - Deck d'invocation", 'L’effet varie selon le tour.') + '<br>';
const turns = '<span><s>Tour 1 : invoque un allié.</s></span><br><strong>Tour 2 : invoque deux alliés.</strong><br>' +
  'Tour 3 : invoque trois alliés.<br>Tour 4 : invoque le dernier allié.<br>10 Sous-fifres maximum en même temps. Fin.<br>';
const tarot = ability('Légions - Tarot Toro', '<img class="emojione" alt="♠" src="https://forum.invalid/a.png"> - L’arlequin invoque une ombre.') + '<br>';
const effect = ability('Deckecleon', 'L’effet dépend du tour.') + '<br>';
const cycle = 'T1 : Aube soigne.<br>T2 : Elle pare.<br>T3 : Elle esquive.<br>T4 : Elle attaque.';
const king = '<br>' + ability('Vive le Roi', '<span><s>+15% de dégâts.</s></span> <font color="green">[Appliqué]</font>') +
  '<br>' + ability('Longue vie au Roi', '+8% dégâts/tour (2).');
const turn = deck + turns + tarot + effect + cycle;
const speed = '<li class="capacité_spéciale"><i>Rapidité</i> : Une action de plus.</li><br>' +
  ability('Bluff', "L'Arlequin esquive.") + '<br>' + ability('Légions - Oracle Naturel', 'Invoque un pétale.') + '<br>' +
  deck + spoiler('effet') + effect + spoiler('effet') + '<li class="capacité_spéciale"><i>Consommable utilisé</i> : Plume.</li>';
const details = card => [...card.querySelectorAll(':scope > ul > li')].slice(1);
const status = li => li.dataset.fdcLegacyState || li.dataset.fdcState || (li.hasAttribute('data-fdc-legacy-note') ? 'note' : '');
function replay(content, inspect, suffix = end) {
  let kept;
  replayArchive(995, 234, (doc, id) => {
    const post = message(doc, start + content + suffix, id);
    kept = [...post.querySelectorAll('dl, img, a, s, strike, strong')];
    return post;
  }, (post, [first, second]) => {
    assert.ok(kept.every(n => post.contains(n)));
    assert.equal(first.dataset.personnage, 'aube');
    assert.equal(second.dataset.personnage, 'nuit');
    assert.ok(!second.querySelector('li'));
    inspect(post, first, details(first));
  }, {expected: 2});
}
for (const [title, content, expected] of [
  ['Choix repliable', choice, ['note', 'unknown', 'unknown']],
  ['Livre avec cinq tours', guide, ['note', 'unknown']],
  ['Deux séries à quatre tours', turn, ['note', 'unknown', 'unknown', 'note']],
  ['Tours et application explicite', turn + king, ['note', 'unknown', 'unknown', 'note', 'used', 'unknown']],
  ['Deux détails de cartes repliables', deck + spoiler('effet') + tarot + effect + spoiler('effet'), ['note', 'unknown', 'unknown', 'note']]
]) {
  test('Suites anciennes • ' + title, () => {
    replay(content, (post, first, items) => {
      assert.deepEqual(items.map(status), expected);
      assert.equal(first.querySelector('li').dataset.fdcState, 'normal');
      assert.ok(!post.querySelector('[data-fdc-state="stolen"],[data-partial]'));
      assert.equal(first.querySelectorAll('dl').length, (content.match(/<dl/g) || []).length);
      assert.equal(first.querySelectorAll('img.emojione').length, (content.match(/<img/g) || []).length);
    });
  });
}
test('Suites anciennes • le consommable reste indépendant devant la fiche suivante', () => {
  replay(speed, (post, first, items) => {
    assert.deepEqual(items.map(status), ['unknown','unknown','unknown','note','unknown','note']);
    assert.ok(!first.textContent.includes('Consommable utilisé'));
    assert.equal(post.querySelector('li:not([data-fdc] li)')?.textContent, 'Consommable utilisé : Plume.');
  }, '<br>' + actor('Nuit'));
});
for (const [title, content] of [
  ['détail narratif', choice.replace('Spoiler :', 'Récit :')],
  ['lien dans le détail', choice.replace('Choix', '<a href="/u12">Choix</a>')],
  ['titre masqué', choice.replace('<em>Mirage', '<em hidden>Mirage')],
  ['tour absent', turn.replace('T3 : Elle esquive.<br>', '')],
  ['tour caché', turn.replace('<strong>Tour 2', '<strong hidden>Tour 2')],
  ['autre titre initial', turn.replace("Légions - Deck d'invocation", 'Récit')],
  ['texte libre', turn + '<br>Il repart.'],
  ['malus distinct', guide + '<br><span class="bestiaire-champ">Malus</span> : Épuisement'],
  ['dernier tour remplacé', guide.replace('Tour 5', 'Tour 6')],
  ['effet non barré', (turn + king).replace('<span><s>+15% de dégâts.</s></span>', '+15% de dégâts.')]
]) {
  test('Suite laissée en place • ' + title, () => {
    replay(content, (_, first, items) => {
      assert.equal(items.length, 0);
      assert.ok(!first.querySelector('dl, img.emojione'));
    });
  });
}
