import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Le test de galerie vérifie l'association des noms et des URL. Celui-ci
// contrôle les fichiers réels du dépôt, sans réseau ni extension du navigateur.
export function checkPortraits(folder, render) {
  const { portraits } = JSON.parse(readFileSync(new URL('../data/portraits.json', import.meta.url)));
  const paths = [...new Set(portraits.map(p => p.src).filter(src => src && !/^https:\/\//.test(src)))];
  if (!paths.length) throw Error('Aucun portrait local à contrôler');
  const images = paths.map((path, i) => {
    if (!/^(?:webp|art|uploads)\/[\w-]+\.(?:png|webp|jpg)$/.test(path))
      throw Error('Chemin de portrait inattendu • ' + path);
    const file = 'portrait-' + i + path.slice(path.lastIndexOf('.'));
    copyFileSync(new URL('../' + path, import.meta.url), join(folder, file));
    return '<img width="1" height="1" src="' + file + '">';
  });
  // Un fichier peut exister et ne pas être une image lisible. Contrôler sa
  // taille native et forcer sa lecture par le moteur graphique avant le bilan.
  const test = `window.addEventListener('load', () => {
    const images = Array.from(document.images);
    const ctx = document.createElement('canvas').getContext('2d');
    const invalid = [];
    for (const [i, image] of images.entries()) {
      try {
        if (!image.complete || !image.naturalWidth || !image.naturalHeight) throw Error();
        ctx.drawImage(image, 0, 0, 1, 1);
      } catch { invalid.push(i); }
    }
    document.body.textContent = invalid.length ? 'INVALID/' + invalid.join(',') : 'IMAGES_OK/' + images.length;
  });`;
  writeFileSync(join(folder, 'images.js'), test);
  const dom = render(`<!doctype html><meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src file:; img-src file:">
    <script src="images.js"></script><body>` + images.join('') + '</body>');
  const invalid = dom.match(/>INVALID\/([\d,]+)</);
  if (invalid) {
    const failed = invalid[1].split(',').map(i => paths[i]);
    throw Error('Portraits illisibles • ' + failed.slice(0, 10).join(', '));
  }
  if (!dom.includes('>IMAGES_OK/' + paths.length + '</body>')) throw Error('Contrôle des portraits incomplet');
  console.log('Chrome • ' + paths.length + ' fichiers de portraits locaux chargés et dessinés');
}
