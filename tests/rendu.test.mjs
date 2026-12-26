import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { preview } from './helpers.mjs';

const { document, hud } = preview();

// Ces témoins figent le résultat observé et non la règle souhaitée. À la correction
// de chaque défaut, changer son assertion et retirer sa mention « Écart connu ».
const known = '[Écart connu 4.20] ';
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
      'CV56', 'dr56', 'FdCVahresh'].map(css => 'div class="' + css + '"')
  ];
  for (const tag of wrappers) {
    const wrap = html => '<' + tag + '>' + html + '</' + tag.split(' ')[0] + '>';
    scenario(tag + ' • combat entier ignoré', wrap(duel()), []);
    scenario(tag + ' • titre interne insuffisant', wrap(title) + alpha + '<br>' + beta, []);
    scenario(tag + ' • seuls les deux voisins sont traités', duel(alpha + wrap(gamma)), pair);
  }

  for (const css of ['ny-carte-tcg', 'ny-carte-front', 'ny-carte-back', 'blur']) {
    const wrap = html => '<div class="' + css + '">' + html + '</div>';
    scenario(known + css + ' • deux fiches insérées dans un bloc protégé', wrap(duel()), pair, post => {
      assert.equal(post.querySelectorAll('.' + css + ' [data-fdc]').length, 2);
    });
    scenario(known + css + ' • Gamma converti dans un bloc protégé', duel(alpha + wrap(gamma)),
      ['alpha', 'gamma', 'beta'], post => {
        assert.equal(post.querySelector('.' + css + ' [data-fdc]').dataset.personnage, 'gamma');
      });
  }
  scenario(known + '« contre » dans un titre narratif déclenche une fiche',
    title.replace('Combat', 'Le vaccin contre le rhume') + alpha, ['alpha']);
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
        scenario(known + label + ' • étoiles perdues avec ' + tag, duel(crossed), pair, post => {
          assert.equal(post.querySelector(mark), null);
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
      scenario(known + label + ' dans une capacité • Alpha reste natif ' + form,
        duel(alpha + body), ['beta'], post => {
          assert.ok(post.textContent.includes('Alpha'));
          assert.ok(post.textContent.includes('Gamma'));
        });
    }
  }
  for (const [attribute, value, block] of [
    ['data-fdc-title', '1', '<div class="titre" style="display:none">Combat caché</div>'],
    ['data-fdc-camp', '1', '<div class="titrerace" style="display:none">Caché</div>'],
    ['data-fdc-versus', '1', '<div class="combat-séparation" style="display:none">Vs</div>'],
    ['data-fdc-state', 'shield', list(charge + '<li class="capacité_spéciale imblocable" style="display:none">Charge cachée</li>')]
  ]) {
    scenario(known + attribute + ' ajouté malgré display:none', duel(alpha + block), pair, post => {
      assert.equal(post.querySelector('[style="display:none"]').getAttribute(attribute), value);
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
  for (const [name, css] of [['Absorption', 'absorption'], ['Absorption', 'dégâts'], ['Soin', 'dégâts'], ['Soins', 'soin']]) {
    const unit = alpha.replace('Dégâts', name).replace('dégâts', css);
    const source = duel(unit, unit.replace('Alpha', 'Beta'));
    if (css === 'soin') {
      scenario(known + 'la combinaison Soins et classe soin reste native', source, []);
      continue;
    }
    scenario(known + 'la légende indique Dégâts pour ' + name + ' en classe ' + css, source, pair, post => {
      const values = post.querySelectorAll('.fdc-head .fdc-stats .' + css);
      assert.deepEqual(Array.from(values, node => node.textContent), [name + ' 20', name + ' 20']);
      assert.equal(post.querySelector('.fdc-values .fdc-d').textContent, 'Dégâts');
    });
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
  scenario(known + 'gain sur la ligne suivante laissé hors du butin', under('<u>Butin</u><br>2 os'), pair, post => {
    assert.equal(post.querySelector('[data-fdc-loot]').textContent, 'Butin');
    assert.ok(post.textContent.includes('2 os'));
  });
});

describe('Position du butin et état de la capacité', () => {
  for (const label of ['Butin', 'Butin :', 'Butin ?']) {
    for (const tag of ['u', 'b', 'span class="bestiaire-champ"', 'strong', '', 'i', 'em']) {
      const heading = tag ? '<' + tag + '>' + label + '</' + tag.split(' ')[0] + '>' : label;
      const text = label + ' 2 os OU 3 plumes';
      const reward = heading + ' 2 os OU 3 plumes';
      // Dans une liste mal fermée, le HTML des intitulés ambigus fait varier la lecture.
      for (const [place, source, missed, state] of [
        ['après la fiche', duel(alpha + '<br>' + reward + '<br>'), false, undefined],
        ['li dédié', skills(ability('', reward)), ['i', 'em'].includes(tag), undefined],
        ['après br', skills(ability('', '<em>Ruse</em> : +2<br>' + reward)), ['', 'i'].includes(tag), 'normal']
      ]) {
        scenario((missed ? known : '') + place + ' • ' + heading, source, pair, post => {
          const loot = post.querySelectorAll('[data-fdc-loot]');
          assert.equal(loot.length, missed ? 0 : 1);
          assert.equal(post.querySelector('li')?.dataset.fdcState, missed ? 'normal' : state);
          assert.ok(post.textContent.includes(text), 'Le texte du gain doit rester lisible');
          if (!missed) assert.equal(loot[0].textContent, text);
        });
      }
    }
  }
});
