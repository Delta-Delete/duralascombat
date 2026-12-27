import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { checkPortraits } from './portraits-chrome.mjs';
import { controlesDOM, scenariosAttendus } from '../tests/controles-dom.mjs';

// Le contrôle standard reste utilisable localement sans navigateur.
// Le job Linux de GitHub Actions et la commande explicite exigent Chrome.
const explicit = process.argv.includes('--required');
const required = explicit || process.env.GITHUB_ACTIONS === 'true' || !!process.env.CHROME_BIN;
const chrome = process.env.CHROME_BIN || 'google-chrome';
let version;
try {
  version = execFileSync(chrome, ['--version'], { encoding: 'utf8', timeout: 10000 }).trim();
} catch (error) {
  if (required || error.code !== 'ENOENT') throw error;
  console.log('Chrome absent • vérifications Node seules. Pour tester le rendu, définir CHROME_BIN et utiliser npm run test:chrome.');
  process.exit(0);
}

const folder = mkdtempSync(join(tmpdir(), 'duralas-hud-'));
try {
  const page = join(folder, 'controle.html');
  for (const file of ['moteur.js', 'hud.css']) {
    copyFileSync(new URL('../' + file, import.meta.url), join(folder, file));
  }
  // Aucun accès à Dùralas, aucun portrait distant, aucun profil utilisateur.
  const source = `<!doctype html><meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src file:; style-src file: 'unsafe-inline'; font-src data:; img-src data:">
    <style>.postbody .humain { color: rgb(135,101,43) } .limite-masquee { opacity:0 }</style>
    <link rel="stylesheet" href="hud.css">
    <script data-simulateur src="moteur.js"></script>
    <body><script src="mesure.js"></script></body>`;
  const test = `${controlesDOM.toString()}
    try {
      const start = document.querySelector('script[data-simulateur]');
      const hud = start.duralasPreview({version:1, portraits:[]}, 'https://hud.invalid/', 'test');
      const result = controlesDOM(document, hud, true);
      document.body.textContent = 'HUD_OK/' + result.scenarios + '/' + result.widths;
    } catch (error) {
      document.body.textContent = 'HUD_ERROR/' + error.message + ' ' + error.stack;
    }`;
  function render(html) {
    writeFileSync(page, html);
    return execFileSync(chrome, [
      '--headless', '--disable-background-networking', '--no-first-run',
      '--user-data-dir=' + join(folder, 'profil'), '--dump-dom', pathToFileURL(page).href
    ], { encoding: 'utf8', timeout: 45000, stdio: ['ignore', 'pipe', 'pipe'] });
  }
  writeFileSync(join(folder, 'mesure.js'), test);
  const dom = render(source);
  if (!dom.includes('>HUD_OK/' + scenariosAttendus + '/9</body>')) {
    throw Error('Contrôle Chrome incomplet • ' + dom.slice(-950));
  }
  console.log(version + ' • ' + scenariosAttendus + ' scénarios réversibles, 9 largeurs de 320 à 810 px');
  // Un clone partiel sans images peut encore servir à contrôler le moteur.
  // La CI et la commande de validation Chrome exigent le jeu complet.
  if (explicit || process.env.GITHUB_ACTIONS === 'true' || existsSync(new URL('../webp/', import.meta.url)))
    checkPortraits(folder, render);
  else console.log('Clone sans images • contrôle des fichiers de portraits non exécuté.');
} finally {
  rmSync(folder, { recursive: true, force: true, maxRetries: 3 });
}
