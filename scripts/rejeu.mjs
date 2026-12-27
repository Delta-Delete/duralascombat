// Ce processus ne lit que les fichiers scellés par le manifeste. Le code des
// messages reste inerte. Le seul programme exécuté est le bundle du dépôt.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { parentPort, workerData } from 'node:worker_threads';
import { JSDOM } from 'jsdom';
import { snapshot } from '../tests/archive.mjs';
import { verifyAuto } from './equipes-auto.mjs';

export const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const base = 'https://delta-delete.github.io/duralascombat/';
const config = JSON.parse(read('config.json'));
const css = read('hud.css');
const source = read('moteur.js');
const load = new Function('document', 'location', 'window', 'DOMParser', 'fetch', source);
const clean = text => String(text || '').replace(/\s+/gu, ' ').trim();

function collect(post, hud) {
  const cards = Array.from(post.querySelectorAll('[data-fdc]'), el => ({
    canonical: el.dataset.personnage,
    name: clean(el.querySelector('.fdc-head > strong')?.textContent) || el.dataset.personnage,
    stats: clean(el.querySelector('.fdc-stats')?.textContent),
    ko: el.dataset.ko || '', retired: el.dataset.retired || '',
    art: (el.querySelector('.fdc-art img,.fdc-original img')?.getAttribute('src') || '').split('?v=')[0],
    abilities: Array.from(el.querySelectorAll(':scope > ul > li,:scope > ol > li'), li => ({
      text: clean(li.textContent), state: li.dataset.fdcState || li.dataset.fdcLegacyState || ''
    })),
    // La liste directe ne suffit pas lorsqu’une capacité en contient d’autres.
    states: Array.from(el.querySelectorAll('li[data-fdc-state],li[data-fdc-legacy-state]'), li => [
      clean(li.textContent), li.dataset.fdcState || li.dataset.fdcLegacyState, li.getAttribute('aria-description')
    ]),
    loot: Array.from(el.querySelectorAll('[data-fdc-loot]'), n => clean(n.textContent))
  }));
  const teams = Array.from(post.querySelectorAll('[data-fdc-team]'), el => hud.compare(el));
  const warnings = Array.from(post.querySelectorAll('[data-fdc-legend] .fdc-warning-title'), n => n.textContent);
  return { cards, teams, warnings };
}

// Une restauration réussie ne suffit pas si le contenu a été modifié
// pendant la lecture. Cette liste indépendante sert de témoin au lecteur.
const protectedZones = [
  'blockquote','code','pre','q','textarea','form','script','style','template',
  '.signature','.sig','.postprofile','.quote','.quotecontent','.spoiler','.post-signature',
  '.signature_div','.postprofile-info','.bestiaire-fiche','.fiche-personnage','.profil',
  '.codebox','.code','.spoiler_content','.FdCCode','.FdCBase','.FdCVahresh','.CV56','.dr56',
  '.ny-carte-tcg','.ny-carte-front','.ny-carte-back','.blur','[data-fdc-ignore]',
  '[hidden]','[inert]','[aria-hidden="true" i]'
].join(',');

function preserveSource(post) {
  const anchors = [...post.querySelectorAll('a[href],img[src]')].map(node => {
    const attr = node.localName === 'img' ? 'src' : 'href';
    return [node,attr,node.getAttribute(attr)];
  });
  const zones = [...post.querySelectorAll(protectedZones)].map(node => [node,node.outerHTML]);
  return () => {
    for (const [node, attr, value] of anchors) {
      if (!post.contains(node) || node.getAttribute(attr) !== value)
        throw Error('lien ou image remplacé pendant le rendu');
    }
    for (const [node, html] of zones) {
      if (!post.contains(node) || node.outerHTML !== html)
        throw Error('zone protégée modifiée pendant le rendu');
    }
  };
}

async function replay(data, row, navigation) {
  const html = readFileSync(join(data.folder, row.file));
  if (sha(html) !== row.sha256) throw Error('empreinte HTML incorrecte');
  // Sans runScripts ni chargement de ressources jsdom.
  const { window } = new JSDOM(html.toString('utf8'), { url: 'https://www.lemondededuralas.org' + row.path });
  try {
    const { document, location } = window;
    const post = document.querySelector('#' + row.postid + ' .postbody');
    if (!post || sha(post.outerHTML) !== row.bodySha256) throw Error('DOM source différent');
    const script = document.createElement('script');
    document.head.append(script);
    Object.defineProperty(document, 'currentScript', { value: script });
    if (!navigation) script.setAttribute('data-simulateur', '');
    else for (const chain of data.nav[row.postid]) {
      const nav = document.createElement('span');
      nav.className = 'nav';
      for (const href of chain) {
        const a = document.createElement('a');
        a.className = 'nav';
        a.href = href;
        nav.append(a);
      }
      document.body.prepend(nav);
    }
    const restore = snapshot(post, row.postid);
    const verifySource = preserveSource(post);
    const opts = { fiche: row.fiche };
    // Le répertoire n'est pas archivé. Le statut ordinaire vient du manifeste.
    const fetch = async url => {
      if (String(url) === '/f332-fiche-de-statistiques' && row.fiche) {
        const link = '<a class="topictitle" href="/t' + row.topic + '">Fiche</a>';
        return {ok:true, text:async () => '<div class="topictitle"><h2 class="topic-title">' + link + '</h2></div>'};
      }
      if (String(url).startsWith(base + 'hud.css?')) return {ok:true, text:async () => css};
      if (String(url).startsWith(base + 'data/portraits.json?')) return {ok:true, json:async () => data.registry};
      throw Error('requête imprévue');
    };
    load(document, location, window, window.DOMParser, fetch);
    let hud;
    if (navigation) {
      const started = await script.duralasStart(base, config.revision);
      if (!started) {
        restore();
        return {cards:[], teams:[], warnings:[], skipped:true};
      }
      hud = window.DuralasHUD;
    } else {
      hud = script.duralasPreview(data.registry, base, config.revision);
      hud.enhancePost(post, opts);
    }
    // Une copie visuellement identique perd les événements du forum.
    verifySource();
    const once = post.outerHTML;
    const sample = collect(post, hud);
    if (hud.enhancePost(post, opts) !== sample.cards.length || post.outerHTML !== once)
      throw Error('deuxième lecture différente');
    const values = !navigation && sample.teams.length
      ? Array.from(post.querySelectorAll('[data-fdc-team]'), team => team.querySelector('.vitesse'))
      : null;
    hud.restore(post);
    restore();
    if (values) verifyAuto(post, hud, row, sample, values);
    return sample;
  } finally { window.close(); }
}

if (parentPort) {
  if (sha(source) !== workerData.engine) throw Error('bundle modifié pendant le contrôle');
  for (const row of workerData.rows) {
    try {
      const isolated = await replay(workerData, row, false);
      const forum = await replay(workerData, row, true);
      parentPort.postMessage({id: row.postid, isolated, forum});
    } catch (error) {
      parentPort.postMessage({id: row.postid, error: error.message.split('\n')[0].slice(0, 100)});
    }
    // Donner à jsdom la possibilité de libérer les documents fermés.
    await new Promise(resolve => setImmediate(resolve));
  }
}
