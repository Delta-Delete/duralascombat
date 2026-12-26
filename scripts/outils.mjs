import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';
import { versionMoteur, versionnerPage } from './versions.mjs';

// Le navigateur reçoit les données de secours avec le script, sans requête.
// Trois tables historiques gardent leurs espaces après les séparateurs JSON.
function donnees(source, espaces) {
  const json = JSON.stringify(JSON.parse(source)).replaceAll('<', '\\u003c');
  if (!espaces) return json;
  return json.replace(/"(?:[^"\\]|\\.)*"|[:,]/g, token => token.length === 1 ? token + ' ' : token);
}

function assembler(dir) {
  // Seuls les fichiers recensés dans le dossier de l’outil peuvent être inclus.
  const fichiers = new Map();
  for (const entree of readdirSync(dir, {recursive:true, withFileTypes:true})) {
    if (entree.isDirectory()) continue;
    const chemin = join(entree.parentPath, entree.name);
    const nom = relative(dir, chemin).split(sep).join('/');
    if (!entree.isFile()) throw Error('Source non reconnue dans ' + chemin);
    fichiers.set(nom, chemin);
  }
  function lire(nom) {
    const chemin = fichiers.get(nom);
    if (!fichiers.delete(nom)) throw Error('Source absente ou répétée dans ' + dir + ' • ' + nom);
    const texte = readFileSync(chemin, 'utf8');
    if (!texte.trim() || !texte.endsWith('\n') || texte.includes('\r'))
      throw Error('Source vide ou fin de ligne LF manquante dans ' + chemin);
    return texte;
  }

  const page = lire('index.html.in').replace(/\{\{([^{}\n]+)\}\}/g, (_, directive) => {
    const [, nom, espaces] = /^([a-z0-9/-]+\.(?:css|js|json))(:espaces)?$/.exec(directive) || [];
    if (!nom || (espaces && !nom.endsWith('.json'))) throw Error('Inclusion invalide • ' + directive);
    const source = lire(nom);
    if (nom.endsWith('.json')) return donnees(source, espaces);
    if (/<\/(?:script|style)\b/i.test(source)) throw Error('Balise de fermeture dans ' + nom);
    return source.slice(0, -1);
  });
  if (fichiers.size) throw Error('Sources non incluses dans ' + dir + ' • ' + [...fichiers.keys()].join(', '));
  const scripts = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  if (scripts.length !== 1) throw Error('Un script intégré attendu dans ' + dir);
  // Les fragments de l’atelier sont évalués dans la même portée privée.
  new Script(scripts[0][1], {filename:join(dir, 'index.html.in')});
  return page;
}

export function construireOutils(root, check = false) {
  const version = versionMoteur(JSON.parse(readFileSync(join(root, 'config.json'), 'utf8')).revision);
  const changements = new Map();
  for (const nom of ['editeur', 'maintenance']) {
    const page = assembler(join(root, 'outils', nom));
    const html = Buffer.from(versionnerPage(nom, page, version));
    const cible = join(root, nom, 'index.html');
    if (!existsSync(cible) || !readFileSync(cible).equals(html)) changements.set(cible, html);
  }
  if (check && changements.size)
    throw Error('Reconstruction nécessaire avec npm run build • ' + [...changements.keys()].join(', '));
  // Valider les deux pages avant toute écriture.
  for (const [cible, html] of changements) writeFileSync(cible, html);
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 1 || args[0] !== '--check')) throw Error('Usage • node scripts/outils.mjs [--check]');
  construireOutils(fileURLToPath(new URL('../', import.meta.url)), args[0] === '--check');
  console.log('Éditeur et maintenance • assemblage vérifié');
}
