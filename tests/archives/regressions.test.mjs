import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { integrate, references, run } from '../../scripts/regressions.mjs';
import { read } from '../helpers.mjs';

const all = references(read('tests/fixtures/regressions.json'));
const digest = value => createHash('sha256').update(value).digest('hex');

test('Régressions • les 51 premiers témoins restent intacts et les ajouts ne les remplacent pas', () => {
  const first = all.slice(0,51);
  assert.equal(digest(JSON.stringify(first)),'84f4072f02416e87b367c797f1b4b5c3979cbc4ecb51d6173e1ac205cf68c58a');
  assert.equal(new Set(first.map(r => r.topic)).size,14);
  assert.equal(new Set(first.map(r => r.page)).size,24);
  assert.equal(first.reduce((sum,r) => sum + r.expected.cards,0),402);
  assert.equal(first.reduce((sum,r) => sum + r.expected.lines,0),615);
});

test('Régressions • les 74 duels du tournoi gardent leurs deux fiches sans pouvoir ajouté', () => {
  const tournament = all.slice(51,125);
  assert.equal(digest(JSON.stringify(tournament)),'37df6178e49cb7a48f4f046dbb1b1205ab4c091f5eec48948ef097eb80858cae');
  assert.equal(new Set(tournament.map(r => r.topic)).size,27);
  assert.equal(new Set(tournament.map(r => r.page)).size,30);
  assert.ok(tournament.every(r => r.expected.cards === 2 && r.expected.lines === 0));
});

test('Régressions • les duels, les apprivoisements et les crabes gardent leurs fiches et leurs effets', () => {
  const turns = all.slice(125,154);
  assert.equal(digest(JSON.stringify(turns)),'b190c54b4482c80437be54b70b6ee3086d9b8ae0322bb3d5bb46c952a3d5733b');
  assert.equal(new Set(turns.map(r => r.topic)).size,8);
  const totals = key => turns.reduce((sum,r) => sum + r.expected[key],0);
  assert.deepEqual(['cards','lines','ko','retired','portraits','banners','unknown','invalid'].map(totals),
    [98,80,20,0,29,23,4,0]);
  const crabs = turns.filter(r => r.topic === 7067);
  assert.ok(crabs.every(r => r.expected.cards === 7 && r.expected.lines === 7));
  assert.deepEqual(crabs.map(r => r.expected.ko),[0,1,1,3,4,4,6]);
});

test('Régressions • le registre refuse doublons, texte libre, attentes incomplètes et dates incertaines', () => {
  const row = all[0], e = row.expected;
  for (const invalid of [[],[row,row],[{...row,html:'copie'}],[{...row,source:'incorrect'}],
    [{...row,date:'2023-12-31'}],[{...row,date:'2026-02-29'}],[{...row,date:'2024-01-01 à midi'}],
    [{...row,page:'../5731'}],[{...row,page:'5732p25'}],[{...row,expected:{cards:2}}],
    [{...row,expected:{...e,lines:-1}}],[{...row,expected:{...e,ko:e.cards+1}}]]) {
    assert.throws(() => references(JSON.stringify({version:1,references:invalid})));
  }
});

// Pages fictives minimales. Le script de la page ne doit jamais s’exécuter.
const actor = name => '<strong class="humain">' + name + '</strong> : <strong class="vitalité">200</strong><br>' +
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">12</strong><br>' +
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">10</strong><br>' +
  '<span class="bestiaire-champ">Capacités spéciales</span> : /';
const game = '<div class="titre">Combat (T2)</div><br>' + actor('Carmin') +
  '<br><br><div class="combat-séparation">Contre</div><br>' + actor('Vermeil');
const post = id => '<tr class="post" id="p' + id + '"><td><table><tbody><tr><td>' +
  '<span class="postdetails"><img>Sujet <img>Lun 1 Jan 2024 - 00:01</span></td></tr>' +
  '<tr><td><div class="postbody"><div>' + game + '</div></div></td></tr></tbody></table></td></tr>';
const page = '<!doctype html><html><head><link rel="canonical" href="https://www.lemondededuralas.org/t99999p25-exemple">' +
  '<script>var _userdata={}; _userdata["session_logged_in"] = 0; _userdata["user_id"] = -1;</script></head>' +
  '<body><table><tbody>' + post(12) + post(13) + '</tbody></table><script>document.body.innerHTML=""</script></body></html>';
const address = {topic:99999,page:'99999p25',post:12};
const expected = {cards:2,lines:0,ko:0,retired:0,portraits:0,banners:0,unknown:0,invalid:0};
const first = {...address,expected};
const second = {...first,post:13};

function sandbox(t) {
  const folder = mkdtempSync(join(tmpdir(),'duralas-regressions-'));
  t.after(() => rmSync(folder,{recursive:true,force:true}));
  const html = join(folder,'99999p25.html'), input = join(folder,'lot.json'), file = join(folder,'base.json');
  writeFileSync(html,page);
  return {folder,html,file,command(mode,rows) {
    if (!rows) return run([mode,folder],file);
    writeFileSync(input,JSON.stringify(rows));
    return run([mode,folder,input],file);
  }};
}

test('Régressions • observer, vérifier les attentes puis ajouter une seule fois après rejeu complet', t => {
  const {folder,file,command} = sandbox(t);
  const review = command('observer',[{...address,page:'t99999p25'}]);
  assert.deepEqual(review,[{...address,date:'2024-01-01',observed:expected,other:0}]);
  const seed = JSON.stringify({version:1,references:integrate(folder,[first])});
  writeFileSync(file,seed);
  assert.throws(() => command('importer',review),/champs invalides/);
  assert.throws(() => command('importer',[{...first,expected:{...expected,lines:1}}]),/existante différente/);
  assert.throws(() => command('importer',[first,{...second,expected:{...expected,cards:3}}]),/cards attendu 3, obtenu 2/);
  assert.equal(readFileSync(file,'utf8'),seed);
  assert.equal(command('importer',[second]).length,2);
  const updated = readFileSync(file,'utf8');
  assert.doesNotMatch(updated,/Carmin|Vermeil|<strong|_userdata/);
  assert.deepEqual(command('verifier').map(r => r.post),[12,13]);
  command('importer',[second]);
  assert.equal(readFileSync(file,'utf8'),updated);
});

test('Régressions • interdire les captures membres, les dates anciennes et les témoins non identifiables', t => {
  const {html,command} = sandbox(t);
  for (const [source,reason] of [
    [page.replace('= 0;','= 1;'),/anonyme/], [page.replace('= -1;','= 9;'),/anonyme/],
    [page.replace('99999p25','99999'),/canonique/], [page.replace('1 Jan 2024','31 Déc 2023'),/antérieure/],
    [page.replace('Lun 1 Jan 2024','Hier'),/Date de publication/], [page.replace('id="p12"','id="p14"'),/absent/],
    [page.replace('id="p13"','id="p12"'),/ambigu/]
  ]) {
    writeFileSync(html,source);
    assert.throws(() => command('observer',[address]),reason);
  }
});

test('Régressions • distinguer un changement de source et un changement de rendu à totaux identiques', t => {
  const {folder,html,file,command} = sandbox(t);
  const [record] = integrate(folder,[first]);
  writeFileSync(file,JSON.stringify({version:1,references:[record]}));
  writeFileSync(html,page.replace('Carmin','Vert'));
  assert.throws(() => command('importer',[second]),/Capture modifiée/);
  assert.throws(() => command('verifier'),/Capture modifiée/);
  writeFileSync(html,page);
  writeFileSync(file,JSON.stringify({version:1,references:[{...record,render:'a'.repeat(64)}]}));
  assert.throws(() => command('verifier'),/totaux constants/);
});

if (process.env.DURALAS_REGRESSIONS) {
  test('Régressions • rejouer toutes les captures publiques du registre', () => {
    assert.equal(run(['verifier',process.env.DURALAS_REGRESSIONS]).length,all.length);
  });
}
