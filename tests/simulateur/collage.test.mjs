import {test} from 'node:test';
import assert from 'node:assert/strict';
import {read, preview, message} from '../helpers.mjs';
import {emptyRegistry, snapshot} from '../archive.mjs';

const {document, hud} = preview(emptyRegistry);
const host = {};
new Function('window', 'document', read('simulateur/lecture.js'))(host, document);
const actor = (name, hp, speed) =>
  '<strong class="humain">'+name+'</strong> : <strong class="vitalité">'+hp+'</strong><br>'+
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">'+speed+'</strong><br>'+
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">30</strong><br>';
const team = published =>
  '<em>Vitesse totale de l’équipe : <strong class="vitesse">'+published+'</strong></em><br>';
const input = (hp, speed, published) => '<div class="titre">Combat</div>'+team(published)+
  actor('Aube', hp, speed)+actor('Midi', '100', 305)+
  '<div class="combat-séparation">Contre</div>'+team('auto')+actor('Soir', '125', 10);
const paste = (source, images) => host.LectureCombat.lire(document, source, {hud, images}).post;

function check(post, expected, published) {
  const restore = snapshot(post);
  assert.equal(hud.enhancePost(post), 3);
  const [first, second] = post.querySelectorAll('[data-fdc-team]');
  assert.equal(hud.compare(first).total, expected);
  assert.equal(hud.compare(first).published, published);
  assert.equal(first.querySelector('.vitesse').textContent,
    published === 'auto' && expected !== null ? String(expected) : published);
  assert.equal(hud.compare(second).total, 10);
  hud.restore(post);
  restore();
}
test('Calcul identique sur le forum et dans les deux lecteurs de collage', () => {
  for (const [hp, speed, expected] of [
    ['KO (0 PV)', 190, 305], ['K.O (-1104)', 190, 305], ['KO (5104 de base)', 190, 305],
    ['KO si échec', 190, 495], ['??? PV', 190, null], ['???/100', 190, null],
    ['<span style="color:red;text-decoration-line:line-through!important">KO</span>', 190, null],
    ['100', '<span style="text-decoration:line-through;color:red">190</span>', null]
  ]) {
    for (const published of ['auto','918']) {
      const body = input(hp, speed, published);
      check(message(document,body), expected, published);
      for (const images of [true,false]) {
        const post = paste(body, images);
        for (const el of post.querySelectorAll('[style]')) assert.equal(el.getAttribute('style'),'text-decoration:line-through');
        check(post, expected, published);
      }
    }
  }
});
test('Tourelle en panne • même somme après collage avec ou sans images', () => {
  for (const published of ['auto','918']) {
    const body = input('HORS-SERVICE', 200, published)
      .replace('class="humain">Aube', 'class="pnj">Tourelle Nord');
    for (const images of [true,false]) check(paste(body, images),305,published);
  }
});
test('Un fragment BBCode masqué suspend une somme sans altérer la suivante', () => {
  for (const [tag, option] of [['size','0'],['size','0px'],['color','transparent'],['color','#fff0'],['color','#ab008800']]) {
    const field = '1['+tag+'='+option+']928[/'+tag+']90';
    for (const published of ['auto','918']) {
      const post = paste(input('100', field, published), true);
      assert.ok(!post.textContent.includes('928'));
      assert.equal(post.querySelector('[style]'), null);
      check(post, null, published);
    }
  }
  for (const speed of ['[color=#abc]190[/color]','[size=12]190[/size]']) {
    check(paste(input('100',speed,'auto'), true),495,'auto');
  }
});
