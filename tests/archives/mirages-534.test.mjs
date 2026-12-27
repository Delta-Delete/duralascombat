import { test } from 'node:test';
import assert from 'node:assert/strict';
import { datedArchive, replayArchive } from '../archive.mjs';

// Tours fictifs pour les trois formes du Mirage nommé.
const head = (kind, name, hp) => '<strong class="' + kind + '">' + name + '</strong> : ' +
  '<strong class="vitalité">' + hp + '</strong>';
const actor = (kind, name) => head(kind, name, 250) + '<br>' +
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">80</strong><br>' +
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">30</strong><br>';
const title = '<div class="titre">Combat (T2)</div><br>';
const abilities = '<span class="bestiaire-champ">Capacités spéciales</span> : <br>';
const owner = actor('humain','Aube') + abilities;
const rival = actor('bestiole','Lion');
const versus = '<br><br><div class="combat-séparation">Contre</div><br>';
const rule = '<br><br>___________________<br>';
const power = '<li class="capacité_spéciale"><em>Mirage</em> : Crée une image rémanente du personnage.</li>';
const taken = '<br><li class="capacité_spéciale active"><em>Mirage</em> : ' +
  "Subit toutes les attaques à l'encontre de son porteur.</li>";
const image = "Image d’Aube";
const dead = title + owner + power + '<br><br>' + head('invocation','<span><strike>' + image + '</strike></span>',0) +
  ' <strong>KO</strong>' + taken + rule + rival;
const last = title + rival + versus + owner + power + '<br><br>' + head('invocation',image,'100 (150-50)') + taken;
const open = owner + '<ul>' + power + '<br><br>' + head('invocation',image,200) + taken;
const list = title + open + '</ul>' + rule + rival;

function noCopy(post,cards) {
  assert.ok(!cards.some(c => c.dataset.healthOnly));
  assert.ok(post.textContent.includes('Image') || post.textContent.includes('Mirage'));
}

function checkCopy(copy,hp,ko = false,state = 'normal') {
  assert.equal(copy.dataset.healthOnly,'1');
  assert.equal(copy.hasAttribute('data-ko'),ko);
  assert.equal(copy.querySelector('.vitalité').textContent,hp);
  assert.equal(copy.querySelector('.vitesse,.dégâts,.fdc-art,img'),null);
  const items = [...copy.querySelectorAll('li')];
  assert.deepEqual(items.map(li => li.dataset.fdcState),state ? [state] : []);
}

test('Mirage nommé · le K.O. en gras appartient au zéro et la rayure reste sur le nom', () => {
  for (const mark of ['KO','K.O.']) replayArchive(77,10,dead.replace('>KO<','>' + mark + '<'),(post,[player,copy,foe]) => {
    checkCopy(copy,'0 ' + mark,true);
    assert.equal(copy.querySelector('.vitalité .fdc-note strong').textContent,mark);
    assert.equal(copy.querySelector('.invocation strike').textContent,image);
    assert.equal(player.querySelectorAll('li').length,1);
    assert.equal(foe.dataset.personnage,'lion');
    assert.equal(post.querySelector('.fdc-warning-title'),null);
  },{expected:3});
});

test('Mirage nommé · en fin de camp la perte annotée conserve le premier résultat', () => {
  replayArchive(77,11,last,(post,[,,copy]) => {
    checkCopy(copy,'100 (150-50)');
    assert.equal(post.querySelector('.fdc-warning-title'),null);
  },{expected:3});
});

test('Mirage nommé · la liste du porteur s’arrête avant le double et conserve les deux états', () => {
  for (const [html,state] of [[list,'normal'],[title + open + versus + rival + '</ul>','normal'],
    [title + rival + versus + open.replace('active','inactive') + '</ul>','inactive']]) {
    replayArchive(77,12,html,(post,cards) => {
      const i = cards.findIndex(c => c.dataset.personnage === 'aube');
      assert.equal(cards[i].querySelectorAll('li').length,1);
      checkCopy(cards[i + 1],'200',false,state);
      assert.equal(post.querySelector('.fdc-warning-title'),null);
    },{expected:3});
  }
});

test('Mirage nommé · refuser les marques individuelles sans preuve et les fausses limites', () => {
  for (const html of [
    dead.replace('>0<','>20<'), dead.replace('<strong>KO','<strong hidden>KO'),
    dead.replace('<strong>KO','<strong class="vitesse">KO'), dead.replace('>KO<','>KO si touché<'),
    dead.replace(image,"Image d’Étoile"), dead.replace(rival,''), dead.replace(power,''),
    last.replace('100 (','0 ('), last.replace('150-50','bonus'), last + '<br>Récit.', last + rule,
    last.replace('active','inactive'), last.replace('Subit','Imite'),
    last.replace('porteur.', 'porteur.<br>Récit.'), dead.replace('porteur.', 'porteur. Butin : os.'),
    list.replace(image,"Image d’Étoile"), list.replace('>200<','>0<'), list.replace(power,''),
    list.replace('<ul>','<ul hidden>'), list.replace('<ul>','<ul><li>Exemple</li>'),
    list.replace(taken,'<br>Récit.' + taken), list.replace(taken,'<blockquote>' + taken + '</blockquote>'),
    list.replace(taken,'<div class="spoiler_content">' + taken + '</div>'), list.replace(rival,''),
    '<div class="CV56">' + list + '</div>',
  ]) replayArchive(77,13,html,noCopy);
});

const avatar = '<li class="capacité_spéciale"><em>Avatar de la guerrière de Magnésie :</em> ' +
  'Crée une image rémanente du personnage qui possède 50% de la vitalité (maximum 1000) de son porteur.</li>';
const east = title + actor('hybride','Dame Ara') + abilities + avatar + '<br><br>' +
  head('bestiaire-nom','Mirage',1000) + versus + actor('naga','Naga Primitif');

test('Avatar · seules les trois adresses de l’Est autorisent ce double avec les preuves attendues', () => {
  for (const id of [147823,150776,152526]) replayArchive(6207,id,east,(post,[ara,copy,naga]) => {
    checkCopy(copy,'1000',false,null);
    assert.equal(ara.querySelector('li em').textContent,'Avatar de la guerrière de Magnésie :');
    assert.equal(naga.dataset.personnage,'naga primitif');
    assert.equal(post.querySelector('.fdc-warning-title'),null);
  },{expected:3});
  replayArchive(6206,147823,east,noCopy);
  replayArchive(6207,147824,east,noCopy);
  for (const html of [east.replace('Dame Ara','Aube'),east.replace('Naga Primitif','Rival'),
    east.replace('bestiaire-nom','invocation'),east.replace('>1000<','>0<'),east.replace('Crée','Observe'),
    east.replace(versus,'<br>Commentaire' + versus),east.replace(avatar,''),east.replace('Contre','Remarque')])
    replayArchive(6207,147823,html,noCopy);
});

test('Mirages · ne pas reprendre les nouvelles formes avant le premier janvier 2024', () => {
  for (const html of [dead,last,list,east]) {
    replayArchive(6207,147823,datedArchive(html,'Dim 31 Déc 2023 - 23:59'),noCopy);
    replayArchive(6207,147823,datedArchive(html,'Lun 1 Jan 2024 - 0:00'),null,{expected:3});
  }
});
