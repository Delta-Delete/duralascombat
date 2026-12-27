import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { integrate, references } from '../../scripts/regressions.mjs';
import { follow } from '../../scripts/suivi-ida.mjs';

const expected = {cards:2,lines:0,ko:0,retired:0,portraits:0,banners:0,unknown:0,invalid:0};
const first = {topic:77,page:'77p25',post:101,expected};
const next = {...first,post:102};
const actor = name => '<strong class="humain">' + name + '</strong> : <strong class="vitalité">80</strong><br>' +
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">12</strong><br>' +
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">10</strong><br>' +
  '<span class="bestiaire-champ">Capacités spéciales</span> : /';
const game = '<div class="titre">Combat (T2)</div><br>' + actor('Aube') +
  '<br><br><div class="combat-séparation">Contre</div><br>' + actor('Soir');
const post = (id,text) => '<tr class="post" id="p' + id + '"><td><table><tbody><tr><td>' +
  '<span class="postdetails"><img>Sujet <img>Lun 1 Jan 2024 - 00:01</span></td></tr>' +
  '<tr><td><div class="postbody"><div>' + text + '</div></div></td></tr></tbody></table></td></tr>';
const page = '<!doctype html><head><link rel="canonical" href="https://www.lemondededuralas.org/t77p25-exemple">' +
  '<script>_userdata["session_logged_in"] = 0; _userdata["user_id"] = -1;</script></head>' +
  '<body><table><tbody>' + post(101,game) + post(102,game) + post(103,'texte local') +
  post(104,game) + '</tbody></table></body>';
const marker = '<!-- hud-public t77p25#102 -->';
const active = '| [Dossier](signalements/a.md) | 2024 | À prendre | Relire |';

function setup(t) {
  const root = mkdtempSync(join(tmpdir(),'duralas-suivi-'));
  t.after(() => rmSync(root,{recursive:true,force:true}));
  const clone = join(root,'clone'), reports = join(root,'coordination'), pages = join(root,'captures');
  for (const dir of [clone,reports,pages,join(reports,'signalements')]) mkdirSync(dir);
  const html = join(pages,'77p25.html'), input = join(root,'attentes.json'), file = join(root,'base.json');
  const index = join(reports,'SUIVI.md'), report = join(reports,'signalements/a.md');
  writeFileSync(html,page);
  writeFileSync(index,active);
  writeFileSync(report,marker + '\n<!-- hud-public t77p25#103 -->');
  const initial = JSON.stringify({version:1,references:integrate(pages,[first])});
  writeFileSync(file,initial);
  writeFileSync(input,JSON.stringify([next]));
  const env = {DURALAS_COORDINATION:reports,DURALAS_REGRESSIONS:pages};
  const reviewed = {...env,DURALAS_ATTENTES:input};
  return {env,reviewed,html,input,index,report,file,initial,clone};
}

test('Suivi I.D.A. • contrôler sans écrire, intégrer les seuls témoins revus puis répéter après clôture', t => {
  const {env,reviewed,index,file,initial} = setup(t);
  const result = follow([],env,file);
  assert.equal(result.ok,true);
  assert.deepEqual(result.observation,{tours:2,sansHUD:1,fiches:2,lignes:0,autresAlertes:0});
  assert.equal(follow(['--integrer'],env,file).ok,false);
  const pending = follow(['--check'],reviewed,file);
  assert.equal(pending.erreur,'attentesNonIntegrees');
  assert.equal(pending.rejeu.manquants,1);
  assert.equal(follow([],reviewed,file).ok,false);
  assert.equal(readFileSync(file,'utf8'),initial);
  const applied = follow(['--integrer'],reviewed,file);
  assert.equal(applied.ok,true);
  assert.deepEqual(applied.rejeu,{attentes:1,tours:2,ajouts:1,manquants:0});
  const after = readFileSync(file,'utf8');
  assert.deepEqual(references(after).map(row => row.post),[101,102]);
  assert.equal(follow(['--check'],reviewed,file).collecte.dejaSuivis,1);
  writeFileSync(index,active.replace('À prendre','Validé'));
  assert.equal(follow(['--check'],reviewed,file).ok,true);
  assert.equal(follow(['--integrer'],reviewed,file).rejeu.ajouts,0);
  assert.equal(readFileSync(file,'utf8'),after);
});

test('Suivi I.D.A. • refuser le lot entier si une attente ne correspond pas au dossier et aux mesures', t => {
  const {reviewed,input,file,initial,html,report} = setup(t);
  const rejected = () => {
    const result = follow(['--integrer'],reviewed,file);
    assert.equal(result.ok,false);
    assert.doesNotMatch(JSON.stringify(result),/texte local|attentes\.json|77p25|Aube/);
    assert.equal(readFileSync(file,'utf8'),initial);
  };
  for (const batch of [[],[next,next],[next,{...next,post:104}],[{...next,page:'77'}],
    [{...next,expected:{...expected,lines:1}}],
    [{...next,observed:expected,date:'2024-01-01',other:0,expected:undefined}]]) {
    writeFileSync(input,JSON.stringify(batch));
    rejected();
  }
  writeFileSync(input,'texte local');
  rejected();
  writeFileSync(input,JSON.stringify([next]));
  for (const invalid of ['## Privé\n' + marker, marker + '\n<!-- hud-public lien -->',
    marker + '\n<!-- hud-public t78#102 -->']) {
    writeFileSync(report,invalid);
    rejected();
  }
  writeFileSync(report,marker);
  for (const invalid of [page.replace('Aube','Nuit'),page.replace(' = 0;',' = 1;'),
    page.replaceAll('Jan 2024','Jan 2023')]) {
    writeFileSync(html,invalid);
    rejected();
  }
});

test('Suivi I.D.A. • en CI, détecter les dossiers voisins et ne publier que les totaux', t => {
  const {clone,env,file,report} = setup(t);
  const script = fileURLToPath(new URL('../../scripts/suivi-ida.mjs',import.meta.url));
  const command = (...args) => spawnSync(process.execPath,[script,...args],{cwd:clone,env:{},encoding:'utf8'});
  const check = command('--check');
  assert.equal(check.status,0,check.stderr);
  assert.equal(JSON.parse(check.stdout).observation.tours,2);
  assert.doesNotMatch(check.stdout,/texte local|77p25|Aube/);
  writeFileSync(report,'<!-- hud-public texte local -->');
  const failed = command('--check');
  assert.equal(failed.status,1);
  assert.equal(JSON.parse(failed.stdout).erreur,'collecte');
  assert.equal(failed.stderr,'');
  assert.doesNotMatch(failed.stdout,/texte local/);
  rmSync(env.DURALAS_COORDINATION,{recursive:true});
  assert.equal(JSON.parse(command().stdout).horsSuivi,true);
  assert.equal(command('--check').status,1);
  assert.equal(follow(['--check','--integrer'],env,file).erreur,'arguments');
  assert.equal(follow([],env,file).erreur,'coordination');
});
