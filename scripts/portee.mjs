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

// Accès directs restants au ciblage hors de legacy/. Une exception porte
// sur un identifiant précis d’un fournisseur, jamais sur tout son fichier.
const targeting = new Map([
  ['legacy/adresses.js', new Map([
    ['withArchiveRules', new Set(['core/lecture.js'])],
    ['archiveHas', new Set([
      'abilities/anciennes.js', 'abilities/archives.js', 'detection/visibilite.js',
      'fighters/groupe.js', 'fighters/vaincus.js', 'teams/bandeau.js'
    ])]
  ])],
  ['legacy/ciblage.js', new Map([
    ['exactTurn', new Set([
      'abilities/lecture.js', 'fighters/protections.js', 'fighters/vaincus.js',
      'parser/combattant.js', 'portraits/homonymes.js', 'stats/lecture.js', 'stats/note-capture.js'
    ])]
  ])]
]);

export function checkAccess({ name, line }, provider, identifier) {
  if (!provider.startsWith('legacy/') || name.startsWith('legacy/')) return;
  // Les formats partagés ne doivent ni inclure ni lire de code historique.
  // Ailleurs, une directive d’assemblage ne donne pas accès aux identifiants.
  if (!name.startsWith('formats/')) {
    if (!identifier || !targeting.has(provider)) return;
    if (targeting.get(provider).get(identifier)?.has(name)) return;
  }
  throw Error('Dépendance interdite • src/' + name + ' L' + line + ' → src/' + provider +
    ' • ' + (identifier ?? '@include'));
}

// À comparer au graphe du moteur complet, jamais à celui du filtre seul.
export function unusedAccess(graph) {
  const unused = [];
  for (const [provider, symbols] of targeting) {
    for (const [symbol, readers] of symbols) {
      for (const reader of readers) {
        if (!graph.get(reader)?.get(provider)?.has(symbol)) unused.push(reader + ' → ' + provider + ' • ' + symbol);
      }
    }
  }
  return unused;
}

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
        const source = origins[ref.identifier.loc.start.line - 1];
        const to = source.name;
        if (to === from) continue;
        checkAccess(source, from, variable.name);
        if (!graph.has(to)) graph.set(to, new Map());
        const imports = graph.get(to);
        if (!imports.has(from)) imports.set(from, new Set());
        imports.get(from).add(variable.name);
      }
    }
  }
  checkCycles(graph);
  return graph;
}

// Une suite d’inclusions sans boucle peut encore contenir une dépendance
// circulaire entre identifiants. Identifier aussi les noms à déplacer.
function checkCycles(graph) {
  const done = new Set(), path = [];
  const active = new Map();
  function visit(file) {
    if (done.has(file)) return;
    if (active.has(file)) {
      const cycle = path.slice(active.get(file));
      const steps = cycle.map((from, i) => {
        const to = cycle[(i + 1) % cycle.length];
        const names = [...graph.get(from).get(to)].sort().join(', ');
        return 'src/' + from + ' → src/' + to + ' • ' + names;
      });
      throw Error('Dépendance circulaire entre sources\n' + steps.join('\n'));
    }
    active.set(file, path.length);
    path.push(file);
    for (const next of graph.get(file)?.keys() ?? []) visit(next);
    path.pop();
    active.delete(file);
    done.add(file);
  }
  for (const file of graph.keys()) visit(file);
}
