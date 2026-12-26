import { test } from 'node:test';
import assert from 'node:assert/strict';
import { preview, read, registry } from '../helpers.mjs';
import { replayArchive } from '../archive.mjs';

test('Tous les noms et alias retrouvent leur identité, même sans image', () => {
  const { hud } = preview();
  const ids = new Set();
  const accounts = new Set();
  for (const p of registry.portraits) {
    assert.ok(!ids.has(p.id), p.id);
    ids.add(p.id);
    if (p.forumId) {
      const account = String(p.forumId);
      assert.ok(!accounts.has(account), p.name);
      accounts.add(account);
    }
    for (const name of [p.name, ...(p.aliases ?? [])]) {
      const profile = hud.getProfile(name);
      assert.equal(profile?.name, p.name, name);
      assert.equal(Boolean(profile.src), Boolean(p.src), name);
      if (p.src && !p.src.startsWith('https://')) {
        assert.equal(new URL(profile.src).pathname, '/' + p.src, name);
      }
    }
  }
  for (const key of Object.keys(JSON.parse(read('data/fiches.json')).fiches)) {
    assert.ok(ids.has(key), 'Relevé sans identité ' + key);
  }
  assert.notEqual(hud.getProfile('Azariël')?.name, hud.getProfile('Azriel')?.name);
  assert.notEqual(hud.getProfile("Kyrn'Vjaal")?.name, 'Vahresh');
  assert.equal(hud.getProfile('Nom fictif non répertorié'), undefined);
});

test('Opacité commune et surcharge individuelle, zéro inclus', () => {
  const data = structuredClone(registry);
  const subject = data.portraits.find(p => p.name === 'Vahresh');
  const control = data.portraits.find(p => p.name === 'Azariël');
  delete subject.portraitOpacity;
  delete control.portraitOpacity;
  delete data.opacity;
  assert.equal(preview(data).hud.getProfile(subject.name).opacity, 38);
  for (const value of [0, 30, 100]) {
    data.opacity = value;
    assert.equal(preview(data).hud.getProfile(subject.name).opacity, value);
  }
  data.opacity = 32;
  for (const [value, expected] of [[0, 0], [62, 62], [100, 100], [-1, 32], [101, 32]]) {
    subject.portraitOpacity = value;
    const { hud } = preview(data);
    assert.equal(hud.getProfile(subject.name).opacity, expected);
    assert.equal(hud.getProfile(control.name).opacity, 32);
  }
});

test('Portrait • séparateur dans le nom numéroté d’une créature, juste avant les PV', () => {
  const profile = (name, id, category = 'bestiaire') => ({
    name, id, category, src: 'webp/' + id + '.webp', ratio: 1, x: 50, y: 30, zoom: 100
  });
  const data = {version: 1, portraits: [
    profile('Lynx des bois', 'lynx'), profile('Lynx des bois 3', 'autre'),
    profile('Lynx des bois 4 :', 'exact'), profile('Corbeau', 'corbeau'), profile('Aube', 'joueur', 'joueur'),
    {...profile('Griffon', 'griffon'), src: ''}
  ]};
  const actor = (name, cls = 'bestiaire-nom', gap = ' ') =>
    '<strong class="' + cls + '">' + name + '</strong>' + gap + '<strong class="vitalité">40</strong><br>' +
    '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">12</strong><br>' +
    '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">9</strong>';
  for (const [name, expected, cls, gap] of [
    ['Lynx des bois 2 :', 'lynx'], ['Lynx des bois 5:', 'lynx', undefined, ''],
    ['Lynx des bois 3 :'], ['Lynx des bois 4 :', 'exact'],
    ['Lynx des bois 2 :', undefined, 'humain'], ['Lynx des bois 2 :', undefined, 'bestiaire-nom invocation'],
    ['Lynx des bois 2 :', undefined, 'bestiaire-nom', ' : '],
    ['Lynx des bois :'], ['Lynx des bois 0 :'], ['Lynx des bois 02 :'], ['Lynx des bois 1000 :'],
    ['Corbeau 2 :'], ['Aube 2 :'], ['Griffon 2 :']
  ]) {
    const html = '<div class="titre">Combat</div><br>' + actor('Garde', 'humain', ' : ') +
      '<br><div class="combat-séparation">Contre</div><br>' + actor(name, cls, gap);
    replayArchive(998, 1000, html, (_, [, card]) => {
      assert.equal(card.querySelector('.fdc-head > strong').textContent, name);
      assert.equal(card.querySelector('.vitalité').textContent, '40');
      const src = card.querySelector('.fdc-art img')?.getAttribute('src');
      assert.equal(src && new URL(src).pathname.split('/').pop(), expected && expected + '.webp', name);
      if (!expected) assert.ok(!card.hasAttribute('data-fdc-portrait'));
    }, {data, expected: 2});
  }
  assert.equal(preview(data).hud.getProfile('Lynx des bois 2 :'), undefined);
});
