import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { message, read } from '../helpers.mjs';
import { replayArchive } from '../archive.mjs';

// La référence indépendante de la V4.20 reste la source des adresses à rejouer.
// Les fragments sont inventés. Le test vise le lecteur, pas le contenu historique.
const addresses = JSON.parse(read('tests/fixtures/exceptions-4.20.json'))
  .filter(entry => entry.reason.startsWith('Lecteur final des archives ciblées'))
  .flatMap(({ topic, posts }) => posts.map(id => [topic, id]));

function actor(name, role, hp, speed, damage) {
  // La précision entre le nom et les PV empêche le chemin ordinaire de réussir.
  return '<strong class="humain">' + name + '</strong> (' + role + ') : <strong class="vitalité">' + hp + '</strong><br>' +
    '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">' + speed + '</strong><br>' +
    '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">' + damage + '</strong>';
}
const first = actor('Roi', 'garde', 14, 12, 11);
const second = actor('Aube', 'soin', 86, 82, 81);
const cap = '<br><span class="bestiaire-champ">Capacités spéciales</span> : ';
const duel = (a, b) => '<div class="titre">Combat</div><br>' + a +
  '<br><div class="combat-séparation">Contre</div><br>' + b;
const turn = duel(first, second);
const example = [4632, 119986];

function replay([topic, id], html, expected, inspect) {
  replayArchive(topic, id, html, inspect, {expected});
}

function inspectDuel(post, cards) {
  assert.ok(!post.querySelector('[data-fdc-anomalies]'));
  const fields = ['.fdc-head > strong', '.vitalité', '.vitesse', '.dégâts'];
  assert.deepEqual(cards.map(card => fields.map(css => card.querySelector(css).textContent)), [
    ['Roi', '14', '12', '11'], ['Aube', '86', '82', '81']
  ]);
  assert.deepEqual(cards.map(c => c.textContent.includes('(garde)')), [true, false]);
  assert.deepEqual(cards.map(c => c.textContent.includes('(soin)')), [false, true]);
}

describe('Dernier lecteur d’archives • ciblage', () => {
  test('43 couples distincts de la référence initiale', () => {
    assert.equal(addresses.length, 43);
    assert.equal(new Set(addresses.map(pair => pair.join('/'))).size, 43);
  });
  for (const [topic, id] of addresses) {
    test('t' + topic + ' #' + id + ' • deux fiches ici, aucune chez les voisins ni dans une citation', () => {
      replay([topic, id], turn, 2, inspectDuel);
      replay([topic, id + 1], turn, 0);
      replay([topic + 1, id], turn, 0);
      replay([topic, id], '<blockquote>' + turn + '</blockquote>', 0);
    });
  }
});

describe('Dernier lecteur d’archives • limites de la lecture', () => {
  const totem = '<strong class="invocation">Totem</strong> : <strong class="vitalité">23</strong>';
  test('Une fiche à PV seuls ne fournit pas le deuxième protagoniste requis', () => {
    replay(example, duel(first, totem), 0);
    replay(example, duel(first + '<br>' + totem, second), 3, (_post, cards) => {
      const auxiliary = cards[1];
      assert.equal(auxiliary.dataset.personnage, 'totem');
      assert.equal(auxiliary.dataset.fdcEffect, 'auxiliaire');
      assert.equal(auxiliary.querySelector('.vitalité').textContent, '23');
      assert.ok(!auxiliary.querySelector('.vitesse, .dégâts'));
    });
  });
  test('Un combattant dans une puce libre en sort sans déplacer le texte de la puce', () => {
    const row = '<li class="capacité_spéciale bloquée">Effet<br>' + first + '</li>';
    replay(example, duel(row, second), 2, (post, cards) => {
      inspectDuel(post, cards);
      assert.equal(post.querySelector('li.bloquée').textContent, 'Effet');
      assert.ok(!post.querySelector('li [data-fdc]'));
    });
    replay(example, duel('<ul>' + row + '</ul>', second), 0);
  });
  test('Seul le spoiler Calc peut être séparé du nombre sans perdre son contenu', () => {
    const box = '<dl class="codebox spoiler"><dt>Calc</dt><dd>11 + 3</dd></dl>';
    const html = duel(actor('Roi', 'garde', '14' + box, 12, 11), second);
    replay(example, html, 2, (post, cards) => {
      inspectDuel(post, cards);
      assert.equal(cards[0].querySelector('dl.spoiler').outerHTML, box);
      assert.ok(!cards[0].querySelector('.vitalité dl'));
    });
    replay(example, html.replace('Calc', 'Discussion'), 0);
  });
  test('Une variation entre parenthèses reste rattachée aux PV', () => {
    const hp = first.replace('14</strong>', '14</strong> (+<strong class="vitalité">2</strong>)');
    replay(example, duel(hp, second), 2, (_post, cards) => {
      assert.equal(cards[0].querySelector('.vitalité').textContent, '14 (+2)');
      assert.equal(cards[0].querySelector('.fdc-note').textContent.trim(), '(+2)');
      assert.equal(cards[1].querySelector('.vitalité').textContent, '86');
    });
  });
  test('Les marqueurs explicites de deux lignes anciennes restent sur le premier combattant', () => {
    const rows = '<br>- <em>Ruse</em> : +2 [bloquée]<br>* <em>Charge</em> : +5 [utilisée]';
    replay(example, duel(first + cap + rows, second), 2, (_post, cards) => {
      assert.deepEqual(Array.from(cards[0].querySelectorAll('li'), li => [li.dataset.fdcState, li.textContent]), [
        ['blocked', 'Ruse : +2 [bloquée]'], ['used', 'Charge : +5 [utilisée]']
      ]);
      assert.ok(!cards[1].querySelector('li'));
    });
  });
  test('t5578 #135401 • les capacités de l’invocation restent natives et signalées', () => {
    const body = first.replace('humain', 'invocation') + cap +
      '<ul><li class="capacité_spéciale utilisée">Coup</li></ul>';
    const html = duel(body, second);
    replay([5578, 135401], html, 2, (post, cards) => {
      assert.ok(post.querySelector('[data-fdc-anomalies]'));
      assert.equal(cards[0].dataset.partial, '1');
      assert.equal(post.querySelector('li').textContent, 'Coup');
      assert.ok(!post.querySelector('[data-fdc] li'));
    });
    replay(example, html, 2, (post, cards) => {
      assert.ok(!post.querySelector('[data-fdc-anomalies]'));
      assert.equal(cards[0].querySelector('li').dataset.fdcState, 'used');
    });
  });
  test('t4212 #115550 • « Dans la fosse » rejoint le combattant barré sur ce seul tour', () => {
    const row = '<span><s>' + first + cap + '</s></span><li class="capacité_spéciale">Dans la fosse !</li>';
    const html = duel(row, second);
    replay([4212, 115550], html, 2, (_post, cards) => {
      assert.equal(cards[0].dataset.retired, '1');
      assert.equal(cards[0].querySelector('li').textContent, 'Dans la fosse !');
      assert.ok(!cards[1].querySelector('li'));
    });
    replay(example, html, 2, post => {
      assert.ok(!post.querySelector('[data-fdc] li'));
      assert.equal(post.querySelector('li').textContent, 'Dans la fosse !');
    });
  });
});

describe('Dernier lecteur d’archives • exclusions', () => {
  for (const tag of [
    'q', 'pre', 'code', 'form', 'textarea', 'div hidden', 'div inert', 'div aria-hidden="true"',
    'div style="display:none"', 'div data-fdc-ignore',
    ...['quote', 'quotecontent', 'spoiler', 'spoiler_content', 'codebox', 'signature', 'signature_div',
      'post-signature', 'ny-carte-tcg', 'ny-carte-front', 'ny-carte-back', 'blur', 'FdCBase',
      'FdCVahresh', 'CV56', 'dr56', 'bestiaire-fiche'].map(css => 'div class="' + css + '"')
  ]) {
    test('Aucune conversion dans ' + tag, () => {
      replay(example, '<' + tag + '>' + turn + '</' + tag.split(' ')[0] + '>', 0);
    });
  }
  for (const attr of ['contenteditable="true"', 'class="sig"', 'class="profil"', 'class="postprofile"',
    'class="postprofile-info"', 'class="fiche-personnage"', 'class="code"', 'class="FdCCode"']) {
    test('Le bloc ' + attr + ' reste intact sans bloquer le combat voisin', () => {
      const wrapper = '<div ' + attr + '>' + turn + '</div>';
      replay(example, wrapper, 0);
      replay(example, wrapper + turn, 2, (post, cards) => {
        inspectDuel(post, cards);
        assert.equal(post.querySelector('div[' + attr + ']').outerHTML, wrapper);
      });
    });
  }
  test('Le mode éditable sans valeur ou en texte brut est protégé, le mode désactivé reste lisible', () => {
    replay(example, '<div contenteditable>' + turn + '</div>', 0);
    replay(example, '<div contenteditable="plaintext-only">' + turn + '</div>', 0);
    replay(example, '<div contenteditable="false">' + turn + '</div>', 2, inspectDuel);
  });
  test('Un éditeur qui déplace des nœuds de combat dans un textarea conserve leur contenu', () => {
    // Le HTML littéral d’un textarea est du texte et ne met pas le filtre DOM à l’épreuve.
    replay(example, (document, id) => {
      const post = message(document, '<textarea></textarea><div>' + turn + '</div>', id);
      const field = post.querySelector('textarea');
      field.append(field.nextElementSibling);
      assert.equal(field.querySelectorAll('.vitalité').length, 2);
      return post;
    }, 0);
  });
  test('BBCode brut • la présence d’une citation ou d’un spoiler bloque le repli', () => {
    replay(example, '[quote="Juge"]' + turn + '[/quote]', 0);
    replay(example, '[spoiler]' + turn + '[/spoiler]', 0);
  });
  test('Une citation HTML voisine reste entière et ne fournit aucun combattant', () => {
    const quote = '<blockquote>' + first + '</blockquote>';
    replay(example, turn + quote, 2, (post, cards) => {
      inspectDuel(post, cards);
      assert.equal(post.querySelector('blockquote').outerHTML, quote);
    });
  });
});

// Ce témoin montre pourquoi les 43 adresses ne peuvent pas être remplacées
// par une simple recherche de triplets sur tout le forum.
test('Deux exemples de profil sont ignorés même sur un couple admis sans preuve de combat', () => {
  const html = 'Annuaire du mois<br>' + first + '<br>' + second;
  replay(example, html, 0);
  replay([4632, 119987], html, 0);
});

test('Bandeau extérieur et opposition noyée dans une capacité • les deux preuves sont requises', () => {
  const page = [5581, 135440];
  const team = '<em>Vitesse de l’équipe</em> : <strong class="vitesse">12</strong><br>';
  const marker = '<li class="capacité_spéciale">Action.<br><div class="combat-séparation">Contre</div></li>';
  const source = team + first + '<br>' + marker + '<br>' + second;
  replay(page, source, 2);
  replay(page, source.replace(team, ''), 0);
  replay(page, source.replace(marker, ''), 0);
  replay(page, source.replace('class="combat-séparation"', 'hidden class="combat-séparation"'), 0);
  replay(page, source.replace('>12<', '>incertain<'), 0);
  replay([5581, 135441], source, 0);
});
