import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Seule l'empreinte du manifeste sélectionne le jeu et ses références.
// Un fichier local ne peut ni fixer ses propres seuils ni choisir son bilan.
export const batches = [
  { name: 'AUD003', directory: 'Duralas-Corpus-Public-1465-AUD003', size: 1465, fiches: 82,
    manifest: '3acae3ed2e389ea03fe6939b0ce522fa330f4f13c3d9d2ff1b771df5f51d9ec7',
    navigation: 'cbd18b702591872dbcb753b53d7c48a4e2dc23b29fce94745a289b0aa0bd41ad',
    expected: 'acd423f13b608c64aba79f2077626dd61846327b75fbdcd51e21b654807c960c' },
  { name: 'AUD006', directory: 'Duralas-Corpus-Public-221-AUD005-AUD006', size: 221, fiches: 0,
    manifest: 'b632402a9e96be8aa451cd370d508a6073462dcd7ceefeaf9430352cd1de1b25',
    navigation: '1d52078ff0f6eafea2c00c561afedcdb24c9662de171c003992a70ef57512f04',
    expected: 'c42476974f6bec26c70cae26e391aee34451d2b0c77281e78111b0d6637f42d4' },
  { name: 'AUD008', directory: 'Duralas-Corpus-Public-201-AUD008', size: 201, fiches: 0,
    manifest: '62db590eaa4c58ff2cdeaaa4c4f23c591b15b2c412d3a651297032da47b8ecf2',
    navigation: 'fd40646291dd74786aba475ce3311097b11bb1e26d528ab28a6f250d2ffd72fe',
    expected: '897715266378df749e6f1539ac2056386bf260ad5dcbcab672ef45143d8123f7' }
];

const replay = fileURLToPath(new URL('./corpus.mjs', import.meta.url));
function run(folder) {
  const result = spawnSync(process.execPath, [replay], {
    stdio: 'inherit', env: { ...process.env, DURALAS_CORPUS: folder }
  });
  if (result.error) throw result.error;
  return result.status ?? 1;
}

// Vérifier les trois lots avant le premier rejeu. Chaque processus relit
// ensuite ses propres références et contrôle chaque message du manifeste.
export function validateAll(args, execute = run) {
  if (args.length !== 1 || !args[0].trim())
    throw Error('Indiquer le répertoire parent des trois lots avec npm run validate:tous -- <dossier>');
  const folders = batches.map(batch => {
    const folder = resolve(args[0], batch.directory);
    const bytes = readFileSync(join(folder, 'manifest.json'));
    if (createHash('sha256').update(bytes).digest('hex') !== batch.manifest)
      throw Error('Manifeste incorrect dans ' + batch.directory);
    return folder;
  });
  const engine = new URL('../moteur.js', import.meta.url);
  const initial = readFileSync(engine);
  for (const folder of folders) {
    const code = execute(folder);
    if (!initial.equals(readFileSync(engine))) throw Error('Moteur modifié pendant la validation des trois lots');
    if (code !== 0) throw Error('Échec du rejeu dans ' + folder + ' (code ' + code + ')');
  }
}

if (import.meta.main) {
  try { validateAll(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
