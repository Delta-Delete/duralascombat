import { readFileSync } from 'node:fs';
import { parseHTML } from './dom.mjs';

export const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
export const config = JSON.parse(read('config.json'));
export const registry = JSON.parse(read('data/portraits.json'));
const initialize = new Function('document', 'location', read('moteur.js'));

// Nouvel état par moteur pour isoler les réglages et les cartes déjà traitées.
export function preview(data = registry, path = '/t999-test') {
  const { document } = parseHTML('<html><head></head><body></body></html>');
  const location = new URL(path, 'https://forum.invalid/');
  const script = document.createElement('script');
  script.setAttribute('data-simulateur', '');
  document.head.append(script);
  Object.defineProperties(document, {
    currentScript: {value: script},
    location: {value: location}
  });
  initialize(document, location);
  const hud = script.duralasPreview(data, 'https://hud.invalid/', config.revision);
  return { document, hud };
}

export function message(document, html, id = 1000) {
  document.body.innerHTML = '<div id="p' + id + '" class="post"><div class="postbody">' +
    '<div>' + html + '</div></div></div>';
  return document.querySelector('.postbody');
}
