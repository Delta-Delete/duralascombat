import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseHTML } from '../dom.mjs';
import { config, message, read } from '../helpers.mjs';
import { emptyRegistry as registry, snapshot, replayArchive } from '../archive.mjs';

// Fragments inventés. Les adresses de référence sont indépendantes du moteur livré.
const reference = JSON.parse(read('tests/fixtures/exceptions-4.20.json'));
const turns = label => reference.filter(({ reason }) => reason.includes(label))
  .flatMap(({ topic, posts }) => posts.map(id => [topic, id]));
const mirages = turns('Mirage et propriétaire');
const vynotyx = turns('Vynotyx, état absent');
const actor = name => '<strong class="humain">' + name + '</strong> : <strong class="vitalité">14</strong><br>' +
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">12</strong><br>' +
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">11</strong>';
const duel = (first, second = actor('Aube')) => '<div class="titre">Combat</div><br>' +
  '<em>Vitesse totale de l’équipe : <strong class="vitesse">auto</strong></em><br>' +
  first + '<br><div class="combat-séparation">Contre</div><br>' + second;
const protection = (name, hp, kind = 'invocation') =>
  '<strong class="' + kind + '">' + name + '</strong> : <strong class="vitalité">' + hp + '</strong>';
const mirage = protection('Mirage', 135);
const image = protection('Image rémanente', 135) +
  '<br>* <em>Mirage</em> : Subit les dégâts à la place d’Ehawee.';
const abilities = '<br><span class="bestiaire-champ">Capacités spéciales</span> : <br>' +
  '* <em>Vigilance</em> : Protège son allié.<br>* <em>Visée</em> : Précision doublée. [utilisée]';
const primary = actor('Vynotyx primaire') + abilities;
function replay(topic, id, html, expected, inspect) {
  replayArchive(topic, id, html, inspect, {expected});
}

test('Les essais couvrent les dix Mirages et les cinq Vynotyx de la référence', () => {
  assert.equal(mirages.length, 10);
  assert.equal(vynotyx.length, 5);
});

function checkProtection(post, name, hp) {
  const copies = post.querySelectorAll('[data-fdc-effect="auxiliaire"]');
  assert.equal(copies.length, 1);
  const copy = copies[0];
  assert.equal(copy.dataset.healthOnly, '1');
  assert.equal(copy.querySelector('.fdc-head > strong').textContent, name);
  assert.equal(copy.querySelector('.vitalité').textContent, String(hp));
  assert.equal(copy.dataset.ko === '1', hp === 0);
  assert.ok(!copy.querySelector('.vitesse,.dégâts'));
  assert.equal(post.querySelector('[data-fdc-team] .vitesse').textContent, '12');
  return copy;
}

function noProtection(post) {
  assert.ok(!post.querySelector('[data-fdc-effect="auxiliaire"]'));
  assert.ok(post.querySelector('[data-fdc-anomalies]'));
  assert.equal(post.querySelector('[data-fdc-team] .vitesse').textContent, 'auto');
}

// Le témoin #119569 cumule le Mirage et une deuxième règle du registre.
for (const [topic, id] of [...mirages, [4473, 119569]]) {
  const ara = [4883, 4888, 4473].includes(topic);
  const owner = ara ? 'Dame Ara' : 'Ehawee';
  const shield = ara ? mirage : image;
  test('t' + topic + ' #' + id + ' • ' + owner + ' et sa protection restent liés au même tour', () => {
    const html = duel(actor(owner) + '<br>' + shield);
    replay(topic, id, html, 3, (post, cards) => {
      const copy = checkProtection(post, ara ? 'Mirage' : 'Image rémanente', 135);
      assert.ok(copy === cards[1]);
      assert.equal(!!post.querySelector('[data-fdc-anomalies]'), !ara);
      if (!ara) {
        const row = copy.querySelector('[data-fdc-legacy-state="unknown"]');
        assert.ok(row.textContent.includes('Subit les dégâts à la place d’Ehawee.'));
        assert.equal(row.hasAttribute('data-fdc-state'), false);
      }
    });
    replay(topic, id + 1, html, 2, noProtection);
    replay(topic + 1, id, html, 2, noProtection);
    replay(topic, id, duel(actor(ara ? 'Ehawee' : 'Dame Ara') + '<br>' + shield), 2, noProtection);
  });
}

test('Un nom ou une description qui désigne Ehawee ne peut pas protéger Dame Ara', () => {
  for (const shield of [image, protection('Mirage d’Ehawee', 135), protection("Mirage d'Ehawee", 135)]) {
    replay(4883, 125614, duel(actor('Dame Ara') + '<br>' + shield), 2, noProtection);
    replay(4410, 118039, duel(actor('Ehawee') + '<br>' + shield), 3, post => {
      checkProtection(post, shield === image ? 'Image rémanente' :
        (shield.includes('’') ? 'Mirage d’Ehawee' : "Mirage d'Ehawee"), 135);
    });
  }
});

test('t4883 #125614 • un Mirage barré à zéro est K.O., le propriétaire reste en jeu', () => {
  const html = duel(actor('Dame Ara') + '<br><span><s>' + protection('Mirage', 0) + '</s></span>');
  replay(4883, 125614, html, 3, (post, cards) => {
    checkProtection(post, 'Mirage', 0);
    assert.deepEqual(cards.map(c => c.dataset.ko === '1'), [false, true, false]);
  });
  replay(4883, 125615, html, 2, noProtection);
});

const creation = '<br><span class="bestiaire-champ">Capacités spéciales</span> :<br>' +
  '<li class="capacité_spéciale"><em>Mirage</em> : Crée une image rémanente du personnage.</li>';
const finalMirage = hp => '<br><br>' + protection('Mirage', hp, 'bestiaire-nom');
const withFooter = (html, footer) => (doc, id) => {
  const post = message(doc, html, id);
  post.insertAdjacentHTML('beforeend', footer);
  return post;
};

test('Le Mirage actif qui clôt le combat conserve ses PV et la capacité du porteur', () => {
  for (const [topic, id, hp] of [[4879, 125081, 1000], [4382, 116743, 1000], [4637, 120118, 1000], [4637, 123249, 190]]) {
    const html = duel(actor('Aube'), actor('Iris') + creation + finalMirage(hp));
    for (const [thread, postId] of [[topic, id], [topic, id + 1], [topic + 1, id]]) {
      const source = postId === id ? withFooter(html, '<div class="clear"></div>') : html;
      replay(thread, postId, source, 3, (post, [, owner, copy]) => {
        assert.ok(checkProtection(post, 'Mirage', hp) === copy);
        assert.equal(owner.querySelector('li').textContent, 'Mirage : Crée une image rémanente du personnage.');
        assert.equal(owner.querySelector('li').dataset.fdcState, 'normal');
        assert.equal(post.querySelectorAll('li').length, 1);
      });
    }
  }
});

test('Une mention, une citation ou une capacité du camp opposé ne crée pas de Mirage final', () => {
  const owner = actor('Iris') + creation;
  const tail = finalMirage(190);
  for (const source of [
    duel(owner, actor('Aube') + tail),
    duel(actor('Aube'), owner + '<br>' + actor('Lys') + creation.replace('Crée', 'Observe') + tail),
    duel(actor('Aube'), owner.replace('Crée une image', 'Observe une image') + tail),
    duel(actor('Aube'), owner.replace('<em>', '<em hidden>') + tail),
    duel(actor('Aube'), owner + '<blockquote>' + tail + '</blockquote>'),
    duel(actor('Aube'), owner + '<div hidden>' + tail + '</div>'),
    duel(actor('Aube'), owner + tail + '<br>Récit du tour.'),
    withFooter(duel(actor('Aube'), owner + tail), '<div class="clear"></div>Récit du tour.'),
    duel(actor('Aube'), owner + tail.replace('190', '190 ?'))
  ]) replayArchive(995, 234, source, post => assert.ok(!post.querySelector('[data-fdc][data-personnage="mirage"]')));
});

test('Un Mirage à zéro dans le texte de la capacité reste dans la puce', () => {
  const nested = '<span><strike>' + finalMirage(0) + '</strike></span>';
  const owner = actor('Iris') + creation.replace('</li>', nested + '</li>');
  replay(995, 234, duel(actor('Aube'), owner), 2, (post, [, card]) => {
    assert.equal(card.querySelector('li strike .vitalité').textContent, '0');
    assert.ok(!post.querySelector('[data-fdc-effect="auxiliaire"]'));
  });
});

function checkStates(card, archived) {
  const rows = [...card.querySelectorAll('li')];
  assert.deepEqual(rows.map(row => row.querySelector('em').textContent), ['Vigilance', 'Visée']);
  assert.deepEqual(rows.map(row => row.getAttribute('data-fdc-state')),
    [archived ? null : 'normal', 'used']);
  assert.deepEqual(rows.map(row => row.getAttribute('data-fdc-legacy-state')),
    archived ? ['unknown', null] : [null, null]);
  assert.ok(rows[1].textContent.includes('[utilisée]'));
}

for (const [topic, id] of vynotyx) {
  test('t' + topic + ' #' + id + ' • l’état absent reste propre à Vynotyx, la mention utilisée est commune', () => {
    const verify = archived => (post, cards) => {
      checkStates(cards[0], archived);
      assert.equal(!!post.querySelector('[data-fdc-anomalies]'), archived);
      assert.equal(post.querySelector('[data-fdc-team] .vitesse').textContent, '12');
    };
    replay(topic, id, duel(primary), 2, verify(true));
    replay(topic, id + 1, duel(primary), 2, verify(false));
    replay(topic + 1, id, duel(primary), 2, verify(false));
    replay(topic, id, duel(actor('Vynotyx secondaire') + abilities), 2, verify(false));
  });
}

test('t4098 #114023 • les deux exceptions coexistent sur un même tour', () => {
  const html = duel(actor('Ehawee') + '<br>' + image, primary);
  replay(4098, 114023, html, 3, (post, cards) => {
    checkProtection(post, 'Image rémanente', 135);
    checkStates(cards[2], true);
  });
});

// Le simulateur saute la détection initiale. Charger ici le moteur en mode forum,
// avec des ressources locales, pour vérifier la portée réelle de cette exception.
const launch = new Function('document', 'location', 'window', 'fetch', read('moteur.js'));
const legacyActor = name => '<strong>' + name + '</strong> : <div class="vitalité">14</div><br>' +
  'Vitesse : <div class="vitesse">12</div><br>Dégâts : <div class="dégâts">11</div>';
const capture = '<div align="center">[CAPTURE] Défi du cerf</div><br>' + legacyActor('Aube') +
  '<br><div align="center">--- VERSUS ---</div><br>' + legacyActor('Cerf royal');

async function checkCapture(topic, id, html, expected, extra = false) {
  const { document } = parseHTML('<html><head></head><body></body></html>');
  const location = new URL('https://forum.invalid/t' + topic + 'p25-essai');
  const script = document.createElement('script');
  document.head.append(script);
  Object.defineProperties(document, { currentScript: { value: script }, location: { value: location } });
  const post = message(document, html, id);
  const checkRestored = snapshot(post);
  let other;
  if (extra) {
    other = document.createElement('div');
    other.className = 'postbody';
    other.innerHTML = duel(actor('Roi'));
    document.body.append(other);
  }
  const scope = {};
  const requests = [];
  launch(document, location, scope, async url => {
    requests.push(url);
    return { ok: true, text: async () => read('hud.css'), json: async () => registry };
  });
  const started = expected || extra;
  assert.equal(await script.duralasStart('https://hud.invalid/', config.revision), started);
  assert.equal(requests.length, started ? 2 : 0);
  if (extra) assert.equal(other.querySelectorAll('[data-fdc]').length, 2);
  const names = [...post.querySelectorAll('[data-fdc] .fdc-head > strong')].map(n => n.textContent);
  assert.deepEqual(names, expected ? ['Aube', 'Cerf royal'] : []);
  if (expected) scope.DuralasHUD.restore(post);
  checkRestored();
}

test('Cerf royal • le format de capture suffit sur toute adresse', async () => {
  await checkCapture(4451, 117850, capture, true);
  await checkCapture(7777, 55555, capture.replace('<div align="center">--- VERSUS ---</div>', '-------------VERSUS---------------<br>'), true);
  await checkCapture(4451, 117851, capture, true);
  await checkCapture(4452, 117850, capture, true);
  await checkCapture(4452, 117851, capture, true, true);
});

for (const [label, html] of [
  ['titre sans balise de capture', capture.replace('[CAPTURE]', '[DÉFI]')],
  ['titre non centré', capture.replace('align="center"', 'align="left"')],
  ['séparateur absent', capture.replace('--- VERSUS ---', '')],
  ['triplet incomplet', capture.replace('<div class="dégâts">11</div>', '')],
  ['citation', '<blockquote>' + capture + '</blockquote>'],
  ['adversaire cité', capture.replace(legacyActor('Aube'), '<blockquote>' + legacyActor('Aube') + '</blockquote>')],
  ['formulaire', '<form>' + capture + '</form>'],
  ['capture masquée', '<div hidden>' + capture + '</div>'],
]) {
  test('Cerf royal • refus avec ou sans combat voisin, ' + label, async () => {
    await checkCapture(4451, 117850, html, false);
    await checkCapture(4452, 117851, html, false);
    await checkCapture(4451, 117850, html, false, true);
  });
}
