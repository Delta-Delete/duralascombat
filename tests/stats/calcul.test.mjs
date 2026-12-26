import assert from 'node:assert/strict';
import { test } from 'node:test';
import { preview } from '../helpers.mjs';

const { document, hud } = preview();

const title = '<div class="titre">Combat contre deux groupes</div><br>';
const versus = '<div class="combat-séparation">Contre</div>';
const banner = (value = 'auto', label = 'Vitesse totale de l’équipe') =>
  '<em>' + label + ' : <strong class="vitesse">' + value + '</strong></em><br>';
const stat = (name, value, classes = '') =>
  '<span class="bestiaire-champ">' + name + '</span> : <strong class="' +
  name.toLowerCase() + (classes ? ' ' + classes : '') + '">' + value + '</strong>';

function fighter({name = 'Alpha', hp = '135', speed = '23', damage = '110', race = 'humain', classes = ''} = {}) {
  return '<strong class="' + race + '">' + name + '</strong> : <strong class="vitalité">' + hp +
    '</strong><br>' + stat('Vitesse', speed, classes) + '<br>' + stat('Dégâts', damage);
}
const alpha = fighter();
const beta = fighter({name: 'Beta', speed: '34'});
const opponent = banner() + fighter({name: 'Gamma', speed: '100'});
const duel = first => first + '<br>' + versus + '<br>' + opponent;

// Seule la règle du zéro isolé reste à confirmer par les arbitres.
// Pour ces trois cas, conserver le comportement de la 4.20 en attendant.
const zero = {reason: '0 PV seul, règle à confirmer', observed: '34'};

const cases = [];
function add(label, source, totals, {cards = 3, fiche = false, members} = {}) {
  const gap = typeof totals[0] === 'object' ? totals[0] : null;
  if (gap) {
    label += ' [' + gap.reason + ']';
    totals = [gap.observed, ...totals.slice(1)];
  }
  cases.push({label, source: title + source, totals, cards, fiche, members, gap});
}
function pair(label, first, expected = '57', {between = '', value = 'auto', partial = false} = {}) {
  const source = duel(banner(value) + first + '<br>' + between + beta);
  add(label, source, [expected, partial ? 'auto' : '100'], {cards: partial ? 2 : 3});
}

for (const value of [
  'auto', 'AUTO', 'aUto', '9', '3000', '5 500', '5\u00a0500', '5\u202f500', '±51', '99 (+25%)',
  '0', '0 (-20%)', '000', 'question', '4.066', '1,250', '?', '<b>auto</b>', '<b>400</b>', '<s>123</s> 5'
]) {
  const expected = value.toLowerCase() === 'auto' ? '57' : value.replace(/<[^>]+>/g, '');
  pair('Saisie du bandeau • ' + value, alpha, expected, {value});
}
for (const [hp, expected] of [
  ['0', zero], ['0 PV', zero], ['0 (KO)', '34'], ['0 (+40/t)', '57'], ['0 (+30%)', '57'],
  ['0 (-14/t)', '57'], ['K.O.', '34'], ['KO', '34'], ['ko (T4)', '34'], ['Mort', '34'], ['morte', '34'],
  ['KO depuis le Tour 3', '34'], ['(Mort)', '34'], ['0 ✟', '34'], ['0 (K.O.)', '34'], ['110 (+50)', '57'],
  ['0 si échec', '57'], ['KO au prochain tour', '57'], ['<s>137</s> 0', '34'], ['<s>0</s> 170', '57'], ['3 vies', '57']
]) pair('Vitalité • ' + hp, fighter({hp}), expected);

for (const [speed, expected = 'auto'] of [
  ['5', '39'], ['1 000', '1034'], ['1\u202f000', '1034'], ['1\u00a0000', '1034'], ['<b>23</b>', '57'],
  ['<span>23</span>', '57'], ['<font color="yellow">23</font>', '57'], ['+10%'], ['20 (+10%)'],
  ['1,0'], ['1.000'], ['-32'], ['<s>3</s>23'], ['2<sup>3</sup>'], ['<span hidden>2</span>3'],
  ['<span style="display:none">23</span>'], ['<span style="visibility:hidden">23</span>'],
  ['<span style="opacity:0">23</span>', 'auto'], ['<span style="font-size:0">23</span>', 'auto'],
  ['<em class="stat-malus">23</em>'], ['<span class="stat-bonus">23</span>'], ['<b><i>23</i></b>', '57'],
  ['9007199254740991'], ['9007199254740993'], ['0', '34'], ['0.5'], ['20/23'], ['2<br>3'],
  ['12 <small>3</small>'], ['1 2 3'], ['1 23'], ['4 22 2'], ['2 900 000', '2900034']
]) pair('Vitesse • ' + speed, fighter({speed}), expected);

for (const suffix of [' (+25%)', ' <span class="stat-bonus">+25%</span>', ' -30',
  ' <i>(+5/t)</i>', ' <span>(+23)</span>', ' (+35/tour)']) {
  const speed = stat('Vitesse', '23');
  pair('Modificateur après la vitesse •' + suffix, alpha.replace(speed, speed + suffix), 'auto');
}
for (const between of [
  '', '[===]<br>', '<u>Butin ?</u> 2 os dorés<br>', 'Butin : x2 os<br>', '<b>Butin</b> x2 os<br>',
  '<span class="bestiaire-champ">Butin</span> : 12 os<br>', '<s>Butin ? x1 os</s><br>',
  '<div align="center">---</div>', '<br><br><br>', '<div class="clear"></div>'
]) pair('Entre deux alliés • ' + (between || 'rien'), alpha, '57', {between});

for (const [name, between, partial = false] of [
  ['effet', 'Attaque doublée<br>'], ['butin incertain', '<b>Butin incertain</b> 20 os<br>'],
  ['vitesse isolée', '<strong class="vitesse">900</strong><br>', true],
  ['libellé isolé', '<span>Autre équipe</span>'],
  ['citation', '<blockquote>' + fighter({name: 'Roi', speed: '1000'}) + '</blockquote>'],
  ['spoiler', '<div class="spoiler">' + fighter({name: 'Gnome', speed: '888'}) + '</div>']
]) pair('Interruption du groupe • ' + name, alpha, 'auto', {between, partial});

for (const tag of ['s', 'del', 'strike']) {
  const crossed = body => '<span><' + tag + '>' + body + '</' + tag + '></span>';
  pair('Fiche barrée à zéro • ' + tag, crossed(fighter({hp: '0'})), '34');
  pair('Fiche barrée avec PV • ' + tag, crossed(alpha), 'auto');
  pair('Fiche barrée avec variation • ' + tag, crossed(fighter({hp: '0 (+21/t)'})), '34');
}
for (const classes of ['all', 'anti-bonus', 'anti_malus', 'anti-bonus anti-malus', 'antibonus', 'antimalus',
  'immunite', 'bonus', 'malus', 'vitesse-all']) {
  pair('Classe de vitesse • ' + classes, fighter({hp: '100', damage: '99', classes}));
}
for (const label of ['Vitesse de l’équipe', 'Vitesse totale de l’équipe', 'Vitesse d’équipe', 'Vitesse équipe',
  'Vitesse du joueur', 'Vitesse des ennemis', 'Vitesse de la team Guilde']) {
  add('Libellé • ' + label, banner('auto', label) + alpha + '<br>' + beta + versus + opponent, ['57', '100']);
}
for (const name of ['Alpha', 'Alpha et Beta', 'Alpha &amp; Loup', 'Élève', 'Élève d’or', "Élève d'or", 'Léopard 2']) {
  pair('Nom • ' + name, fighter({name}));
}
for (const text of ['MORT', 'K.O.']) {
  pair('Sans balise de vitalité • ' + text, alpha.replace('<strong class="vitalité">135</strong>', text), '34');
}
pair('Absorption', alpha.replace(stat('Dégâts', '110'), stat('Absorption', '107')));
pair('Aura', alpha + '<br>' + stat('Aura', '1000'));
pair('Vitesse dans une capacité', alpha + '<br><span class="bestiaire-champ">Capacités spéciales</span> : ' +
  '<ul><li class="capacité_spéciale"><em>Double vitesse</em> : +<strong class="vitesse">500</strong></li></ul>');

for (const count of [1, 2, 3, 7, 10, 50]) {
  const teams = Array.from({length: count}, (_, i) =>
    banner() + fighter({name: 'Alpha ' + i, speed: 100 + i}) + '<br>' + beta);
  const totals = teams.map((_, i) => String(134 + i));
  const members = teams.map((_, i) => ['Alpha ' + i, 'Beta']);
  for (const joiner of ['<br>', versus]) {
    add(count + ' groupe(s) • ' + joiner, teams.join(joiner), totals, {cards: 2 * count, members});
  }
}

const block = ['div', 'p', 'section', 'center', 'article'];
for (const tag of [...block, 'span', 'i', 'em', 'b']) {
  const wrap = html => '<' + tag + '>' + html + '</' + tag + '>';
  add('Premier combattant dans • ' + tag, duel(wrap(banner() + alpha) + '<br>' + beta),
    [block.includes(tag) ? '23' : '57', '100']);
  add('Bandeau dans • ' + tag, duel(wrap(banner()) + '<br>' + alpha + '<br>' + beta), ['57', '100']);
}
for (const differentCamp of [
  '<div class="bestiaire-séparation"></div>', '<hr>', '<div style="border-bottom:1px solid red">Versus</div>',
  '<div class="titre2">Contre</div>', versus
]) add('Limite • ' + differentCamp, banner() + alpha + '<br>' + differentCamp + beta + versus + opponent, ['23', '100']);

for (const hp of ['0', '200', 'K.O.']) {
  add('Fiche de membre • ' + hp, banner() + fighter({hp}) + '<br>' + beta, ['auto'], {cards: 2, fiche: true});
}
for (const [attr, expected = 'auto', partial = false] of [
  ['class="spoiler_content"'], ['class="spoiler"'], ['class="quote"'],
  ['data-fdc-ignore', 'auto', true], ['class="signature"', 'auto', true], ['aria-hidden="true"'], ['hidden'],
  ['inert'], ['style="display:none"'], ['style="visibility:hidden"'], ['style="text-decoration:line-through"']
]) pair('Vitesse englobée • ' + attr, fighter({speed: '<span ' + attr + '>23</span>'}), expected, {partial});

for (const hp of ['<i>(KO)</i>', '<span>K.O.</span>', '<b>KO</b>', '<small>Mort</small>', '<s>2</s> KO',
  'KO (+50/t)', 'KO (+150/t) ✟', '0 KO', '0 MORT', '0 (K.O. depuis le T2)']) {
  pair('K.O. explicite • ' + hp, fighter({hp}), '34');
}
for (const hp of ['0', '135', 'KO']) {
  pair('Total imposé avec PV • ' + hp, fighter({hp}), '2 123', {value: '2 123'});
  pair('Compagnon • ' + hp, fighter({hp, damage: '20', race: 'compagnon'}), hp === '0' ? zero : hp === 'KO' ? '34' : '57');
  pair('Total nul avec variation • ' + hp, fighter({hp, speed: '23 +5'}), '0', {value: '0'});
}
for (const classes of ['all', 'anti-bonus', 'anti-malus', 'anti-malus anti-bonus']) {
  pair('Immunité • ' + classes, fighter({hp: '50', damage: '80', classes}));
}
for (const speed of ['350', '<i>350</i>', '4\u202f000', '<s>400</s> 350', '+20%', '???']) {
  pair('Total imposé avec vitesse • ' + speed, fighter({speed}), '1 234', {value: '1 234'});
}
for (const attr of ['hidden', 'style="display:none"', 'aria-hidden="true"', 'class="spoiler"']) {
  pair('K.O. masqué • ' + attr, fighter({hp: '<span ' + attr + '>KO</span>'}), 'auto');
}
for (const attr of ['hidden', 'style="display:none"', 'aria-hidden="true"', 'class="spoiler_content"']) {
  pair('K.O. suivi de PV masqués • ' + attr, fighter({hp: 'KO<span ' + attr + '>135</span>'}), '34');
}

for (const [hp, expected] of [
  ['K.O. T4', '34'], ['K.O. au tour 4', '34'], ['Mort T3', '34'], ['Mort au T3', '34'],
  ['0 PV K.O.', '34'], ['0 PV - K.O.', '34'], ['<s>120</s> KO', '34'], ['<s>120</s> → KO', '34'],
  ['KO (+50/t)', '34'], ['K.O. (+20%)', '34'], ['K.O. au prochain tour', '57'], ['KO si échec', '57']
]) {
  pair('Statut en calcul automatique • ' + hp, fighter({hp}), expected);
  pair('Statut avec total imposé • ' + hp, fighter({hp}), '999', {value: '999'});
}

// Deux enrichissements sont intentionnels. Le moteur déplace la note placée
// après la vitesse ou la vitalité dans la valeur et ajoute un libellé à l'absorption.
function expectedText(el) {
  if (el.matches('.absorption')) return 'Absorption ' + el.textContent;
  let value = el.textContent;
  if (el.matches('.vitalité') || (el.matches('.vitesse') && el.previousElementSibling?.matches('.bestiaire-champ'))) {
    for (let n = el.nextSibling; n && n.localName !== 'br'; n = n.nextSibling) value += n.textContent;
  }
  return value;
}

function check({source, totals, cards, fiche, members, inspect}) {
  document.body.innerHTML = '<div class="post" id="p888888"><div class="postbody"><div>' + source + '</div></div></div>';
  const post = document.querySelector('.postbody');
  const before = post.outerHTML;
  const nodes = [post, ...post.querySelectorAll('*')].map(el => [el, [...el.childNodes]]);
  const published = [...post.querySelectorAll('em > strong.vitesse:first-child')].map(el => el.textContent.trim());
  const stats = [...post.querySelectorAll('.vitalité,.dégâts,.aura,.absorption,.vitesse')]
    .map(el => [el, expectedText(el)]);
  const count = hud.enhancePost(post, {fiche});
  const after = post.outerHTML;
  const teams = [...post.querySelectorAll('[data-fdc-team]')];

  assert.equal(count, cards, 'Nombre de cartes renvoyé');
  assert.equal(post.querySelectorAll('[data-fdc]').length, cards, 'Nombre de cartes rendues');
  assert.equal(teams.length, totals.length, 'Nombre de bandeaux');
  assert.equal(teams.length, published.length, 'Bandeau manquant ou ajouté');
  for (const [i, team] of teams.entries()) {
    const value = team.querySelector('.vitesse').textContent.trim();
    const result = hud.compare(team);
    const auto = published[i].toLowerCase() === 'auto';
    assert.equal(result.automatic, auto, 'Mode du bandeau ' + i);
    assert.equal(result.published, published[i], 'Valeur de départ du bandeau ' + i);
    assert.equal(value, totals[i], 'Affichage du bandeau ' + i);
    if (!auto || fiche) assert.equal(value, published[i], 'Valeur imposée ou en mode fiche');
    else if (value !== 'auto') assert.equal(result.total, Number(value), 'Calcul du bandeau ' + i);
    else assert.equal(team.dataset.calcul, 'indisponible', 'Somme suspendue');
    if (members) assert.deepEqual(result.members.map(m => m.name), members[i], 'Membres du groupe ' + i);
  }
  for (const [el, original] of stats) {
    assert.ok(post.contains(el), 'Une statistique a été retirée du message');
    if (el.closest('[data-fdc-team]') && original.trim().toLowerCase() === 'auto') continue;
    assert.equal(el.textContent, original, 'Une statistique publiée a été modifiée');
  }

  inspect?.(post, hud.compare(teams[0]));
  assert.equal(hud.enhancePost(post, {fiche}), count, 'Nouveau comptage après réapplication');
  assert.equal(post.outerHTML, after, 'Rendu instable après réapplication');
  hud.restore(post);
  assert.equal(post.outerHTML, before, 'Restauration HTML inexacte');
  for (const [el, children] of nodes) {
    assert.equal(el.childNodes.length, children.length, 'Nombre de nœuds après restauration');
    children.forEach((child, i) => assert.ok(el.childNodes[i] === child, 'Nœud remplacé ou déplacé'));
  }
}

test('Corpus de calcul • 244 messages, 982 fiches, 607 bandeaux dont 40 manuels, 3 cas de zéro isolé à confirmer', () => {
  assert.equal(cases.length, 244);
  assert.equal(cases.reduce((count, item) => count + item.cards, 0), 982);
  assert.equal(cases.reduce((count, item) => count + item.totals.length, 0), 607);
  assert.equal(cases.filter(item => item.gap).length, 3);
  const input = document.createElement('div');
  let manual = 0;
  for (const {source} of cases) {
    input.innerHTML = source;
    manual += [...input.querySelectorAll('em > strong.vitesse:first-child')]
      .filter(el => el.textContent.trim().toLowerCase() !== 'auto').length;
  }
  assert.equal(manual, 40);
});
for (const item of cases) test(item.label, () => check(item));

test('50 camps à vitesse identique sans [===] • vérifier les deux membres de chaque groupe', () => {
  const members = Array.from({length: 50}, (_, i) => ['First ' + i, 'Second ' + i]);
  const teams = members.map(names => banner() + names.map(name =>
    fighter({name, hp: '101', speed: '50', damage: '20'})).join('<br>'));
  check({source: title + teams.join(versus), cards: 100, totals: Array(50).fill('100'), members, fiche: false});
});

// Les cas ajoutés après l’audit vérifient le statut de la carte autant que
// le total. Un combattant de vitesse nulle ne change pas la somme, même à tort.
function checkStatus(first, {out, total, value = 'auto', inspect}) {
  check({
    source: title + duel(banner(value) + first + '<br>' + beta),
    totals: [value === 'auto' ? total : value, '100'],
    cards: 3,
    inspect(post, result) {
      const card = post.querySelector('[data-fdc]');
      assert.equal(card.dataset.ko === '1', out);
      assert.equal(result.members[0].out, out);
      assert.equal(result.total, total === 'auto' ? null : Number(total));
      inspect?.(card);
    }
  });
}

for (const [hp, out, total] of [
  ['K.O. au tour 4', true, '34'],
  ['Morte au T3', true, '34'],
  ['0 PV – K.O.', true, '34'],
  ['<del>120</del> → <i>KO</i>', true, '34'],
  ['K.O. (+20 %)', true, '34'],
  ['KO au tour 4 si échec', false, '57'],
  ['K.O. au tour prochain', false, '57'],
  ['120 PV - K.O.', false, '57'],
  ['120 → KO', false, '57'],
  ['→ KO', false, '57'],
  ['<s>120</s> → KO si échec', false, '57'],
  ['K.O. (+20 % de chance)', false, '57'],
  ['<span hidden>KO</span>', false, 'auto'],
  ['<span class="quotecontent">Mort</span>', false, 'auto'],
  ['<span style="font-size:0px">KO</span>', false, 'auto'],
  ['<span style="opacity:0">0</span>', false, 'auto'],
  ['K<span hidden>135</span>O', false, 'auto'],
  ['<span hidden>135</span><strong>KO</strong>', true, '34'],
  ['<i>Mort</i><span style="opacity:0">135</span>', true, '34'],
  ['<span class="spoiler">135</span>KO au prochain tour', false, 'auto']
]) {
  test('État de la carte et du camp • ' + hp, () => {
    checkStatus(fighter({hp}), {out, total});
    checkStatus(fighter({hp}), {out, total, value: '1 234'});
  });
}

for (const [style, total] of [
  ['opacity:0.0 !important', 'auto'], ['font-size:0em', 'auto'],
  ['color:red; opacity:0%;', 'auto'], ['opacity:.5', '57'],
  ['font-size:0.9em', '57'], ['--fond-opacity:0', '57']
]) {
  test('Visibilité de la vitesse • ' + style, () => {
    const first = fighter({speed: '<span style="' + style + '">23</span>'});
    checkStatus(first, {out: false, total});
    checkStatus(first, {out: false, total, value: '999'});
  });
}

// Fragment réduit de l’audit HUD-5449-134299, rejoué hors du sujet d’origine.
const losses = ' <font color="#ff0000">-62</font> <font color="#ff0000">-70</font>';
const crossedName = '<span><strike>Sournoiserie A</strike></span>';
function invocation(name, hp = '0', notes = losses, speed = '0') {
  return fighter({name, hp, speed, race: 'invocation', damage: '0'})
    .replace('</strong><br>', '</strong>' + notes + '<br>');
}

test('Sournoiserie A • nom barré et pertes rouges après le zéro', () => {
  for (const speed of ['0', '23']) {
    checkStatus(invocation(crossedName, '0', losses, speed), {
      out: true, total: '34',
      inspect(card) {
        assert.equal(card.querySelector('.vitalité').textContent, '0 -62 -70');
        assert.equal(card.querySelector('.vitalité .fdc-note').innerHTML, losses);
        assert.equal(card.querySelector('.invocation strike').textContent, 'Sournoiserie A');
      }
    });
  }
});
test('Sournoiserie A • nom partiellement barré, PV restants ou soin', () => {
  for (const first of [
    invocation('Sournoiserie A'),
    invocation('<s>Sournoiserie</s> A'),
    invocation(crossedName, '42'),
    invocation(crossedName, '0', ' <font color="#009900">+62</font>'),
  ]) checkStatus(first, {out: false, total: '34'});
});
test('Abigaël • l’arme intouchable à 0/0/0 reste en jeu', () => {
  const weapon = invocation('Abigaël', '0', '');
  checkStatus(weapon, {out: false, total: '34'});
  checkStatus(weapon.replace(stat('Dégâts', '0'), stat('Absorption', '0')), {out: false, total: '34'});
});

for (const hp of ['<s>145</s>', '<span><del>0</del></span>', '<strike>KO</strike>',
  'K<s>123</s>O', 'K<br>O', 'K<img alt="valeur">O', 'K<span hidden>33</span>O']) {
  test('Vitalité sans valeur courante ou fragmentée • ' + hp, () => {
    checkStatus(fighter({hp}), {out: false, total: 'auto'});
    checkStatus(fighter({hp}), {out: false, total: 'auto', value: '888'});
  });
}
for (const [hp, out] of [
  ['<s>0</s> 120', false], ['<del>120</del> → 0', true], ['<strike>120</strike><br>KO', true],
  ['<s>120</s><br>140', false], ['<b>K.</b><i>O.</i>', true], ['<s>120</s> → KO si échec', false]
]) {
  test('Vitalité corrigée sans ambiguïté • ' + hp, () => {
    checkStatus(fighter({hp}), {out, total: out ? '34' : '57'});
  });
}

for (const marker of [
  '<hr hidden>', '<div hidden class="combat-séparation">Contre</div>',
  '<span style="display:none">Versus</span>', '<i style="opacity:0">Contre</i>',
  '<div class="bestiaire-séparation" style="visibility:hidden">Contre</div>',
  '<span class="spoiler">Contre</span>', '<span class="quote">Contre</span>',
  '<b class="ny-carte-tcg">VS</b>', '<span data-fdc-ignore>Contre</span>',
  '<span class="blur">Contre</span>', '<img alt="VS" hidden>', '<em><i hidden>Contre</i></em>',
  '<i aria-hidden="true">VS</i>', '<span><em><span class="spoiler">Contre</span></em></span>',
  '<span data-fdc-camp="1">Faux</span>', '<span data-fdc-versus="1">Faux</span>'
]) {
  test('Limite cachée ou non attestée • ' + marker, () => {
    for (const value of ['auto','999']) {
      const first = banner(value) + alpha + '<br>' + marker + beta;
      check({source: title + duel(first), cards: 3, totals: [value, '100'], inspect(post, result) {
        assert.equal(result.total, null);
        assert.equal(result.reason, 'limite');
      }});
    }
  });
}

test('Un attribut de bandeau isolé ne délimite pas le camp', () => {
  const marker = '<span data-fdc-team="1">Faux</span>';
  const post = document.createElement('div');
  post.className = 'postbody';
  post.innerHTML = title + duel(banner() + alpha + '<br>' + marker + beta);
  document.body.replaceChildren(post);
  const original = post.innerHTML;
  assert.equal(hud.enhancePost(post), 3);
  assert.equal(hud.compare(post.querySelector('[data-fdc-team]')).total, null);
  assert.equal(post.querySelector('[data-fdc-team] .vitesse').textContent, 'auto');
  hud.restore(post);
  assert.equal(post.innerHTML, original);
});
