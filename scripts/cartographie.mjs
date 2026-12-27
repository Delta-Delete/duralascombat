// Lecture locale des pages publiques du forum. Les critères de sélection
// sont indépendants du nombre de fiches produit par le moteur.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM, VirtualConsole } from 'jsdom';
import { createHash } from 'node:crypto';
import { publication, verifyPublic } from './regressions.mjs';
import { expectedPages } from './perimetre.mjs';
import { read, config, registry } from '../tests/helpers.mjs';

const base = 'https://delta-delete.github.io/duralascombat/';
const engine = read('moteur.js'), style = read('hud.css');
const start = new Function('document','location','window','DOMParser','fetch',engine);
const sha = value => createHash('sha256').update(value).digest('hex');
const ignored = 'blockquote,q,code,pre,form,script,style,textarea,.codebox,.quote,.spoiler,.signature,.signature_div,.post-signature,.sig,[hidden],[inert],[aria-hidden="true"],[data-fdc-ignore]';
const plain = s => s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/\s+/g,' ');
const values = 'strong.vitalité,span.vitalité,div.vitalité';
const list = (p,selector) => [...p.querySelectorAll(selector)].filter(n=>!n.closest(ignored));

// Un tour est une unité publiée, pas un sujet entier. Les signaux faibles
// restent dans une file à relire, sans améliorer artificiellement le taux.
export function signals(post) {
  const count = selector => list(post,selector).length;
  const hp = count(values), speed = count('strong.vitesse,span.vitesse,div.vitesse');
  const damage = count('strong.dégâts,span.dégâts,div.dégâts,strong.soin,span.soin,strong.soins,span.soins,strong.absorption,span.absorption');
  const versus = count('.combat-séparation,.bestiaire-séparation') > 0;
  const title = list(post,'.titre,.titrerace,.convergence > h1').map(el=>plain(el.textContent)).join(' ');
  const round = /\b(?:combats?|contre|vs|duel|arene|capture|apprivoisement|tour\s*\d|t\.?\s*\d+\b)/.test(title);
  const manual = count('.FdCBase,.FdCVahresh,.CV56,.dr56,[data-fdc]') > 0;
  if (manual) return 'personnalise';
  if ((hp >= 2 && speed && damage) || ((round || versus) && hp && (speed || damage)) ||
      (round && speed && damage && (versus || count('.bestiaire-champ') >= 2))) return 'structure';
  if (hp || versus || round || (speed && damage) || count('li.capacité_spéciale')) return 'indice';
  // Dépister aussi les tours rédigés en texte libre hors citations.
  if (/vitess?e/i.test(post.textContent) && /d[ée]g[âa]ts?/i.test(post.textContent)) {
    const copy = post.cloneNode(true);
    for (const n of copy.querySelectorAll(ignored)) n.remove();
    const text = plain(copy.textContent);
    if (/vitess?e\s*[:=;]/.test(text) && /degats?\s*[:=;]/.test(text)) return 'indice';
  }
  return 'autre';
}

export function classify({cards, partial, orphan}) {
  if (!cards) return 'natif';
  if (partial) return 'partiel';
  if (orphan) return 'aRelire';
  return 'sansAlerteDeLecture';
}

async function launch(w) {
  const doc = w.document, script = doc.createElement('script');
  Object.defineProperty(doc,'currentScript',{value:script});
  const fetch = async address => {
    const file = String(address);
    if (file.startsWith(base+'hud.css?')) return {ok:true,text:async()=>style};
    if (file.startsWith(base+'data/portraits.json?')) return {ok:true,json:async()=>registry};
    throw Error('Ressource hors du rejeu local');
  };
  start(doc,w.location,w,w.DOMParser,fetch);
  return script.duralasStart(base,config.revision);
}

export async function measure(page, html) {
  if (!/^[1-9]\d*(?:p[1-9]\d*)?$/.test(page)) throw Error('Nom de page invalide');
  const topic = Number(page.split('p')[0]);
  const url = 'https://www.lemondededuralas.org/t'+page+'-audit';
  // Aucun script de la capture ni aucune ressource externe ne sont chargés.
  const {window:w} = new JSDOM(html,{url,virtualConsole:new VirtualConsole()});
  try {
    const doc = w.document;
    verifyPublic(doc,page);
    const nav = list(doc,'span.nav a[href]').filter(a=>!a.closest('.postbody'))
      .map(a=>/^\/f(\d+)(?:p\d+)?(?:-|$)/.exec(a.pathname)?.[1]).filter(Boolean).map(Number);
    const forum = nav.at(-1);
    const result = {page,topic,forum,source:sha(html),rows:[]};
    if (!forum || topic === 556 || nav.some(n=>[2,67,46,342,332].includes(n))) {
      result.excluded = !forum ? 'rubrique inconnue' : 'hors combat';
      return result;
    }
    const candidates = [];
    for (const row of doc.querySelectorAll('tr.post[id]')) {
      const post = row.querySelector('.postbody');
      if (!post || post.closest('tr.post') !== row || !/^p[1-9]\d*$/.test(row.id) || row.closest('.postbody')) continue;
      const item = {post:Number(row.id.slice(1))};
      result.rows.push(item);
      try { item.date = publication(post); }
      catch { item.signal = 'sansDate'; continue; }
      if (item.date < '2024-01-01') { item.signal = 'ancien'; continue; }
      item.signal = signals(post);
      if (item.signal === 'structure' || item.signal === 'indice') candidates.push([post,item,post.outerHTML]);
    }
    if (!result.rows.length) throw Error('Aucun message identifié sur '+page);
    if (!candidates.length) return result;
    const active = await launch(w);
    for (const [post,item,original] of candidates) {
      const cards = list(post,'[data-fdc]');
      const warnings = list(post,'.fdc-warning-title').map(n=>n.textContent);
      item.cards = cards.length;
      item.lines = list(post,'[data-fdc] li').length;
      item.unknown = warnings.filter(x=>/état non renseigné/i.test(x)).length;
      item.partial = warnings.some(x=>/partiel|non convertie|balise invalide/i.test(x)) || cards.some(c=>c.hasAttribute('data-partial'));
      item.orphan = list(post,values).filter(n=>!n.closest('[data-fdc],[data-fdc-team],[data-fdc-loot]')).length;
      item.status = classify(item);
      if (active) w.DuralasHUD.restore(post);
      if (post.outerHTML !== original) throw Error('Restauration différente sur '+page+' #'+item.post);
    }
    return result;
  } finally { w.close(); }
}

function counts(items,key) {
  const result = {};
  for (const x of items) result[x[key]] = (result[x[key]] || 0) + 1;
  return result;
}

export function summarize(pages, decisions = []) {
  const ids = new Map(), duplicates = new Set(), conflicts = new Set();
  for (const {page,topic,forum,rows} of pages) for (const row of rows) {
    const item = {topic,forum,page,...row}, old = ids.get(item.post);
    if (old) {
      duplicates.add(item.post);
      if (['topic','forum','date','signal','status','cards','lines','partial','orphan','unknown'].some(k=>old[k] !== item[k]))
        conflicts.add(item.post);
      if (!old.page.includes('p') || page.includes('p')) continue;
    }
    ids.set(item.post,item);
  }
  const all = [...ids.values()].sort((a,b)=>a.post-b.post);
  // Les exclusions relues sont propres au bilan. Les garder visibles et
  // refuser toute adresse absente, modifiée ou déjà écartée pour conflit.
  const nonCombats = [], reviewed = new Set();
  for (const {post,topic,date,note} of decisions) {
    const item = ids.get(post);
    if (!item || item.topic !== topic || item.date !== date || item.signal !== 'structure' ||
        conflicts.has(post) || reviewed.has(post) || typeof note !== 'string' || !note.trim())
      throw Error('Décision de relecture invalide • #'+post);
    nonCombats.push({post,topic,date,note,page:item.page,forum:item.forum});
    reviewed.add(post);
  }
  const observations = all.filter(t=>t.status && !conflicts.has(t.post) && !reviewed.has(t.post));
  const tours = observations.filter(t=>t.signal === 'structure');
  const stats = rows => ({total:rows.length,topics:new Set(rows.map(t=>t.topic)).size,
    status:counts(rows,'status'),unknown:rows.filter(t=>t.unknown).length});
  const years = [...new Set(tours.map(t=>t.date.slice(0,4)))].sort();
  return {version:config.revision,engine:sha(engine),pages:pages.length,pageKeys:pages.map(p=>p.page),excluded:pages.filter(p=>p.excluded).length,
    posts:ids.size,duplicates:duplicates.size,conflicts:[...conflicts],signals:counts(all,'signal'),nonCombats,
    structured:stats(tours),years:Object.fromEntries(years.map(y=>[y,stats(tours.filter(t=>t.date.startsWith(y)))])),
    review:stats(observations.filter(t=>t.signal === 'indice')),observations};
}

export function report(pages, scope, decisions) {
  if (!scope) return summarize(pages,decisions);
  const wanted = expectedPages(scope), found = new Set();
  for (const {page,forum} of pages) {
    if (!wanted.has(page) || wanted.get(page) !== forum || found.has(page))
      throw Error('Page absente du périmètre, déplacée ou en double • '+page);
    found.add(page);
  }
  const missing = [...wanted.keys()].filter(k=>!found.has(k));
  const incomplete = new Set(missing.map(k=>+k.split('p')[0]));
  return {...summarize(pages,decisions),inventory:{forums:scope.forums,indexes:scope.indexes,
    topics:scope.topics.length,complete:scope.topics.length-incomplete.size,pages:wanted.size,missing}};
}

if (import.meta.main) {
  const [dir,index,review] = process.argv.slice(2);
  if (!dir || process.argv.length > 5) throw Error('Utilisation : cartographie.mjs captures [index.json [relecture.json]]');
  const scope = index ? JSON.parse(readFileSync(index,'utf8')) : null;
  const wanted = scope && expectedPages(scope);
  const names = readdirSync(dir).filter(f=>/^[1-9]\d*(?:p[1-9]\d*)?\.html$/.test(f) &&
    (!wanted || wanted.has(f.slice(0,-5)))).sort();
  if (!names.length) throw Error('Aucune page publique');
  const pages = [];
  for (const name of names) pages.push(await measure(name.slice(0,-5),readFileSync(join(dir,name),'utf8')));
  const decisions = review ? JSON.parse(readFileSync(review,'utf8')) : [];
  console.log(JSON.stringify(report(pages,scope,decisions),null,2));
}
