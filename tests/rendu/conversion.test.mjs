import { test } from 'node:test';
import assert from 'node:assert/strict';
import { message, preview } from '../helpers.mjs';
import { emptyRegistry, snapshot } from '../archive.mjs';

const label = text => '<span class="bestiaire-champ">' + text + '</span> : ';
const actor = name => '<strong class="humain">' + name + '</strong> : <strong class="vitalité">130</strong><br>' +
  label('Vitesse') + '<strong class="vitesse">95</strong><br>' + label('Dégâts') + '<strong class="dégâts">32</strong>';
const opening = '<div class="titre">Duel</div><br>' + actor('Sable') + '<br>' + label('Capacités spéciales') +
  '<ul><li class="capacité_spéciale"><em>Repli</em> : +5</li><hr><em>Sanctuaire</em></ul>';
const divider = '<br><div class="combat-séparation">Contre</div><br>';
const duel = opening + divider + actor('Vent');

test('Conversion • fermer une liste sans attribuer le texte suivant au premier combattant', () => {
  const {document, hud} = preview(emptyRegistry);
  const post = message(document, duel), original = snapshot(post);
  const list = post.querySelector('ul'), rule = list.querySelector('hr'), note = rule.nextSibling;
  const result = hud.diagnose(post);
  assert.equal(result.reader, 'Combat standard');
  assert.equal(result.count, 2);
  assert.equal(result.partial, false);
  assert.equal(rule.nextSibling, note);
  assert.equal(note.closest('[data-fdc],ul'), null);
  assert.equal(post.querySelector('[data-fdc] li em').textContent, 'Repli');
  const html = post.outerHTML;
  assert.equal(hud.enhancePost(post), 2);
  assert.equal(post.outerHTML, html);
  hud.restore(post);
  original();
});

test('Conversion • annuler la préparation et le rendu ensemble si le deuxième camp est incomplet', () => {
  const {document, hud} = preview(emptyRegistry);
  const post = message(document, opening + divider + actor('Vent').replace('class="vitesse"', 'class="x"'));
  const original = snapshot(post);
  const result = hud.diagnose(post);
  assert.equal(result.count, 0);
  assert.equal(result.declined, true);
  assert.equal(result.reason, 'incomplete');
  original();
  // Réessayer sur le même élément, sans réinitialiser le moteur.
  post.querySelector('strong.x').className = 'vitesse';
  const fixed = snapshot(post);
  assert.equal(hud.enhancePost(post), 2);
  assert.equal(hud.refused(post), false);
  hud.restore(post);
  fixed();
});

test('Conversion • signaler un attribut mal fermé avant de déplacer le séparateur', () => {
  const {document, hud} = preview(emptyRegistry);
  const post = message(document, duel.replace('class="capacité_spéciale"', 'class="capacité_spéciale&lt;em"'));
  const original = snapshot(post);
  const result = hud.diagnose(post);
  assert.equal(result.reason, 'markup');
  assert.equal(result.count, 0);
  original();
});
