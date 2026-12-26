import { readFileSync, renameSync, writeFileSync, rmSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assemble, sources } from './assembler.mjs';

export function build(root, args) {
  // La commande de consultation ne doit jamais recréer hud.js, même sans argument.
  if (args[0] === '--source') {
    if (args[1] === '--uses' && args.length === 3) args = args.slice(1);
    else if (args.length === 2) args = ['--line', args[1]];
    else throw Error('Usage • npm run source -- 4040 ou npm run source -- --uses legacy/couleurs.js');
  }
  const bundle = join(root, 'hud.js');
  const { code, included, origins, imports } = assemble(sources(join(root, 'src')));
  if (args[0] === '--uses' && args.length === 2) {
    const name = args[1].replace(/^src\//, '');
    if (!included.has(name)) throw Error('Source inconnue ' + args[1]);
    const links = imports.get(name);
    if (!links) return 'src/' + name + ' • aucune dépendance entre fichiers';
    return [...links.keys()].sort().map(file =>
      'src/' + file + ' • ' + [...links.get(file)].sort().join(', ')).join('\n');
  }
  if (args[0] === '--line' && args.length === 2) {
    const n = Number(args[1]);
    if (!Number.isInteger(n) || !origins[n - 1]) throw Error('Ligne attendue entre 1 et ' + origins.length);
    const { name, line } = origins[n - 1];
    return 'hud.js L' + n + ' → src/' + name + ' L' + line;
  }
  if (args.length === 1 && args[0] === '--check') {
    if (!readFileSync(bundle).equals(Buffer.from(code))) {
      throw Error('hud.js diffère des sources. Vérifier les modifications puis exécuter npm run build.');
    }
  } else if (args.length === 0) {
    // Une erreur avant le renommage laisse le dernier fichier exploitable en place.
    const temp = mkdtempSync(join(root, '.hud-build-'));
    try {
      const file = join(temp, 'hud.js');
      writeFileSync(file, code);
      renameSync(file, bundle);
    } finally {
      rmSync(temp, { recursive: true, force: true });
    }
  } else throw Error('Arguments attendus pour build.mjs [--check | --line N | --uses chemin]');
  return 'hud.js ' + (args.length ? 'vérifié' : 'reconstruit') +
    ' • ' + included.size + ' sources • ' + origins.length + ' lignes • ' + Buffer.byteLength(code) + ' octets';
}

if (import.meta.main) {
  try {
    console.log(build(fileURLToPath(new URL('../', import.meta.url)), process.argv.slice(2)));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
