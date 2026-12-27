import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';
import {registry} from '../helpers.mjs';

const stats = nom => '<br>' + nom + ' : <strong class="vitalité">25</strong><br>' +
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">12</strong><br>' +
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">6</strong><br>';
const titre = nom => '<div class="titre">' + nom + '</div>';
const sep = '<div align="center">Contre</div>';
const testDuel = (topic,id,html,inspect) =>
  replayArchive(topic,id,html,inspect,{data:registry,expected:inspect?2:0});
const robot = 'G.L.A.D.I.A.T.O.R';

test('Anciens duels • le PNJ sans classe exige deux triplets et une identité exacte', () => {
  const html = titre('Mercenaire Rabclaw CONTRE Lonann Alhazred') +
    stats('<strong>Mercenaire Rabclaw</strong>') + '<span class="bestiaire-champ">Butin</span> : 12 pièces<br>' +
    sep + stats('<strong class="thérianthrope">Lonann Alhazred</strong>');
  testDuel(2828,81321,html,(post,cartes) => {
    assert.match(post.textContent,/12 pièces/);
    assert.ok(!cartes[0].querySelector('.fdc-art'));
  });
  testDuel(2828,81320,html);
  testDuel(2828,81321,html.replace('Rabclaw</strong>', 'Autre</strong>'));
  testDuel(2828,81321,html.replace('class="dégâts"', 'class="vitesse"'));
  testDuel(2828,81321,'<blockquote>' + html + '</blockquote>');
});

test('Anciens duels • les deux noms bruts et les annotations écrites restent visibles', () => {
  const html = '<div align="center">Combat Mélaskholés vs ' + robot + '</div>' +
    stats('Mélaskholés').replace('6</strong>', '6</strong> (error)') +
    '<div align="center"><strong>--VERSUS--</strong></div>' + stats(robot);
  testDuel(3127,88764,html,(_,cartes) => {
    assert.match(cartes[0].textContent,/\(error\)/);
    assert.ok(!cartes[0].querySelector('.fdc-art'));
  });
  testDuel(3127,88764,html.replace('<br>Mélaskholés','<br>Récit de Mélaskholés'));
  testDuel(3127,88764,html.replace('--VERSUS--', 'Page suivante'));
});

test('Anciens duels • le lien du robot et la mention de Holy restent des liens', () => {
  const duel = titre('[PNJ] ' + robot + ' vs Aeden') + stats('<a href="bestiaire-nom">' + robot + '</a>') +
    sep + stats('<strong class="vampire">Aeden</strong>');
  testDuel(4413,117192,duel,(_,cartes) => {
    assert.ok(cartes[0].querySelector('a[href="bestiaire-nom"]'));
    assert.ok(!cartes[0].querySelector('.fdc-art'));
  });
  testDuel(4413,117192,duel.replace('href="bestiaire-nom"', 'href="/t120"'));
  const holy = '<div align="center">Combat Holy - Mercenaire Rabclaw - T4</div>' +
    stats('<a class="mentiontag" href="/u406" data-id="406">@Holy</a>').replace('25</strong>',
      '25</strong> (+<span class="bonus-stat">46</span> T4 + T5)') +
    '<span class="bestiaire-champ">Bonus</span> : <em>Virtuose</em> : exemple.<br>' +
    sep + stats('<strong class="bestiaire-nom">Mercenaire Rabclaw</strong>');
  testDuel(3155,92819,holy,(_,cartes) => {
    const card = cartes[0];
    assert.ok(card.querySelector('a.mentiontag[href="/u406"]'));
    assert.match(card.querySelector('.fdc-art img').src,/holy\.webp/);
    assert.match(card.textContent,/46 T4 \+ T5/);
    assert.ok(!card.querySelector('[data-fdc-state="normal"]'));
  });
  testDuel(3155,92819,holy.replace('/u406','/u405'));
  testDuel(3155,92819,holy.replace('data-id="406"', 'data-id="407"'));
});

test('Anciens duels • les titres soulignés conservent les équipes sans inventer un état', () => {
  const fiche = nom => '<br><u>Equipe ' + nom + '</u><br><br><font color="green">40</font><br>' +
    'Vitesse : <font color="orange">30</font><br>Dégâts : <font color="red">20</font><br>' +
    '<u>Capacités spéciales :</u> <i>Chance</i> : échange une carte.<br>';
  const html = '<div align="center">Combat Garràn VS Songe Syrzyal</div>' + fiche('A : Garràn') +
    '<strong>-------------------</strong>' + fiche('B : Songe Syrzyal');
  testDuel(3161,92035,html,(post,cartes) => {
    assert.equal(post.querySelectorAll('u').length,2);
    for(const card of cartes){
      assert.ok(card.querySelector('[data-fdc-legacy-state="unknown"]'));
      assert.ok(card.querySelector('.fdc-art img'));
    }
  });
  testDuel(3161,92035,html.replace('orange','green'));
  testDuel(3161,92035,html.replace('B : Songe','B : Autre'));
});
