// Cette commande ne diffuse que des totaux. Les adresses publiques et
// les attentes indépendantes restent en mémoire pendant le contrôle.
import { existsSync, realpathSync, statSync } from 'node:fs';
import { scan } from './signalements.mjs';
import { observe, readBatch, referenceFile, review } from './regressions.mjs';

function directory(value, fallback) {
  if (value === undefined && !existsSync(fallback)) return;
  const path = value ?? fallback;
  if (!path.trim() || !statSync(path).isDirectory()) throw Error('Dossier invalide');
  return path;
}

export function follow(args, env = process.env, file = referenceFile) {
  const write = args[0] === '--integrer';
  const report = {ok:false,mode:write ? 'integration' : 'controle'};
  let step = 'arguments';
  try {
    if (args.length > 1 || args.length === 1 && !['--check','--integrer'].includes(args[0]))
      return {...report,erreur:step};
    const input = env.DURALAS_ATTENTES;
    step = 'coordination';
    const root = directory(env.DURALAS_COORDINATION,'../coordination');
    if (!root) {
      // Un clone isolé peut avoir les captures de rejeu sans le suivi.
      if (!args.length && input === undefined) return {...report,ok:true,horsSuivi:true};
      return {...report,erreur:step};
    }
    step = 'captures';
    const pages = directory(env.DURALAS_REGRESSIONS,'../captures');
    if (!pages && (input !== undefined || write)) return {...report,erreur:step};
    if (write || input !== undefined) {
      step = 'attentes';
      if (!input?.trim() || !statSync(input).isFile() || realpathSync(input) === realpathSync(file))
        return {...report,erreur:step};
    }
    step = 'collecte';
    const {rows,stats} = scan(root,pages,file);
    report.collecte = stats;
    if (stats.rapportsInaccessibles || stats.marqueursInvalides) return {...report,erreur:step};
    step = 'observation';
    const observed = rows.length ? observe(pages,rows) : [];
    report.observation = {
      tours:observed.length,
      sansHUD:observed.filter(row => !row.observed.cards).length,
      fiches:observed.reduce((n,row) => n + row.observed.cards,0),
      lignes:observed.reduce((n,row) => n + row.observed.lines,0),
      autresAlertes:observed.reduce((n,row) => n + row.other,0)
    };
    if (input !== undefined) {
      // La sortie des observations ne sert jamais de fichier d’attentes.
      // Le contrôle et l’intégration rejouent exactement le même lot.
      step = 'attentes';
      const batch = readBatch(input);
      step = 'rejeu';
      const {results,additions} = review(pages,batch,{file,write,eligible:rows});
      report.rejeu = {attentes:batch.length,tours:results.length,ajouts:write ? additions : 0,
        manquants:write ? 0 : additions};
      if (!write && additions) return {...report,erreur:'attentesNonIntegrees'};
    }
    return {...report,ok:true};
  } catch {
    // Une exception de lecture peut contenir un chemin ou du texte source.
    return {...report,erreur:step};
  }
}

if (import.meta.main) {
  const result = follow(process.argv.slice(2));
  console.log(JSON.stringify(result));
  if (!result.ok) process.exitCode = 1;
}
