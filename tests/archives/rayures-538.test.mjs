import { test } from 'node:test';
import assert from 'node:assert/strict';
import { datedArchive, replayArchive } from '../archive.mjs';

const label = text => '<span class="bestiaire-champ">' + text + '</span> : ';
const value = (kind,n) => '<strong class="' + kind + '">' + n + '</strong>';
const hp = n => ' : ' + value('vitalité',n);
const pair = (v,d) => '<br>' + label('Vitesse') + value('vitesse',v) + '<br>' + label('Dégâts') + value('dégâts',d);
const powers = '<br>' + label('Capacités spéciales');
const bar = html => '<span><strike>' + html + '</strike></span>';
const rival = value('humain','Rival') + hp(200) + pair(90,80) + powers + '/';
const proof = "Constantïn tue l'homme requin.<br><br>";
const title = n => '<div class="titre">Homme-requin contre Constantïn T' + n + '</div><br>';
const shark = value('bestiaire',bar('Homme-requin')) + '<strike>' + hp(800) + pair(400,400) + '</strike>' +
  '<br>' + label('Capacités spéciales').trimEnd() + '<br><ul><li class="capacité_spéciale imblocable">' +
  '<em>Renfort<em> : Soutien.</em></em></li></ul><br><br>' + rival;
const history = (doc,id) => {
  doc.body.innerHTML = [[156439,proof + title(2) + shark],[id,title(3) + shark]].map(([i,s]) =>
    '<div class="post" id="p' + i + '"><div class="postbody"><div>' + s + '</div></div></div>').join('');
  return doc.querySelector('#p' + id + ' .postbody');
};

test('Homme-requin · la preuve du tour 2 reste nécessaire pour déclarer le K.O.', () => {
  for (const [id,html,ko] of [[156439,proof + title(2) + shark,true],[156442,history,true],
    [156445,title(4) + shark,false],[156448,title(5) + shark,false],[156439,title(2) + shark,false]]) {
    replayArchive(6726,id,html,(post,[fish,other]) => {
      assert.equal(fish.hasAttribute('data-ko'),ko);
      assert.equal(fish.dataset.personnage,'homme-requin');
      assert.equal(fish.querySelector('.bestiaire strike').textContent,'Homme-requin');
      assert.deepEqual([...fish.querySelectorAll('.fdc-stats s')].map(n=>n.textContent),['800','400','400']);
      assert.equal(fish.querySelector('li').dataset.fdcState,'shield');
      assert.equal(fish.querySelector('li s,li strike'),null);
      assert.equal(other.dataset.personnage,'rival');
      assert.equal(post.querySelector('.fdc-warning-title'),null);
    },{expected:2});
  }
});

test('Homme-requin · ne pas attribuer une rayure incomplète ni une autre capacité', () => {
  const html = proof + title(2) + shark;
  const native = post => assert.equal(post.querySelector('[data-personnage="homme-requin"]'),null);
  replayArchive(6727,156439,html,native);
  replayArchive(6726,156440,html,native);
  for (const source of [html.replace('Renfort','Riposte'),html.replace(' imblocable',''),
    html.replace('>800<',' hidden>800<'),html.replace('>400<','>400 ou 200<'),html.replace('T2','T7'),
    html.replace('</strike><br>','<br>Note</strike><br>'),datedArchive(html,'Dim 31 Déc 2023 - 23:59')])
    replayArchive(6726,156439,source,native);
});

const hiveTitle = '<div class="titre">Les explorateurs contre la Ruche T.3</div><br>';
const boss = '<i class="icon boss" title="{BOSS}"></i>';
const queen = bar(boss + value('bestiaire-nom','Brötleksia, Reine de la Ruche') + hp('O')) +
  pair(700,300) + powers + [' inactive',' inactive',' imblocable',' utilisée',''].map((state,i) =>
    '<br><li class="capacité_spéciale' + state + '"><em>Effet ' + i + '</em> : Texte.</li>').join('');
const mimic = n => value('bestiaire-nom',n + '. Mimic') + hp(0);
const traits = pair(200,200) + powers + '/';
const mimics = bar(mimic(1) + traits + '<br><br>' + bar(mimic(2)) + traits);
const hive = hiveTitle + rival + '<br><br><em>' + queen + '<br><br>' + mimics + '</em>';

test('Ruche · la Reine conserve le O barré et son insigne, seuls les deux Mimics à zéro sont K.O.', () => {
  replayArchive(6142,161803,hive,(post,[hero,queen,a,b]) => {
    assert.equal(hero.dataset.personnage,'rival');
    assert.equal(queen.querySelector('.vitalité s').textContent,'O');
    assert.equal(queen.querySelector('.bestiaire-nom s i.icon.boss').title,'{BOSS}');
    assert.equal(queen.querySelector('.vitesse s,.dégâts s'),null);
    assert.deepEqual([...queen.querySelectorAll('li')].map(li=>li.dataset.fdcState),
      ['inactive','inactive','shield','used','normal']);
    assert.equal(queen.hasAttribute('data-ko'),false);
    assert.deepEqual([a,b].map(n=>n.dataset.personnage),['1. mimic','2. mimic']);
    for (const card of [a,b]) {
      assert.ok(card.hasAttribute('data-ko'));
      assert.equal(card.querySelector('.vitalité').textContent,'0');
      assert.equal(card.querySelector('li'),null);
    }
    assert.equal(post.querySelector('.fdc-warning-title'),null);
  },{expected:4});
});

test('Ruche · numéro de tour, adresse, date et bornes des Mimics', () => {
  const native = post => assert.equal(post.querySelector('[data-fdc] i.icon.boss,[data-personnage="2. mimic"]'),null);
  replayArchive(6143,161803,hive,native);
  replayArchive(6142,161804,hive,native);
  replayArchive(6142,161803,hive.replace('T.3','T.4'),native);
  replayArchive(6142,161803,datedArchive(hive,'Dim 31 Déc 2023 - 23:59'),native);
  for (const html of [hive.replace('>0<','>10<'),hive.replace('>200</strong><br><span class="bestiaire-champ">Dégâts','>201</strong><br><span class="bestiaire-champ">Dégâts'),
    hive.replace('2. Mimic','Intrus'),hive.replace('>2. Mimic',' hidden>2. Mimic'),hive.replace(mimics,mimics.replace(' : /',' : / suite'))])
    replayArchive(6142,161803,html,post => assert.equal(post.querySelector('[data-personnage="1. mimic"]'),null));
});
