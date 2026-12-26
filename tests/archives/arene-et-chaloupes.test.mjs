import { test } from 'node:test';
import assert from 'node:assert/strict';
import { replayArchive as replay } from '../archive.mjs';

const title = '<div class="titre">Combat</div>';
const sep = '<div class="combat-séparation">Contre</div>';
const skill = '<li class="capacité_spéciale"><em>Charge</em> : +2</li>';
const list = '<ul>' + skill + skill + '</ul>';
const cap = '<span class="bestiaire-champ">Capacités spéciales</span> : ';
const actor = name => '<strong class="humain">' + name + '</strong> : <strong class="vitalité">150</strong><br>' +
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">50</strong><br>' +
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">10</strong><br>' + cap + list;
const vessel = (name, dodge) => '<strong class="humain">' + name + ' {capitaine}</strong> : <br>Type : Chaloupe<br>' +
  '<strong class="vitalité">Vitalité : 23</strong> – <strong class="vitesse">Vitesse : 32</strong> – ' +
  '<strong class="dégâts">Dégâts : 35</strong> – <strong class="aura">Esquive : ' + dodge + '</strong>';
const ships = title + '<em>' + vessel('Amont', 10) + sep + vessel('Aval', 20) + '</em>';
const arena = '<li class="capacité_spéciale"><em>Dernier effet</em> : texte à garder' +
  title + actor('Aube') + '<em>' + sep + actor('Roi') + '</em></li>';

test('t7377 #167696 • deux chaloupes, l’Esquive reste distincte de l’Aura', () => {
  replay(7377, 167696, ships, (post, cards) => {
    assert.equal(cards.length, 2);
    assert.ok(!post.querySelector('.aura'));
    cards.forEach((card, i) => {
      assert.match(card.textContent, /Chaloupe/);
      assert.match(card.textContent, i ? /Esquive\s*·\s*20/ : /Esquive\s*·\s*10/);
      assert.equal(card.querySelector('.vitesse').textContent, '32');
    });
  });
});

test('t7260 #166660 • arène coincée dans une capacité, le texte précédent reste hors des deux fiches', () => {
  replay(7260, 166660, arena, (post, cards) => {
    assert.equal(cards.length, 2);
    assert.deepEqual(cards.map(c => c.querySelectorAll('[data-fdc-state]').length), [2,2]);
    assert.equal(post.querySelector('li').textContent, 'Dernier effet : texte à garder');
    assert.ok(!cards.some(c => c.closest('li')));
  });
});

for (const [topic, id, html, incomplete] of [
  [7377, 167696, ships, ships.replace('Esquive : 10', 'Aura : 10')],
  [7260, 166660, arena, arena.replace(list, '<ul>' + skill + '</ul>')]
]) {
  test('t' + topic + ' • protéger les tours voisins, les citations et les structures incomplètes', () => {
    const none = (_post, cards) => assert.equal(cards.length, 0);
    replay(topic, id+1, html, none);
    replay(topic+1, id, html, none);
    replay(topic, id, incomplete, none);
    replay(topic, id, '<blockquote>' + html + '</blockquote>', none);
    replay(topic, id, '<div data-fdc-ignore>' + html + '</div>', none);
  });
}
