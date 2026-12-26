import { deepStrictEqual, equal } from 'node:assert/strict';
import { snapshot } from '../tests/archive.mjs';

// Le corpus ne contient que des valeurs publiées. Après leur contrôle, rejouer
// la même copie avec « auto » dans les nœuds sources. Ne rien écrire sur disque.
function findText(post, value, published) {
  if (post.contains(value)) {
    // Une ancienne valeur barrée suivie d’une correction est un contenu riche.
    // Ne jamais l'aplatir pour les besoins d'un essai.
    if (value.querySelector('s,strike,del')) return null;
    if (value.childNodes.length === 1 && value.firstChild.nodeType === 3) return value.firstChild;
    throw Error('Format de vitesse non couvert');
  }
  // Pour les anciens bandeaux en texte, le strong n’existe plus après
  // restauration. Exiger une ligne unique portant le libellé et la valeur.
  const walker = post.ownerDocument.createTreeWalker(post, 4);
  const hits = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const plain = /^\s*vitesse[^:\n]{1,80}\s*:\s*/i.test(node.data);
    const split = /^\s*:\s*/.test(node.data) && /^\s*vitesse\b/i.test(node.previousSibling?.textContent || '');
    if ((plain || split) && node.data.split(':').at(-1).trim() === published) hits.push(node);
  }
  equal(hits.length, 1, 'Origine du bandeau de vitesse ambiguë');
  return hits[0];
}

export function verifyAuto(post, hud, row, sample, values) {
  const simulated = values.map((value, i) => {
    const published = sample.teams[i].published;
    const node = findText(post, value, published);
    if (!node) return false;
    const end = node.data.trimEnd();
    if (!published || !end.endsWith(published)) throw Error('Valeur de vitesse source différente');
    node.data = end.slice(0, -published.length) + 'auto';
    return true;
  });
  const restore = snapshot(post, row.postid);
  const opts = { fiche: row.fiche };
  equal(hud.enhancePost(post, opts), sample.cards.length, 'Effectif différent en mode auto');
  const banners = [...post.querySelectorAll('[data-fdc-team]')];
  equal(banners.length, sample.teams.length, 'Bandeau perdu en mode auto');
  for (const [i, banner] of banners.entries()) {
    const prev = sample.teams[i], current = hud.compare(banner);
    const requested = simulated[i];
    deepStrictEqual(current, requested ? { ...prev, automatic: true, published: 'auto' } : prev,
      'Groupe, membres ou somme modifiés en mode auto');
    if (!requested) continue;
    const available = current.total !== null;
    if (available && !current.members.length) throw Error('Somme sans membres');
    const expected = row.fiche ? undefined : available ? 'auto' : 'indisponible';
    equal(banner.dataset.calcul, expected, 'Mauvais état du calcul');
    equal(banner.querySelector('.vitesse').textContent.trim(), expected === 'auto' ? String(current.total) : 'auto',
      'Valeur affichée incohérente en mode auto');
  }
  const once = post.outerHTML;
  equal(hud.enhancePost(post, opts), sample.cards.length);
  equal(post.outerHTML, once, 'Deuxième lecture différente avec auto');
  hud.restore(post);
  restore();
}
