// Le registre contient des mesures et des empreintes. Les messages du forum
// restent dans un dossier de captures publiques, hors du dépôt.
import { readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { JSDOM, VirtualConsole } from 'jsdom';
import { snapshot } from '../tests/archive.mjs';
import { read, registry } from '../tests/helpers.mjs';

export const referenceFile = fileURLToPath(new URL('../tests/fixtures/regressions.json', import.meta.url));
const sha = text => createHash('sha256').update(text).digest('hex');
const metrics = ['cards','lines','ko','retired','portraits','banners','unknown','invalid'];
const number = n => Number.isSafeInteger(n) && n > 0;
const byPost = (a,b) => a.post - b.post;
const keys = (value, fields) => !!value && typeof value === 'object' && !Array.isArray(value) &&
  fields.length === Object.keys(value).length && fields.every(key => Object.hasOwn(value,key));

function check(valid, error) {
  if (!valid) throw Error(error);
}

function absoluteDate(date) {
  return typeof date === 'string' && /^20\d\d-\d\d-\d\d$/.test(date) &&
    Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0,10) === date;
}

function validate(rows, mode) {
  const fields = ['topic','post','page'];
  if (mode !== 'observer') fields.push('expected');
  if (mode === 'verifier') fields.push('date','source','render');
  check(Array.isArray(rows) && rows.length, 'Lot vide ou illisible');
  const seen = new Set();
  for (const row of rows) {
    check(keys(row, fields) && number(row.topic) && number(row.post), 'Adresse ou champs invalides');
    const page = typeof row.page === 'string' && /^([1-9]\d*)(?:p([1-9]\d*))?$/.exec(row.page);
    check(page && +page[1] === row.topic && (!page[2] || number(+page[2])), 'Page incorrecte');
    check(!seen.has(row.post), 'Message en double #' + row.post);
    seen.add(row.post);
    if (mode !== 'observer') {
      const e = row.expected;
      check(keys(e,metrics) && metrics.every(k => Number.isSafeInteger(e[k]) && e[k] >= 0) &&
        e.cards > 0 && e.ko + e.retired <= e.cards && e.portraits <= e.cards && e.invalid <= e.cards,
        'Attentes invalides #' + row.post);
    }
    if (mode === 'verifier') {
      check(absoluteDate(row.date) && row.date >= '2024-01-01' && [row.source,row.render].every(v => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v)),
        'Date ou empreinte invalide #' + row.post);
    }
  }
}

export function references(raw) {
  const data = JSON.parse(raw);
  check(keys(data,['version','references']) && data.version === 1, 'Format de registre inconnu');
  validate(data.references,'verifier');
  return data.references;
}

export function publication(post) {
  const table = post.parentElement.closest('table');
  const stamps = table?.rows[0]?.cells[0]?.querySelectorAll(':scope > span.postdetails:not(.poster-profile)');
  const stamp = stamps?.[0], date = stamp?.lastChild;
  check(table?.parentElement?.parentElement === post.closest('tr.post') &&
    stamps?.length === 1 && date?.nodeType === 3 && date.previousSibling?.matches('img') &&
    stamp.firstElementChild?.matches('img') && date.previousSibling !== stamp.firstElementChild,
    'Bandeau du message absent ou ambigu');
  const match = /^(?:Lun|Mar|Mer|Jeu|Ven|Sam|Dim) (\d{1,2}) (\S+) (20\d\d) - (?:[01]?\d|2[0-3]):[0-5]\d$/.exec(date.data.trim());
  check(match, 'Date de publication non absolue ou illisible');
  const month = 'Jan Fév Mar Avr Mai Juin Juil Aoû Sep Oct Nov Déc'.split(' ').indexOf(match[2]) + 1;
  const iso = [match[3],String(month).padStart(2,'0'),match[1].padStart(2,'0')].join('-');
  check(absoluteDate(iso), 'Date invalide');
  return iso;
}

// Les scripts et ressources des captures ne sont jamais exécutés ou chargés.
// Seul le moteur local est initialisé, avec une clé de cache fixe.
const initialize = new Function('document','location','window','DOMParser','fetch',read('moteur.js'));
export function verifyPublic(document, page) {
  const links = document.head.querySelectorAll('link[rel="canonical"]');
  check(links.length === 1 && /^https:\/\/www\.lemondededuralas\.org\/t(\d+(?:p\d+)?)(?:-|$)/.exec(links[0].href)?.[1] === page,
    'Lien canonique absent ou incorrect');
  const outside = Array.from(document.querySelectorAll('span.nav a[href]')).some(a =>
    !a.closest('.postbody') && /\bstaralas\b/.test((a.textContent+' '+a.getAttribute('href'))
      .toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')));
  check(!outside, 'Rubrique hors périmètre');
  const settings = Array.from(document.head.querySelectorAll('script'), n => n.textContent).join('\n');
  const guest = [...settings.matchAll(/_userdata\["session_logged_in"\]\s*=\s*([^;]+);/g)];
  const user = [...settings.matchAll(/_userdata\["user_id"\]\s*=\s*([^;]+);/g)];
  check(guest.length === 1 && guest[0][1].trim() === '0' && user.length === 1 && user[0][1].trim() === '-1',
    'Capture anonyme obligatoire');
}

function openPage(document, page) {
  verifyPublic(document,page);
  const script = document.createElement('script');
  script.dataset.simulateur = '';
  document.head.append(script);
  Object.defineProperty(document,'currentScript',{value:script});
  const w = document.defaultView;
  initialize(document,w.location,w,w.DOMParser,() => { throw Error('Requête imprévue'); });
  return script.duralasPreview(registry,'https://hud.invalid/','regression');
}

function measure(document, hud, row) {
  const posts = document.querySelectorAll('tr.post#p' + row.post + ' .postbody');
  check(posts.length === 1, 'Message absent ou ambigu');
  const post = posts[0], date = publication(post), source = sha(post.outerHTML);
  check(date >= '2024-01-01', 'Date antérieure à 2024');
  if (row.source) check(row.date === date && row.source === source, 'Capture modifiée');
  const restore = snapshot(post);
  const values = Array.from(post.querySelectorAll('.vitalité,.vitesse,.dégâts'), n => [n,n.textContent]);
  const protectedNodes = Array.from(post.querySelectorAll('code,pre,blockquote,dl.codebox,.signature'), n => [n,n.outerHTML]);
  const readOnce = () => hud.enhancePost(post,{fiche:false});
  const count = readOnce(), html = post.outerHTML;
  const total = selector => post.querySelectorAll(selector).length;
  check(count === total('[data-fdc]') && total('[data-fdc-legend]') === Number(count > 0), 'Fiches ou légende incohérentes');
  check(values.every(([n,text]) => post.contains(n) && n.textContent.includes(text)), 'Valeur de départ perdue');
  check(protectedNodes.every(([n,text]) => post.contains(n) && n.outerHTML === text), 'Zone protégée modifiée');
  const alerts = Array.from(post.querySelectorAll('.fdc-warning-title'),n => n.textContent);
  const expected = {
    cards:count, lines:total('[data-fdc] > ul > li,[data-fdc] > ol > li'),
    ko:total('[data-fdc][data-ko]'), retired:total('[data-fdc][data-retired]'),
    portraits:total('[data-fdc] .fdc-art img'), banners:total('[data-fdc-team]'),
    unknown:alerts.filter(s => s.endsWith(' · État non renseigné')).length,
    invalid:alerts.filter(s => s.endsWith(' · Balise invalide')).length
  };
  const other = alerts.length - expected.unknown - expected.invalid;
  check(readOnce() === count && post.outerHTML === html, 'Deuxième lecture différente');
  hud.restore(post);
  try { restore(); } catch { throw Error('Restauration inexacte'); }
  if (!row.expected) return {...row,date,observed:expected,other};
  check(!other, 'Alerte de lecture non résolue');
  for (const k of metrics) {
    check(expected[k] === row.expected[k], k + ' attendu ' + row.expected[k] + ', obtenu ' + expected[k]);
  }
  // Les totaux seuls ne détectent ni un échange de propriétaire entre deux
  // effets, ni un changement de valeur à nombre constant de fiches.
  const render = sha(html);
  if (row.render) check(row.render === render, 'Rendu modifié à totaux constants');
  return {topic:row.topic,post:row.post,page:row.page,date,expected,source,render};
}

function replay(folder, rows) {
  const out = [];
  for (const [page,group] of Object.entries(Object.groupBy(rows, r => r.page))) {
    const file = join(folder,page + '.html');
    const {window} = new JSDOM(readFileSync(file,'utf8'), {
      url:'https://www.lemondededuralas.org/t' + page + '-rejeu', virtualConsole:new VirtualConsole()
    });
    try {
      const hud = openPage(window.document,page);
      for (const row of group) {
        try { out.push(measure(window.document,hud,row)); }
        catch (error) { throw Error('t' + page + ' #' + row.post + ' • ' + error.message); }
      }
    } finally { window.close(); }
  }
  return out.sort(byPost);
}

// Les références existantes restent dans leur ordre d’origine. Un import
// identique est sans effet. Un désaccord oblige à revoir le cas explicitement.
export function integrate(folder, batch, previous = []) {
  validate(batch,'importer');
  if (previous.length) validate(previous,'verifier');
  const known = new Map(previous.map(row => [row.post,row]));
  for (const row of batch) {
    const prior = known.get(row.post);
    if (!prior) known.set(row.post,row);
    else check(prior.topic === row.topic && prior.page === row.page &&
      metrics.every(k => prior.expected[k] === row.expected[k]), 'Référence existante différente #' + row.post);
  }
  const results = replay(folder,[...known.values()]);
  const existing = new Set(previous.map(row => row.post));
  return [...previous, ...results.filter(row => !existing.has(row.post))];
}

export function readBatch(input) {
  const batch = JSON.parse(readFileSync(input,'utf8'));
  if (Array.isArray(batch)) for (const row of batch) {
    if (typeof row?.page === 'string') row.page = row.page.replace(/^t/,'');
  }
  return batch;
}

export function observe(folder, batch) {
  validate(batch,'observer');
  return replay(folder,batch);
}

// L’orchestrateur donne uniquement les adresses actives et confirmées. Un
// ancien lot peut être rejoué, mais aucune de ses attentes ne peut changer.
export function review(folder, batch, {file = referenceFile, write = false, eligible} = {}) {
  const initial = readFileSync(file,'utf8');
  const previous = references(initial);
  if (eligible) {
    const allowed = new Map([...eligible,...previous].map(row => [row.post,row]));
    check(Array.isArray(batch) && batch.every(row => {
      const match = allowed.get(row?.post);
      return match && row.topic === match.topic && row.page === match.page;
    }), 'Attentes hors du suivi vérifié');
  }
  const results = integrate(folder,batch,previous);
  if (write && results.length > previous.length) {
    const content = '{"version":1,"references":[\n' + results.map(r => '  ' + JSON.stringify(r)).join(',\n') + '\n]}\n';
    references(content);
    const tmp = file + '.' + process.pid + '.tmp';
    writeFileSync(tmp,content,{flag:'wx'});
    try {
      check(readFileSync(file,'utf8') === initial, 'Registre modifié pendant le rejeu');
      renameSync(tmp,file);
    } catch (error) { unlinkSync(tmp); throw error; }
  }
  return {results, additions:results.length - previous.length};
}

export function run(args, file = referenceFile) {
  const [mode,folder,input] = args;
  check(['observer','importer','verifier'].includes(mode) && folder && (mode === 'verifier' || input) &&
    args.length === (mode === 'verifier' ? 2 : 3),
    'Usage • node scripts/regressions.mjs observer|importer <pages> <lot.json> ou verifier <pages>');
  if (mode === 'verifier') return replay(folder,references(readFileSync(file,'utf8')));
  const batch = readBatch(input);
  if (mode === 'observer') return observe(folder,batch);
  return review(folder,batch,{file,write:true}).results;
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const results = run(args);
  if (args[0] === 'observer') console.log(JSON.stringify(results,null,2));
  else console.log(results.length + ' tours publics vérifiés • ' + results.reduce((sum,r) => sum + r.expected.cards,0) + ' fiches');
}
