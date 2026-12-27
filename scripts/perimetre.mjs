// Les index sont des copies anonymes locales. Le seul fichier permanent est
// la liste des rubriques retenues. Ne stocker ni titre ni corps des sujets.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseHTML } from 'linkedom';

const rubriques = JSON.parse(readFileSync(new URL('../tests/fixtures/rubriques.json',import.meta.url)));
const integer = n => Number.isSafeInteger(n) && n > 0;
const clean = node => node.textContent.trim().replace(/\s+/gu,' ');
const months = 'Jan Fév Mar Avr Mai Juin Juil Aoû Sep Oct Nov Déc'.split(' ');
const offsetKey = (id, offset) => String(id) + (offset ? 'p' + offset : '');

function recent(meta) {
  const match = /\b(\d{1,2}) (\S+) (20\d\d) - \d{1,2}:\d\d/.exec(meta);
  if (!match) throw Error('Date du dernier message indéterminée');
  const [,day,month,year] = match;
  const stamp = new Date(Date.UTC(+year,months.indexOf(month),+day));
  if (stamp.getUTCFullYear() !== +year || stamp.getUTCMonth() !== months.indexOf(month) || stamp.getUTCDate() !== +day)
    throw Error('Date invalide');
  return +year >= 2024;
}

export function parseIndex(key, html) {
  const forum = Number(key.split('p')[0]);
  const {document:doc} = parseHTML(html);
  const links = doc.head.querySelectorAll('link[rel="canonical"]');
  const canonical = links[0]?.getAttribute('href') || '';
  const settings = Array.from(doc.head.querySelectorAll('script'),n=>n.textContent).join('\n');
  const guest = [...settings.matchAll(/_userdata\["session_logged_in"\]\s*=\s*([^;]+);/g)];
  const user = [...settings.matchAll(/_userdata\["user_id"\]\s*=\s*([^;]+);/g)];
  if (guest.length !== 1 || guest[0][1].trim() !== '0' || user.length !== 1 || user[0][1].trim() !== '-1')
    throw Error('Index anonyme obligatoire');
  if (links.length !== 1 || !canonical.startsWith('https://www.lemondededuralas.org/f'+key+'-') ||
      !doc.querySelector('span.nav a[href^="/f'+forum+'-"]')) throw Error('Rubrique incohérente');
  const topics = [];
  let last = 0;
  for (const a of doc.querySelectorAll('a[href]')) {
    const href = a.getAttribute('href');
    const page = /^\/f(\d+)p(\d+)-/.exec(href);
    if (page && +page[1] === forum) last = Math.max(last,+page[2]);
    if (!a.classList.contains('topictitle')) continue;
    const cols = a.closest('tr')?.querySelectorAll(':scope > td');
    const id = /^\/t([1-9]\d*)-(?:[\p{L}\p{N}_-]|%[0-9a-f]{2})+$/iu.exec(href)?.[1];
    if (!id || !(cols?.length >= 7)) throw Error('Ligne de sujet invalide');
    if (/^(?:IMPORTANT|CRIÉE PUBLIQUE|ANNONCE)\s*:/iu.test(clean(cols[2]))) continue;
    if (!recent(clean(cols[cols.length-1]))) continue;
    const count = clean(cols[3]);
    if (!/^\d+$/.test(count)) throw Error('Nombre de réponses inconnu');
    const pages = Array.from(a.closest('tr').querySelectorAll('a[href]'),link=>{
      const found = /^\/t(\d+)p(\d+)-/.exec(link.getAttribute('href'));
      return found && found[1] === id ? +found[2] : 0;
    });
    if (Math.max(0,...pages) !== Math.floor(+count / 25)*25) throw Error('Pagination incohérente t'+id);
    topics.push({topic:+id,forum,messages:+count+1});
  }
  if (!Number.isSafeInteger(last) || last % 50 || last > 100000) throw Error('Pagination de rubrique invalide');
  return {last,topics};
}

export function indexForums(dir, forums = rubriques) {
  const topics = [];
  if (!forums.length || !forums.every(integer) || new Set(forums).size !== forums.length) throw Error('Rubriques invalides');
  let indexes = 0;
  for (const forum of forums) {
    for (let offset=0, end=0; offset<=end; offset+=50) {
      const key = offsetKey(forum,offset);
      try {
        const {last,topics:rows} = parseIndex(key,readFileSync(join(dir,key+'.html'),'utf8'));
        end = Math.max(last,end);
        topics.push(...rows);
        indexes++;
      } catch (e) { throw Error('f'+key+' • '+e.message); }
    }
  }
  const scope = {forums:forums.length,indexes,topics:topics.sort((a,b)=>a.topic-b.topic)};
  expectedPages(scope);
  return scope;
}

export function expectedPages({topics}) {
  const pages = new Map();
  if (!Array.isArray(topics) || !topics.length) throw Error('Aucun sujet');
  for (const {topic,forum,messages} of topics) {
    if (![topic,forum,messages].every(integer) || messages > 100000 || pages.has(String(topic)))
      throw Error('Sujet en double ou invalide');
    for (let offset=0; offset<messages; offset+=25) pages.set(offsetKey(topic,offset),forum);
  }
  return pages;
}

if (import.meta.main) {
  if (process.argv.length !== 3) throw Error('Indiquer le dossier local des index de rubriques');
  console.log(JSON.stringify(indexForums(process.argv[2])));
}
