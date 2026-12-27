import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'acorn';
import { checkAccess, dependencies } from './portee.mjs';

// Le filtre et le moteur sont deux scripts classiques. Chacun a sa portée privée
// par moteur, son ordre d'initialisation et le texte de chaque ligne de code.
const namePattern = /^[a-z][a-z0-9-]*\/[a-z][a-z0-9-]*\.js$/;
const options = { ecmaVersion: 2023, locations: true, ranges: true };

export function sources(root) {
  const files = new Map();
  for (const dir of readdirSync(root, { withFileTypes: true })) {
    if (dir.name.endsWith('.md') && dir.isFile()) continue;
    if (!dir.isDirectory()) throw Error('Dossier source attendu dans src/ pour ' + dir.name);
    for (const file of readdirSync(join(root, dir.name), { withFileTypes: true })) {
      const name = dir.name + '/' + file.name;
      if (!file.isFile() || !namePattern.test(name)) throw Error('Source non reconnue dans src/ ' + name);
      files.set(name, readFileSync(join(root, name), 'utf8'));
    }
  }
  return files;
}

function syntax(name, text, comments) {
  try {
    return parse(text, { ...options, onComment: comments });
  } catch (error) {
    throw Error(name + ' • ' + error.message, { cause: error });
  }
}

// Une deuxième déclaration de fonction peut écraser la première sans erreur
// de syntaxe. Les fonctions locales homonymes dans des blocs distincts sont licites.
function checkDeclarations(node, origins) {
  if (!node?.type) return;
  if (node.type === 'Program' || node.type === 'BlockStatement') {
    const seen = new Map();
    for (const item of node.body) {
      if (item.type !== 'FunctionDeclaration') continue;
      const { name, line } = origins[item.id.loc.start.line - 1];
      const here = 'src/' + name + ' L' + line;
      const previous = seen.get(item.id.name);
      if (previous) throw Error('Fonction en double ' + item.id.name + ' • ' + previous + ' et ' + here);
      seen.set(item.id.name, here);
    }
  }
  for (const child of Object.values(node)) {
    if (Array.isArray(child)) child.forEach(item => checkDeclarations(item, origins));
    else if (child?.type) checkDeclarations(child, origins);
  }
}

export function assemble(files, entry = 'core/pilote.js') {
  const filter = entry === 'core/filtre.js';
  if (!filter && entry !== 'core/pilote.js') throw Error('Entrée inconnue ' + entry);
  const included = new Set();
  const origins = [];
  const output = [];

  function include(name) {
    if (!namePattern.test(name) || !files.has(name)) throw Error('Source introuvable ' + name);
    if (included.has(name)) throw Error('Inclusion répétée ou circulaire de ' + name);
    included.add(name);
    const text = files.get(name);
    if (!text.trim() || !text.endsWith('\n') || /[\r\u2028\u2029]/.test(text)) {
      throw Error(name + ' doit contenir du JavaScript terminé par un retour LF');
    }
    const comments = [];
    syntax(name, text, comments);
    // Reconnaître uniquement des commentaires isolés, jamais une chaîne HTML.
    const directives = new Map();
    const notes = new Set();
    const lines = text.slice(0, -1).split('\n');
    for (const note of comments) {
      const line = note.loc.start.line;
      if (!note.value.trimStart().startsWith('@include')) {
        // Acorn distingue le texte des littéraux des commentaires. Conserver
        // les notices, directives d’outils et lignes contenant aussi du code.
        if (note.type === 'Line' && /^\s*\/\//.test(lines[line - 1]) &&
            !/^\s*[!@#]|copyright|licen[cs]e|©/i.test(note.value)) notes.add(line);
        continue;
      }
      const match = /^\s*\/\/ @include (\S+)$/.exec(lines[line - 1]);
      if (!match || note.type !== 'Line') throw Error('Inclusion incorrecte ' + name + ' L' + line);
      checkAccess({ name, line }, match[1]);
      directives.set(line, match[1]);
    }
    lines.forEach((value, i) => {
      if (directives.has(i + 1)) include(directives.get(i + 1));
      else if (!notes.has(i + 1)) {
        output.push(value);
        origins.push({ name, line: i + 1 });
      }
    });
  }

  include(entry);
  // Toute source commune appartient au moteur complet. La seule exception
  // est le point d'entrée qui décide si ce moteur doit être téléchargé.
  if (!filter) {
    const unused = [...files.keys()].filter(file => file !== 'core/filtre.js' && !included.has(file));
    if (unused.length) throw Error('Sources non assemblées ' + unused.join(', '));
  }
  const code = output.join('\n') + '\n';
  const ast = syntax(filter ? 'hud.js' : 'moteur.js', code);
  checkDeclarations(ast, origins);
  const imports = dependencies(ast, origins, options.ecmaVersion);
  return { code, ast, origins, included, imports };
}
