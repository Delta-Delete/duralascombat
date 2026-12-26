import { readFileSync, writeFileSync } from 'node:fs';

// Seules les références statiques sont concernées. Les requêtes à l’ouverture
// des galeries et du simulateur lisent déjà la révision effective du manifeste.
const pages = ['installation', 'joueurs', 'bestiaire', 'renforts', 'editeur', 'maintenance', 'simulateur', 'suivi-joueurs'];
const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

export function versionMoteur(revision) {
  if (typeof revision !== 'string' || !/^[\w.-]{1,80}$/.test(revision)) throw Error('Révision invalide');
  // Une publication de portraits seule ne change pas le code des aperçus.
  const version = revision.replace(/-p[a-f0-9]{16}$/, '');
  if (!version) throw Error('Version du moteur absente');
  return version;
}

// L’installateur doit aussi fonctionner depuis un fichier local. Seule la
// révision du modèle change, sans modifier les sujets ni le lanceur intégré.
function installation(page, version) {
  const marker = /^const revisionInitiale="[\w.-]+";$/gm;
  if (page.match(marker)?.length !== 1) throw Error('Révision initiale absente ou ambiguë dans installation/index.html');
  return page.replace(marker, 'const revisionInitiale="' + version + '";');
}

export function versionnerPage(name, page, version) {
  return name === 'installation' ? installation(page, version) : page.replace(/((?:src|href)="\.\.?\/(?:simulateur\/)?[\w-]+\.(?:js|css))(?:\?v=[\w.-]+)?"/g,
    (_, ref) => ref + '?v=' + version + '"');
}

if (import.meta.main) {
  const version = versionMoteur(JSON.parse(read('config.json')).revision);
  const write = process.argv[2] === '--write';
  const outdated = [];
  for (const name of pages) {
    const path = name + '/index.html';
    const page = read(path);
    const updated = versionnerPage(name, page, version);
    if (updated === page) continue;
    if (write) writeFileSync(new URL('../' + path, import.meta.url), updated);
    else outdated.push(path);
  }
  if (outdated.length) throw Error('Révision obsolète dans ' + outdated.join(', ') + '. Lancer npm run build.');
}
