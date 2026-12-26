import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';
import {message} from '../helpers.mjs';

const title = '<div class="titre">[Duel] Iris contre Jasmin</div><br><br>';
const versus = '<br><br><div class="combat-séparation">Contre</div><br><br>';
const caps = '<br><span class="bestiaire-champ">Capacités spéciales</span> :<br>';
const li = (name, detail) => '<li class="capacité_spéciale"><em>' + name + '</em> : ' + detail + '</li>';
const ward = li('× Mirage', 'Crée une image rémanente du personnage qui possède 1000 de vitalité.');
const spell = li('Garde', 'Absorbe une attaque.');
const crossed = text => '<span><strike>' + text + '</strike></span>';
const spoiler = name => '<dl class="codebox spoiler"><dt class="spoiler_title">' + name +
  '</dt><dd><div class="spoiler_content hidden" hidden="until-found">Texte préservé.</div></dd></dl>';
const health = (name, value, kind = 'humain') => '<strong class="' + kind + '">' + name +
  '</strong> : <strong class="vitalité">' + value + '</strong>';
const stats = '<br><span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">50</strong>' +
  '<br><span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">12</strong>';
const fighter = name => health(name, 100) + stats;
const begin = title + fighter('Iris') + versus;
const end = versus + fighter('Jasmin');

function replay(html, expected, inspect) {
  let controls;
  replayArchive(995, 234, (doc, id) => {
    const post = message(doc, html, id);
    controls = [...post.querySelectorAll('dl,dt,dd,.spoiler_content,a')].map(n => [n, n.outerHTML]);
    return post;
  }, (post, cards) => {
    for (const [node, source] of controls) {
      assert.ok(post.contains(node));
      assert.equal(node.outerHTML, source);
    }
    if (expected !== undefined) assert.doesNotMatch(post.textContent, /Tour partiellement converti|Fiche non convertie/);
    inspect?.(post, cards);
  }, {expected});
}

test('Tours anciens • les statuts accolés à la vitalité restent lisibles', () => {
  const team = title + fighter('Aube') + '<br><br>';
  for (const status of [' <font color="red">[Paralysé]</font>', ' (-<span class="poison">12</span>/tour)']) {
    replay(team + health('Iris', 100) + status + stats + end, 3, (_, [,card]) => {
      assert.match(card.querySelector('.vitalité').textContent, /Paralysé|12/);
    });
  }
  replay(team + crossed(health('Iris', 0)) + ' K.O.' + stats + end, 3, (_, [,card]) => {
    assert.equal(card.dataset.ko, '1');
    assert.match(card.textContent, /K\.O\./);
  });
  const aura = crossed('<span class="bestiaire-champ">Aura Exaltée</span> : <font color="#0094DE">0</font>');
  replay(team + health('Iris', 85) + '<br>' + aura + stats + end, 3, (_, [,card]) => {
    assert.equal(card.querySelector('.aura strike')?.textContent, '0');
    assert.ok(!card.dataset.ko);
  });
});

test('Variantes de capacités • le texte et les contrôles ne disparaissent pas', () => {
  const fixtures = [
    ['<br><span class="bestiaire-champ">' + spoiler('Capacités spéciales :') + '</span>', 'Texte préservé.'],
    ['<br><span class="bestiaire-champ">Capacités spéciales : </span> ' + crossed('+10% de dégâts en cas de pluie'), 'en cas de pluie'],
    [caps + spell.replace('capacité_spéciale', 'capacité_spéciale&quot;'), 'Absorbe une attaque.'],
    [caps + '<div class="capacité_spéciale utilisée">* <em>Garde</em> : Une fois.</div>', 'Une fois.'],
    [caps.replace('Capacités spéciales', 'Capacité spéciale') +
      '<i>Classe Protecteur : Les dégâts subis sont divisés par deux. [Imblocable].<br>De plus, protège les alliés.</i>', 'protège les alliés.']
  ];
  for (const [effect, detail] of fixtures) {
    replay(title + fighter('Iris') + effect + end, 2, (_, [card]) => assert.ok(card.textContent.includes(detail), detail));
  }
  replay(begin + fighter('Jasmin - mercenaire') + caps + "<i>Jasmin</i> n'utilise pas de dé", 2, (_, cards) => {
    assert.match(cards[1].textContent, /n'utilise pas de dé/);
  });
});

test('Listes • une barre commune reste limitée aux deux premières capacités', () => {
  const list = crossed(spell + '<br>' + li('Reflet', 'Une fois.')) + '<br>' + li('Marche', '+10 de vitesse.');
  const invocation = '<br><br><strong><span class="invocation">Loutre</span></strong> : <strong class="vitalité">78</strong>' +
    stats + '<br><u>Capacités spéciales</u> : <i>Rage :</i> Augmente ses dégâts.';
  replay(title + fighter('Iris') + caps + list + invocation + end, 3, (_, [iris, pet]) => {
    assert.equal(iris.querySelectorAll('li strike').length, 2);
    assert.ok(!iris.querySelector('li:last-child strike'));
    assert.equal(pet.dataset.personnage, 'loutre');
    assert.match(pet.textContent, /Augmente ses dégâts/);
  });
});

test('Liste mal fermée • la séparation et le camp suivant sortent de la liste', () => {
  const opponent = 'Vitesse de <a href="/u12">Jasmin</a> : <strong class="vitesse">50</strong><br><br>' + fighter('Jasmin');
  const pet = '<br><br>' + health('Loutre', 0, 'invocation') + stats + caps + '<ul>' + spell + versus + opponent + '</ul>';
  replay(title + fighter('Iris') + pet, 3, (post, cards) => {
    assert.equal(cards[1].dataset.personnage, 'loutre');
    assert.ok(!cards[2].closest('ul'));
    assert.ok(!post.querySelector('.combat-séparation').closest('ul'));
  });
});

test('Partitions • le spoiler reste entier et le triplet suivant en dehors de la puce', () => {
  const partitions = '<em>Partitions musicales</em><br>' + spoiler('Liste des partitions :') + '<br>';
  const song = '<li class="capacité_spéciale">' + partitions + fighter('Loutre') + '</li>';
  replay(begin + fighter('Jasmin') + caps + spell + song, 3, (_, cards) => {
    assert.equal(cards[2].dataset.personnage, 'loutre');
    assert.ok(!cards[2].closest('li'));
  });
  const fallen = '<li class="capacité_spéciale"><strike>' + partitions + health('Loutre', 0, '') + stats +
    caps + '</strike></li><li class="capacité_spéciale"><strike><em>Rage</em> : Un seul coup.</strike></li>';
  replay(begin + fighter('Jasmin') + caps + spell + fallen + '<br>' + fighter('Biche'), 4, (_, cards) => {
    assert.equal(cards[2].dataset.ko, '1');
    assert.match(cards[2].textContent, /Un seul coup/);
    assert.ok(!cards[3].dataset.ko);
  });
});

test('Fiche entièrement barrée • le spoiler reste natif et la fiche est retirée sans K.O.', () => {
  const source = fighter('Iris') + caps;
  for (const html of [crossed(source + spoiler('Spoiler:')) + end, '<span><strike>' + source + '</strike>' +
    spoiler('Spoiler:') + end + '</span>']) {
    replay(title + fighter('Aube') + '<br><br>' + html, 3, (_, [,card, opponent]) => {
      assert.equal(card.dataset.retired, '1');
      assert.ok(!card.dataset.ko);
      assert.ok(card.querySelector('dl.spoiler'));
      assert.ok(!opponent.closest('strike'));
    });
  }
});

test('Mirages • sans vitesse, avec propriétaire visible et cible concordante', () => {
  const owner = begin + fighter('Jasmin') + caps + '<ul>' + ward + '</ul><br><br>';
  const copy = health('Image rémanente', 0, 'bestiaire-nom') + '<br>' + li('Mirage', 'Se prend les dégâts à la place de Jasmin.');
  for (const effect of [health('Mirage', 1000, 'bestiaire-nom'), crossed(copy)]) {
    replay(owner + effect, 3, (_, cards) => {
      assert.equal(cards[2].dataset.fdcEffect, 'auxiliaire');
      assert.ok(!cards[2].querySelector('.vitesse'));
      assert.equal(!!cards[2].dataset.ko, effect === crossed(copy));
    });
  }
  for (const source of [owner + crossed(copy.replace('Jasmin', 'Iris')), owner.replace(ward, spell) + crossed(copy),
    owner + '<blockquote>' + crossed(copy) + '</blockquote>', owner + '<div hidden>' + crossed(copy) + '</div>']) {
    replay(source, undefined, (post, cards) => assert.ok(!cards.some(card => card.dataset.fdcEffect)));
  }
});
