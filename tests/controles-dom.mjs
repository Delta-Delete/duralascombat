// Ce même bloc tourne sous LinkeDOM et sous Chrome, sans appel au forum.
export function controlesDOM(document, hud, mesure = false) {
  function check(condition, message) {
    if (!condition) throw new Error(message);
  }
  const cap = '<br><span class="bestiaire-champ">Capacités spéciales</span> : ';
  const vs = '<br><div class="combat-séparation">Contre</div><br>';
  const perso = (name, hp, speed) => '<strong class="humain">' + name + '</strong> : ' +
    '<strong class="vitalité">' + hp + '</strong><br>' +
    '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">' + speed + '</strong><br>' +
    '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">1344</strong>';
  const first = perso('Aube', '120', '23');
  const second = perso('Nuit', '85', '34');
  const title = '<div class="titre">Combat</div><br>';
  const team = '<em>Vitesse totale de l’équipe : <strong class="vitesse">auto</strong></em><br>';
  const item = '<li class="capacité_spéciale imblocable utilisée"><em>Élan</em> : Action.</li>';
  const suite = '<ul><li class="capacité_spéciale volée">Garde</li></ul>';
  const html = title + team + first + cap + item + suite + '<br>' + second + vs + perso('Orage', '150', '50');
  let total = 0;
  function verify(text, expected, inspect) {
    const post = document.createElement('div');
    post.className = 'postbody';
    post.innerHTML = '<div>' + text + '</div>';
    document.body.replaceChildren(post);
    const tree = [post, ...post.querySelectorAll('*')].map(n => [n, Array.from(n.childNodes)]);
    const before = post.outerHTML;
    const count = hud.enhancePost(post);
    check(count === expected, 'Scénario ' + (total + 1) + ' • ' + count + ' fiches au lieu de ' + expected);
    const rendered = post.outerHTML;
    check(hud.enhancePost(post) === expected && rendered === post.outerHTML, 'Second passage différent');
    inspect?.(post, [...post.querySelectorAll('[data-fdc]')]);
    hud.restore(post);
    const after = post.outerHTML;
    if (after !== before) {
      let i = 0;
      while (before[i] === after[i]) i++;
      throw new Error('Restauration différente au scénario ' + (total + 1) + ', position ' + i +
        ', texte attendu ' + before.slice(i, i + 75) + ', texte obtenu ' + after.slice(i, i + 75));
    }
    check(tree.every(([n, kids]) => kids.length === n.childNodes.length &&
      kids.every((child, j) => child === n.childNodes[j])), 'Nœud remplacé à la restauration');
    total++;
  }
  for (const attr of ['class="spoiler"', 'class="ny-carte-tcg"', 'class="signature"', 'hidden',
    'aria-hidden="true"', 'style="display:none"', 'data-fdc-ignore']) {
    verify('<div ' + attr + '>' + html + '</div>', 0);
  }
  verify(title.replace('Combat', 'Le vaccin contre le rhume') + first + '<br>' + second, 0);
  verify(html, 3, (post, [a]) => {
    check(post.querySelector('[data-fdc-team] .vitesse')?.textContent === '57', 'Somme automatique');
    const states = [...a.querySelectorAll('li')].map(n => n.dataset.fdcState).join('/');
    check(states === 'shield-used/stolen', 'États et propriétaire des listes consécutives');
    check(post.querySelectorAll('[data-fdc-legend]').length === 1, 'Une légende par message');
  });
  verify(html.replace('>auto<', '>731<'), 3, post => {
    check(post.querySelector('[data-fdc-team] .vitesse')?.textContent === '731', 'Valeur manuelle remplacée');
  });
  verify(title + team + first + vs.replace('class=', 'hidden class=') + second, 2, post => {
    check(post.querySelector('[data-calcul="indisponible"]'), 'Total tronqué sur séparateur caché');
  });
  verify(title + first + cap + '<br>* <em>Garde</em> : Effet. [Bloquée]' + vs + second, 2, (post, [a]) => {
    check(a.querySelector('li')?.dataset.fdcState === 'blocked', 'Ancien état bloqué');
  });
  verify(title + first + '<br><u>Butin ?</u> <a href="/os">Os</a>' + vs + second, 2, post => {
    check(post.querySelector('[data-fdc-loot] a')?.getAttribute('href') === '/os', 'Lien du butin');
  });
  const sizes = [320, 375, 420, 421, 550, 595, 596, 730, 810];
  const complex = perso('Avatar de la guerrière de Magnésie', '<s>2875</s> → 2300 (météo glaciale)', '183');
  verify(title + complex + vs + second, 2, (post, [a]) => {
    check(a.querySelector('.dégâts')?.textContent === '1344', 'Perte de la valeur des dégâts');
    if (!mesure) return;
    const summary = post.querySelector('summary');
    summary.focus();
    check(document.activeElement === summary, 'Légende inaccessible au clavier');
    for (const width of sizes) {
      // Le banc de mesure ne doit pas écrire sur le message à restaurer.
      document.body.style.width = width + 'px';
      for (const card of post.querySelectorAll('[data-fdc]')) {
        const head = card.querySelector('.fdc-head');
        check(head.offsetWidth > 0 && head.scrollWidth <= head.clientWidth + 1, 'Débordement à ' + width + ' px');
        check(getComputedStyle(head.querySelector('strong')).color === 'rgb(135, 101, 43)', 'Couleur du forum modifiée');
      }
    }
    document.body.removeAttribute('style');
  });
  return { scenarios:total, widths:mesure ? sizes.length : 0 };
}
