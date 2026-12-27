import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';

test('Taille ancienne • le dé et le délai restent des notes attachées à leur seul porteur', () => {
  const ligne = contenu => '<span style="font-size: 11px; line-height: normal">' + contenu + '</span><br>';
  const acteur = nom => ligne(nom + ' : <font color="green">80</font>') +
    ligne('Vitesse : <font color="orange">30</font>') + ligne('Dégâts : <font color="red">12</font>');
  const html = '<div align="center">Combat Yuli, Styx &amp; Hevoria - Kraken</div><br>' +
    acteur('Yuli Sibly') + ligne('Bonus : Télépathie : une carte.') +
    ligne("Virtuose : autre carte.<br>- Beat'Hoven dans 5 tours.") + '<br>' +
    acteur('Faustus Fortuna (Compagnon de Styx)') + ligne('Bonus : Infernal : une carte.') +
    ligne('Tarot de Märe Seille : autre carte.') + ligne('Lance le dé vampire.') + '<br>' + acteur('Styx');
  replayArchive(1658,54119,html,(_,cartes) => {
    assert.deepEqual(cartes.map(c => c.querySelectorAll('li[data-fdc-legacy-note]').length),[1,1,0]);
    assert.deepEqual(cartes.map(c => c.querySelectorAll('li[data-fdc-legacy-state="unknown"]').length),[2,2,0]);
  },{expected:3});
  replayArchive(1658,54119,html.replace('5 tours','7 tours').replace('dé vampire','dé inconnu'),(post,cartes) => {
    assert.ok(cartes.every(c => !c.querySelector('li[data-fdc-legacy-note]')));
    assert.match(post.textContent,/7 tours/);
    assert.match(post.textContent,/dé inconnu/);
    assert.match(post.textContent,/partiel/i);
  },{expected:3});
});
