import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Le numéro de phase indique quand le cas a été ajouté. Le nom qui suit
// indique ce qu’il vérifie. Une même suite peut servir à plusieurs domaines.
const domaines = new Map([
  ['assemblage', ['assemblage', 'dependances', 'navigation', 'site', 'styles', 'atelier-assemblage']],
  ['activation', ['activation', 'fiches', 'masquage', 'zones', 'visibilite']],
  ['archives', ['archives', 'archives-couleurs', 'archives-finale', 'archives-listes', 'archives-protections',
    'archives-renforts', 'archives-structures', 'audit-acteurs', 'audit-capacites', 'audit-limites',
    'exceptions', 'notes', 'dinos', 'acteurs', 'couleurs', 'duels', 'formats', 'natifs', 'suites-duel', 'tours']],
  ['capacites', ['capacites', 'audit-capacites', 'conteneurs', 'etats', 'marqueurs', 'puces',
    'suivi-joueurs', 'remplissage', 'reprises', 'retraits', 'tours', 'resistance']],
  ['stats', ['stats', 'bandeaux', 'statut', 'statuts', 'vitesses', 'resistance']],
  ['rendu', ['rendu', 'navigateur', 'mesures', 'visibilite', 'styles']],
  ['portraits', ['profils', 'portraits', 'equipes', 'galeries', 'suivi-joueurs', 'editeur']],
  ['simulateur', ['simulateur', 'collage', 'marqueurs']],
  ['staff', ['staff', 'suivi-joueurs', 'annuaire', 'editeur', 'installation', 'liens', 'lots', 'atelier-assemblage']]
]);

export function selection(fichiers, choix) {
  const motifs = new Set();
  for (const nom of choix) {
    if (!domaines.has(nom)) throw Error('Domaine inconnu « ' + nom + ' ». Choisir parmi ' + [...domaines.keys()].join(', '));
    for (const motif of domaines.get(nom)) motifs.add(motif);
  }
  return fichiers.filter(f => f.endsWith('.test.mjs') &&
    motifs.has(f.replace(/^phase\d+-/, '').replace(/\.test\.mjs$/, ''))).sort();
}

export const noms = [...domaines.keys()];

function main(args) {
  const dossier = new URL('../tests/', import.meta.url);
  const fichiers = readdirSync(dossier);
  if (!args.length || args[0] === '--liste') {
    for (const nom of args.length > 1 ? args.slice(1) : noms) {
      console.log(nom + '  ' + selection(fichiers, [nom]).join(' '));
    }
    return 0;
  }
  const suites = selection(fichiers, args);
  if (!suites.length) throw Error('Aucun fichier de test pour cette sélection');
  const result = spawnSync(process.execPath, ['--test', '--test-reporter=spec', ...suites.map(f => 'tests/' + f)],
    { cwd: fileURLToPath(new URL('../', import.meta.url)), stdio: 'inherit' });
  if (result.error) throw result.error;
  return result.status ?? 1;
}

if (import.meta.main) {
  try { process.exitCode = main(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
