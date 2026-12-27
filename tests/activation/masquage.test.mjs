import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseHTML } from '../dom.mjs';
import { read } from '../helpers.mjs';
import { replayArchive, snapshot, emptyRegistry } from '../archive.mjs';

const title = '<div class="titre">Combat</div><br>';
const divider = '<div class="bestiaire-séparation"></div><br>';
const fighter = name => '<strong class="humain">' + name + '</strong> : <strong class="vitalité">390</strong><br>' +
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">90</strong><br>' +
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">330</strong><br>';
const old = name => name + ' : <font color="green">390</font><br>Vitesse : <font color="orange">90</font><br>' +
  'Dégâts : <font color="red">330</font><br>';
const modern = title + fighter('Aube') + fighter('Nuit');
const archive = title + old('Aube') + old('Nuit');
const names = cards => cards.map(c => c.dataset.personnage);
function replay(html, expected = []) {
  replayArchive(995, 123, html, (_, cards) => assert.deepEqual(names(cards), expected), { expected: expected.length });
}

// Le lecteur de l'éditeur s'exécute sans préfiltre. Vérifier également l'entrée
// du moteur utilisée par le lanceur du forum en l'absence de tout autre combat.
const load = new Function('window', 'document', 'location', 'fetch', read('moteur.js'));
async function launch(body, expected, requests) {
  const {document} = parseHTML('<html><head></head><body><div class="postbody"><div>' + body + '</div></div></body></html>');
  const script = document.createElement('script');
  document.head.append(script);
  document.currentScript = script;
  const post = document.querySelector('.postbody');
  const restore = snapshot(post);
  let count = 0;
  const scope = {};
  load(scope, document, new URL('https://forum.invalid/t995-essai'), async () => {
    count++;
    return {ok: true, text: async () => read('hud.css'), json: async () => emptyRegistry};
  });
  assert.equal(await script.duralasStart('https://hud.invalid/', 'test'), !!expected.length);
  assert.equal(count, requests);
  assert.deepEqual(names([...post.querySelectorAll('[data-fdc]')]), expected);
  scope.DuralasHUD?.restore(post);
  restore();
}
test('Archive colorée • Combat suivi du nom sans espace dans textContent', async () => {
  for (const gap of ['', ' ', '\u00a0']) {
    await launch(title + gap + old('Aube') + old('Nuit'), ['aube', 'nuit'], 2);
  }
  await launch(archive.replace('Combat', 'Récit <span hidden>Combat</span>'), [], 0);
});

for (const attr of ['hidden', 'inert', 'aria-hidden="TRUE"', 'style="display:none"', 'style="visibility:hidden"',
  'style="opacity:0.00 !important"', 'style="font-size:0px"']) {
  test('Indices et statistiques masqués • ' + attr, () => {
    const hidden = text => '<span ' + attr + '>' + text + '</span>';
    replay(archive.replace('Combat', 'Récit ' + hidden('Combat')));
    replay(archive.replace('color="orange"', 'color="orange" ' + attr));
    replay(modern + '<div ' + attr + '>' + title + fighter('Copie') + '</div>', ['aube', 'nuit']);
    for (const kind of ['humain', 'vitalité', 'bestiaire-champ', 'vitesse', 'dégâts']) {
      const first = fighter('Aube').replace('class="' + kind + '"', 'class="' + kind + '" ' + attr);
      replay(first + divider + fighter('Nuit'));
      replay(title + first + fighter('Nuit'));
    }
    replay(fighter('Aube').replace('Vitesse', hidden('Vitesse')) + divider + fighter('Nuit'));
    replay(fighter('Aube').replace('>90<', '>' + hidden('90') + '<') + divider + fighter('Nuit'));
  });
}
test('Indices colorés dans une citation ou un spoiler • conserver le récit', () => {
  for (const cls of ['quote', 'spoiler', 'codebox', 'signature_div']) {
    replay(archive.replace('Combat', 'Récit <span class="' + cls + '">Combat</span>'));
  }
  replay(archive.replace('>90<', ' style="opacity:.45">90<'), ['aube', 'nuit']);
  replay(modern.replace('>90<', ' aria-hidden="false">90<'), ['aube', 'nuit']);
});

for (const [open, close] of [['[quote]', '[/quote]'], ['[Quote="Le Juge"]', '[/QUOTE]'],
  ['[spoiler=Tour précédent]', '[/spoiler]'], ['[code]', '[/code]'], ['[quote][spoiler]', '[/spoiler][/quote]']]) {
  test('BBCode brut • ' + open + ' sans effet sur le combat voisin', async () => {
    const copy = open + title + fighter('Copie') + fighter('Témoin') + close;
    await launch(copy, [], 0);
    replay(copy);
    replay(open + archive + close);
    replay(copy + modern, ['aube', 'nuit']);
    replay(modern + copy, ['aube', 'nuit']);
    replay(copy + archive, ['aube', 'nuit']);
    replay(open + title + close + fighter('Aube') + fighter('Nuit'));
    replay(open + modern);
  });
}
test('Un délimiteur brut cité en HTML ne masque pas les fiches suivantes', () => {
  replay('<blockquote>[quote]</blockquote>' + modern, ['aube', 'nuit']);
  replay('<div class="codebox">[spoiler]</div>' + modern, ['aube', 'nuit']);
});
test('Vaisseaux • le titre et la séparation doivent être visibles ensemble', () => {
  const vessel = name => '<strong class="humain">' + name + ' {capitaine}</strong> : <br>Type : Chaloupe<br>' +
    '<strong class="vitalité">Vitalité : 23</strong> – <strong class="vitesse">Vitesse : 32</strong> – ' +
    '<strong class="dégâts">Dégâts : 35</strong> – <strong class="aura">Esquive : 10</strong>';
  const sep = '<div class="combat-séparation">Contre</div>';
  const source = title + '<em>' + vessel('Amont') + sep + vessel('Aval') + '</em>';
  const check = (html, expected = 0) => replayArchive(7377, 167696, html, undefined, {expected});
  check(source, 2);
  check(source.replace('Combat', '<span hidden>Combat</span>'));
  check(source.replace('Contre', '<span hidden>Contre</span>'));
  check(source.replace('class="combat-séparation"', 'class="combat-séparation" hidden'));
  check(source.replace('class="titre"', 'class="titre" style="opacity:0"'));
  check('[quote]' + source + '[/quote]');
});
test('Ancienne puce non refermée • reprendre uniquement la fiche lisible hors du texte de potion', () => {
  const potion = '<li class="capacité_spéciale"><em>Expériences alchimiques</em> : le vent souffle.<br><br>';
  const labels = '<span class="bestiaire-champ">Capacités spéciales</span> :<br><span>Potion</span><br><br>';
  const source = title + potion + fighter('Aube') + labels +
    '<div class="combat-séparation">Contre</div><br>' + fighter('Nuit') + '</li>';
  replay(source, ['nuit']);
  replay(source.replace('<li ', '<li aria-hidden="true" '));
  replay(source.replace('<li ', '<li style="opacity:0" '));
  replay('[quote]' + source + '[/quote]');
});
