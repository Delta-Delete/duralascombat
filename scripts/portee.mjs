import { analyze } from 'eslint-scope';

// Le fichier livré est un script classique exécuté dans la page du forum.
// Seules les références libres prévues sont autorisées, en lecture seule.
// Un nom fourni par Node, une extension ou le thème ne constitue pas un import.
const globals = new Set([
  'Array', 'Boolean', 'Error', 'Map', 'Math', 'Number', 'Object', 'Promise', 'RegExp',
  'Set', 'String', 'TypeError', 'WeakMap', 'WeakSet', 'undefined',
  'AbortController', 'DOMParser', 'URL', 'URLSearchParams', 'clearTimeout', 'console',
  'document', 'fetch', 'location', 'setTimeout', 'window'
]);

// Les fragments se partagent plusieurs portées une fois assemblés. Résoudre
// les identifiants dans l'arbre final, puis revenir à leur emplacement source.
export function dependencies(ast, origins, ecmaVersion) {
  const { globalScope, scopes } = analyze(ast, {
    ecmaVersion, sourceType: 'script', optimistic: true, ignoreEval: true
  });
  const errors = [];
  for (const ref of globalScope.through) {
    const { name, loc } = ref.identifier;
    const source = origins[loc.start.line - 1];
    if (!globals.has(name) || ref.isWrite()) {
      const problem = globals.has(name) ? 'Écriture globale' : 'Référence inconnue';
      errors.push(problem + ' « ' + name + ' » dans src/' + source.name + ' L' + source.line);
    }
  }
  if (errors.length) throw Error(errors.join('\n'));

  const graph = new Map();
  for (const scope of scopes) {
    for (const variable of scope.variables) {
      const id = variable.identifiers[0];
      if (!id) continue; // arguments implicite d'une fonction
      const from = origins[id.loc.start.line - 1].name;
      for (const ref of variable.references) {
        const to = origins[ref.identifier.loc.start.line - 1].name;
        if (to === from) continue;
        if (!graph.has(to)) graph.set(to, new Map());
        const imports = graph.get(to);
        if (!imports.has(from)) imports.set(from, new Set());
        imports.get(from).add(variable.name);
      }
    }
  }
  return graph;
}
