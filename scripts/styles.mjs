import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// L’ordre fait partie de la cascade. Les sources restent directement lisibles.
const order = ['base', 'vahresh', 'statistiques', 'capacites', 'portraits', 'equipes',
  'annotations', 'titres', 'legende', 'tournois-butin', 'protections'];
const types = {'.png':'image/png', '.svg':'image/svg+xml', '.woff2':'font/woff2'};
const project = fileURLToPath(new URL('../', import.meta.url));

export function assembleStyles(root = project) {
  const dir = join(root, 'styles');
  const expected = new Set(order.map(name => name + '.css'));
  // Chargée séparément sur demande, y compris sur une page sans HUD.
  expected.add('diagnostic.css');
  const panel = readFileSync(join(dir,'diagnostic.css'),'utf8');
  if (!panel.includes('[data-fdc-diagnostic]') || /@import|url\s*\(/i.test(panel))
    throw Error('La feuille diagnostic.css doit rester autonome et sans ressource externe.');
  const extra = readdirSync(dir, {recursive:true}).filter(f => /\.css$/i.test(f) && !expected.has(f));
  if (extra.length) throw Error('Styles non assemblés • ' + extra.join(', '));
  const css = order.map(name => readFileSync(join(dir, name + '.css'), 'utf8')).join('');
  return css.replace(/url\(([^)]*)\)/g, (_, value) => {
    const path = /^"\.\.\/(assets\/[a-z][a-z0-9-]*\.[a-z0-9]+)"$/.exec(value)?.[1];
    const type = path && types[extname(path)];
    if (!type) throw Error('Ressource CSS inattendue • ' + value.slice(0, 60));
    const bytes = readFileSync(join(root, path));
    if (!bytes.length) throw Error('Ressource vide • ' + path);
    // Ce décor n’est utile que pour Vahresh. Une modification du décor
    // change sa propre URL, indépendamment des publications de portraits.
    if (path === 'assets/vahresh.svg') {
      const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
      return 'url("' + path + '?v=' + hash + '")';
    }
    return 'url("data:' + type + ';base64,' + bytes.toString('base64') + '")';
  });
}

if (import.meta.main) {
  const path = join(project, 'hud.css');
  const css = assembleStyles();
  if (process.argv[2] === '--check') {
    if (readFileSync(path, 'utf8') !== css) throw Error('hud.css diffère des sources. Lancer npm run build.');
  } else if (process.argv.length === 2) writeFileSync(path, css);
  else throw Error('Option attendue • --check');
  console.log('hud.css • ' + order.length + ' sources • ' + Buffer.byteLength(css) + ' octets');
}
