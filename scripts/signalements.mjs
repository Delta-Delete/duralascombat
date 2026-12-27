// Lecture seule de deux dossiers distincts. Aucune page n’est téléchargée.
// Seules les coordonnées confirmées par une capture anonyme vont sur stdout.
import { readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM, VirtualConsole } from 'jsdom';
import { publication, referenceFile, references, verifyPublic } from './regressions.mjs';

const active = new Set(['à prendre','en cours','à examiner','à vérifier']);
const slug = text => text.trim().toLowerCase().replace(/[^\p{L}\p{N}_ -]/gu,'').replaceAll(' ','-');
const restricted = text => /\b(?:priv(?:e|ee)s?|reserve(?:e)?s?|confidentiel(?:le)?s?|non[- ]publi(?:c|que)s?|acces restreint|membres? uniquement|non accessible hors connexion|staralas)\b/
  .test(text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,''));
const marker = /^<!-- hud-public t([1-9]\d*(?:p[1-9]\d*)?)#([1-9]\d*) -->$/;
const full = /(?:^|[\s(<])https:\/\/www\.lemondededuralas\.org\/t([1-9]\d*(?:p[1-9]\d*)?)-[\p{L}\p{N}_.~-]+#p?([1-9]\d*)(?=$|[\s)>,.;!])/gu;

// Ignorer les exemples cités, blocs de code et commentaires ordinaires.
// Le marqueur machine est accepté uniquement sur une ligne à lui seul.
function markdown(root, file) {
  const path = join(root,file);
  if (realpathSync(path) !== path) throw Error('Lien symbolique refusé');
  const source = readFileSync(path,'utf8').replace(/<!--[\s\S]*?(?:-->|$)/g,
    comment => comment.startsWith('<!-- hud-public ') ? comment : '');
  let fence = '';
  return source.split(/\r?\n/).map(line => {
    const delimiter = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence) {
      if (delimiter?.startsWith(fence)) fence = '';
      return '';
    }
    if (delimiter) { fence = delimiter; return ''; }
    if (/^(?:\s*>| {4}|\t)/.test(line)) return '';
    return line.trim().replace(/`[^`]*`/g,'');
  });
}

// L’ancre du suivi délimite la section active d’un ancien dossier. Si elle
// est absente, ne reprendre que les rubriques de témoins et les marqueurs.
function sections(lines, anchor, stats) {
  const blocks = [{level:0,title:'',lines:[]}];
  for (const line of lines) {
    const heading = /^(#{1,6})\s+(.+)$/.exec(line);
    if (heading) blocks.push({level:heading[1].length,title:heading[2],lines:[]});
    else blocks.at(-1).lines.push(line);
  }
  if (anchor && blocks.filter(b => slug(b.title) === anchor).length !== 1) {
    stats.ambigus++;
    return [];
  }
  const parents = [];
  return blocks.flatMap(b => {
    while (parents.length && parents.at(-1).level >= b.level) parents.pop();
    b.target = anchor ? slug(b.title) === anchor || parents.at(-1)?.target :
      /^témoins?\b/i.test(b.title) || parents.at(-1)?.target;
    b.private = parents.at(-1)?.private || restricted(b.title + '\n' + b.lines.join('\n'));
    parents.push(b);
    if (anchor && !b.target) return [];
    const lines = b.target || !anchor && b.level <= 1 ? b.lines : b.lines.filter(line => line.includes('hud-public'));
    if (!lines.length) return [];
    if (b.private) { stats.reserves++; return []; }
    return [lines];
  });
}

function extract(lines, offer, stats, registered) {
  for (const line of lines) {
    const explicit = marker.exec(line);
    if (explicit) { offer(explicit[1],explicit[2]); continue; }
    if (line.includes('<!-- hud-public')) { stats.marqueursInvalides++; continue; }
    const links = [...line.matchAll(full)];
    for (const [,page,id] of links) offer(page,id);
    // Certains rapports répètent le premier numéro d’un lien dans une
    // série « #1, #2, #3 ». Exiger ce premier témoin et une seule page.
    const prose = line.replace(/\[[^\]]*\]\([^)]*\)|https?:\/\/\S+/g,'');
    for (const [series] of prose.matchAll(/#\d+(?:\s*,\s*#\d+)+/g)) {
      const ids = series.match(/\d+/g);
      if (links.length === 1 && links[0][2] === ids[0]) {
        for (const id of ids.slice(1)) offer(links[0][1],id);
      } else if (ids.some(id => !registered.has(+id))) stats.ambigus++;
    }
  }
}

function collect(root, stats, registered) {
  const candidates = new Map();
  function offer(page,id) {
    const [topic,offset='0'] = page.split('p');
    if (![topic,offset,id].every(n => Number.isSafeInteger(+n))) { stats.ambigus++; return; }
    const post = +id;
    if (candidates.has(post)) {
      if (candidates.get(post)?.page === page) stats.doublons++;
      else if (candidates.get(post)) { candidates.set(post,null); stats.ambigus++; }
    } else candidates.set(post,{topic:+topic,post,page});
  }
  const list = markdown(root,'SUIVI.md');
  const current = '## corrections et vérifications';
  const scoped = list.some(line => line.toLowerCase() === current);
  let selected = !scoped;
  for (const line of list) {
    if (scoped && /^## /.test(line)) selected = line.toLowerCase() === current;
    if (!selected || !line.startsWith('|')) continue;
    const [,cause,,state,action] = line.split('|').map(s => s.trim().replaceAll('**',''));
    if (!active.has(state?.toLowerCase())) continue;
    stats.dossiers++;
    if (restricted(cause) || restricted(action || '')) { stats.reserves++; continue; }
    const links = [...cause.matchAll(/\]\(((?:audits|signalements)\/[a-zA-Z0-9_-]+\.md)(?:#([^\s)]+))?\)/g)];
    if (links.length !== 1) { stats.ambigus++; continue; }
    const [,file,part] = links[0];
    let anchor, report;
    try {
      anchor = decodeURIComponent(part || '');
      report = markdown(root,file);
    } catch { stats.rapportsInaccessibles++; continue; }
    for (const block of sections(report,anchor,stats)) extract(block,offer,stats,registered);
  }
  return [...candidates.values()].filter(row => {
    if (!row) return false;
    if (!registered.has(row.post)) return true;
    if (registered.get(row.post) === row.topic) stats.dejaSuivis++;
    else stats.ambigus++;
    return false;
  });
}

export function scan(directory, pages, file = referenceFile) {
  const registered = new Map(references(readFileSync(file,'utf8')).map(row => [row.post,row.topic]));
  const stats = {dossiers:0,rapportsInaccessibles:0,marqueursInvalides:0,reserves:0,ambigus:0,
    doublons:0,dejaSuivis:0,candidats:0,sansCapture:0,captureRefusee:0,dateIncertaine:0,avant2024:0,aObserver:0};
  const candidates = collect(realpathSync(directory),stats,registered);
  stats.candidats = candidates.length;
  const rows = [];
  for (const [page,group] of Object.entries(Object.groupBy(candidates,r => r.page))) {
    let source;
    try {
      if (pages) source = readFileSync(join(pages,page + '.html'),'utf8');
    } catch { /* Une capture absente n’autorise aucune déduction. */ }
    if (!source) { stats.sansCapture += group.length; continue; }
    const {window} = new JSDOM(source,{virtualConsole:new VirtualConsole()});
    try {
      const doc = window.document;
      try { verifyPublic(doc,page); }
      catch { stats.captureRefusee += group.length; continue; }
      for (const row of group) {
        const posts = doc.querySelectorAll('tr.post#p' + row.post + ' .postbody');
        if (posts.length !== 1) { stats.ambigus++; continue; }
        let date;
        try { date = publication(posts[0]); }
        catch { stats.dateIncertaine++; continue; }
        if (date < '2024-01-01') { stats.avant2024++; continue; }
        rows.push(row);
      }
    } finally { window.close(); }
  }
  stats.aObserver = rows.length;
  return {rows:rows.sort((a,b) => a.post - b.post),stats};
}

if (import.meta.main) {
  try {
    const args = process.argv.slice(2);
    if (![1,2].includes(args.length)) throw Error('Arguments');
    const {rows,stats} = scan(...args);
    console.error(JSON.stringify(stats));
    console.log(JSON.stringify(rows));
    if (stats.rapportsInaccessibles || stats.marqueursInvalides) process.exitCode = 1;
  } catch {
    console.error('Collecte impossible • node scripts/signalements.mjs <coordination> [pages]');
    process.exitCode = 1;
  }
}
