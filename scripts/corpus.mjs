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
const rows = verified('manifest.json', '3acae3ed2e389ea03fe6939b0ce522fa330f4f13c3d9d2ff1b771df5f51d9ec7').messages;
const registry = verified('registre-portraits.json', 'a23c1002741f165f2d00e1268aaeb71ce89d984f0bda31bce712ca1d945470b6');
const nav = verified('navigation.json', 'cbd18b702591872dbcb753b53d7c48a4e2dc23b29fce94745a289b0aa0bd41ad');
const bundle = () => sha(readFileSync(new URL('../hud.js', import.meta.url)));
const engine = bundle();
if (rows.length !== 1465 || new Set(rows.map(r => r.postid)).size !== 1465 || rows.filter(r => r.fiche).length !== 82)
  throw Error('Corpus incomplet');

const results = new Map();
const workers = Math.min(availableParallelism(), 4);
console.log('Rejeu sans réseau pour le moteur ' + engine);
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
const prod = reference('4.20','777a74623503fee1129cc12fa9ed91782448b5836e9cce5baee50ed078422dc8');
const dev = reference('5.0.0-dev.5','242398a8eb08844a5df41735c6d34ab5c78008a96c7e7a6234c1d422d5886e6e');
const text = item => item.text.replace(/^:\s*/, '');
// Compléments contrôlés sur les originaux. Vérifier également l'ancienne
// valeur pour qu'une autre occurrence ne puisse bénéficier de cette règle.
const additions = new Map([
  ...['p164586','p164939','p165052'].map(id => [id, ['diablotine d', 'K.O (+50/t)', 'Vitesse150 (+50/t)Dégâts150 (+50/t)']]),
  ['p106431', ['sournoiserie c (hélène)', '56Vitesse56Dégâts87', '(+3/tour)']]
]);
function expectedValue(id, k, field, prev) {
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
  if (forum.skipped ? cards.length || teams.length || warnings.length : JSON.stringify(forum) !== JSON.stringify(isolated))
    fail('écart entre le lecteur et le pilote avec navigation');
  for (const ref of [prod, dev]) {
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
if (checksum !== '580af1e045478c175cf74cc59433ef00af4cd66282b1cd203d66adc961ec0202') throw Error('Rendus différents de la référence vérifiée. Examiner les variations.');
