import test from 'node:test';
import assert from 'node:assert/strict';
import { datedArchive, replayArchive } from '../archive.mjs';

const value = (type, text) => '<strong class="' + type + '">' + text + '</strong>';
const team = speed => '<em>Vitesse de l’équipe</em> : ' + value('vitesse', speed) + '<br><br>';
const actor = (name, type = 'thérianthrope') => value(type, name) + ' : ' + value('vitalité', 500) +
  '<br><span class="bestiaire-champ">Vitesse</span> : ' + value('vitesse', 120) +
  '<br><span class="bestiaire-champ">Dégâts</span> : ' + value('dégâts', 60) + '<br><br>';
const pack = ['Alpha', 'Bêta', 'Meneur', ...Array.from({ length: 6 }, (_, i) => 'Loup ' + (i + 1))];
const bullet = '<li class="capacité spéciale"><em>';
const group = pack.map((name, i) => {
  const effects = Array.from({ length: i < 2 ? 4 : 1 }, (_, j) =>
    bullet + 'Pouvoir ' + j + '</em> : Texte.' + (i < 2 && j < 2 || i === 2 ?
      ' [Imblocable]' : '') + '<br></li>').join('');
  return actor(name) + '</li>' + effects + bullet + 'Butin</em> : objet ' + i;
}).join('<br><br>') + '</li>';
const turn = '<div class="titre">Équipe contre Alpha T1</div><br><br>' + team(301) +
  actor('Nord') + '<span class="bestiaire-champ">Capacités spéciales</span><br>' +
  '<li class="capacité_spéciale"><em>Dague</em> : Pointe.<br><br>' + actor('Tapis Volant', 'invocation') +
  '<div class="bestiaire-séparation">Contre</div><br><br>' + team(978) + group;

test('Meute · les butins restent indépendants et les neuf fiches gardent leurs propres effets', () => {
  replayArchive(77, 9, datedArchive(turn, 'Lun 1 Jan 2024 - 00:01'), (post, cards) => {
    const foes = cards.filter(c => pack.some(n => n.toLowerCase() === c.dataset.personnage));
    assert.deepEqual(foes.map(c => c.querySelectorAll(':scope > ul > li').length), [4,4,1,1,1,1,1,1,1]);
    const lines = foes.flatMap(c => [...c.querySelectorAll(':scope > ul > li')]);
    assert.equal(lines.filter(e => e.dataset.fdcState === 'shield').length, 5);
    assert.equal(lines.filter(e => e.dataset.fdcLegacyState === 'unknown' && !e.dataset.fdcState).length, 10);
    assert.ok(cards.every(c => !c.textContent.includes('Butin') && !c.dataset.ko));
    const loot = [...post.querySelectorAll('li.capacité.spéciale')];
    assert.deepEqual(loot.map(e => e.textContent), pack.map((_, i) => 'Butin : objet ' + i));
    assert.ok(loot.every(li => !li.closest('[data-fdc]') && !li.dataset.fdcState));
    assert.deepEqual([...post.querySelectorAll('[data-fdc-team]')].map(e => e.textContent.trim()), ['Vitesse de l’équipe : 301', 'Vitesse de l’équipe : 978']);
  });
});

test('Meute · une chaîne ambiguë ne permet même pas la reprise des premières puces', () => {
  for (const html of [
    datedArchive(turn, 'Dim 31 Déc 2023 - 23:59'),
    turn.replace('contre Alpha', 'contre un groupe'),
    turn.replace('Loup 6', 'Loup 5'),
    turn.replace('Loup 5', '<span hidden>Loup 5</span>'),
    turn.replace('Butin</em>', 'Réserve</em>'),
    turn.replace('Texte.', 'Texte. Butin : os.'),
    turn.replace(actor('Loup 6'), actor('Loup 6').replace('>60<', '>??<')),
    turn.replace('objet 8', 'objet 8<br><em>Récit</em>'),
    turn.replace('objet 8', 'objet 8<span hidden>Texte</span>'),
    turn.replace('objet 7', 'objet 7<blockquote>Texte</blockquote>'),
    '<blockquote>' + turn + '</blockquote>',
    '<div class="spoiler_content">' + turn + '</div>',
    '[quote]' + turn + '[/quote]',
  ]) replayArchive(77, 9, html, post => {
    assert.equal(post.querySelectorAll('li.capacité.spéciale').length, 24);
    assert.ok(![...post.querySelectorAll('[data-fdc]')].some(c => c.textContent.includes('Pouvoir')));
  });
});
