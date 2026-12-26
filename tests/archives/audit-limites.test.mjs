import assert from 'node:assert/strict';
import { test } from 'node:test';
import { replayArchive } from '../archive.mjs';

// Fragments réduits et inventés. Le même gabarit doit fonctionner sur une
// autre page. La restauration du DOM est contrôlée par replayArchive.
const title = '<div class="titre">Combat</div><br>';
const vs = '<br><div class="combat-séparation">Contre</div><br>';
const field = name => '<span class="bestiaire-champ">' + name + '</span> : ';
const cap = '<br>' + field('Capacités spéciales');
const entry = label => '<li class="capacité_spéciale"><em>' + label + '</em> : Action.</li>';
const health = (name, hp = 120, role = 'invocation') => '<strong class="' + role + '">' + name +
  '</strong> : <strong class="vitalité">' + hp + '</strong>';
const actor = (name, hp, role) => health(name, hp, role) +
  '<br>' + field('Vitesse') + '<strong class="vitesse">30</strong><br>' +
  field('Dégâts') + '<strong class="dégâts">52</strong>';
const duel = a => title + a + vs + actor('Roi');
const replay = (source, expected, inspect) => replayArchive(9777, 55555, source, inspect, {expected});

const capture = '<div align="center">[CAPTURE] Début du combat</div><br>';
const beast = name => '<strong>' + name + '</strong> : <div class="vitalité">110</div><br>' +
  'Vitesse : <div class="vitesse">30</div><br>Dégâts : <div class="dégâts">52</div>';
const actions = '<i>Charge</i> : Bondit.<br><i>Riposte</i> : Frappe.<br><i>Repos</i> : Attend.';
const hunt = capture + beast('Orque') + '<br>Capacités spéciales : ' + actions +
  '<br><br>-----VERSUS-----<br>' + beast('Cerf');

test('Capture • les trois intitulés italiques s’arrêtent au VERSUS textuel', () => {
  replay(hunt, 2, (post, [a, b]) => {
    assert.deepEqual([...a.querySelectorAll('li')].map(li => li.textContent),
      ['Charge : Bondit.', 'Riposte : Frappe.', 'Repos : Attend.']);
    assert.equal(a.querySelectorAll('[data-fdc-legacy-state="unknown"]').length, 3);
    assert.ok(!a.dataset.partial && !b.querySelector('li'));
    assert.ok(post.textContent.includes('-----VERSUS-----'));
  });
  replay(hunt.replace(capture, ''), 0);
  replay(hunt.replace('Attend.', 'Attend.<br>Il raconte son périple.'), 2, (post, [a]) => {
    assert.ok(post.textContent.includes('Il raconte son périple.'));
    assert.ok(!a.querySelector('li'));
  });
});

for (const hp of ['0', '120']) {
  for (const double of [false, true]) {
    const wrap = html => '<span><s>' + html + '</s></span>';
    const card = wrap(actor('Hibours', hp).replace('30</', '30 -120/tour</'));
    test('Hibours • ' + hp + ' PV et ' + (double ? 'double' : 'simple') + ' barre', () => {
      replay(duel(double ? wrap(card) : card), 2, (post, [a]) => {
        assert.equal(a.dataset.ko === '1', hp === '0');
        assert.equal(a.dataset.retired === '1', hp !== '0');
        assert.equal(a.querySelector('.vitesse').textContent, '30 -120/tour');
      });
    });
  }
}

test('Statistiques • conserver les variations par tour sur les trois valeurs', () => {
  const change = ' (+<span class="stat-bonus">160</span>/tour)';
  const card = actor('Invocation').replace('120</strong>', '120</strong>' + change)
    .replace('30</strong>', '30</strong>' + change) + ' <strong class="elfe">(+10/t)</strong>';
  replay(duel(card), 2, (post, [a]) => {
    assert.equal(a.querySelectorAll('.stat-bonus').length, 2);
    assert.equal(a.querySelector('.elfe')?.textContent, '(+10/t)');
    assert.equal(a.textContent.match(/160/g).length, 2);
  });
});

test('Marques de créature • pictogramme du nom ou du boss barré', () => {
  const mark = '<i class="icon alt-sprst" title="{créature superstitieuse}"></i>';
  const boss = '<i class="icon archi-boss" title="{archi-boss}"></i>';
  replay(duel(actor('Ronce').replace(' : ', mark + ' : ')), 2, (post, [a]) => {
    assert.equal(a.querySelector('.fdc-head .alt-sprst')?.title, '{créature superstitieuse}');
  });
  replay(duel('<span><s>' + boss + actor('Ronce', 0) + '</s></span>'), 2, (post, [a]) => {
    assert.equal(a.querySelector('.fdc-head .archi-boss')?.title, '{archi-boss}');
    assert.equal(a.dataset.ko, '1');
  });
});

test('Invocation barrée • la régénération ne donne aucune vitesse à Diablotine D', () => {
  const down = '<br><span><s>' + health('Diablotine D', 'KO') + ' (+50/t)</s></span>';
  replay(duel(actor('Aube') + down), 3, (post, [, b]) => {
    assert.equal(b.dataset.ko, '1');
    assert.ok(b.textContent.includes('(+50/t)'));
    assert.ok(!b.querySelector('.vitesse,.dégâts'));
  });
  replay(duel(actor('Aube') + down.replace('Diablotine D', 'Baliste')), 2,
    post => assert.ok(post.textContent.includes('Baliste')));
});

for (const tag of ['em', 'i']) {
  test('Lune • le mirage sous ' + tag + ' exige la capacité du propriétaire', () => {
    const mage = actor('Lune', 90, 'elfe');
    const mirror = '<br><' + tag + '>' + health('Mirage', 45, 'bestiaire-nom') + '</' + tag + '>';
    replay(duel(mage + cap + '<ul>' + entry('Mirage') + '</ul>' + mirror), 3, (post, [a, b]) => {
      assert.equal(a.querySelectorAll('li').length, 1);
      assert.equal(b.dataset.personnage, 'mirage');
      assert.ok(!b.querySelector('.vitesse,.dégâts'));
    });
    replay(duel(mage + mirror), 2);
  });
}

const naga = actor('Shelzee', 110, 'naga') + cap;
test('Shelzee • dégager le séparateur bloqué à la fin de la liste de capacités', () => {
  const spoiler = '<dl class="codebox spoiler"><dt>Dégâts</dt><dd>Note.</dd></dl>';
  const source = title + naga + '<ul>' + entry('Sort') + spoiler + vs + '</ul>' + actor('Roi');
  replay(source, 2, (post, [a]) => {
    assert.ok(!a.querySelector('.combat-séparation'));
    assert.equal(a.querySelectorAll('li').length, 1);
    assert.ok(post.innerHTML.includes(spoiler));
    assert.ok(post.querySelector('[data-fdc-versus]'));
  });
});

test('Shelzee • dégager six capacités et conserver leurs états avant les deux adversaires', () => {
  const blocked = '<li class="capacité_spéciale"><s>Garde</s> [Bloquée]</li>';
  const source = title + naga + '<span><ul><span>' + blocked + entry('Sort').repeat(5) + '</span></ul>' +
    vs + actor('Sylhsilscesth') + '<br>' + actor('Izzirszaaz') + '</span>';
  replay(source, 3, (post, [a]) => {
    assert.equal(a.querySelectorAll('li').length, 6);
    assert.equal(a.querySelector('li').dataset.fdcState, 'blocked');
    assert.ok(!a.querySelector('.combat-séparation'));
  });
});

const extra = '<ul><li class="capacité_spéciale volée">Frappe</li></ul>';
const split = actor('Aube') + cap + '<ul>' + entry('Élan') + '</ul>';
test('Capacités • trois listes voisines sous un seul titre, sans perdre les états', () => {
  replay(duel(split + extra + '<br>' + extra.replace('volée', 'inactive')), 2, (post, [a]) => {
    assert.deepEqual([...a.querySelectorAll('li')].map(n => n.dataset.fdcState), ['normal', 'stolen', 'inactive']);
    assert.ok(!post.querySelector('[data-fdc-anomalies]'));
    assert.equal(post.querySelectorAll('li').length, 3);
  });
});
for (const [label, gap, partial] of [
  ['apparence', '<dl class="codebox spoiler"><dt>Apparence</dt><dd>Note.</dd></dl>', true],
  ['malus', '<br>' + field('Malus'), false],
  ['autre récit', '<br>La nuit tombe.<br>', false],
  ['titre', '<div class="titre">Récompenses</div>', false]
]) {
  test('Capacités • la deuxième liste reste native après ' + label, () => {
    replay(duel(split + gap + extra), 2, (post, [a]) => {
      assert.equal(a.querySelectorAll('li').length, 1);
      assert.ok(post.innerHTML.includes(extra));
      assert.equal(post.textContent.includes('Lecture partielle'), partial);
    });
  });
}
