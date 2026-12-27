// Test manuel. Le lanceur effectivement installé sur le forum reste seul
// responsable de l’activation. Les ressources sont figées au démarrage.
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const forum = 'https://www.lemondededuralas.org';
const site = 'https://delta-delete.github.io/duralascombat/';
const duel = forum + '/t6920-duel-holith-vs-kyrn-vjaal-et-vladimir-caladan';
const files = new Map([
  ['config.json', 'application/json'],
  ['hud.js', 'text/javascript; charset=utf-8'],
  ['moteur.js', 'text/javascript; charset=utf-8'],
  ['hud.css', 'text/css; charset=utf-8'],
  ['styles/diagnostic.css', 'text/css; charset=utf-8'],
  ['data/portraits.json', 'application/json'],
  ['assets/vahresh.svg', 'image/svg+xml']
]);

export async function apercu(page, log = console.log) {
  const local = new Map();
  for (const [file, contentType] of files) {
    const body = readFileSync(new URL('../' + file, import.meta.url));
    local.set(site + file, { body, contentType });
  }
  const { revision } = JSON.parse(local.get(site + 'config.json').body);
  await page.route(site + '**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const asset = local.get(url.origin + url.pathname);
    const current = new URL(page.url());
    if (!asset || request.method() !== 'GET' || request.frame() !== page.mainFrame()
        || current.origin !== forum || !/^\/t\d+(?:p\d+)?(?:[-/]|$)/.test(current.pathname)) return route.fallback();
    // Un ancien manifeste ne doit pas produire un faux résultat de validation.
    if (url.pathname !== '/duralascombat/config.json' && !url.pathname.endsWith('.svg')
        && url.searchParams.get('v') !== revision) {
      log('Révision inattendue. Recharge le sujet dans cet onglet.');
      return route.abort();
    }
    await route.fulfill({ ...asset, headers: {
      'access-control-allow-origin': forum, 'cache-control': 'no-store'
    } });
    log(revision + ' · ' + url.pathname.slice('/duralascombat/'.length));
  });
}

if (import.meta.main) {
  const chrome = process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : { channel: 'chrome' };
  const browser = await chromium.launch({ ...chrome, chromiumSandbox: true, headless: false });
  try {
    const page = await browser.newPage({ viewport: null, serviceWorkers: 'block' });
    await apercu(page);
    console.log('Aperçu local dans cet onglet. Ferme-le après le contrôle. Le forum reste en ligne.');
    const closed = new Promise(resolve => page.once('close', resolve));
    await page.goto(duel, { waitUntil: 'domcontentloaded' });
    await closed;
  } finally {
    await browser.close();
  }
}
