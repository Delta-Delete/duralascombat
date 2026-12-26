import assert from 'node:assert/strict';
import {test} from 'node:test';
import {replayArchive} from '../archive.mjs';
import {message} from '../helpers.mjs';

const title = '<div class="titre">Combat</div><br>';
const vs = '<br><div class="combat-séparation">Contre</div><br>';
const fighter = name => '<strong class="humain">' + name + '</strong> : <strong class="vitalité">210</strong><br>' +
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">95</strong><br>' +
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">38</strong>';
const list = body => title + fighter('Aube') + '<br><span class="bestiaire-champ">Capacités spéciales</span> : <ul>' + body + '</ul>' + vs + fighter('Nuit');
const replay = (source, inspect) => replayArchive(9777, 55555, source, inspect, {expected: 2});

test('Les liens de deux anciennes fiches gardent leur identité et leurs événements, même sans href distinct', () => {
  const name = '<a class="mentiontag" href="/u12" data-id="12">@Aube</a>';
  const power = '<i><a href="https://example.org/a">Garde</a></i> : Protection';
  const actor = who => who + ' : <font color="green">390</font><br>Vitesse : <font color="orange">90</font><br>Dégâts : <font color="red">33</font><br>Bonus : ' + power;
  const source = title + actor(name) + vs + actor('Brume');
  const hits = [];
  let links;
  replay((doc, id) => {
    const post = message(doc, source, id);
    links = [...post.querySelectorAll('a')];
    links.forEach((link, index) => link.addEventListener('click', event => {event.preventDefault(); hits.push(index);}));
    return post;
  }, post => {
    const live = [...post.querySelectorAll('[data-fdc] a')];
    assert.equal(live.length, 3);
    live.forEach((link, i) => {
      assert.ok(link === links[i], 'lien original ' + i);
      link.dispatchEvent(new post.ownerDocument.defaultView.Event('click', {cancelable:true}));
    });
    assert.deepEqual(hits, [0,1,2]);
  });
});

test('Une récompense chiffrée peut donner une équivalence entre parenthèses', () => {
  const item = '<li><em>Butin</em> : x1 preuve de courage (au choix, 2 os OU 2 crocs).</li>';
  const negatives = ['x1 attaque (au choix)', '2 tours de garde (protège)', '1 vie (reste)', 'Le joueur vole un butin (x2)', 'x1 os (incomplet'];
  const source = item + negatives.map(text => '<li><em>Butin</em> : ' + text + '</li>').join('') +
    '<li class="capacité_spéciale active"><em>Butin</em> : x1 os (après le duel)</li>';
  replay(list(source), (post,[card]) => {
    const rows = [...card.querySelectorAll('li')];
    assert.equal(rows[0].textContent, 'Butin : x1 preuve de courage (au choix, 2 os OU 2 crocs).');
    assert.ok(rows[0].querySelector('[data-fdc-loot]'));
    assert.equal(rows[0].dataset.fdcState, undefined);
    assert.ok(rows.slice(1).every(row => !row.querySelector('[data-fdc-loot]')));
    assert.equal(rows.at(-1).dataset.fdcState, 'normal');
  });
});

test('Un bouclier final visible complète la classe de la capacité, sans changer son usage ni les priorités', () => {
  const states = ['', 'active', 'utilisée', 'inactive', 'bloquée', 'volée'];
  const body = states.map(cls => '<li class="capacité_spéciale ' + cls + '"><em>Garde</em> : protection [Imblocable].</li>').join('');
  const negatives = ['[Imblocable] au prochain tour', '<span hidden>[Imblocable]</span>', '<span class="spoiler">[Imblocable]</span>', '<span style="opacity:0">[Imblocable]</span>'];
  replay(list(body + negatives.map(s => '<li class="capacité_spéciale inactive">Élan : ' + s + '</li>').join('')), (post,[card]) => {
    const rows = [...card.querySelectorAll('li')];
    assert.deepEqual(rows.map(n=>n.dataset.fdcState), ['shield','shield','shield-used','shield-inactive','blocked','stolen',...negatives.map(()=> 'inactive')]);
    assert.ok(rows.every(n => !n.classList.contains('imblocable')));
    assert.ok(post.querySelector('[data-fdc-legend] .fdc-states').textContent.includes('Imblocable'));
  });
});

test('Les anciennes classes composées gardent leur orthographe et leur état', () => {
  const lines = '<li class="capacité_spéciale_utilisée">Chant : effet.</li>' +
    '<li class="capacité_spéciale_imblocable">Garde : effet.</li>';
  replay(list(lines), (post,[card]) => {
    const [used,shield] = card.querySelectorAll('li');
    assert.equal(used.dataset.fdcState, 'used');
    assert.equal(used.getAttribute('tabindex'), '0');
    assert.equal(shield.dataset.fdcState, 'shield');
    assert.equal(shield.className, 'capacité_spéciale_imblocable');
  });
});

test('Le code suivant une capacité ne lui donne jamais son état et ne masque pas celui déjà visible', () => {
  const block = '<br><dl class="codebox"><dt>Code</dt><dd>Exemple [Imblocable]</dd></dl>';
  const before = '<li class="capacité_spéciale"><em>Élan</em> : +30';
  replay(list(before + ' [Imblocable]' + block + '</li>' + before + block + '</li>'), (post,[card]) => {
    assert.deepEqual([...card.querySelectorAll('li')].map(n => n.dataset.fdcState), ['shield', 'normal']);
    assert.equal(card.querySelectorAll('.codebox').length, 2);
  });
});

test('Une ancienne puce de terrain non fermée accepte un total auto visible et garde le nombre publié', () => {
  const match = (value, attr = '') => title + '<li class="capacité_spéciale"><em>Jeu d’adresse</em> : Test.<br><br>' +
    '<em' + attr + '>Vitesse de l’équipe</em> : <strong class="vitesse">' + value + '</strong><br><br>' +
    fighter('Aube') + '<br>' + fighter('Lune') + vs + fighter('Brume') + '</li>';
  for (const [source, expected] of [['auto','190'], ['195','195']]) {
    replayArchive(9777, 55555, match(source), post => {
      assert.equal(post.querySelector('[data-fdc-team] .vitesse')?.textContent, expected);
    }, {expected: 3});
  }
  replayArchive(9777, 55555, match('auto',' hidden'), post => {
    assert.equal(post.querySelector('[data-fdc-team]'), null);
  });
});

test('Une sous-liste ne fournit jamais son état à la capacité parente', () => {
  const sub = '<ul><li>Enfant [Imblocable]</li></ul>';
  const code = '<br> \n <dl class="codebox"><dt>Code</dt><dd>Exemple [Volée]</dd></dl>';
  const item = '<li class="capacité_spéciale"><em>Élan</em> : +30';
  replay(list(item + sub + '</li>' + item + ' [Imblocable]' + code + '</li>'), (post,[card]) => {
    assert.deepEqual([...card.querySelectorAll(':scope > ul > li')].map(n => n.dataset.fdcState), ['normal', 'shield']);
  });
});

test('Une équivalence peut concerner chaque lot, indépendamment de leur ordre', () => {
  const values = ['x1 os (10 PO) + x2 crocs (5 PO)', 'x1 os (10 PO) OU x2 crocs', 'x2 crocs OU x1 os (10 PO)'];
  replay(list(values.map(v => '<li><em>Butin</em> : ' + v + '</li>').join('')), (post,[card]) => {
    assert.deepEqual([...card.querySelectorAll('[data-fdc-loot]')].map(e=>e.textContent), values.map(v=>'Butin : ' + v));
  });
});
for (const tag of ['strong', 'b', 'span']) {
  test('Le lien du nom reste actif sous ' + tag, () => {
    const name = '<' + tag + '><a class="mentiontag" href="https://www.lemondededuralas.org/u12">@Aube</a></' + tag + '>';
    const actor = who => who + ' : <font color="green">390</font><br>Vitesse : <font color="orange">90</font><br>Dégâts : <font color="red">33</font>';
    let link;
    replay((doc,id) => {
      const post=message(doc,title+actor(name)+vs+actor('Nuit'),id);
      link=post.querySelector('a');
      return post;
    }, (post,[a]) => assert.ok(a.querySelector('a')===link));
  });
}
test('Une ligne de terrain barrée ne libère pas un bandeau automatique', () => {
  const match=title+'<li class="capacité_spéciale" style="text-decoration:line-through"><em>Jeu d’adresse</em> : Test.<br><br>'+
    '<em>Vitesse de l’équipe</em> : <strong class="vitesse">auto</strong><br><br>'+
    fighter('Aube')+'<br>'+fighter('Lune')+vs+fighter('Brume')+'</li>';
  replayArchive(9777,55555,match,post=>assert.equal(post.querySelector('[data-fdc-team]'),null));
});
