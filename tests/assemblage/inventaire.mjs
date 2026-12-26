import { readdirSync } from 'node:fs';

// Même périmètre pour les guides, les liens du site et la compilation des
// scripts publics. Un clone utilisé pour le rejeu peut contenir des archives.
const locaux = new Set(['node_modules', 'coverage', 'corpus', 'messages', 'baselines']);
const sources = new Set(['scripts', 'src', 'tests', 'styles', 'outils', 'docs']);

export function inventaire(root = new URL('../../', import.meta.url)) {
  const guides = [], fichiers = new Set();
  function scan(dir, publicable) {
    for (const file of readdirSync(new URL(dir, root), {withFileTypes:true})) {
      const nom = file.name;
      if (nom.startsWith('.') || locaux.has(nom) || nom.startsWith('Duralas-Corpus-')) continue;
      const path = dir + nom;
      if (file.isDirectory()) scan(path + '/', publicable && !sources.has(path));
      if (!file.isFile()) continue;
      if (nom.endsWith('.md')) guides.push(path);
      if (publicable) fichiers.add(path);
    }
  }
  scan('', true);
  const extension = suffixe => [...fichiers].filter(path => path.endsWith(suffixe));
  return {guides, fichiers, pages:extension('.html'), scripts:extension('.js')};
}
