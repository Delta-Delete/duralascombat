import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Le premier dossier de chaque suite est son domaine. Seules les suites
// partagées ont besoin d'un renvoi dans les autres domaines concernés.
const renvois = new Map([
  ['assemblage', []],
  ['activation', ['rendu/visibilite.test.mjs']],
  ['archives', []],
  ['capacites', [
    'archives/audit-capacites.test.mjs', 'archives/lames.test.mjs', 'archives/suites-par-tour.test.mjs',
    'archives/variantes-par-tour.test.mjs', 'stats/resistance.test.mjs',
    'staff/suivi-joueurs.test.mjs'
  ]],
  ['stats', []],
  ['rendu', ['assemblage/styles.test.mjs']],
  ['portraits', ['staff/editeur.test.mjs', 'staff/recuperation-des-copies.test.mjs', 'staff/suivi-joueurs.test.mjs']],
  ['simulateur', ['capacites/marqueurs.test.mjs']],
  ['staff', ['assemblage/outils.test.mjs']]
]);

export function catalogue(fichiers) {
  const index = new Map([...renvois.keys()].map(nom => [nom, new Set()]));
  for (const fichier of fichiers) {
    const chemin = fichier.replaceAll('\\', '/');
    if (!chemin.endsWith('.test.mjs')) {
      if (/\.(?:test|spec)\.[cm]?js$/i.test(chemin))
        throw Error('Extension attendue .test.mjs pour tests/' + chemin);
      continue;
    }
    const domaine = chemin.split('/')[0];
    if (!index.has(domaine)) throw Error('Suite sans domaine reconnu dans tests/' + chemin);
    index.get(domaine).add(chemin);
  }
  for (const [nom, autres] of renvois) {
    const suites = index.get(nom);
    if (!suites.size) throw Error('Domaine vide dans tests/' + nom);
    for (const fichier of autres) {
      if (!index.get(fichier.split('/')[0])?.has(fichier))
        throw Error('Suite partagée introuvable pour ' + nom + ' dans tests/' + fichier);
      suites.add(fichier);
    }
  }
  return index;
}

export function selection(index, choix) {
  const fichiers = new Set();
  for (const nom of choix) {
    if (!index.has(nom))
      throw Error('Domaine inconnu « ' + nom + ' ». Choisir parmi ' + [...index.keys()].join(', '));
    for (const chemin of index.get(nom)) fichiers.add('tests/' + chemin);
  }
  return [...fichiers].sort();
}

function main(args) {
  const index = catalogue(readdirSync(new URL('../tests/', import.meta.url), {recursive:true}));
  const choix = args.filter(arg => arg !== '--liste');
  const tous = choix.length === 1 && choix[0] === '--tous';
  const domaines = tous || !choix.length ? [...index.keys()] : choix;
  const suites = selection(index, domaines);
  if (!args.length || args.includes('--liste')) {
    if (tous) console.log(suites.join('\n'));
    else for (const nom of new Set(domaines)) console.log(nom + '  ' + selection(index, [nom]).join(' '));
    return 0;
  }
  const result = spawnSync(process.execPath, ['--test', '--test-reporter=spec', ...suites],
    { cwd: fileURLToPath(new URL('../', import.meta.url)), stdio: 'inherit' });
  if (result.error) throw result.error;
  return result.status ?? 1;
}

if (import.meta.main) {
  try { process.exitCode = main(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
