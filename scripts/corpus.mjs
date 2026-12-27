import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Worker } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { batches } from './lots-corpus.mjs';
import { sha } from './rejeu.mjs';

const path = process.env.DURALAS_CORPUS;
if (!path) throw Error('Définir DURALAS_CORPUS avec le répertoire privé décompressé de référence.');
const folder = resolve(path);
function verified(file, hash) {
  const bytes = readFileSync(join(folder, file));
  if (sha(bytes) !== hash) throw Error('Référence absente ou altérée, vérifier ' + file);
  return JSON.parse(bytes.toString('utf8'));
}
const manifest = readFileSync(join(folder, 'manifest.json'));
const digest = sha(manifest);
const batch = batches.find(b => b.manifest === digest);
if (!batch) throw Error('Manifeste inconnu ou altéré');
const rows = JSON.parse(manifest.toString('utf8')).messages;
const registry = verified('registre-portraits.json', 'a23c1002741f165f2d00e1268aaeb71ce89d984f0bda31bce712ca1d945470b6');
const nav = verified('navigation.json', batch.navigation);
const bundle = () => sha(readFileSync(new URL('../moteur.js', import.meta.url)));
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
  ['p99081', Array.from({length:11}, (_, i) => i)],
  ['p116743', [2]],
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
  ['p119569', ['dame ara', '1985Vitesse165Dégâts983', ' (825 pour la prochaine attaque)']],
  ...['p164586','p164939','p165052'].map(id => [id, ['diablotine d', 'K.O (+50/t)', 'Vitesse150 (+50/t)Dégâts150 (+50/t)']]),
  ['p106431', ['sournoiserie c (hélène)', '56Vitesse56Dégâts87', '(+3/tour)']]
]);
// Les références de départ précèdent la lecture des K.O. annotés.
// Contrôler chaque occurrence, y compris celle absente des anciens relevés.
const fallenTeams = new Set(['p164811','p165101']);
// Le dernier effet autonome est devenu une carte sans vitesse. Aucun de
// ces ajouts ne doit modifier les deux combattants ni absorber une capacité.
const finalMirages = new Map([
  ['p116743', '1000'], ['p120118', '1000'], ['p123249', '190'], ['p125081', '1000']
]);
// Le Mirage de ces deux tours était collé au dernier pouvoir du premier
// combattant. L’autre camp et ses éventuels rappels ne changent pas.
const fallenMirages = new Map([
  ['p119569', ['dame ara', 'elijah']],
  ['p121148', ['dame de fer', 'rowtag, la revanche']]
]);
const repeatedIndexes = new Map([
  ['p76004', 'Sournoiserie B'], ['p103267', 'Sous-fifre A'], ['p136369', 'Renard sournois 1']
]);
const blockedSummons = new Set(['p152504', 'p154472', 'p155295']);
const emptyPowers = new Set(['p86828','p86897','p87285']);
const duelPortraits = new Set(['p84705','p86828','p86897','p87285']);
// Le thème barre ces combattants sans changer les PV écrits dans le tour.
const retirements = new Map([
  ['p99081', [['giscard', '1000Vitesse600Dégâts350']]],
  ...['p96128', 'p97171'].map(id => [id, [1, 2, 3].map(n => ["sournoiserie " + n + " d'azriel", '100'])]),
  ['p90976', [['dame des lames', '110Vitesse250Dégâts0']]]
]);
const defeats = new Map([
  ...[...fallenTeams].map(id => [id, ['fungulvérisateur', 'Hors combat']]),
  ...['p149134','p149139','p149146'].map(id => [id, ["ptchit'zap (tourelle curative)", 'K.O (-1104)']]),
  ['p165052', ['jahiel rougelame', 'K.O (5104 de base)']]
]);
function defeatKey(id) {
  const change = defeats.get(id);
  return change && JSON.stringify([change[0], 1]);
}
// Ces 59 fiches employaient une image de créature sauvage pour une
// invocation. Les archives conservent leur registre et leurs images de
// référence. Ne valider le retrait que pour le couple et l'ancienne URL.
const summoned = new Map([
  ...[
    65668,76360,76897,76911,77113,77953,79052,79063,80664,86256,
    86555,92579,92755,97893,97923,99071,99340,103547,103616,103669,
    103742,103872,107206,107213,107270,107279,113451,113780,114152,114279,
    114508,114744,118098,118103,118221,118229,118261,118312,118667,132387,
    132389,132391,141312,141320,141345,141349,152499,153302,153305,153308,
    153311
  ].map(id => ['p' + id, 'démon de glace']),
  ...[112007,112265,112994,114871,116023].map(id => ['p' + id, 'renard (invocation)']),
  ...[112478,131027,131700].map(id => ['p' + id, 'renard'])
]);
function expectedArt(id, name, previous) {
  const role = summoned.get(id);
  if (!role || role !== name.toLowerCase().trim()) return previous;
  const file = role === 'démon de glace' ? 'demon-de-glace' : 'renard';
  if (previous !== 'https://delta-delete.github.io/duralascombat/webp/' + file + '.webp')
    throw Error('Portrait sauvage de référence différent pour ' + id);
  return '';
}
function expectedValue(id, k, field, prev) {
  if (field === 'art') return expectedArt(id, prev.canonical, prev.art);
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
  // Des cartes absentes des premières références ont été récupérées
  // depuis. Vérifier également l'absence de substitution sur ces cartes.
  if (summoned.has(id)) {
    const matches = cards.filter(c => c.canonical === summoned.get(id));
    if (matches.length !== 1 || matches[0].art) fail('illustration sauvage sur une invocation');
  }
  if (id === 'p65668' && (cards[0]?.canonical !== 'eldariàn' || cards[0].abilities.length !== 4 ||
      !warnings.includes('Eldariàn · État non renseigné')))
    fail('bonus historiques manquants ou état inventé');
  if (blockedSummons.has(id)) {
    const [caster, summon, opponent] = cards;
    if (cards.length !== 3 || caster.canonical !== 'le garde-puits' ||
        summon.canonical !== 'sponk, le bébé teeban' || summon.stats !== '750Vitesse500Dégâts300' ||
        summon.ko || summon.retired || opponent.canonical !== 'sslozmek hann' ||
        !caster.abilities.some(a => a.state === 'blocked' && a.text === 'Invocation de Sponk'))
      fail('Sponk absent, mal placé ou état de la puce perdu');
  }
  if (fallenMirages.has(id)) {
    const [left, right] = fallenMirages.get(id);
    const [caster, mirage, opponent] = cards;
    if (cards.length !== 3 || caster.canonical !== left || opponent.canonical !== right ||
        caster.abilities.at(-1)?.text.endsWith('Mirage : 0') || mirage.canonical !== 'mirage' ||
        mirage.stats !== '0' || mirage.ko !== '1' || mirage.retired || mirage.art || mirage.abilities.length)
      fail('Mirage à zéro absent, déplacé ou encore rattaché à un pouvoir');
  }
  if (repeatedIndexes.has(id)) {
    const name = repeatedIndexes.get(id);
    if (cards.filter(c => c.name === name).length < 2 ||
        warnings.filter(w => w === name + ' · Nom répété').length !== 1)
      fail('nom indicé répété sans alerte unique');
  }
  if (finalMirages.has(id)) {
    const mirage = cards[2];
    if (cards.length !== 3 || mirage.canonical !== 'mirage' || mirage.stats !== finalMirages.get(id) ||
        mirage.ko || mirage.retired || mirage.abilities.length || mirage.art)
      fail('Mirage de fin de duel absent ou altéré');
  }
  for (const [name, stats] of retirements.get(id) || []) {
    const card = actual.get(JSON.stringify([name, 1]));
    if (card?.retired !== '1' || card.ko || card.stats !== stats)
      fail('Combattant vaincu absent, déclaré K.O. ou valeurs altérées • ' + name);
  }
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
  // Ces trois rubriques se résument à « /// ». La version précédente
  // en faisait une capacité active. Conserver les lignes de l’adversaire.
  if (emptyPowers.has(id) && (cards[0]?.canonical !== 'songe syrzyal' || cards[0].abilities.length ||
      cards[1]?.abilities.length !== (id === 'p86828' ? 1 : id === 'p87285' ? 3 : 0)))
    fail('rubrique vide interprétée comme active ou pouvoirs du duel modifiés');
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
          now.stats !== old.stats || now.art !== expectedArt(id, old.name, old.portrait || ''))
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
      const expected = prev.abilities.map(text);
      if (id === 'p121148' && prev.canonical === 'dame de fer') {
        // La sixième ligne de chacune des deux références inclut ce suffixe.
        if (expected.length !== 6 || !expected[5].endsWith('[Confisquée par le totem]Mirage : 0'))
          fail('ancienne limite du Mirage inattendue');
        else expected[5] = expected[5].slice(0, -'Mirage : 0'.length);
      }
      if (!containsAll(next.abilities.map(text), expected)) fail('ligne perdue ou déplacée');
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
