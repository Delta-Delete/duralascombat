import { test } from 'node:test';
import assert from 'node:assert/strict';
import { replayArchive } from '../archive.mjs';
import { message, preview } from '../helpers.mjs';

const title = '<div class="titre">Combat</div><br>';
const actor = name => name+' : <font color="green">80</font><br>Vitesse : <font color="orange">15</font><br>Dégâts : <font color="red">20</font>';
const duel = title+actor('Aube')+'<br><div class="combat-séparation">Contre</div>'+actor('Nuit');
const ignored = ['ny-carte-tcg','ny-carte-front','ny-carte-back','blur','CV56','dr56','bestiaire-fiche','FdCBase','FdCVahresh']
  .map(c => 'class="'+c+'"').concat('data-fdc-ignore');

test('Anciennes valeurs colorées en dehors des zones réservées', () => {
  replayArchive(995, 431, duel, undefined, {expected:2});
});
for (const attr of ignored) {
  test('Une zone réservée empêche la reprise en dernier recours • '+attr, () => {
    const zone = '<div '+attr+'>Autre présentation</div>';
    replayArchive(995, 431, duel+zone, undefined, {expected:0});
    replayArchive(995, 431, '<div '+attr+'>'+duel+'</div>', undefined, {expected:0});
  });
}
test('Réévaluer les zones après une modification du message', () => {
  const {document, hud} = preview();
  const root = message(document, duel);
  const el = document.createElement('span');
  el.className = 'FdCBase';
  root.append(el);
  const before = root.outerHTML;
  assert.equal(hud.enhancePost(root), 0);
  el.remove();
  assert.equal(hud.enhancePost(root), 2);
  hud.restore(root);
  root.append(el);
  assert.equal(hud.enhancePost(root), 0);
  assert.equal(root.outerHTML, before);
});
