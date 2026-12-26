import assert from 'node:assert/strict';
import { message, preview } from './helpers.mjs';

export const emptyRegistry = {version: 1, portraits: []};

// Comparer aussi l'identité des nœuds. Restaurer une copie visuellement
// identique pourrait faire perdre les événements attachés par Forumactif.
export function snapshot(post, ref = '') {
  const html = post.outerHTML;
  const nodes = [post, ...post.querySelectorAll('*')].map(n => [n, [...n.childNodes]]);
  return () => {
    assert.equal(post.outerHTML, html, 'HTML mal restauré sur ' + ref);
    for (const [node, children] of nodes) {
      assert.equal(node.childNodes.length, children.length, ref);
      children.forEach((child, i) => assert.ok(node.childNodes[i] === child, 'Nœud remplacé ou déplacé sur ' + ref));
    }
  };
}

export function replayArchive(topic, id, html, inspect, {expected, data = emptyRegistry, fiche = false} = {}) {
  const ref = 't' + topic + ' #' + id;
  const {hud, document} = preview(data, '/t' + topic + 'p25-essai');
  const post = typeof html === 'function' ? html(document, id) : message(document, html, id);
  const checkRestored = snapshot(post, ref);
  const count = hud.enhancePost(post, {fiche});
  if (expected !== undefined) assert.equal(count, expected, ref);
  const rendered = post.outerHTML;
  const cards = [...post.querySelectorAll('[data-fdc]')];
  assert.equal(cards.length, count, ref);
  assert.equal(post.querySelectorAll('[data-fdc-legend]').length, count ? 1 : 0, ref);
  if (!count) checkRestored();
  inspect?.(post, cards, ref);
  assert.equal(hud.enhancePost(post, {fiche}), count, ref);
  assert.equal(post.outerHTML, rendered, 'Deuxième lecture différente sur ' + ref);
  hud.restore(post);
  checkRestored();
}
