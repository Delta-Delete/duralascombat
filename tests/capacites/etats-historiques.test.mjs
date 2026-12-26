import assert from 'node:assert/strict';
import { test } from 'node:test';
import { replayArchive } from '../archive.mjs';
import { message } from '../helpers.mjs';

// Témoins synthétiques SOC-006. Chaque rejeu contrôle aussi le second passage,
// la restitution du HTML et l'identité de tous les nœuds du message.
const fighter = name => '<strong class="humain">' + name + '</strong> : <strong class="vitalité">312</strong><br>' +
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">56</strong><br>' +
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">27</strong>';
const heading = '<span class="bestiaire-champ">Capacités spéciales</span> : ';
const ability = (state, body, attrs = '') => '<li class="capacité_spéciale ' + state + '" ' + attrs + '>' + body + '</li>';
const list = body => '<ul>' + body + '</ul>';
const box = body => '<div class="sans_br">' + body + '</div>';
const duel = body => '<div class="titre">Combat</div><br>' + fighter('Aube') + '<br>' + heading + body +
  '<br><div class="combat-séparation">Contre</div><br>' + fighter('Brume');
const replay = (source, inspect) => replayArchive(9777, 55555, source, inspect, {expected: 2});

const suffixes = {
  '[Bloquée]': 'blocked', '[Annulée]': 'blocked', '[Volée]': 'stolen', '[Inactif]': 'inactive',
  '[Utilisée]': 'used', '[Imblocable]': 'shield', '[Imblocable] [Utilisée]': 'shield-used',
  '[Imblocable] [Inactive]': 'shield-inactive', '[Active]': 'normal'
};
for (const prefix of ['* <em>Garde</em>', '<i>Riposte</i>']) {
  test('États historiques et ponctuation finale • ' + prefix, () => {
    for (const punct of ['', '.', ' ;']) {
      const entries = Object.keys(suffixes).map(state => prefix + ' : Atténue les coups. ' + state + punct);
      replay(duel('<br>' + entries.join('<br>')), (post, [card]) => {
        const rows = [...card.querySelectorAll('li')];
        assert.deepEqual(rows.map(row => row.dataset.fdcState), Object.values(suffixes));
        assert.deepEqual(rows.map(row => row.textContent), entries.map(text => text.replace(/^\* |<[^>]+>/g, '')));
      });
    }
  });
}
test('Un état cité dans la description ne remplace ni le texte ni une classe native', () => {
  replay(duel('<br><i>Riposte</i> : Contre [Volée] au tour suivant.'), (post, [a]) => {
    assert.equal(a.querySelector('li').dataset.fdcState, 'normal');
  });
  replay(duel(list(ability('inactive', 'Garde : effet [Utilisée].'))), (post, [a]) => {
    assert.equal(a.querySelector('li').dataset.fdcState, 'inactive');
  });
});

for (const attr of ['hidden', 'inert', 'aria-hidden="true"', 'style="display:none"', 'style="visibility:hidden"']) {
  test('Capacité et butin protégés • ' + attr, () => {
    const rows = ability('utilisée', 'Élan', attr) + ability('', 'Butin : 2 os', attr) + ability('active', 'Parade');
    replay(duel(list(rows)), (post, [card]) => {
      const [used, loot, normal] = card.querySelectorAll('li');
      for (const row of [used, loot]) {
        assert.equal(row.matches('[tabindex],[data-fdc-state],[data-fdc-loot-item],[aria-description]'), false);
        assert.equal(row.querySelector('[data-fdc-loot]'), null);
      }
      assert.equal(normal.dataset.fdcState, 'normal');
    });
  });
}

for (const kind of ['utilisée', 'imblocable utilisée']) {
  test('Tabulation sur la capacité ou sur un de ses descendants accessibles • ' + kind, () => {
    const link = '<a href="/detail">Lien</a>';
    const skipped = ['', '<span hidden>' + link + '</span>', '<span inert>' + link + '</span>',
      '<span style="display:none">' + link + '</span>', '<a href="/detail" tabindex="-1">Lien</a>',
      '<input type="hidden">', '<button disabled>Effet</button>'];
    const stops = [link, '<button>Effet</button>', '<span tabindex="0">Effet</span>', '<span tabindex="2">Effet</span>'];
    const body = [...skipped, ...stops].map(node => ability(kind, 'Garde : ' + node)).join('');
    replay(duel(list(body + ability(kind, 'Choix du juge', 'tabindex="-1"'))), (post, [a]) => {
      const tabs = [...a.querySelectorAll('li')].map(row => row.getAttribute('tabindex'));
      assert.deepEqual(tabs, [...skipped.map(() => '0'), ...stops.map(() => null), '-1']);
    });
  });
}

for (const tag of ['ul', 'ol']) {
  test('Liste mixte sous sans_br • lien et écouteur conservés pendant le rendu • ' + tag, () => {
    let count = 0, link;
    const body = '<' + tag + '>' + ability('utilisée', '<a href="/detail">Garde</a>') +
      '<li>Riposte : +5</li></' + tag + '>';
    replay((document, id) => {
      const post = message(document, duel(box('<br>' + body + '<br>')), id);
      link = post.querySelector('a');
      link.addEventListener('click', () => count++);
      return post;
    }, (post, [a]) => {
      const displayed = a.querySelector('li a');
      assert.ok(displayed === link);
      displayed.dispatchEvent(new post.ownerDocument.defaultView.Event('click'));
      assert.equal(count, 1);
      const [first, second] = a.querySelectorAll('li');
      assert.equal(first.dataset.fdcState, 'used');
      assert.equal(second.dataset.fdcLegacyState, 'unknown');
      assert.equal(second.dataset.fdcState, undefined);
    });
  });
}

test('Rubrique répétée • les deux listes natives restent au même combattant', () => {
  const first = list(ability('utilisée', 'Garde'));
  const second = list(ability('volée', 'Riposte'));
  replay(duel(first + '<br>' + heading + second), (post, [a, b]) => {
    assert.deepEqual([...a.querySelectorAll('li')].map(row => row.dataset.fdcState), ['used', 'stolen']);
    assert.equal(a.dataset.fdcWarning, 'capacites-double');
    assert.equal(b.querySelector('li'), null);
  });
});

test('Rubrique répétée • liste complexe signalée, contenu et ordre préservés', () => {
  const second = '<ol start="2">' + ability('volée', 'Riposte') + '</ol>';
  replay(duel(list(ability('active', 'Garde')) + '<br>' + heading + second), (post, [a]) => {
    assert.equal(a.dataset.partial, '1');
    assert.equal(a.querySelectorAll('li').length, 1);
    const outside = post.querySelector('ol li');
    assert.equal(outside.closest('[data-fdc]'), null);
    assert.equal(outside.dataset.fdcState, undefined);
  });
});

test('Titre et liste sous sans_br • conserver les propriétaires, le spoiler et le butin', () => {
  // Structure de t5201, sans reprendre les textes du forum ni cibler son adresse.
  const spoiler = '<dl class="codebox spoiler"><dt>Partitions</dt><dd>' +
    '<div class="spoiler_content" hidden>' + ability('volée', 'Secret') + '</div></dd></dl>';
  const first = ability('active', 'Musique' + spoiler) + '<em>' + ability('utilisée', 'Garde') + '</em>';
  const second = ability('inactive', 'Riposte') + '<li><u>Butin ?</u> 3 os</li>';
  const html = '<div class="titre">Aube contre Brume</div><br>' + fighter('Aube') + '<br>' + box(heading + list(first)) +
    '<br>' + fighter('Brume') + '<br>' + box(heading + list(second));
  replay(html, (post, [a, b]) => {
    const states = card => [...card.querySelectorAll('[data-fdc-state]')].map(row => row.dataset.fdcState);
    assert.deepEqual(states(a), ['normal', 'used']);
    assert.deepEqual(states(b), ['inactive']);
    assert.equal(a.querySelector('.spoiler li').dataset.fdcState, undefined);
    assert.equal(a.querySelector('[data-fdc-loot]'), null);
    assert.equal(b.querySelector('[data-fdc-loot]').textContent, 'Butin ? 3 os');
  });
});

test('Boîte sans_br ambiguë • ne pas absorber du récit avec les capacités', () => {
  const mixed = heading + list(ability('utilisée', 'Élan')) + '<br>La nuit tombe.';
  const html = '<div class="titre">Aube contre Brume</div><br>' + fighter('Aube') + '<br>' + box(mixed) +
    '<br>' + fighter('Brume');
  replay(html, (post, [a]) => {
    assert.equal(a.dataset.partial, '1');
    assert.equal(a.querySelector('li'), null);
    assert.equal(post.querySelector('.sans_br li').dataset.fdcState, undefined);
  });
});

const encounter = body => '<div class="titre">Aube contre Brume</div><br>' +
  fighter('Aube') + '<br>' + body + '<br>' + fighter('Brume');
const amounts = '(<span class="vitalité">17</span> | <span class="vitesse">13</span> | <span class="dégâts">8</span>)';

test('Effet chiffré sous sans_br • ne pas inventer une fiche ou absorber la rubrique Malus suivante', () => {
  const effects = ability('non_réalisable', 'Bonus de 10% ' + amounts) +
    ability('utilisée', 'Invoque <strong class="humain">Lune</strong> avec des valeurs réduites ' + amounts + '.');
  const malus = '<span class="bestiaire-champ important">Malus</span> : ' + box(list('<li class="malus">Sommeil</li>'));
  replay(encounter(box(heading + list(effects)) + malus), (post, [a, b]) => {
    assert.equal(a.dataset.partial, undefined);
    assert.equal(a.querySelectorAll('li').length, 2);
    assert.equal(a.querySelector('.non_réalisable').dataset.fdcState, undefined);
    assert.equal(a.querySelector('.utilisée').dataset.fdcState, 'used');
    assert.equal(a.querySelector('.fdc-stats .vitesse').textContent, '56');
    assert.equal(a.querySelectorAll('li .vitesse').length, 2);
    assert.equal(post.querySelector('.malus').closest('[data-fdc]'), null);
    assert.equal(b.querySelector('li'), null);
  });
});

test('Chiffres ambigus ou masqués sous sans_br • un triplet incomplet reste natif', () => {
  for (const raw of [amounts.slice(1), amounts.replace(' | ', ' / '), amounts.replace('13', 'trois'),
    amounts.replace('class="vitesse"', 'class="vitesse" hidden'), amounts.replace(' | ', '</li><li class="capacité_spéciale"> | ')]) {
    const input = box(heading + list(ability('active', 'Bonus ' + raw)));
    replay(encounter(input), (post, [a]) => {
      assert.equal(a.dataset.partial, '1');
      assert.equal(a.querySelector('li'), null);
      assert.equal(post.querySelector('.sans_br li').dataset.fdcState, undefined);
    });
  }
});

const attack = list(ability('active', '<em>Vitesse</em> : Attaque deux fois.'));
const capture = '<span class="bestiaire-champ">Capture</span> : <span class="capture">Oiseau (+90, v+20)</span>';

test('Mention de capture finale sous sans_br • une capacité et la mention originale à la suite', () => {
  let original;
  replay((document, id) => {
    const post = message(document, encounter(box(heading + attack + '<br>' + capture)), id);
    original = post.querySelector('.capture');
    return post;
  }, (post, [a, b]) => {
    assert.equal(a.dataset.partial, undefined);
    assert.equal(a.querySelectorAll('li').length, 1);
    assert.equal(a.querySelector('li').dataset.fdcState, 'normal');
    assert.ok(a.querySelector('ul + .bestiaire-champ + .capture') === original);
    assert.equal(b.querySelector('.capture'), null);
  });
});

test('Mention de capture protégée ou ambiguë • conserver la boîte entière sans la convertir', () => {
  for (const line of [capture.replace('Capture', 'Butin'), capture.replace('Capture', '<span hidden>Capture</span>'),
    capture.replace('class="capture"', 'class="capture" aria-hidden="true"'), capture + '<br>La nuit tombe.']) {
    replay(encounter(box(heading + attack + '<br>' + line)), (post, [a]) => {
      assert.equal(a.dataset.partial, '1');
      assert.equal(a.querySelector('li'), null);
      assert.equal(post.querySelector('.capture').closest('[data-fdc]'), null);
    });
  }
});
