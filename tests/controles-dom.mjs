// Ce même bloc tourne sous LinkeDOM et sous Chrome, sans appel au forum.
export const scenariosAttendus = 30;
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
  const image = (w, h) => '<img style="width:' + w + 'px;height:' + h + 'px" alt="Écu" ' +
    'src="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 360 200%22/%3E">';
  const picture = '<div align="center">' + image(360, 200) + '</div><br>';
  for (const attr of ['class="spoiler"', 'class="ny-carte-tcg"', 'class="signature"', 'hidden',
    'aria-hidden="true"', 'style="display:none"', 'data-fdc-ignore']) {
    verify('<div ' + attr + '>' + picture + html + '</div>', 0, post => {
      if (mesure) check(getComputedStyle(post.querySelector('img')).maxWidth === 'none', 'Illustration protégée modifiée');
    });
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
  // La règle sous le Mirage est un nœud texte, y compris dans le navigateur.
  const rule = '____________________';
  const mirage = cap + '<br><ul><li class="capacité_spéciale"><em>Mirage</em> : Une image apparaît.</li></ul>' +
    '<br><strong class="invocation">Image d’Aube</strong> : <strong class="vitalité">50</strong><br>' +
    '<ul><li class="capacité_spéciale"><em>Mirage</em> : Subit les attaques.</li></ul>';
  const versusText = '<br>' + rule + '<br><br>' + second;
  const duel = title + team + first + mirage + versusText;
  verify(duel, 3, (post, [, copy]) => {
    const banner = post.querySelector('[data-fdc-team]');
    const divider = [...copy.parentNode.childNodes].find(n => n.nodeType === 3 && n.data === rule);
    check(divider && copy.dataset.fdcEffect === 'auxiliaire' && !copy.querySelector('.vitesse,.dégâts'),
      'Mirage ou séparateur déplacé');
    check(banner?.querySelector('.vitesse').textContent === '23' && hud.compare(banner).members.length === 1,
      'Le double ou le camp adverse modifie la vitesse');
    // Changer le contexte de la séparation après le premier calcul. Le texte
    // reste le même, sa visibilité dépend uniquement de ses ancêtres.
    const wrap = document.createElement('span');
    copy.before(wrap);
    while (wrap.nextSibling) wrap.append(wrap.nextSibling);
    check(hud.compare(banner).total === 23, 'Séparateur visible sous un parent neutre');
    wrap.setAttribute('aria-hidden', 'true');
    check(hud.compare(banner).total === null, 'Séparateur masqué retenu');
    wrap.removeAttribute('aria-hidden');
    wrap.className = 'spoiler';
    check(hud.compare(banner).total === null, 'Séparateur dans une zone réservée retenu');
    wrap.removeAttribute('class');
    if (mesure) {
      wrap.className = 'limite-masquee';
      check(hud.compare(banner).total === null, 'Séparateur masqué par le thème retenu');
      wrap.removeAttribute('class');
      const hidden = document.createElement('span');
      hidden.className = 'limite-masquee';
      hidden.textContent = 'Détail adverse';
      wrap.append(hidden);
      check(hud.compare(banner).total === 23, 'Détail masqué confondu avec la séparation');
      hidden.remove();
    }
    wrap.replaceWith(...wrap.childNodes);
    check(hud.compare(banner).total === 23, 'Calcul non rétabli');
  });
  verify(duel.replace('>auto<', '>731<'), 3, post => {
    check(post.querySelector('[data-fdc-team] .vitesse')?.textContent === '731', 'Vitesse manuelle du Mirage');
  });
  verify(title + team + first + versusText, 2, post => {
    check(post.querySelector('[data-calcul="indisponible"]'), 'Soulignés sans Mirage pris pour une frontière');
  });
  verify(title + first + cap + '<br>* <em>Garde</em> : Effet. [Bloquée]' + vs + second, 2, (post, [a]) => {
    check(a.querySelector('li')?.dataset.fdcState === 'blocked', 'Ancien état bloqué');
  });
  verify(title + first + '<br><u>Butin ?</u> <a href="/os">Os</a>' + vs + second, 2, post => {
    check(post.querySelector('[data-fdc-loot] a')?.getAttribute('href') === '/os', 'Lien du butin');
  });
  const sizes = [320, 375, 420, 421, 550, 595, 596, 730, 810];
  // Lignes utilisées, butins, libellés de légende et longues identités.
  function fits(n, label, width) {
    check(n && n.clientWidth > 0 && n.scrollWidth <= n.clientWidth + 1,
      label + ' à ' + width + ' px (' + n?.scrollWidth + '/' + n?.clientWidth + ')');
  }
  // Le forum emploie aussi la classe « dégâts » pour le soin et l’absorption.
  const protectedStats = first.replace('"vitalité"', '"vitalité all"')
    .replace('"vitesse"', '"vitesse anti-bonus"').replace('"dégâts"', '"dégâts anti-malus"');
  const support = second.replace('Dégâts', 'Soins') + '<br>' +
    perso('Orage', '150', '50').replace('Dégâts', 'Absorption');
  verify(title + protectedStats + vs + support, 3, (post, [a]) => {
    const wards = [...a.querySelectorAll('.fdc-ward')];
    check(wards.map(w => w.dataset.ward).join('/') === 'closed/upper/open', 'Protections des trois valeurs');
    const labels = [...post.querySelectorAll('.fdc-absorption-label')];
    check(labels.map(n => n.textContent.trim()).join('/') === 'Soins/Absorption', 'Libellés des actions');
    if (!mesure) return;
    document.body.style.width = '320px';
    const panel = post.querySelector('details');
    panel.open = true;
    const values = panel.querySelector('.fdc-values');
    const icons = wards.map((ward, i) => {
      const icon = getComputedStyle(ward, '::after').backgroundImage;
      const key = values.querySelector(['.fdc-v', '.fdc-s', '.fdc-d'][i]);
      check(icon !== 'none' && icon === getComputedStyle(key, '::before').backgroundImage,
        'Pictogramme différent entre protection et légende');
      return icon;
    });
    check(new Set(icons).size === 3, 'Pictogrammes de statistiques confondus');
    for (const n of [...labels.map(label => label.parentElement), values.querySelector('.fdc-soin'),
      values.querySelector('.fdc-absorption')]) {
      check(n && getComputedStyle(n, '::before').display === 'none', 'Icône de dégâts sur soin ou absorption');
    }
    fits(post, 'Protections et actions', 320);
    fits(values, 'Légende des actions', 320);
    document.body.removeAttribute('style');
  });
  const many = ['', 'imblocable', 'inactive', 'imblocable inactive', 'utilisée',
    'imblocable utilisée', 'bloquée', 'volée'].map(c =>
    '<li class="capacité_spéciale ' + c + '"><em>Charge</em> : Effet.</li>').join('');
  const wide = image(900, 500);
  const banner = '<br><a href="/effet">' + wide + '</a>';
  verify(title + first + cap + '<ul>' + many + '</ul>' + banner + vs + second, 2, (post, [a]) => {
    check(a.querySelectorAll('li[aria-description]').length === 8, 'États accessibles');
    check(a.querySelectorAll('li[tabindex="0"]').length === 2, 'Tabulations des lignes réduites');
    if (!mesure) return;
    const used = a.querySelector('li[data-fdc-state="used"]');
    used.focus();
    check(document.activeElement === used && getComputedStyle(used).textDecorationLine === 'none',
      'Lecture de la ligne utilisée au clavier');
    const panel = post.querySelector('details');
    for (const width of sizes) {
      document.body.style.width = width + 'px';
      fits(post, 'Bannière liée entre la fiche et le séparateur', width);
      fits(panel.querySelector('summary'), 'Rappel fermé', width);
      panel.querySelector('summary').click();
      check(panel.open, 'Ouverture de la légende');
      fits(panel.querySelector('.fdc-states'), 'Légende complète', width);
      panel.querySelector('summary').click();
    }
    document.body.removeAttribute('style');
  });
  const loot = '<br><u>Butin ?</u> <a href="/butin">' + 'Fragment'.repeat(12) + wide + '</a>';
  const illustrated = title.replace('Combat', 'Combat ' + wide) + wide +
    perso('Orage'.repeat(15) + wide, '30000 ' + wide, '5000') + cap +
    '<ul><li class="capacité_spéciale"><em>Élan ' + wide + '</em> : <a href="/elan">' + wide + '</a></li>' +
    '<li class="capacité_spéciale"><em>Écho</em> : Effet. <span class="efface"><b>[Volée]</b></span></li>' +
    '<li class="capacité_spéciale"><em>Feu</em> : Effet. <span class="attenue">[Bloquée]</span></li></ul>';
  const opacity = '<style>.efface{opacity:0}.attenue{opacity:.5}</style>';
  verify(illustrated + loot + vs + second + opacity, 2, (post, [a]) => {
    check(post.querySelector('[data-fdc-loot] a')?.textContent === 'Fragment'.repeat(12), 'Nom du butin');
    const pictures = post.querySelectorAll('[data-fdc-title] img, .fdc-head img, [data-fdc-state] img, [data-fdc-loot] img');
    check(pictures.length === 6 && a.querySelector('a[href="/elan"] img'), 'Illustration ou lien perdu');
    if (!mesure) return;
    const states = [...a.querySelectorAll('li')].map(n => n.dataset.fdcState).join('/');
    check(states === 'normal/normal/blocked', 'Opacité des marqueurs de capacité');
    for (const width of sizes) {
      document.body.style.width = width + 'px';
      fits(a.querySelector('.fdc-head'), 'Nom sans espaces', width);
      fits(post.querySelector('[data-fdc-loot]'), 'Lien de butin', width);
      fits(post, 'Message avec illustrations', width);
      for (const img of pictures) {
        const owner = img.closest('[data-fdc-title], .fdc-head > strong, .fdc-stats, [data-fdc-state], .fdc-loot-content');
        fits(owner, 'Illustration dans ' + owner.className, width);
        const frame = owner.getBoundingClientRect(), rect = img.getBoundingClientRect();
        check(rect.width > 0 && rect.left >= frame.left - 1 && rect.right <= frame.right + 1,
          'Illustration hors de sa ligne à ' + width + ' px');
      }
    }
    document.body.removeAttribute('style');
  });
  verify(title + first + vs + second, 2, (post, [a]) => {
    if (!mesure) return;
    const name = a.querySelector('.fdc-head > strong'), stats = a.querySelector('.fdc-stats');
    for (const width of sizes.filter(w => w >= 550)) {
      document.body.style.width = width + 'px';
      const n = name.getBoundingClientRect(), s = stats.getBoundingClientRect();
      check(n.right <= s.left && s.top < n.bottom && n.top < s.bottom, 'Retour prématuré des stats à ' + width);
    }
    document.body.removeAttribute('style');
  });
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
  // Sur les deux formats, une statistique masquée doit rester native et
  // invisible même quand un second acteur apporte un triplet complet.
  for (const attr of ['hidden', 'style="opacity:0"', 'style="font-size:0px"', 'style="display:none"']) {
    const old = name => name + ' : <font color="green">390</font><br>Vitesse : <font color="orange">90</font><br>Dégâts : <font color="red">33</font>';
    for (const [left, right, token] of [[first, second, 'class="vitesse"'], [old('Aube'), old('Nuit'), 'color="orange"']]) {
      const altered = left.replace(token, token + ' id="masked" ' + attr);
      verify(title + altered + '<br>' + right, 0, post => {
        const node = post.querySelector('#masked');
        check(node && !node.closest('[data-fdc]'), 'Valeur masquée déplacée');
        if (mesure) {
          const css = getComputedStyle(node);
          check(css.display === 'none' || css.opacity === '0' || css.fontSize === '0px', 'Valeur redevenue visible');
        }
      });
    }
  }
  // Le juge place ses encarts en absolu et pilote lui-même le survol. Le mode
  // --dump-dom de Chrome ne déplace pas la souris, on reproduit son état ouvert.
  const rules = '<style>.Yeux-Juge{position:relative}.texte-cache{position:absolute;top:23px;' +
    'width:230px;padding:10px;visibility:hidden;opacity:0;transform:translateX(-50%);z-index:10}' +
    '.Yeux-Juge:is(:hover,[data-lecture]) .texte-cache{visibility:visible;opacity:1}</style>';
  const detail = ' | Niveau +20 | Détail du calcul et équipement du combattant';
  const judge = first.replace(/<strong class="(vitalité|vitesse|dégâts)">(\d+)/g,
    '<strong class="$1 Yeux-Juge">$2 <span class="texte-cache">' + detail + '</span>');
  const sheet = picture + '<div class="titre">Fiche d’Aube</div><br><br>';
  verify(sheet + judge + vs + second + rules, 2, (post, [a]) => {
    const boxes = a.querySelectorAll('.fdc-stats > .Yeux-Juge .texte-cache');
    check(boxes.length === 3 && [...boxes].every(box => box.textContent === detail), 'Annotation du juge altérée');
    if (!mesure) return;
    for (const width of sizes) {
      document.body.style.width = width + 'px';
      const bounds = a.getBoundingClientRect(), stats = a.querySelector('.fdc-stats');
      check(post.querySelector('img').offsetWidth === Math.min(360, width), 'Largeur de l’illustration de fiche');
      fits(post, 'Message avec illustration', width);
      fits(stats, 'Encarts fermés', width);
      for (const box of boxes) {
        const owner = box.closest('.Yeux-Juge');
        check(getComputedStyle(box).visibility === 'hidden', 'Annotation du juge dévoilée');
        owner.setAttribute('data-lecture', '');
        const rect = box.getBoundingClientRect(), css = getComputedStyle(box);
        check(css.visibility === 'visible' && css.opacity === '1' && rect.height > 0, 'Annotation illisible');
        check(rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1, 'Annotation du juge hors carte');
        fits(box, 'Texte du juge', width);
        fits(stats, 'Encart ouvert', width);
        fits(post, 'Message au survol', width);
        owner.removeAttribute('data-lecture');
      }
    }
    document.body.removeAttribute('style');
  });
  return { scenarios:total, widths:mesure ? sizes.length : 0 };
}
