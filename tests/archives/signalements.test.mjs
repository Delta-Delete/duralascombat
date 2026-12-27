import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { scan } from '../../scripts/signalements.mjs';

const active = (path, status='À prendre', action='Relire') =>
  '| [Dossier](' + path + ') | 2024 | ' + status + ' | ' + action + ' |';
const marker = (id,page='77p25') => '<!-- hud-public t' + page + '#' + id + ' -->';
const link = (id,page='77p25') => '[Tour](https://www.lemondededuralas.org/t' + page + '-exemple#' + id + ')';
const post = (id,date='Lun 1 Jan 2024 - 00:01') =>
  '<tr class="post" id="p' + id + '"><td><table><tbody><tr><td>' +
  '<span class="postdetails"><img>Sujet <img>' + date + '</span></td></tr>' +
  '<tr><td><div class="postbody">2026</div></td></tr></tbody></table></td></tr>';
const page = (key,posts) =>
  '<!doctype html><html><head><link rel="canonical" href="https://www.lemondededuralas.org/t' + key + '-exemple">' +
  '<script>_userdata["session_logged_in"] = 0; _userdata["user_id"] = -1;</script></head>' +
  '<body><table><tbody>' + posts + '</tbody></table></body></html>';

function setup(t,rows) {
  const root = mkdtempSync(join(tmpdir(),'duralas-signalements-'));
  t.after(() => rmSync(root,{recursive:true,force:true}));
  for (const f of ['signalements','audits','pages']) mkdirSync(join(root,f));
  const add = (file,text) => writeFileSync(join(root,file),text);
  add('SUIVI.md',['## Corrections et vérifications',...rows,'## Historique',active('audits/archive.md')].join('\n'));
  return {add,root,pages:join(root,'pages')};
}

test('Signalements • cibler la bonne section, dédupliquer et limiter les séries à une page attestée', t => {
  const {root,pages,add} = setup(t,[
    active('audits/a.md#t%C3%A9moins--r%C3%A9cents'),active('signalements/b.md','En cours'),
    active('audits/ancien.md','Archivé'),active('audits/clos.md','Validé')
  ]);
  add('audits/a.md',['# Cause', '## Autre problème',link(8),marker(7),'## Témoins — récents',
    link(1) + ' · #1, #2, #3.',marker(1),'### Exemple','~~~',marker(8),'~~~','> ' + link(7),
    '`' + link(7) + '`','## Archive',link(7)].join('\n'));
  add('signalements/b.md',['# Dossier','## Témoin',link(4),'## Historique',link(8),
    '## Nouveau signalement',marker(5),'## Réservé',marker(6)].join('\n'));
  add('pages/77p25.html',page('77p25',[1,2,3,4,5,6,7,8].map(n=>post(n)).join('')));
  const {rows,stats} = scan(root,pages);
  assert.deepEqual(rows,[1,2,3,4,5].map(post => ({topic:77,post,page:'77p25'})));
  assert.equal(stats.dossiers,2);
  assert.equal(stats.doublons,1);
  assert.equal(stats.reserves,1);
  assert.equal(stats.rapportsInaccessibles,0);
});

test('Signalements • la date du message prime, les captures non publiques et les collisions sont exclues', t => {
  const {root,pages,add} = setup(t,[active('signalements/a.md','À vérifier')]);
  add('signalements/a.md',['## Témoins',marker(1),marker(888888),marker(3),marker(4),marker(4,'77'),
    marker(5,'88'),marker(6,'89'),marker(7,'90'),marker(8),link(145951,'5912')].join('\n'));
  add('pages/77p25.html',page('77p25',post(1)+post(888888,'Dim 31 Déc 2023 - 23:59')+
    post(3,'Hier à 10 h')+post(4)+post(8)+post(8)));
  add('pages/88.html',page('88',post(5)).replace('= 0;','= 1;'));
  add('pages/89.html',page('99',post(6)));
  const {rows,stats} = scan(root,pages);
  assert.deepEqual(rows,[{topic:77,post:1,page:'77p25'}]);
  assert.equal(stats.avant2024,1);
  assert.equal(stats.dateIncertaine,1);
  assert.equal(stats.captureRefusee,2);
  assert.equal(stats.sansCapture,1);
  assert.equal(stats.ambigus,2);
  assert.equal(stats.dejaSuivis,1);
});

test('Signalements • une ancre absente ou répétée, un statut privé et les liens incomplets ne suffisent pas', t => {
  const {root,pages,add} = setup(t,[active('audits/a.md#absente'),active('audits/b.md#témoin'),
    active('audits/c.md','À examiner','Duel privé'),active('signalements/d.md')]);
  add('audits/a.md','## Témoin\n' + marker(2));
  add('audits/b.md','## Témoin\n'+link(3)+'\n## Témoin\n'+link(4));
  add('audits/c.md','## Témoin\n'+link(5));
  add('signalements/d.md',['## Témoin','[Hors site](https://autre.invalid/t77p25-x#6)',
    '[Lien incomplet](https://www.lemondededuralas.org/t77p25#7)','[Autre](https://www.lemondededuralas.org/t77p25-x?secret=1#8)',
    '#2, #3, #4'].join('\n'));
  add('pages/77p25.html',page('77p25',[2,3,4,5,6,7,8].map(n=>post(n)).join('')));
  const {rows,stats} = scan(root,pages);
  assert.deepEqual(rows,[]);
  assert.equal(stats.ambigus,3);
  assert.equal(stats.reserves,1);
  assert.equal(stats.candidats,0);
});

test('Signalements • la CI sans captures ne divulgue aucun texte ni identifiant et signale les marqueurs invalides', t => {
  const {root,add} = setup(t,[active('audits/a.md')]);
  const cli = fileURLToPath(new URL('../../scripts/signalements.mjs',import.meta.url));
  const call = () => spawnSync(process.execPath,[cli,root],{encoding:'utf8'});
  add('audits/a.md','# Dossier\nConfidentTest\n'+marker(7654321));
  const good = call();
  assert.equal(good.status,0);
  assert.deepEqual(JSON.parse(good.stdout),[]);
  assert.equal(JSON.parse(good.stderr).sansCapture,1);
  assert.doesNotMatch(good.stderr,/ConfidentTest|7654321|audits|77p25/);
  add('audits/a.md','## Témoin\n<!-- hud-public t../test#7654321 -->');
  const bad = call();
  assert.equal(bad.status,1);
  assert.equal(JSON.parse(bad.stderr).marqueursInvalides,1);
  assert.doesNotMatch(bad.stderr,/7654321|test#/);
});

test('Signalements • Stàralas reste hors du suivi même sans mention de confidentialité', t => {
  const {root,pages} = setup(t,[active('audits/exemple.md','À vérifier','Stàralas')]);
  const {rows,stats} = scan(root,pages);
  assert.deepEqual(rows,[]);
  assert.equal(stats.reserves,1);
  assert.equal(stats.rapportsInaccessibles,0);
});
