import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse } from 'acorn';
import { message, preview, read } from './helpers.mjs';

const reference = JSON.parse(read('tests/fixtures/exceptions-4.20.json'));
const ref = reference.flatMap(({ topic, posts }) => posts.map(post => topic + '/' + post));

// Inventaire indépendant de la ligne ou du nom du fichier source. Les formes
// d'appel sont propres au lecteur historique. Une syntaxe inconnue doit être revue.
function targets(source) {
  const keys = new Set();
  const add = (topic, posts) => {
    for (const id of posts) {
      assert.ok(Number.isSafeInteger(topic) && Number.isSafeInteger(id));
      keys.add(topic + '/' + id);
    }
  };

  function visit(node, parents = []) {
    if (!node?.type) return;
    if (node.type === 'CallExpression' && node.callee.name === 'exactTurn') {
      const [, topic, post] = node.arguments;
      if (topic.type === 'Literal') {
        if (post.type === 'Literal') add(topic.value, [post.value]);
        else {
          const group = parents.find(p => p.type === 'CallExpression' &&
            p.callee.property?.name === 'some' && p.callee.object.type === 'ArrayExpression');
          assert.ok(group, 'Liste manquante pour t' + topic.value);
          add(topic.value, group.callee.object.elements.map(p => p.value));
        }
      } else {
        // Les groupes des Mirages et des invocations utilisent des tuples.
        assert.equal(topic.name, 'topic');
      }
    }
    if (node.type === 'ArrayExpression') {
      const [topic, posts] = node.elements;
      if (Number.isSafeInteger(topic?.value) && posts?.type === 'ArrayExpression' &&
          posts.elements.every(p => Number.isSafeInteger(p?.value))) {
        add(topic.value, posts.elements.map(p => p.value));
      }
    }
    // Le préfiltre du Cerf royal intervient avant la création du lecteur.
    if (node.type === 'IfStatement' && node.test.type === 'LogicalExpression') {
      const fragment = source.slice(node.test.start, node.test.end);
      const topic = fragment.match(/t(\d{4,})\(\?:p/);
      const post = fragment.match(/['"]p(\d{5,})['"]/);
      if (topic && post) add(Number(topic[1]), [Number(post[1])]);
    }
    const ancestors = [node, ...parents];
    for (const child of Object.values(node)) {
      if (Array.isArray(child)) child.forEach(c => visit(c, ancestors));
      else if (child?.type) visit(child, ancestors);
    }
  }
  visit(parse(source, { ecmaVersion: 'latest' }));
  return keys;
}

test('Inventaire des exceptions historiques • 113 messages dans 43 sujets', () => {
  assert.equal(new Set(reference.map(g => g.topic)).size, 43);
  assert.equal(ref.length, 113);
  assert.equal(new Set(ref).size, ref.length);
  assert.deepEqual(targets(read('hud.js')), new Set(ref));
});

const person = name => '<strong class="humain">' + name + '</strong> : ' +
  '<strong class="vitalité">123</strong><br>' +
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">50</strong><br>' +
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">30</strong>';
const normal = '<div class="titre">Combat</div>' + person('Alpha') +
  '<div class="combat-séparation">Contre</div>' + person('Beta');

// Ces témoins garantissent qu'un identifiant seul ne force pas la conversion.
// Les messages historiques eux-mêmes ne sont pas répliqués dans le dépôt.
for (const { topic, posts, reason } of reference) {
  const { document, hud } = preview(undefined, '/t' + topic + 'p25-exemple');
  for (const id of posts) {
    test('t' + topic + ' #' + id + ' • ' + reason, () => {
      const text = message(document, 'Exemple de profil. ' + person('Alpha'), id);
      const native = text.outerHTML;
      assert.equal(hud.enhancePost(text), 0);
      assert.equal(text.outerHTML, native);
      const combat = message(document, normal, id);
      const before = combat.outerHTML;
      assert.equal(hud.enhancePost(combat), 2);
      assert.equal(combat.querySelectorAll('[data-fdc-legend]').length, 1);
      const rendered = combat.outerHTML;
      assert.equal(hud.enhancePost(combat), 2);
      assert.equal(combat.outerHTML, rendered);
      hud.restore(combat);
      assert.equal(combat.outerHTML, before);
    });
  }
}
