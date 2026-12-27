import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { versionMoteur } from './versions.mjs';

const racine = fileURLToPath(new URL('../', import.meta.url));
const dossier = chemin => fichier => readFileSync(join(chemin, fichier));

// Figer le commit local avant les lectures, même si origin/main avance entre deux fichiers.
function productionLocale() {
  const git = (...args) => execFileSync('git', args, {cwd: racine, maxBuffer: 8 * 1024 * 1024});
  const commit = git('rev-parse', '--verify', 'origin/main^{commit}').toString().trim();
  return fichier => git('show', commit + ':' + fichier);
}

export function verifierCache(publie, candidat) {
  // Les références statiques des outils ignorent le suffixe des portraits.
  const version = lire => versionMoteur(JSON.parse(lire('config.json')).revision);
  const avant = version(publie), apres = version(candidat);
  if (avant === apres) {
    const modifies = ['hud.js', 'moteur.js', 'hud.css', 'styles/diagnostic.css', 'simulateur/simulateur.js']
      .filter(nom => !publie(nom).equals(candidat(nom)));
    if (modifies.length) {
      throw Error('Clé de cache ' + avant + ' réutilisée pour ' + modifies.join(', ') +
        '. Changer la révision du moteur dans config.json puis lancer npm run build.');
    }
  }
  return 'Cache du HUD • version publiée ' + avant + ' • candidate ' + apres;
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.length > 1 || args[0]?.startsWith('-')) throw Error('Usage • node scripts/cache.mjs [dossier-publié]');
  const publie = args.length ? dossier(args[0]) : productionLocale();
  console.log(verifierCache(publie, dossier(racine)));
}
