import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { preview } from '../helpers.mjs';

const { document, hud } = preview();

const title = '<div class="titre">Combat</div><br>';
const versus = '<div class="combat-séparation">Contre</div>';
const cap = '<br><span class="bestiaire-champ">Capacités spéciales</span> : ';
const ability = (state, body = '<em>Ruse</em> : une note') =>
  '<li class="capacité_spéciale' + (state ? ' ' + state : '') + '">' + body + '</li>';
const list = body => cap + '<ul>' + body + '</ul>';
const charge = ability('', '<em>Charge</em> : +2');
function fighter(name, mark = '', hp = '101') {
  return '<strong class="humain">' + name + '</strong>' + mark +
    ' : <strong class="vitalité">' + hp + '</strong><br>' +
    '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">50</strong><br>' +
    '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">20</strong>';
}
const alpha = fighter('Alpha'), beta = fighter('Beta'), gamma = fighter('Gamma');
const duel = (first = alpha, second = beta) => title + first + versus + second;
const skills = body => duel(alpha + list(body));
const pair = ['alpha', 'beta'];

function scenario(label, source, expectedNames, verify = () => {}) {
  test(label, () => {
    const post = document.createElement('div');
    post.className = 'postbody';
    post.innerHTML = source;
    document.body.replaceChildren(post);
    const original = post.outerHTML;
    const tree = [post, ...post.querySelectorAll('*')].map(node => [node, [...node.childNodes]]);

    assert.equal(hud.enhancePost(post), expectedNames.length);
    assert.deepEqual(Array.from(post.querySelectorAll('[data-fdc]'), el => el.dataset.personnage), expectedNames);
    verify(post);
    const drawn = post.outerHTML;
    assert.equal(hud.enhancePost(post), expectedNames.length);
    assert.equal(post.outerHTML, drawn, 'Le deuxième passage doit garder le même rendu');

    hud.restore(post);
    assert.equal(post.outerHTML, original, 'La restauration doit restituer le HTML');
    for (const [node, children] of tree) {
      assert.equal(node.childNodes.length, children.length);
      children.forEach((child, i) => assert.ok(node.childNodes[i] === child, 'Nœud remplacé ou déplacé'));
    }
  });
}

describe('Zones protégées', () => {
  const wrappers = [
    'blockquote', 'q', 'pre', 'code', 'form', 'div data-fdc-ignore', 'div contenteditable="true"',
    'div hidden', 'div inert', 'div aria-hidden="true"', 'div style="display:none"', 'div style="visibility:hidden"',
    ...['quote', 'quotecontent', 'codebox', 'spoiler', 'spoiler_content', 'signature', 'signature_div', 'sig',
      'post-signature', 'postprofile', 'profil', 'bestiaire-fiche', 'fiche-personnage', 'FdCBase',
      'CV56', 'dr56', 'FdCVahresh', 'ny-carte-tcg', 'ny-carte-front', 'ny-carte-back', 'blur'].map(css => 'div class="' + css + '"')
  ];
  for (const tag of wrappers) {
    const wrap = html => '<' + tag + '>' + html + '</' + tag.split(' ')[0] + '>';
    scenario(tag + ' • combat entier ignoré', wrap(duel()), []);
    scenario(tag + ' • titre interne insuffisant', wrap(title) + alpha + '<br>' + beta, []);
    scenario(tag + ' • seuls les deux voisins sont traités', duel(alpha + wrap(gamma)), pair);
  }

  scenario('« contre » dans un titre narratif ne suffit pas',
    title.replace('Combat', 'Le vaccin contre le rhume') + alpha + '<br>' + beta, []);
  scenario('« contre » entre deux noms publiés confirme le combat',
    title.replace('Combat', 'Alpha contre Beta') + alpha + '<br>' + beta, pair);
  scenario('Un adversaire non identifié dans le titre ne suffit pas',
    title.replace('Combat', 'Alpha contre Gamma') + alpha + '<br>' + beta, []);
});

describe('Marques du nom et fiches barrées', () => {
  for (const [color, stars] of [['blue', '**'], ['yellow', '*']]) {
    for (const hp of ['0', '101', 'KO']) {
      const row = fighter('Alpha', '<font color="' + color + '">' + stars + '</font>', hp);
      const label = color + ' • vitalité ' + hp;
      const mark = '[data-personnage="alpha"] .fdc-head font';
      scenario(label, duel(row), pair, post => {
        assert.equal(post.querySelector(mark).textContent, stars);
        assert.equal(post.querySelector(mark).getAttribute('color'), color);
      });
      for (const tag of ['s', 'strike', 'del']) {
        const crossed = '<span><' + tag + '>' + row + '</' + tag + '></span>';
        scenario(label + ' • étoiles conservées avec ' + tag, duel(crossed), pair, post => {
          assert.equal(post.querySelectorAll(mark).length, 1);
          assert.equal(post.querySelector(mark).textContent, stars);
          assert.equal(post.querySelector(mark).getAttribute('color'), color);
          const card = post.querySelector('[data-personnage="alpha"]');
          assert.equal(card.dataset.ko === '1', hp !== '101');
          assert.equal(card.dataset.retired === '1', hp === '101');
        });
      }
    }
  }
});

describe('Balises imbriquées et contenu masqué', () => {
  for (const [label, block] of [
    ['spoiler', '<dl class="codebox spoiler"><dt>Effets</dt><dd><div class="spoiler_content">' + gamma + '</div></dd></dl>'],
    ['citation', '<blockquote>' + gamma + '</blockquote>'],
    ['code', '<code>' + gamma + '</code>']
  ]) {
    const nested = ability('', '<em>Ruse</em> : ' + block);
    scenario(label + ' après la liste', duel(alpha + list(charge) + block), pair);
    for (const [form, body] of [['avec liste', list(charge + nested)], ['sans liste', cap + nested]]) {
      scenario(label + ' dans une capacité • le contenu reste intact ' + form,
        duel(alpha + body), pair, post => {
          const card = post.querySelector('[data-personnage="alpha"]');
          assert.ok(card.innerHTML.includes(block));
          assert.ok(!card.querySelector('[data-fdc]'));
        });
    }
  }
  for (const [attribute, , block] of [
    ['data-fdc-title', '1', '<div class="titre" style="display:none">Combat caché</div>'],
    ['data-fdc-camp', '1', '<div class="titrerace" style="display:none">Caché</div>'],
    ['data-fdc-versus', '1', '<div class="combat-séparation" style="display:none">Vs</div>'],
    ['data-fdc-state', 'shield', list(charge + '<li class="capacité_spéciale imblocable" style="display:none">Charge cachée</li>')]
  ]) {
    scenario(attribute + ' absent sous display:none', duel(alpha + block), pair, post => {
      assert.equal(post.querySelector('[style="display:none"]').getAttribute(attribute), null);
    });
  }
});

describe('Capacités et légende', () => {
  const states = [
    ['', 'normal'], ['active', 'normal'], ['imblocable', 'shield'], ['inactive', 'inactive'],
    ['imblocable inactive', 'shield-inactive'], ['utilisée', 'used'], ['imblocable utilisée', 'shield-used'],
    ['bloquée', 'blocked'], ['volée', 'stolen'], ['imblocable volée', 'stolen'], ['imblocable bloquée', 'blocked']
  ];
  for (const [classes, state] of states) {
    scenario(classes || 'active sans classe supplémentaire', skills(ability(classes)), pair, post => {
      assert.equal(post.querySelector('li').dataset.fdcState, state);
      const brief = post.querySelectorAll('summary .fdc-brief > span');
      assert.equal(brief.length, 1);
      assert.equal(brief[0].className, 'fdc-' + (state === 'shield-used' ? 'used' : state));
    });
  }
  scenario('Une légende, huit états complets et un seul libellé Utilisé dans le résumé',
    skills(states.map(([classes]) => ability(classes)).join('')), pair, post => {
      const labels = selector => Array.from(post.querySelectorAll(selector), el => el.textContent);
      const all = ['Actif', 'Imblocable', 'Inactif', 'Imblocable inactif', 'Utilisé', 'Imblocable utilisé', 'Bloqué', 'Volé'];
      assert.equal(post.querySelectorAll('details[data-fdc-legend]').length, 1);
      assert.deepEqual(labels('details .fdc-states > span'), all);
      assert.deepEqual(labels('summary .fdc-brief > span'), all.filter(name => name !== 'Imblocable utilisé'));
    });
  for (const css of ['blocage', 'exorcisme', 'dérobade', 'non_applicable', 'non_réalisable']) {
    scenario('État géré par le forum • ' + css, skills(ability(css)), pair, post => {
      assert.ok(post.querySelector('li.' + css));
      assert.equal(post.querySelector('[data-fdc-state], summary .fdc-brief > span'), null);
    });
  }
});

describe('Immunités des statistiques', () => {
  for (const [stat, value] of [['vitalité', '101'], ['vitesse', '50'], ['dégâts', '20']]) {
    for (const [mod, ward, label] of [
      ['', null], ['anti-malus', 'open', 'malus'], ['anti-bonus', 'upper', 'bonus'],
      ['all', 'closed', 'bonus et malus'], ['anti-bonus anti-malus', 'closed', 'bonus et malus']
    ]) {
      const source = alpha.replace('class="' + stat + '"', 'class="' + stat + (mod ? ' ' + mod : '') + '"');
      scenario(stat + ' • ' + (mod || 'sans protection'), duel(source), pair, post => {
        const number = post.querySelector('[data-personnage="alpha"] .fdc-stats .' + stat);
        assert.equal(number.textContent, value);
        const shields = number.querySelectorAll('.fdc-ward');
        assert.equal(shields.length, mod ? 1 : 0);
        if (!mod) return;
        assert.equal(shields[0].dataset.ward, ward);
        assert.equal(shields[0].getAttribute('role'), 'img');
        assert.equal(shields[0].getAttribute('aria-label'), stat + ' · ' + label + ' bloqués');
      });
    }
  }
});

describe('Statistiques de remplacement', () => {
  const action = (name, css) => alpha.replace('Dégâts', name).replace('dégâts', css);
  const labels = post => Array.from(post.querySelectorAll('.fdc-values > span'), node => node.textContent);
  for (const [name, css] of [
    ['Absorption', 'absorption'], ['Absorption', 'dégâts'], ['Absorption de dégâts', 'dégâts'],
    ['Soin', 'dégâts'], ['Soins', 'soin'], ['Soin', 'soin'], ['Soins', 'soins']
  ]) {
    const unit = action(name, css);
    const source = duel(unit, unit.replace('Alpha', 'Beta'));
    scenario(name + ' en classe ' + css + ' • deux actions et un seul libellé de légende', source, pair, post => {
      const values = post.querySelectorAll('.fdc-head .fdc-stats .' + css);
      assert.deepEqual(Array.from(values, node => node.textContent), [name + ' 20', name + ' 20']);
      assert.deepEqual(labels(post), ['Vitalité', 'Vitesse', name.startsWith('Soin') ? 'Soin' : 'Absorption']);
      assert.equal(post.querySelector('.fdc-values .fdc-d'), null);
    });
  }
  scenario('Les trois actions restent distinctes dans un combat mixte',
    duel(action('Absorption', 'dégâts') + '<br>' + gamma, action('Soins', 'soin').replace('Alpha', 'Beta')),
    ['alpha', 'gamma', 'beta'], post => {
      assert.deepEqual(labels(post), ['Vitalité', 'Vitesse', 'Dégâts', 'Absorption', 'Soin']);
    });
  for (const css of ['soin', 'soins']) {
    scenario('Un soigneur à 0 PV est K.O. • ' + css,
      duel(action('Soins', css).replace('101', '0')), pair, post => {
        assert.equal(post.querySelector('[data-personnage="alpha"]').dataset.ko, '1');
        assert.equal(post.querySelector('[data-personnage="beta"]').dataset.ko, undefined);
      });
  }
  scenario('Une valeur de dégâts dans une capacité ne change pas la légende du soigneur',
    duel(action('Soin', 'dégâts') + list(ability('', '<em>Riposte</em> : <strong class="dégâts">8</strong>')),
      action('Soins', 'soins').replace('Alpha', 'Beta')), pair, post => {
      assert.deepEqual(labels(post), ['Vitalité', 'Vitesse', 'Soin']);
      assert.equal(post.querySelector('li .dégâts').textContent, '8');
    });
  for (const [label, css] of [['Dégâts', 'soin'], ['Soins', 'absorption'], ['Soins', 'soin vitesse']]) {
    const unit = action(label, css);
    scenario('Libellé ou classes incompatibles • ' + label + ' et ' + css, duel(unit, unit.replace('Alpha', 'Beta')), []);
  }
});

describe('Butins sous la fiche', () => {
  const under = html => duel(alpha + '<br>' + html + '<br>');
  const titles = [
    'Butin', 'Butin :', 'Butin?', 'Butin ?', 'BUTIN :', 'Butins :', '<u>Butin ?</u>', '<b>Butin</b> :',
    '<strong>Butin :</strong>', '<span class="bestiaire-champ">Butin</span> :', '<u>Butin ? Au choix :</u>', 'Butin au choix :'
  ];
  const examples = [
    ...titles.map(label => label + ' x2 os OU 1 défense'),
    'Butin', 'Butin ?', 'Butin:', 'Butin : <a href="/os">Os</a> <img src="local.png">',
    '<u>Butin</u> : <s>2 os</s>', '<u>Butin ?</u> <a href="/os">Os</a>',
    '<s>Butin : 2 os</s>', '<b>Butin : 2 os</b>', 'Butin : <a href="/os">Os</a> OU <span>Or</span>'
  ];
  for (const html of examples) {
    scenario(html, under(html), pair, post => {
      const source = document.createElement('div');
      source.innerHTML = html;
      const blocks = post.querySelectorAll('[data-fdc-loot]');
      assert.equal(blocks.length, 1);
      assert.equal(blocks[0].textContent, source.textContent);
      const media = node => Array.from(node.querySelectorAll('a, img'), el => el.outerHTML);
      assert.deepEqual(media(blocks[0]), media(source));
    });
  }
  for (const html of [
    'Butin perdu dans la neige', 'Les butins sont en haut', '<em>Butin de guerre</em> : +2',
    '<span hidden>Butin</span> : os', '<blockquote>Butin : 2 os</blockquote>', 'Butin os'
  ]) {
    scenario('Forme ignorée • ' + html, under(html), pair, post => {
      assert.equal(post.querySelector('[data-fdc-loot]'), null);
    });
  }
  for (const html of ['2 os', 'x2 os dorés OU x1 défense de pachyderme', '2 <a href="/os">os</a>', '<s>2 os</s>']) {
    scenario('Gain sur la ligne suivante • ' + html, under('<u>Butin</u><br>' + html), pair, post => {
      const source = document.createElement('span');
      source.innerHTML = html;
      const body = post.querySelector('[data-fdc-loot] .fdc-loot-content');
      assert.equal(body.textContent, source.textContent);
      assert.deepEqual(Array.from(body.querySelectorAll('a, s'), n => n.outerHTML),
        Array.from(source.querySelectorAll('a, s'), n => n.outerHTML));
      if (html.includes(' OU ')) {
        assert.equal(body.querySelectorAll('.fdc-loot-qty').length, 2);
        assert.equal(body.querySelector('.fdc-loot-or').textContent.trim(), 'OU');
      }
      assert.equal(post.querySelector('[data-fdc-loot]').hasAttribute('data-solo'), false);
    });
  }
  for (const html of ['Un autre récit', '2 jours plus tard', '3 tours', '<br>2 os', '<strong class="vitesse">2 os</strong>']) {
    scenario('Ligne suivante non attribuée • ' + html, under('<u>Butin</u><br>' + html), pair, post => {
      assert.equal(post.querySelector('[data-fdc-loot]').textContent, 'Butin');
      assert.ok(post.innerHTML.includes(html));
    });
  }
});

describe('Position du butin et état de la capacité', () => {
  for (const label of ['Butin', 'Butin :', 'Butin ?']) {
    for (const tag of ['u', 'b', 'span class="bestiaire-champ"', 'strong', '', 'i', 'em']) {
      const heading = tag ? '<' + tag + '>' + label + '</' + tag.split(' ')[0] + '>' : label;
      const text = label + ' 2 os OU 3 plumes';
      const reward = heading + ' 2 os OU 3 plumes';
      // Dans une liste mal fermée, le HTML des intitulés ambigus fait varier la lecture.
      for (const [place, source, state] of [
        ['après la fiche', duel(alpha + '<br>' + reward + '<br>'), undefined],
        ['li dédié', skills(ability('', reward)), undefined],
        ['après br', skills(ability('', '<em>Ruse</em> : +2<br>' + reward)), 'normal']
      ]) {
        scenario(place + ' • ' + heading, source, pair, post => {
          const loot = post.querySelectorAll('[data-fdc-loot]');
          assert.equal(loot.length, 1);
          assert.equal(post.querySelector('li')?.dataset.fdcState, state);
          assert.ok(post.textContent.includes(text), 'Le texte du gain doit rester lisible');
          assert.equal(loot[0].textContent, text);
        });
      }
    }
  }
  for (const body of [
    '<em>Butin</em> : +2', '<i>Butin</i> : 3 dégâts', '<em>Butin</em> : le personnage esquive',
    '<em>Ruse</em> : +2<br>Butin perdu dans la neige', '<i>Butin</i> : 2 tours',
    '<em>Butin</em> : 2 adversaires', '<em>Butin</em> : 2 os<br>Effet de la capacité'
  ]) {
    scenario('Une capacité ambiguë conserve son état • ' + body, skills(ability('', body)), pair, post => {
      assert.equal(post.querySelector('[data-fdc-loot]'), null);
      assert.equal(post.querySelector('li').dataset.fdcState, 'normal');
      assert.equal(post.querySelector('li').innerHTML, body);
    });
  }
  scenario('Un état explicite du forum prime sur le titre Butin', skills(ability('bloquée', '<em>Butin</em> : 2 os')), pair, post => {
    assert.equal(post.querySelector('[data-fdc-loot]'), null);
    assert.equal(post.querySelector('li').dataset.fdcState, 'blocked');
  });
  scenario('Un lien de butin sous un titre souligné reste cliquable dans une puce',
    skills(ability('', '<u>Butin ?</u> <a href="/os">Os</a>')), pair, post => {
      assert.equal(post.querySelector('[data-fdc-loot] a').getAttribute('href'), '/os');
      assert.equal(post.querySelector('li').dataset.fdcState, undefined);
    });
});

describe('Lecture des capacités au clavier', () => {
  for (const [classes, label, tab] of [
    ['', 'Actif', false], ['imblocable', 'Imblocable', false],
    ['inactive', 'Inactif', false], ['imblocable inactive', 'Imblocable inactif', false],
    ['utilisée', 'Utilisé', true], ['imblocable utilisée', 'Imblocable utilisé', true],
    ['utilisée bloquée', 'Bloqué', false], ['utilisée volée', 'Volé', false]
  ]) {
    scenario(label + ' • annoncer l’état, limiter la tabulation aux lignes réduites',
      skills(ability(classes)), pair, post => {
        const item = post.querySelector('li');
        assert.equal(item.getAttribute('aria-description'), label);
        assert.equal(item.getAttribute('tabindex'), tab ? '0' : null);
      });
  }
  scenario('Conserver la priorité et la description explicites du forum', skills(
    ability('utilisée').replace('<li ', '<li tabindex="-1" aria-description="Note de l’arbitre" ')),
    pair, post => {
      const item = post.querySelector('li');
      assert.equal(item.getAttribute('aria-description'), 'Note de l’arbitre');
      assert.equal(item.getAttribute('tabindex'), '-1');
    });
  scenario('Le lien de la capacité reste le seul arrêt de tabulation',
    skills(ability('utilisée', '<em>Garde</em> : <a href="/detail">Consulter</a>')), pair, post => {
      assert.ok(!post.querySelector('li[tabindex]'));
      assert.equal(post.querySelector('li a')?.getAttribute('href'), '/detail');
    });
});
