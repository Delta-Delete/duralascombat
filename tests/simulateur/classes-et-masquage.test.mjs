import { test } from 'node:test';
import assert from 'node:assert/strict';
import { read, preview, message } from '../helpers.mjs';
import { emptyRegistry, snapshot } from '../archive.mjs';

// Le même fragment passe par le moteur du forum, puis par le collage des deux
// aperçus. Les scénarios portent sur les résultats observables, sans dupliquer
// les règles qui attribuent un état ou délimitent une équipe.
const { document, hud } = preview(emptyRegistry);
const host = {};
new Function('window', 'document', read('simulateur/lecture.js'))(host, document);
const parse = (html, images = false) => host.LectureCombat.lire(document, html, { hud, images }).post;
const title = '<div class="titre">Combat</div>';
const team = '<em>Vitesse totale de l’équipe : <strong class="vitesse">auto</strong></em><br>';
const actor = (name, speed) =>
  '<strong class="humain">' + name + '</strong> : <strong class="vitalité">110</strong><br>' +
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">' + speed + '</strong><br>' +
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">120</strong><br>';
const first = actor('Aube', 20), second = actor('Nuit', 30);
const item = (classes, detail) => title + first + '<span class="bestiaire-champ">Capacités spéciales</span> : ' +
  '<ul><li class="' + classes + '"><em>Élan</em> : Action ' + detail + '</li></ul>';

function measure(post) {
  const restore = snapshot(post);
  const count = hud.enhancePost(post);
  const state = [...post.querySelectorAll('li[data-fdc-state]')].map(n => [n.dataset.fdcState,n.getAttribute('aria-description')]);
  const legend = [...post.querySelectorAll('.fdc-states > span')].map(n => n.textContent.trim());
  const speeds = [...post.querySelectorAll('[data-fdc-team]')].map(n => n.querySelector('.vitesse').textContent.trim());
  hud.restore(post);
  restore();
  return { count, state, legend, speeds };
}

function compare(html) {
  const forum = measure(message(document,html));
  for (const withImages of [true,false]) assert.deepEqual(measure(parse(html,withImages)),forum);
  return forum;
}

for (const [extra,detail,expected] of [
  ['','','normal'],['active','','normal'],['imblocable','','shield'],['utilisée','','used'],
  ['imblocable utilisée','','shield-used'],['imblocable inactive','','shield-inactive'],
  ['inactif','','inactive'],['inactive','','inactive'],['bloquée','','blocked'],['annulée','','blocked'],
  ['annulé','','blocked'],['volée','','stolen'],['volé','','stolen'],
  ['imblocable annulée','','blocked'],['utilisé','','used'],
  ['','(Imblocable).','shield'],['','[bloquée]','blocked'],['','[annulée]','blocked'],
  ['inactive','[bloquée]','inactive'],['','[bloquée] au tour 2','normal'],
  ['','<span aria-hidden="true">[bloquée]</span>','normal'],
  ['','<a href="/profil">[bloquée]</a>','normal'],
  ['','<s>Déjà jouée</s>','normal']
]) {
  test('Collage • classe ' + (extra || 'simple') + ' • ' + detail, () => {
    const { state, count } = compare(item('capacité_spéciale' + (extra ? ' ' + extra : ''),detail));
    assert.equal(count,1);
    assert.deepEqual(state.map(entry => entry[0]),[expected]);
  });
}
for (const [suffix, expected] of [['active','normal'],['utilisée','used'],['imblocable','shield']]) {
  test('Collage • ancienne classe suffixée ' + suffix, () => {
    assert.equal(compare(item('capacité_spéciale_' + suffix,'')).state[0][0],expected);
  });
}

for (const attr of ['hidden','inert','aria-hidden=" TRUE "','style="display:none"',
  'style="visibility:hidden"','style="opacity:0"','style="font-size:0px"',
  'class="blur"','class="ny-carte-tcg"','class="ny-carte-front"','class="ny-carte-back"',
  'class="spoiler"','class="FdCBase"','data-fdc-ignore']) {
  test('Collage • une limite masquée conserve l’incertitude • ' + attr, () => {
    const hidden = '<div ' + attr + '>' + second + '</div>';
    const html = title + team + first + hidden;
    const { count, speeds } = compare(html);
    assert.equal(count,1);
    assert.deepEqual(speeds,['auto']);
    assert.ok(!parse(html).textContent.includes('Nuit'));
    assert.equal(measure(parse('<div ' + attr + '>' + title + first + '</div>')).count,0);
  });
}

test('Collage • hors du groupe, un élément invisible ne doit pas contaminer une autre équipe', () => {
  const body = title + team + first + '<div hidden>' + second + '</div>' +
    '<div class="combat-séparation">Contre</div>' + team + second;
  assert.deepEqual(compare(body).speeds,['auto','30']);
});
test('Collage • ne pas recoller une vitesse découpée par un chiffre invisible', () => {
  const result = compare(title + team + actor('Aube','2<span hidden>8</span>0'));
  assert.ok(!result.speeds.includes('20') && !result.speeds.includes('280'));
});
test('Collage • les nœuds originaux et leurs attributs actifs ne sont jamais importés', () => {
  const body = '<style>contenu privé</style><script>contenu privé</script><a href="/t42">lien</a>' +
    '<strong id="test" style="color:red" onclick="test" class="humain inconnu">Aube</strong>' +
    '<div class="blur"><img src="https://i.imgur.com/masque.png">contenu privé</div>' +
    '<img src="https://i.imgur.com/visible.png" alt="visible" onerror="test"><img src="https://exemple.invalid/image.png">';
  for (const images of [true,false]) {
    const post = parse(body,images);
    assert.equal(post.querySelector('script,style,[href],[id],[style],[onclick],[onerror],.inconnu'),null);
    assert.ok(!post.textContent.includes('contenu privé'));
    assert.equal(post.querySelectorAll('img').length,images ? 1 : 0);
    if (images) assert.equal(post.querySelector('img').getAttribute('src'),'https://i.imgur.com/visible.png');
  }
});
test('Collage • les messages multiples et les balises trop imbriquées sont refusés', () => {
  assert.throws(() => parse(('<div class="postbody">' + first + '</div>').repeat(2)),/seul message/);
  assert.throws(() => parse('<div>'.repeat(68) + first),/imbriquées/);
  assert.throws(() => parse('a'.repeat(100001)),/100 000/);
});
