import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseHTML } from '../dom.mjs';
import { read } from '../helpers.mjs';
import { replayArchive, snapshot, emptyRegistry } from '../archive.mjs';

const title = '<div class="titre">Combat</div><br>';
const vs = '<div class="combat-séparation">Contre</div>';
const font = (color, text) => '<font color="' + color + '">' + text + '</font>';
const values = (speed = 'orange', damage = 'red') =>
  'Vitesse : ' + font(speed, 41) + '<br>Dégâts : ' + font(damage, 60);
const actor = (name, hp = font('green', 120)) => name + ' : ' + hp + '<br>' + values();
const first = actor('Aube'), second = actor('Nuit');
const duel = body => title + first + '<br>' + body + '<br>' + vs + second;
const names = cards => cards.map(c => c.querySelector('.fdc-head > strong').textContent.trim());
const skills = c => [...c.querySelectorAll(':scope > ul > li')];
const partial = p => [...p.querySelectorAll('.fdc-warning-title')].some(n => /partiel|non convertie/i.test(n.textContent));
function check(html, count, inspect, incomplete = false) {
  replayArchive(995, 123, html, (post, cards) => {
    assert.equal(partial(post), incomplete);
    inspect?.(post, cards);
  }, {expected:count});
}

test('La vitesse d’une fiche barrée ne compte qu’une fois, les lignes orphelines restent signalées', () => {
  const fall = 'Esprit : MORT<br><span><strike>' + values() + '<br>Bonus : Drain : rend 5 PV</strike></span>';
  check(duel(fall), 3, (_, cards) => {
    assert.deepEqual(names(cards), ['Aube', 'Esprit', 'Nuit']);
    assert.equal(cards[1].dataset.ko, '1');
    assert.equal(cards[1].querySelector('li s').textContent, 'Drain : rend 5 PV');
  });
  check(duel(fall.replace('Dégâts', 'Portée')), 2, null, true);
  check(duel(fall + '<br>Vitesse : 18'), 3, null, true);
});

test('Les fiches grisées restent dans leur enveloppe sans emprunter des valeurs à la suivante', () => {
  const dead = actor('<strong>Rive</strong>', font('red', 'MORT'));
  const box = font('grey', dead);
  check(duel(box), 3, (_, cards) => {
    assert.equal(cards[1].parentNode.getAttribute('color'), 'grey');
    assert.equal(cards[1].dataset.ko, '1');
    assert.deepEqual(names(cards), ['Aube', 'Rive', 'Nuit']);
  });
  check(duel('<blockquote>' + box + '</blockquote>'), 2);
  check(duel(box.replace('color="grey"', 'color="grey" hidden')), 2);
  check(duel(box.replace('color="orange"', 'color="orange" hidden')), 2, null, true);
  check(duel(font('grey', dead.split('<br>Dégâts')[0]) + '<br>Dégâts : 60'), 2, null, true);
});

test('Restes de couleur • conserver le texte exact et ne jamais inférer un K.O. du rouge seul', () => {
  const red = actor('<strong>Rive</strong>', font('red', 'd]MORT'));
  check(duel(red), 3, (_, cards) => {
    assert.equal(cards[1].querySelector('.vitalité').textContent, 'd]MORT');
    assert.equal(cards[1].dataset.ko, '1');
  });
  for (const word of ['d]Mort si échec', 'd]MORT 77', 'MORTEL']) check(duel(red.replace('d]MORT', word)), 2, null, true);
  const piece = '[color:1a2b=grey';
  check(duel(piece + actor('<strong>Rive</strong>', 'MORT')), 3, (post, cards) => {
    assert.equal(names(cards)[1], 'Rive');
    assert.ok(post.textContent.includes(piece));
  });
});

test('Les mentions de poison, de résurrection et de défaite restent associées aux PV', () => {
  for (const [hp, color, note] of [
    [font('green', 50), 'purple', 'Empoisonné : perd 3 de vitalité/tour'],
    [font('green', 50), 'green', 'Ressuscité par la Sirène'],
    ['MORT', 'red', 'Rive succombe de ses blessures après le duel.']
  ]) {
    check(duel(actor('<strong>Rive</strong>', hp + ' ' + font(color, note))), 3, (_, cards) => {
      assert.equal(cards[1].querySelector('.vitalité .fdc-note').textContent.trim(), note);
      assert.equal(cards[1].dataset.ko === '1', hp === 'MORT');
    });
  }
  check(duel(actor('Rive', font('green', 50) + ' ' + font('purple', 'puis elle repart'))), 2, null, true);
});

test('Corps réceptacle • les deux-points du complément ne sont pas ceux des PV', () => {
  const name = 'Ombre (corps réceptacle : Sentinelle)';
  for (const hp of [font('green', 815), 'MORT']) {
    for (const gap of [' : ', '<br>']) {
      check(duel(name + gap + hp + '<br>' + values()), 3, (_, cards) => {
        assert.equal(names(cards)[1], name);
        assert.equal(cards[1].dataset.ko === '1', hp === 'MORT');
      });
    }
  }
  check(duel('Une phrase libre<br>' + font('green', 815) + '<br>' + values()), 2, null, true);
});

test('Couleur contradictoire • exiger une fiche sœur numérotée, de même série et de mêmes valeurs', () => {
  const alpha = 'Garde A : 30<br>' + values('#009900', '#ff0000');
  const twin = actor('Garde B', '26');
  check(duel(alpha + '<br><br>' + twin), 4, (_, cards) => {
    assert.equal(cards[1].querySelector('.vitesse').textContent, '41');
  });
  for (const other of [twin.replace('Garde B','Loup B'), twin.replace('41','44'), twin.replace('60','67')])
    check(duel(alpha + '<br><br>' + other), 3, null, true);
  check(duel(alpha), 2, null, true);
});

const decks = '<dl class="codebox spoiler"><dt>Decks :</dt><dd><div class="spoiler_content" hidden>' +
  '<a href="/u12">Carte</a>' + actor('Exemple') + '</div></dd></dl>';
const effects = '<u>Effets</u> :<ul><li><em>Sol</em> : +30 dégâts</li></ul>';
test('Decks et effets • préserver le spoiler et ses liens sans convertir les exemples contenus', () => {
  for (const bonus of ['Bonus : +100 aux statistiques', effects]) {
    check(duel(decks + bonus), 2, (_, cards) => {
      assert.equal(cards[0].querySelector('dl a').textContent, 'Carte');
      assert.ok(cards[0].querySelector('dl .spoiler_content').hasAttribute('hidden'));
      assert.equal(skills(cards[0]).length, 1);
      assert.ok(!cards[0].querySelector('dl [data-fdc]'));
    });
  }
  check(duel(decks.replace('Decks', 'Récit') + effects), 2, (_, cards) => {
    assert.ok(!cards[0].querySelector('dl'));
  }, true);
});

test('Decks du combattant barré et listes d’effets consécutives', () => {
  const dead = 'Rive : <span style="color:#d00">K.O</span><br><span><strike>' +
    values() + '<br>' + decks + '</strike></span>';
  check(duel(dead), 3, (_, cards) => {
    assert.equal(cards[1].dataset.ko, '1');
    assert.equal(cards[1].querySelector('dl dt').textContent, 'Decks :');
  });
  check(duel('<ul><li>Rive : garde</li></ul><br>' + effects), 2, (_, cards) => {
    assert.deepEqual(skills(cards[0]).map(n => n.textContent.trim()), ['Rive : garde', 'Effets :', 'Sol : +30 dégâts']);
    assert.equal(skills(cards[0])[1].dataset.fdcLegacyNote, '1');
  });
});

test('Une seule puce barrée dans un span, avec un lien dans la première', () => {
  const list = 'Bonus : <ul><li><a href="/u12">Veille</a> : garde</li>' +
    '<li><em>Lune</em> : <span style="text-decoration: line-through;">Statistiques augmentées.</span> {Utilisé}</li>' +
    '<span><strike><li><em>Feu</em> : 2 dégâts {Utilisé}</li></strike>' +
    '<li><strike></strike> Eau : soin</li></span></ul>';
  check(duel(list), 2, (_, cards) => {
    const rows = skills(cards[0]);
    assert.equal(rows[0].querySelector('a').getAttribute('href'), '/u12');
    assert.deepEqual(rows.map(row => row.dataset.fdcState), ['normal', 'used', 'used', 'normal']);
  });
  check(duel(list.replace('<span>', '<span hidden>')), 2, null, true);
});

test('Talents, spécialisations et équipement • borner strictement les lignes de capacité', () => {
  for (const line of ['Lames : +25% aux CC', 'Arc : +25% aux dégâts des coups critiques',
    'Capacités : Utilise le dé de mage.<br>Anneau (+10% de vitesse/tour)',
    'Capacité : Peut bloquer un pouvoir ennemi.<br>Potion (-15Pv/tour)',
    'Spécialisation : Gardien : Protège la cible.<br>Capacités spéciales : Utilise le dé humain']) {
    check(duel(line), 2, (_, cards) => assert.equal(skills(cards[0]).length, line.split('<br>').length));
  }
  check(duel('Spécialisation : <span><strike>Gardien : veille.</strike></span> [Activé]<br>Capacités spéciales : Utilise le dé humain'),
    2, (_, cards) => assert.equal(skills(cards[0])[0].dataset.fdcState, 'normal'));
  check(duel('Lames : +25% aux CC<br>Elle sort de la ville.'), 2, null, true);
  const talent = 'Bonus : <i>Vague</i> : Attaque<br><font color="green">[Talent caché]</font> <i>Marée</i> : Soin';
  replayArchive(1804, 53822, duel(talent), (_, cards) =>
    assert.equal(skills(cards[0])[1].textContent, '[Talent caché] Marée : Soin'), {expected:2});
});

test('Vitesse • deuxième parenthèse après un bonus par tour, sans réécriture de la saisie', () => {
  const stat = (name, value) => '<span class="bestiaire-champ">' + name + '</span> : <strong class="' +
    name.toLowerCase() + '">' + value + '</strong>';
  const note = ' (+<span class="stat-bonus">15</span>/tour))';
  const unit = '<strong class="invocation">Lame</strong> : <strong class="vitalité">31</strong><br>' +
    stat('Vitesse', 31) + note + '<br>' + stat('Dégâts', 31);
  check(title + unit, 1, (_, cards) => {
    assert.equal(cards[0].querySelector('.vitesse .fdc-note').innerHTML, note);
  });
  for (const suffix of ['/tour)) puis elle fuit', '/tour)))', '/combat))']) {
    check(title + unit.replace('/tour))', suffix), 0);
  }
});

const pvp = '<div class="titre">[JcJ] Aube contre Nuit</div><br>';
const rival = (name, color) => font(color, '<strong>' + name + '</strong>') + ' : ' + font('#008000', 145) +
  '<br>' + values('#FFD700', '#cc0000');
const firstPvp = rival('Aube','#808080') + '<br>Capacité spéciale : <br><ul><li>Givre : froid</li></ul>';
const lastPvp = rival('Nuit','#FF0000') + '<br>Capacité spéciale :<br>[list]<br>[*]Braise : +20 dégâts';
const match = pvp + firstPvp + vs + lastPvp;
test('JcJ • palette ancienne, noms colorés et puces BBCode littérales en fin de message', async () => {
  const {document} = parseHTML('<html><head></head><body><div class="postbody"><div>' + match + '</div></div></body></html>');
  const script = document.createElement('script'),scope = {};
  document.head.append(script);
  document.currentScript = script;
  const post = document.querySelector('.postbody'),restore = snapshot(post);
  const load = new Function('window', 'document', 'location', 'fetch', read('moteur.js'));
  load(scope, document, new URL('https://forum.invalid/t123-essai'), async () =>
    ({ok:true, text:async () => read('hud.css'), json:async () => emptyRegistry}));
  assert.equal(await script.duralasStart('https://hud.invalid/', 'test'), true);
  const cards = [...post.querySelectorAll('[data-fdc]')];
  assert.deepEqual(names(cards), ['Aube', 'Nuit']);
  assert.ok(post.querySelector('[data-fdc-title]'));
  assert.ok(post.querySelector('[data-fdc-versus]'));
  assert.equal(skills(cards[1])[0].textContent, 'Braise : +20 dégâts');
  assert.match(cards[0].querySelector('.fdc-head > strong').style.color, /808080|128/);
  assert.equal(scope.DuralasHUD.enhancePost(post), 2);
  scope.DuralasHUD.restore(post);
  restore();
});
test('JcJ • refuser les noms discordants et les séparations absentes ou masquées', () => {
  for (const other of [match.replace('Aube contre','Rive contre'), match.replace(vs, ''),
    match.replace(vs, '<div hidden>' + vs + '</div>'),match.replace('>Contre<', '><span hidden>Contre</span><')])
    check(other, 0);
  check(match + '<br>Une soirée commence.', 2, null, true);
  check(match + '<br>[/list]<br>Une soirée commence.', 2, post => assert.ok(post.textContent.includes('Une soirée commence.')));
});

test('Anciennes puces • le marqueur entre accolades doit être explicite, visible et non contredit', () => {
  const ordinary = '<em>Pacte</em> : <span><strike>+10 en vitesse</strike></span>. {Utilisée}';
  const strong = ordinary.replace('{Utilisée}', '<strong>{Utilisé}</strong>');
  const css = ordinary.replace('<span><strike>', '<span style="text-decoration: line-through;">').replace('</strike>', '');
  for (const [entry, state] of [[ordinary,'used'],[strong,'used'],[css,'used'],
    [ordinary.replace('{Utilisée}', ''),'normal'],[ordinary.replace('{Utilisée}', '{Utilisée} si la cible tombe.'),'normal'],
    [ordinary.replace('vitesse', 'vitesse [Imblocable]'),'normal'],[ordinary.replace('vitesse', 'vitesse (Inactif)'),'normal'],
    [ordinary.replace('<strike>', '').replace('</strike>', ''),'normal'],
    [strong.replace('<strong>', '<strong title="Exemple">'),'normal']]) {
    check(duel('<ul><li>' + entry + '</li></ul>'), 2, (_, cards) => {
      const row = skills(cards[0])[0];
      assert.equal(row.dataset.fdcState, state);
      assert.equal(row.textContent, entry.replace(/<[^>]+>/g, ''));
    });
  }
});

const triplet = (name, hp, role = 'abyssal') =>
  '<strong class="' + role + '">' + name + '</strong> : <strong class="vitalité">' + hp + '</strong><br>' +
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">50</strong><br>' +
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">20</strong><br>' +
  '<span class="bestiaire-champ">Capacités spéciales</span> : ';
const power = (state, text) => '<li class="capacité_spéciale ' + state + '"><em>' + text + '</em> : effet.</li>';
const spells = '<ul><strike>' + power('imblocable','A') + power('utilisée','B') + '</strike>' +
  '<li class="capacité_spéciale imblocable"><em>C</em> : effet.' + decks + '</li>' + power('bloquée','D') + '</ul>';
const crossedTurn = hp => pvp + triplet('Aube',100) + '/<br>' + triplet('Renfort',0,'invocation') +
  '/' + vs + '<span><strike>' + triplet('Nuit',hp) + '<br></strike>' + spells +
  '<em><em><br>' + triplet('Renfort',0,'invocation') + '/[/strike]<br><br>' +
  triplet('Brume','60 (+5/t)','bestiaire-nom') + '/</em></em></span>';

test('Triplet barré • rattacher seulement la liste sœur au zéro annoté', () => {
  for (const [topic,id,hp] of [[995,222,'0 (+5/t)'],[996,333,'0 (+5/t)'],[995,334,'0']]) {
    replayArchive(topic,id,crossedTurn(hp),(post,cards) => {
      assert.deepEqual(names(cards), ['Aube','Renfort','Nuit','Renfort','Brume']);
      assert.deepEqual(cards.map(c => !!c.dataset.ko), [false,true,true,true,false]);
      const boss = cards[2];
      assert.deepEqual([...boss.querySelectorAll('.fdc-stats strong')].map(n => n.textContent),[hp,'50','20']);
      assert.deepEqual([...boss.querySelectorAll('li')].map(n => n.dataset.fdcState),['shield','used','shield','blocked']);
      assert.equal(boss.querySelectorAll('ul > strike > li').length,2);
      assert.equal(boss.querySelector('dl a').textContent,'Carte');
      assert.ok(boss.querySelector('.spoiler_content[hidden]'));
      assert.doesNotMatch(boss.textContent,/Renfort|Brume/);
      assert.match(post.textContent,/\/\[\/strike\]/);
      assert.equal(cards[3].dataset.partial,'1');
      assert.ok(!boss.dataset.partial);
    },{expected:5});
  }
});

test('Triplet barré • refuser le zéro éventuel, la valeur positive ou la liste sans frontière', () => {
  const turn = crossedTurn('0 (+5/t)');
  for (const html of ['45 (+5/t)','0 si échec','0 (+5/t) si Aube gagne','0 → 40','<s>0</s>','0 (ralliement)'].map(hp => crossedTurn(hp)).concat([
    turn.replace('0 (+5/t)</strong>','0 (+5/t)</strong> si échec'),
    turn.replace('</strike><ul>', '</strike>Note : <ul>'),
    turn.replace('Aube contre Nuit', 'Récit'),turn.replace('<ul>', '<ul hidden>'),turn.replace('<ul>', '<ul><li>Récit</li>'),
    turn.replace('<li class=', '<li hidden class='), turn.replace('<em>A</em>', '<em hidden>A</em>'),
    turn.replace('<em>A</em>', '[code]A[/code]'),turn.replace('<em>A</em>', '<code>A</code>'),
    turn.replace('0 (+5/t)','<span hidden>0</span>'),
    turn.replace('0 (+5/t)</strong><br>','0 (+5/t)</strong><br><span hidden>suite</span>'),
    turn.replace(' : <br></strike>',' : si échec<br></strike>'),
    turn.replace('D</em> : effet.', 'D</em> : ' + triplet('Autre',5)),
    '<blockquote>' + turn + '</blockquote>'
  ])) replayArchive(995,222,html,(_,cards) => assert.ok(!cards.some(c => c.dataset.personnage==='nuit' && c.dataset.ko)));
});

test('Triplet barré • ne pas ouvrir une nouvelle lecture avant 2024', () => {
  const turn = crossedTurn('0 (+5/t)').replace('/[/strike]', '/');
  for (const [date, count] of [['Dim 31 Déc 2023 - 23:59',0],['Lun 1 Jan 2024 - 0:00',5]]) {
    replayArchive(995,222,(doc,id) => {
      doc.body.innerHTML = '<table><tbody><tr class="post" id="p' + id + '"><td><table><tbody><tr><td>' +
        '<span class="postdetails"><img>Sujet <img>' + date + '</span></td></tr>' +
        '<tr><td><div class="postbody"><div>' + turn + '</div></div></td></tr></tbody></table></td></tr></tbody></table>';
      return doc.querySelector('.postbody');
    },null,{expected:count});
  }
});
