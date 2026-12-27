import { test } from 'node:test';
import assert from 'node:assert/strict';
import { read, preview } from '../helpers.mjs';
import { emptyRegistry, snapshot } from '../archive.mjs';

const { document, hud } = preview(emptyRegistry);
const host = {};
new Function('window', 'document', read('simulateur/lecture.js'))(host, document);
const paste = source => host.LectureCombat.lire(document, source, {hud, images:true});
const title = '<div class="titre">Duel</div><br>';
const actor = '<strong class="humain">Sable</strong> : <strong class="vitalité">130</strong><br>' +
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">95</strong><br>' +
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">32</strong>';
const divider = '<br><div class="combat-séparation">Contre</div><br>';
const duel = title + actor + divider + actor.replace('Sable','Vent');

function check(source) {
  const {post} = paste(source);
  const original = snapshot(post);
  const result = hud.diagnose(post);
  assert.equal(post.querySelectorAll('[data-fdc]').length, result.count);
  if (!result.count) original();
  hud.restore(post);
  original();
  return result;
}

test('Diagnostic • distinguer le lecteur retenu du simple aperçu et éviter les traces périmées', () => {
  const regular = check(duel);
  assert.equal(regular.reader,'Combat standard');
  assert.equal(regular.count,2);
  assert.deepEqual(regular.remaining,[]);
  assert.equal(regular.labelsLeft,0);
  const isolated = check(actor);
  assert.equal(isolated.isolated,true);
  assert.equal(isolated.reader,'');
  assert.equal(isolated.count,1);
  const none = check('Le vent se lève.');
  assert.equal(none.count,0);
  assert.equal(none.reader,'');
  assert.equal(none.reason,'');
  assert.equal(none.declined,false);
});

test('Diagnostic • lecture effective du tournoi et mention fortuite du dé', () => {
  const row = '<div align="center"><img src="https://i.servimg.com/img.jpg"></div><br>' + actor +
    '<br><span class="bestiaire-champ">Dé utilisé</span> : Nain';
  const tournament = '<div><div class="titre">[FINALE] Sable - Vent</div><br>Sable débute le tour/combat.<br>' +
    row + divider.replace('Contre','VERSUS') + row.replace('Sable','Vent') + '</div>';
  assert.equal(check(tournament).reader,'Tournoi avec dés');
  assert.equal(check('Dé utilisé : Nain<br>' + duel).reader,'Combat standard');
});

test('Diagnostic • un refus complet distingue la statistique fautive des fiches restaurées', () => {
  const issue = check(duel.replace('class="vitesse"', 'class="x"'));
  assert.equal(issue.declined,true);
  assert.equal(issue.isolated,false);
  assert.equal(issue.count,0);
  assert.equal(issue.reason,'incomplete');
  assert.equal(issue.reader,'');
  assert.equal(issue.labelsLeft,4);
  assert.deepEqual(issue.remaining, [{position:1,reason:'speed'},{position:2,reason:''}]);
});

test('Diagnostic • distinguer les défauts de champ au niveau de la vitalité concernée', () => {
  for (const [source,reason] of [
    [actor.slice(actor.indexOf('<strong class="vitalité"')),'name'],
    [actor.replace('130',''),'health'],
    [actor.replace('>Vitesse<','>Dégâts<'),'mismatch'],
    [actor.replace('class="dégâts"','class="x"'),'action'],
    ['<div class="vitalité">130</div>','tag']
  ]) {
    const issue = check(title + source);
    assert.deepEqual(issue.remaining,[{position:1,reason}],reason);
  }
});

test('Diagnostic • une reprise réussie ne garde pas le refus du premier passage', () => {
  const result = check(duel.replace('combat-séparation','bestiaire-séparation').replace('Contre','Autre'));
  assert.equal(result.count,2);
  assert.equal(result.declined,false);
  assert.equal(result.reason,'');
  assert.equal(result.partial,true);
  assert.equal(result.reader,'Fiches indépendantes d’archive');
});

test('Diagnostic • une zone protégée compte une seule fois sans divulguer son contenu', () => {
  const {post,zones} = paste('[quote][spoiler]Secret[/spoiler][/quote][spoiler]Secret[/spoiler]' +
    '<code>Secret</code><div class="signature">Secret</div><div hidden>'+actor+'</div>');
  assert.deepEqual(zones,[['citation',1],['spoiler',1],['bloc de code',1],['signature',1],['élément masqué',1]]);
  const result = hud.diagnose(post);
  assert.deepEqual(result.remaining,[]);
  assert.equal(result.labelsLeft,0);
  assert.doesNotMatch(post.textContent+JSON.stringify(result),/Secret|Sable/);
});
