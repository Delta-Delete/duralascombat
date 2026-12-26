import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Worker } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { sha } from './rejeu.mjs';

const path = process.env.DURALAS_CORPUS;
if (!path) throw Error('Définir DURALAS_CORPUS avec le répertoire privé décompressé de référence.');
const folder = resolve(path);
function verified(file, hash) {
  const bytes = readFileSync(join(folder, file));
  if (sha(bytes) !== hash) throw Error('Référence absente ou altérée, vérifier ' + file);
  return JSON.parse(bytes.toString('utf8'));
}
// Seule l'empreinte du manifeste sélectionne le jeu et ses références.
// Un fichier local ne peut ni fixer ses propres seuils ni choisir son bilan.
const batches = [
  { name: 'AUD003', size: 1465, fiches: 82,
    manifest: '3acae3ed2e389ea03fe6939b0ce522fa330f4f13c3d9d2ff1b771df5f51d9ec7',
    navigation: 'cbd18b702591872dbcb753b53d7c48a4e2dc23b29fce94745a289b0aa0bd41ad',
    expected: '4adfa504581c1cf89a8bdd03568fefa7044f7bb3564ec38dad0cc28128ef4a11' },
  { name: 'AUD006', size: 221, fiches: 0,
    manifest: 'b632402a9e96be8aa451cd370d508a6073462dcd7ceefeaf9430352cd1de1b25',
    navigation: '1d52078ff0f6eafea2c00c561afedcdb24c9662de171c003992a70ef57512f04',
    expected: '69d87ca581c2a62a0912b7a7ba0b13b0091e96ef3711843c9a56c202e6eb2502' },
  { name: 'AUD008', size: 201, fiches: 0,
    manifest: '62db590eaa4c58ff2cdeaaa4c4f23c591b15b2c412d3a651297032da47b8ecf2',
    navigation: 'fd40646291dd74786aba475ce3311097b11bb1e26d528ab28a6f250d2ffd72fe',
    expected: '8ca9c304ec00f09676b63581d649f0ed1185337cabfd1cfd2c45f985ed0b5f25' }
];
const manifest = readFileSync(join(folder, 'manifest.json'));
const digest = sha(manifest);
const batch = batches.find(b => b.manifest === digest);
if (!batch) throw Error('Manifeste inconnu ou altéré');
const rows = JSON.parse(manifest.toString('utf8')).messages;
const registry = verified('registre-portraits.json', 'a23c1002741f165f2d00e1268aaeb71ce89d984f0bda31bce712ca1d945470b6');
const nav = verified('navigation.json', batch.navigation);
const bundle = () => sha(readFileSync(new URL('../hud.js', import.meta.url)));
const engine = bundle();
if (rows.length !== batch.size || new Set(rows.map(r => r.postid)).size !== batch.size || rows.filter(r => r.fiche).length !== batch.fiches)
  throw Error('Corpus incomplet');

const results = new Map();
const workers = Math.min(availableParallelism(), 4);
console.log('Rejeu hors ligne ' + batch.name + ' • ' + engine);
await Promise.all(Array.from({length:workers}, (_, i) => new Promise((ok, fail) => {
  const worker = new Worker(new URL('./rejeu.mjs', import.meta.url), {
    workerData:{folder, registry, nav, engine, rows:rows.filter((_, n) => n % workers === i)}
  });
  worker.on('message', item => {
    results.set(item.id, item);
    if (item.error) console.error(item.id, item.error);
    if (results.size % 100 === 0) console.log(results.size + '/' + rows.length);
  });
  worker.on('error', fail);
  worker.on('exit', code => code ? fail(Error('Arrêt du rejeu ' + code)) : ok());
})));
if (bundle() !== engine) throw Error('Moteur modifié pendant le rejeu');
if (results.size !== rows.length || [...results.values()].some(item => item.error))
  throw Error('Corpus incomplet ou erreur de rendu/restauration');

// Conserver chaque occurrence dans l'ordre pour ne pas confondre deux
// invocations de même nom, ou faire compenser un effet perdu par un autre.
function indexed(cards) {
  const count = new Map(), index = new Map();
  for (const card of cards) {
    const n = (count.get(card.canonical) || 0) + 1;
    count.set(card.canonical, n);
    index.set(JSON.stringify([card.canonical,n]), card);
  }
  return index;
}
function containsAll(actual, expected) {
  const remaining = actual.slice();
  for (const value of expected) {
    const i = remaining.indexOf(value);
    if (i < 0) return false;
    remaining.splice(i, 1);
  }
  return true;
}
const reference = (file, hash) => new Map(verified('baselines/' + file + '.json',hash)
  .map(row => [row.postid, row.sample]));
const prod = batch.name === 'AUD003' && reference('4.20','777a74623503fee1129cc12fa9ed91782448b5836e9cce5baee50ed078422dc8');
const dev = batch.name === 'AUD003' && reference('5.0.0-dev.5','242398a8eb08844a5df41735c6d34ab5c78008a96c7e7a6234c1d422d5886e6e');
// Les relevés des lots complémentaires n’ont pas le même format.
const supplements = {
  AUD006: ['AUD006-5.0.0-dev.5.4', '31a87b98a4f67f58f6b11cd4a5a07853f07579e13a9cb7249b7a7f5022295520'],
  AUD008: ['AUD008-5.0.0-dev.5.6', 'b2f71b6cfb5b22594dd1c2563023004162d13a90eaede64292a76f7af3bff078']
};
const extra = supplements[batch.name];
const snapshots = extra && new Map(verified('baselines/' + extra[0] + '.json', extra[1])
  .map(row => [row.postid, row.cards]));
// Positions des seules nouvelles cartes validées sur les deux compléments.
// Les indices commencent à zéro. Cette table de tests ne participe jamais
// à la détection. L'empreinte complète couvre les nouvelles cartes aussi.
const inserted = new Map([
  // AUD-006
  ...['p57988', 'p96950', 'p114199', 'p114722', 'p114745', 'p142230', 'p142421', 'p142557'].map(id => [id, [0]]),
  ['p147911', [0]],
  ...['p113449', 'p113760', 'p113780', 'p114152', 'p114279', 'p114744', 'p130918', 'p146886'].map(id => [id, [1]]),
  ...['p146973', 'p147681'].map(id => [id, [1]]),
  ['p110278', [1, 2]],
  ...['p110058', 'p114470', 'p114471', 'p114511', 'p114727', 'p115881', 'p116042', 'p147575'].map(id => [id, [2]]),
  ...['p147591', 'p147599'].map(id => [id, [2]]),
  ['p96116', [2, 3, 5]],
  ['p110055', [2, 5]],
  ['p115559', [2, 7]],
  ['p53793', [3, 9, 11]],
  ['p114035', [5]],
  ['p110277', [9]],
  ...['p110373', 'p110685'].map(id => [id, [13]]),
  // AUD-008
  ...['p102017', 'p102095', 'p102114', 'p117251', 'p142108', 'p142153', 'p142443', 'p142580'].map(id => [id, [0]]),
  ...['p142737', 'p142948'].map(id => [id, [0]]),
  ...['p65072', 'p65398', 'p65483', 'p66364', 'p66556', 'p67482', 'p80673', 'p84705'].map(id => [id, [0, 1]]),
  ...['p86809', 'p86828', 'p86896', 'p86897', 'p87285', 'p87840', 'p90244', 'p90347'].map(id => [id, [0, 1]]),
  ...['p92044', 'p92112', 'p97897', 'p101434', 'p101513', 'p101631', 'p101684', 'p131027'].map(id => [id, [0, 1]]),
  ...['p131700', 'p142619'].map(id => [id, [0, 1]]),
  ...['p65668', 'p86256', 'p86555', 'p116751', 'p117179'].map(id => [id, [0, 1, 2]]),
  ['p67723', [0, 1, 2, 3, 4]],
  ...['p95150', 'p118103', 'p142926', 'p143896', 'p144127'].map(id => [id, [1]]),
  ['p89484', [1, 4]],
  ['p116545', [2]],
  ...['p67251', 'p67253'].map(id => [id, [3, 4]])
]);
const duels = new Map([
  ['p76915', ['100Vitesse120Dégâts19', '109Vitesse121Dégâts38']],
  ['p77979', ['33Vitesse120Dégâts19', '90Vitesse121Dégâts38']]
]);
const text = item => item.text.replace(/^:\s*/, '');
// Compléments contrôlés sur les originaux. Vérifier également l'ancienne
// valeur pour qu'une autre occurrence ne puisse bénéficier de cette règle.
const additions = new Map([
  ...['p164586','p164939','p165052'].map(id => [id, ['diablotine d', 'K.O (+50/t)', 'Vitesse150 (+50/t)Dégâts150 (+50/t)']]),
  ['p106431', ['sournoiserie c (hélène)', '56Vitesse56Dégâts87', '(+3/tour)']]
]);
// Les références de départ précèdent la lecture des K.O. annotés.
// Contrôler chaque occurrence, y compris celle absente des anciens relevés.
const fallenTeams = new Set(['p164811','p165101']);
const duelPortraits = new Set(['p84705','p86828','p86897','p87285']);
const defeats = new Map([
  ...[...fallenTeams].map(id => [id, ['fungulvérisateur', 'Hors combat']]),
  ...['p149134','p149139','p149146'].map(id => [id, ["ptchit'zap (tourelle curative)", 'K.O (-1104)']]),
  ['p165052', ['jahiel rougelame', 'K.O (5104 de base)']]
]);
function defeatKey(id) {
  const change = defeats.get(id);
  return change && JSON.stringify([change[0], 1]);
}
function expectedValue(id, k, field, prev) {
  if (field === 'ko' && k === defeatKey(id)) {
    if (prev.ko !== '' || !prev.stats.startsWith(defeats.get(id)[1]))
      throw Error('État d’origine différent pour ' + id);
    return '1';
  }
  const change = additions.get(id);
  if (!change || field !== 'stats' || k !== JSON.stringify([change[0], 1])) return prev[field];
  if (prev.stats !== change[1]) throw Error('Valeur d’origine différente pour ' + id);
  return change[1] + change[2];
}
const issues = new Set();
const total = {messages:results.size, fiches:0, combatsAvecHUD:0, cartes:0, lignes:0, bandeaux:0, partielsCombat:0, partielsFiche:0};
const fingerprints = [];
for (const row of rows) {
  const id = row.postid;
  const {isolated, forum} = results.get(id);
  const fail = why => issues.add(id + ' • ' + why);
  const {cards, teams, warnings} = isolated;
  const actual = indexed(cards);
  if (defeats.has(id)) {
    const card = actual.get(defeatKey(id));
    if (card?.ko !== '1' || card.retired || !card.stats.startsWith(defeats.get(id)[1]))
      fail('K.O. annoté non reconnu ou texte altéré');
  }
  if (fallenTeams.has(id)) {
    const team = teams[1];
    if (team?.total !== 0 || team.published !== '1' || team.automatic !== false ||
        team.members.length !== 1 || !team.members[0].out)
      fail('K.O. hors combat mal décompté ou vitesse manuelle écrasée');
  }
  if (duelPortraits.has(id)) {
    const base = 'https://delta-delete.github.io/duralascombat/webp/';
    const second = id === 'p87285' ? base + 'zayn-awarth.webp' : '';
    if (cards[0]?.art !== base + 'songe-syrzyal.webp' || cards[1]?.art !== second)
      fail('portrait des équipes du duel incorrect');
  }
  if (forum.skipped ? cards.length || teams.length || warnings.length : JSON.stringify(forum) !== JSON.stringify(isolated))
    fail('écart entre le lecteur et le pilote avec navigation');
  if (duels.has(id)) {
    const pair = duels.get(id);
    if (cards.length !== 2 || cards[0].canonical !== 'mercenaire rabclaw' ||
        cards[1].canonical !== 'lonann alhazred' || cards.some((c, i) => c.stats !== pair[i] || c.ko || c.retired))
      fail('duel incomplet ou valeur différente');
  }
  if (snapshots) {
    const prev = snapshots.get(id);
    const slots = inserted.get(id) || [];
    const retained = cards.filter((_, i) => !slots.includes(i));
    if (cards.length !== prev.length + slots.length || retained.length !== prev.length)
      fail('nombre de combattants ou position des ajouts modifiés');
    for (const [i, old] of prev.entries()) {
      const now = retained[i];
      if (!now || now.name !== old.name || now.ko !== old.ko ||
          now.stats !== old.stats || now.art !== (old.portrait || ''))
        fail('variation du combattant ' + (i + 1));
    }
  }
  for (const ref of [prod, dev].filter(Boolean)) {
    const old = ref.get(id);
    for (const [k, prev] of indexed(old.cards)) {
      // La tourelle de la carte personnalisée ne doit plus être convertie.
      if (ref === prod && id === 'p155802') continue;
      const next = actual.get(k);
      if (!next) { fail('combattant perdu'); continue; }
      for (const field of ['stats','art','ko','retired']) {
        // La V4.20 laissait active une cible tombée à 0 PV avec modificateur.
        if (ref === prod && id === 'p134299' && prev.canonical === 'sournoiserie a' && field === 'ko') continue;
        if (next[field] !== expectedValue(id, k, field, prev)) fail('variation de ' + field);
      }
      if (!containsAll(next.abilities.map(text), prev.abilities.map(text))) fail('ligne perdue ou déplacée');
    }
    if (!containsAll(teams.map(t => t.published), old.teams.map(t => t.published))) fail('vitesse publiée modifiée');
  }
  if (id === 'p155802' && cards.length) fail('intrusion dans la carte personnalisée');
  const partial = warnings.some(w => /partiel|non convertie/i.test(w));
  if (partial !== (id === 'p89743')) fail('statut de lecture partielle inattendu');
  if (row.fiche) {
    total.fiches++;
    if (partial) total.partielsFiche++;
  } else {
    if (cards.length) total.combatsAvecHUD++;
    if (partial) total.partielsCombat++;
  }
  total.cartes += cards.length;
  total.lignes += cards.reduce((sum,c) => sum + c.abilities.length, 0);
  total.bandeaux += teams.length;
  fingerprints.push(sha(JSON.stringify([id, isolated, !!forum.skipped])));
}
const checksum = sha(fingerprints.join('\n'));
console.log(total, 'Empreinte des rendus', checksum);
for (const issue of issues) console.error(issue);
if (issues.size) throw Error('Écarts à analyser avant validation');
if (checksum !== batch.expected) throw Error('Rendus différents de la référence vérifiée. Examiner les variations.');
