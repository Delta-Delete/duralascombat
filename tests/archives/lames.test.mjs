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
const icon = suit => '<img class="emojione" alt="' + suit + '" src="https://forum.invalid/lame.png">';
const spoiler = '<dl class="codebox spoiler"><dt class="spoiler_title">Effet :</dt>' +
  '<dd><div class="spoiler_content" hidden>Autre effet [Volée]</div></dd></dl>';
const draw = '* <em><span><strike>Bonus de la Lame : +10%</strike></span></em> <strong>{Appliquée}</strong><br>' +
  '× <em>Tarolex doré :</em><br>-' + icon('♥') + ' : Les alliés gagnent vingt points.<br>' +
  '× <em>Tarot Toro :</em><br>' + icon('♣') + ' : Une dame arrive.<br>[Disparait si l’arlequin est K.O]<br>' +
  '× <em>Deck d’invocation :</em>' + spoiler;
const crossed = '* <em>Légions - Tarot Toro</em> :<br>' + icon('♦') +
  ' : <span><strike>Une dame arrive.</strike></span> <font color="green">[Fait]</font><br>' +
  '* <em>Deckecleon</em> :' + spoiler.replace('Effet', 'Spoiler');
const blade = '* <em>Lame Trèfle</em> : <span><strike>+10% de vitesse</strike></span> <strong>[Appliqué]</strong><br>' +
  '* <em>Tarolex doré</em> : Si la lame est ' + icon('♣') + ', les alliés gagnent dix points.<br>' +
  '* <em>Tarot Toro</em> : ' + icon('♣') + ' : <span><strike>Un valet arrive.</strike></span><br>' +
  '* <em>Deck d’invocation</em> : ' + [1,2,3,4].map(i => 'Tour ' + i + ' : invoque un allié.').join('<br>') +
  '<br>10 Sous-fifres maximum en même temps.';
const turns = '* <em>Légions - Deck d’invocation</em> : L’effet varie selon le tour.<br>' +
  [1,2,3,4].map(i => 'Tour ' + i + ' : invoque un allié.<br>').join('') +
  '10 Sous-fifres maximum en même temps. Fin.<br>* <em>Légions - Tarot Toro</em> : ' +
  icon('♠') + ' - L’arlequin invoque une ombre.<br>* <em>Deckecleon</em> : L’effet dépend du tour.<br>' +
  [1,2,3,4].map(i => 'T' + i + ' : Aube soigne.').join('<br>');
const status = li => li.dataset.fdcLegacyState || li.dataset.fdcState || (li.hasAttribute('data-fdc-legacy-note') ? 'note' : '');

for (const [title, content, expected] of [
  ['tirage sur deux lignes', draw, ['used', 'unknown', 'unknown', 'unknown']],
  ['effet barré et confirmé', crossed, ['used', 'unknown']],
  ['lame appliquée avant un tirage', blade, ['used', 'unknown', 'unknown', 'unknown']],
  ['séries de quatre tours', turns, ['normal', 'note', 'unknown', 'unknown', 'note']]
]) {
  for (const [mode, topic, postId] of [['image', 995, 234], ['texte', 995, 235], ['texte fusionné', 996, 234]]) {
    test('Lames • ' + title + ' • ' + mode, () => {
      let kept;
      replayArchive(topic, postId, (doc, id) => {
        const post = message(doc, start + content + end, id);
        // Le forum remplace chaque image par son alt, parfois avant une fusion des textes.
        if (mode !== 'image') for (const img of [...post.querySelectorAll('img')]) img.replaceWith(img.alt);
        if (mode === 'texte fusionné') post.normalize();
        kept = [...post.querySelectorAll('img, dl, strike')];
        return post;
      }, (post, [first, second]) => {
        assert.ok(!post.querySelector('[data-partial]'));
        assert.deepEqual([...first.querySelectorAll('li')].map(status), expected);
        assert.ok(!second.querySelector('li'));
        assert.ok(kept.every(n => first.contains(n)));
        if (mode !== 'image') assert.deepEqual(first.textContent.match(/[♠♥♦♣]/gu), content.match(/[♠♥♦♣]/gu));
      }, {expected: 2});
    });
  }
}
test('Lames • sans symbole, le deck garde ses étoiles d’origine', () => {
  const content = blade.replace('<strong>[Appliqué]</strong>', '[Fait]')
    .replace('Si la lame est ' + icon('♣'), 'Si le tirage réussit').replace(icon('♣') + ' : ', '');
  replayArchive(995, 234, start + content + end, (_, [first]) => {
    const items = [...first.querySelectorAll('li')];
    assert.equal(items.length, 4);
    assert.ok(items.every(li => li.textContent.startsWith('* ')));
  }, {expected: 2});
});
test('Lames • la puce du deck englobe aussi une invocation et le camp adverse', () => {
  const orphan = '<li><em>Deck d’invocation :</em>' + spoiler + '<br>' +
    actor('Renfort') + '<br>* <em>Force : cinq points.</em>' + end + '<br>' +
    '<span class="bestiaire-champ">Capacités spéciales</span> :<br></li>';
  const content = '* <em><span><strike>Bonus de la Lame : +10%</strike></span></em> [Appliqué]<br>' +
    '<li><em>Tarot Toro :</em><br>♣ : Un allié arrive.</li><br>' + orphan +
    '<li><em>Garde :</em> Protège la cible.</li>';
  replayArchive(995, 234, start + content, (post, [first, ally, enemy]) => {
    assert.equal(first.dataset.partial, '1');
    assert.ok(!first.querySelector('li, dl'));
    assert.equal(ally.dataset.personnage, 'renfort');
    assert.equal(enemy.dataset.personnage, 'nuit');
    assert.ok(!post.querySelector('[data-fdc] dl'));
    assert.match(post.textContent, /Force : cinq points\./);
    assert.match(post.textContent, /Protège la cible\./);
  }, {expected: 3});
});
for (const [title, invalid] of [
  ['symbole inconnu', '♡'],
  ['tirage doublé', '♥♥'],
  ['balise masquée', '<span hidden>♥</span>'],
  ['image masquée', icon('♥').replace('img', 'img hidden')],
  ['image avec un rôle', icon('♥').replace('img', 'img role="button"')],
  ['image sans source', '<img class="emojione" alt="♥">']
]) {
  test('Lames • lecture partielle • ' + title, () => {
    replayArchive(995, 234, start + draw.replace(icon('♥'), invalid) + end, (post, [first]) => {
      assert.equal(first.dataset.partial, '1');
      assert.ok(!first.querySelector('li, dl'));
      assert.ok(post.querySelector('dl.spoiler'));
      assert.match(post.textContent, /Les alliés gagnent vingt points\./);
    }, {expected: 2});
  });
}
