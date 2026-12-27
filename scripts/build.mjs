import fs from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assemble, sources } from './assembler.mjs';

function writePair(root, outputs) {
  const [engine, filter] = outputs.map(([file, text]) => {
    const path = join(root, file);
    const previous = fs.lstatSync(path, { throwIfNoEntry: false });
    if (previous && !previous.isFile()) throw Error('Fichier ordinaire attendu pour ' + file);
    return { file, path, text, previous };
  });
  const temp = fs.mkdtempSync(join(root, '.hud-build-'));
  const backup = join(temp, 'ancien-moteur.js');
  let keepBackup = false;
  try {
    for (const {file, text} of [engine, filter]) fs.writeFileSync(join(temp, file), text);
    // Copier sans retirer le moteur lu par les autres processus.
    if (engine.previous) fs.copyFileSync(engine.path, backup);
    fs.renameSync(join(temp, engine.file), engine.path);
    try {
      fs.renameSync(join(temp, filter.file), filter.path);
    } catch (error) {
      try {
        if (engine.previous) fs.renameSync(backup, engine.path);
        else fs.unlinkSync(engine.path);
      } catch (rollback) {
        keepBackup = Boolean(engine.previous);
        const hint = keepBackup ? ' • copie conservée dans ' + backup : '';
        throw new AggregateError([error, rollback], error.message + ' • restauration impossible • ' + rollback.message + hint);
      }
      throw error;
    }
  } finally {
    if (!keepBackup) fs.rmSync(temp, { recursive: true, force: true });
  }
}

export function build(root, args) {
  // La commande de consultation ne doit jamais recréer moteur.js, même sans argument.
  if (args[0] === '--source') {
    if (['--uses','--used-by'].includes(args[1]) && args.length === 3) args = args.slice(1);
    else if (args[1] === '--graphe' && args.length === 2) args = args.slice(1);
    else if (args.length === 2) args = ['--line', args[1]];
    else throw Error('Usage • npm run source -- <ligne | --graphe | --uses chemin | --used-by chemin>');
  }
  const files = sources(join(root, 'src'));
  const { code, included, origins, imports } = assemble(files);
  const gate = assemble(files, 'core/filtre.js');
  included.add('core/filtre.js');
  imports.set('core/filtre.js',gate.imports.get('core/filtre.js') ?? new Map());
  if (args[0] === '--graphe' && args.length === 1) {
    const graph = {};
    for (const file of [...included].sort()) {
      graph[file] = Object.fromEntries(
        [...(imports.get(file) ?? [])].sort(([a],[b]) => a.localeCompare(b, 'fr'))
          .map(([source, names]) => [source, [...names].sort()]));
    }
    return JSON.stringify(graph, null, 2);
  }
  if (['--uses','--used-by'].includes(args[0]) && args.length === 2) {
    const name = args[1].replace(/^src\//, '');
    if (!included.has(name)) throw Error('Source inconnue ' + args[1]);
    const links = new Map();
    if (args[0] === '--uses') {
      for (const [file, names] of imports.get(name) ?? []) links.set(file, names);
    } else {
      for (const [file, deps] of imports) if (deps.has(name)) links.set(file, deps.get(name));
    }
    if (!links.size) return 'src/' + name + ' • aucune dépendance entre fichiers';
    return [...links.keys()].sort().map(file =>
      'src/' + file + ' • ' + [...links.get(file)].sort().join(', ')).join('\n');
  }
  if (args[0] === '--line' && args.length === 2) {
    const n = Number(args[1]);
    if (!Number.isInteger(n) || !origins[n - 1]) throw Error('Ligne attendue entre 1 et ' + origins.length);
    const { name, line } = origins[n - 1];
    return 'moteur.js L' + n + ' → src/' + name + ' L' + line;
  }
  const outputs = [['moteur.js', code], ['hud.js', gate.code]];
  if (args.length === 1 && args[0] === '--check') {
    for (const [file, text] of outputs) {
      if (!fs.readFileSync(join(root,file)).equals(Buffer.from(text)))
        throw Error(file + ' diffère des sources. Vérifier les modifications puis exécuter npm run build.');
    }
  } else if (args.length === 0) {
    writePair(root, outputs);
  } else throw Error('Arguments attendus pour build.mjs [--check | --line N | --graphe | --uses chemin | --used-by chemin]');
  return 'moteur.js ' + (args.length ? 'vérifié' : 'reconstruit') +
    ' • ' + included.size + ' sources • ' + origins.length + ' lignes • ' + Buffer.byteLength(code) + ' octets • filtre hud.js ' + Buffer.byteLength(gate.code) + ' octets';
}

if (import.meta.main) {
  try {
    console.log(build(fileURLToPath(new URL('../', import.meta.url)), process.argv.slice(2)));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
