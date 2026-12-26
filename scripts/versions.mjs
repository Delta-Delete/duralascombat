import { readFileSync, writeFileSync } from 'node:fs';

// Seules les références statiques sont concernées. Les requêtes à l’ouverture
// des galeries et du simulateur lisent déjà la révision effective du manifeste.
const pages = ['joueurs', 'bestiaire', 'renforts', 'editeur', 'maintenance', 'simulateur'];
const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const { revision } = JSON.parse(read('config.json'));
if (typeof revision !== 'string' || !/^[\w.-]{1,80}$/.test(revision)) throw Error('Révision invalide');
// Une publication de portraits seule ne change pas le code des aperçus.
const version = revision.replace(/-p[a-f0-9]{16}$/, '');
const write = process.argv[2] === '--write';
const outdated = [];
for (const name of pages) {
  const path = name + '/index.html';
  const page = read(path);
  const updated = page.replace(/((?:src|href)="\.\.?\/(?:simulateur\/)?[\w-]+\.(?:js|css))(?:\?v=[\w.-]+)?"/g,
    (_, ref) => ref + '?v=' + version + '"');
  if (updated === page) continue;
  if (write) writeFileSync(new URL('../' + path, import.meta.url), updated);
  else outdated.push(path);
}
if (outdated.length) throw Error('Révision obsolète dans ' + outdated.join(', ') + '. Lancer npm run build.');
