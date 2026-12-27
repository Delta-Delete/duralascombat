import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseHTML } from 'linkedom';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { classify, measure, report, signals, summarize } from '../../scripts/cartographie.mjs';
import { expectedPages, indexForums, parseIndex } from '../../scripts/perimetre.mjs';
import { read } from '../helpers.mjs';

const start = page => '<!doctype html><html><head><link rel="canonical" href="https://www.lemondededuralas.org/'+page+'-controle">' +
  '<script>_userdata["session_logged_in"] = 0; _userdata["user_id"] = -1;</script></head><body>' +
  '<span class="nav"><a href="/f3-test">Test</a></span>';
const end = '</body></html>';
const heading = '<div class="titre">Combat (T2)</div>';
const actor = name => '<strong class="humain">'+name+'</strong> : <strong class="vitalité">200</strong><br>' +
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">12</strong><br>' +
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">10</strong><br>' +
  '<span class="bestiaire-champ">Capacités spéciales</span> : /';
const game = heading+'<br>'+actor('Carmin')+'<br><br><div class="combat-séparation">Contre</div><br>'+actor('Vermeil');
const marker = html => signals(parseHTML('<html><body><article>'+html+'</article></body></html>').document.querySelector('article'));
const post = (id,date,body=game) => '<tr class="post" id="p'+id+'"><td><table><tbody><tr><td>' +
  '<span class="postdetails"><img>Sujet <img>'+date+' - 00:01</span></td></tr>' +
  '<tr><td><div class="postbody"><div>'+body+'</div></div></td></tr></tbody></table></td></tr>';
const sample = start('t99999') + '<table><tbody>'+post(12,'Dim 31 Déc 2023')+post(13,'Lun 1 Jan 2024')+
  post(14,'Hier')+post(15,'Lun 1 Jan 2024','<q>'+game+'</q>')+'</tbody></table><script>document.body.innerHTML=""</script>'+end;
const index = start('f3') + '<table><tr><td></td><td></td><td><a class="topictitle" href="/t99999-test">Combat</a>' +
  '<a href="/t99999p25-test">2</a></td><td>25</td><td></td><td></td><td>Lun 1 Jan 2024 - 00:01<b>Pseudo</b></td></tr></table>'+end;

test('Cartographie • champ de recherche indépendant de la présence du HUD', () => {
  assert.equal(marker(game),'structure');
  assert.equal(marker(actor('Équilibre')),'indice');
  assert.equal(marker(heading),'indice');
  assert.equal(marker('Vitesse : 200. Dégâts : 10.'),'indice');
  assert.equal(marker('La vitesse des coups provoque des dégâts.'),'autre');
  assert.equal(marker('<div class="FdCBase">'+game+'</div>'),'personnalise');
  for (const attr of ['hidden','data-fdc-ignore','class="quote"','class="codebox"','class="spoiler"','class="signature_div"'])
    assert.equal(marker('<div '+attr+'>'+game+'</div>'),'autre');
});

test('Cartographie • isoler les messages natifs et les alertes, sans confondre un état inconnu avec une erreur de lecture', () => {
  assert.equal(classify({cards:0,orphan:5}),'natif');
  assert.equal(classify({cards:1,partial:true,orphan:1}),'partiel');
  assert.equal(classify({cards:1,orphan:1}),'aRelire');
  assert.equal(classify({cards:1,unknown:1}),'sansAlerteDeLecture');
});

test('Cartographie • rejeu du moteur réel, seuil de publication par message, anonymat et exclusions', async () => {
  const page = await measure('99999',sample);
  assert.deepEqual(page.rows.map(r=>r.signal),['ancien','structure','sansDate','autre']);
  assert.equal(page.rows[1].cards,2);
  assert.equal(page.rows[1].status,'sansAlerteDeLecture');
  assert.equal((await measure('99999',sample.replace('/f3-','/f2-'))).excluded,'hors combat');
  await assert.rejects(measure('99999',sample.replace('= 0;','= 1;')),/anonyme/);
  await assert.rejects(measure('99998',sample),/canonique/);
  await assert.rejects(measure('99999',sample.replace('>Test<','>Stàralas<')),/hors périmètre/);
  await assert.rejects(measure('../99999',sample),/invalide/);
});

test('Cartographie • dédupliquer le rappel initial et sortir les conflits des deux dénominateurs', () => {
  const row = {post:9,signal:'structure',date:'2025-01-03',cards:2,lines:1,status:'sansAlerteDeLecture',unknown:1};
  const page = {page:'32',topic:32,forum:3,rows:[row]};
  const next = {...page,page:'32p25',rows:[row,{...row,post:10,signal:'indice',status:'natif',cards:0}]};
  const a = summarize([next,page]);
  assert.equal(a.observations[0].page,'32');
  assert.equal(a.duplicates,1);
  assert.equal(a.structured.total,1);
  assert.equal(a.review.total,1);
  assert.equal(a.years['2025'].unknown,1);
  const conflict = summarize([page,{...next,rows:[{...row,lines:0}]}]);
  assert.deepEqual(conflict.conflicts,[9]);
  assert.equal(conflict.structured.total,0);
  assert.equal(conflict.observations.length,0);
  const decision = {post:9,topic:32,date:row.date,note:'Exemple de présentation'};
  const reviewed = summarize([page,next],[decision]);
  assert.equal(reviewed.structured.total,0);
  assert.equal(reviewed.signals.structure,1);
  assert.equal(reviewed.nonCombats[0].page,'32');
  assert.equal(reviewed.review.total,1);
  for (const input of [[decision,decision],[{...decision,post:10}],[{...decision,date:'2025-01-04'}]])
    assert.throws(()=>summarize([page,next],input),/invalide/);
});

test('Périmètre • 204 rubriques suivies, réponses, pagination, corps privé et annonces écartés', t => {
  const ids = JSON.parse(read('tests/fixtures/rubriques.json'));
  assert.equal(new Set(ids).size,204);
  assert.ok(ids.includes(330) && ids.includes(229) && !ids.includes(332));
  const folder = mkdtempSync(join(tmpdir(),'duralas-scope-'));
  t.after(()=>rmSync(folder,{recursive:true,force:true}));
  writeFileSync(join(folder,'3.html'),index);
  const scope = indexForums(folder,[3]);
  assert.deepEqual([...expectedPages(scope).keys()],['99999','99999p25']);
  for (const label of ['IMPORTANT','CRIÉE PUBLIQUE','ANNONCE'])
    assert.equal(parseIndex('3',index.replace('<a class="topictitle"',label+' : <a class="topictitle"')).topics.length,0);
  assert.equal(parseIndex('3',index.replace('2024','2023')).topics.length,0);
  assert.throws(()=>parseIndex('3',index.replace('1 Jan','32 Jan')),/Date/);
  assert.throws(()=>parseIndex('3',index.replace('= -1;','= 4;')),/anonyme/);
  assert.throws(()=>parseIndex('3',index.replace('>25<','>24<')),/Pagination/);
  assert.throws(()=>parseIndex('8',index),/Rubrique/);
  assert.throws(()=>expectedPages({topics:[...scope.topics,...scope.topics]}),/double/);
  const page = {page:'99999',topic:99999,forum:3,rows:[]};
  const map = report([page],scope);
  assert.deepEqual(map.inventory.missing,['99999p25']);
  assert.equal(map.inventory.complete,0);
  assert.throws(()=>report([page,page],scope),/double/);
  assert.throws(()=>report([{...page,forum:8}],scope),/déplacée/);
});
