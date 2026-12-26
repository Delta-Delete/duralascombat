import { test } from 'node:test';
import assert from 'node:assert/strict';
import { preview, read, registry } from './helpers.mjs';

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
