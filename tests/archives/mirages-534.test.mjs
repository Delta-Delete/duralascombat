import { test } from 'node:test';
import assert from 'node:assert/strict';
import { datedArchive, replayArchive, snapshot } from '../archive.mjs';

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

// La première liste contient aussi le trait de séparation, les trois valeurs
// du second combattant, ses sept capacités et le Mirage à un seul effet.
const detail = '<dl class="codebox spoiler"><dt class="spoiler_title">Rappel</dt><dd>' +
  '<div class="spoiler_content hidden" hidden="until-found">Information complémentaire.</div></dd></dl>';
const ability = (n,state,extra = '') => '<li class="capacité_spéciale ' + state +
  '"><em>Effet ' + n + '</em> : Rappel.' + extra + '</li>';
const firstPowers = ['active','active','inactive','active','active','active','active','imblocable']
  .map((state,i) => ability(i + 1,state,i === 5 ? detail : '')).join(' <br>');
const note = '<font color="red">(suspendu)</font>';
const spell = power.replace('spéciale','spéciale active');
const secondPowers = [ability(1,'active utilisée'),ability(2,'active'),spell,ability(4,'active'),
  ability(5,'active'),ability(6,'inactive',note),ability(7,'inactive',note)].join('<br>');
const transition = '<br>___________________________<br><br>';
const giant = actor('géant','Aube').replace('250','320').replace('80','90').replace('30','40');
const shared = '<div class="titre">[Auto-Duel] Plaine - Lion / Aube</div><br>' +
  rival + abilities + '<ul>' + firstPowers + transition + giant + abilities + secondPowers +
  '<br>' + head('invocation',image,200) + taken + '</ul>';

test('Mirage nommé · refermer la liste adverse avant le porteur et garder les seize états', () => {
  for (const [mode,state] of [['active','normal'],['inactive','inactive']]) {
    const html = shared.replace(taken,taken.replace('active',mode));
    let box, divider;
    const source = (doc,id) => {
      const post = datedArchive(html,'Lun 1 Jan 2024 - 0:00')(doc,id);
      box = post.querySelector('.spoiler');
      divider = post.querySelector('.imblocable').nextSibling.nextSibling;
      return post;
    };
    replayArchive(77,14,source,(post,[foe,player,copy]) => {
      const states = card => [...card.querySelectorAll('li')].map(li => li.dataset.fdcState);
      assert.deepEqual(states(foe),['normal','normal','inactive','normal','normal','normal','normal','shield']);
      assert.deepEqual(states(player),['used','normal','normal','normal','normal','inactive','inactive']);
      assert.equal(player.querySelectorAll('li.inactive font').length,2);
      assert.equal(player.querySelectorAll('li')[2].querySelector('em').textContent,'Mirage');
      assert.ok(foe.querySelectorAll('li')[5].querySelector('dl') === box);
      assert.equal(box.outerHTML,detail);
      assert.ok(foe.nextSibling.nextSibling === divider);
      assert.equal(divider.textContent,'___________________________');
      assert.ok(divider.nextSibling.nextSibling.nextSibling === player);
      assert.deepEqual([...post.querySelectorAll('[data-fdc] .fdc-stats strong')].map(n => n.textContent),
        ['250','80','30','320','90','40','200']);
      checkCopy(copy,'200',false,state);
      assert.equal(post.querySelector('.fdc-warning-title,[data-partial]'),null);
    },{expected:3});
  }
});

test('Mirage nommé · la liste commune exige deux triplets, le trait et un Mirage attribué sans ambiguïté', () => {
  for (const html of [
    datedArchive(shared,'Dim 31 Déc 2023 - 23:59'),
    shared.replace(transition,'<br>Récit.<br>'), shared.replace(transition,'<br>___<br>'),
    shared.replace(transition,transition + 'Exemple : <br>'), shared.replace(transition,detail + transition),
    shared.replace(giant,giant.replace('>40<','>40 ?<')), shared.replace(giant,giant.replace('>90<','>?<')),
    shared.replace(giant,giant.replace('class="géant"','hidden class="géant"')),
    shared.replace(rival,rival.replace('>80<','>80 ?<')), shared.replace(spell,''),
    shared.replace(spell,'<blockquote>' + spell + '</blockquote>'),
    shared.replace(spell,'<li class="capacité_spéciale">' + detail.replace('Information complémentaire.',spell) + '</li>'),
    shared.replace(image,'Image de Lion'), shared.replace('>200<','>0<'),
    shared.replace(taken,taken.replace(' active','')), shared.replace('Subit','Imite'),
    shared.replace(taken,taken + '<br>Récit.'), shared + '<br>Récit.',
  ]) replayArchive(77,15,html,(post,cards) => {
    noCopy(post,cards);
    assert.ok(post.querySelector('ul > strong.invocation'));
  });
});

const signedDuel = shared.replace('[Auto-Duel] Plaine - Lion / Aube</div><br>',
  '[AUTO-DUEL] Aube - Lion / T2</div><br><br><br><font color="blue">Terrain fictif.</font><br><br>')
  .replace('bestiole','naga').replace('Rappel.','Détail : rappel.')
  .replace('class="spoiler_title"','class="spoiler_title" style="cursor: pointer;"')
  .replace('Effet 8</em> : Rappel.','Effet 8</em> : Sauf en cas de K.O.');
const clear = '<div class="clear"></div>';
const signature = '<div class="signature_div"><a href="#profil">Profil</a><br>' +
  '<em>Mirage</em><strong class="vitalité">999</strong></div>';
const signedArchive = (html,footer = clear + signature,date = 'Lun 1 Jan 2024 - 0:00') => (doc,id) => {
  const post = datedArchive(html,date)(doc,id);
  post.insertAdjacentHTML('beforeend',footer);
  return post;
};

test('Mirage nommé · conserver la signature du forum à la suite de la liste adverse', () => {
  for (const [mode,state] of [['active','normal'],['inactive','inactive']]) {
    const html = signedDuel.replace(taken,taken.replace('active',mode));
    let intact;
    const source = (doc,id) => {
      const post = signedArchive(html)(doc,id);
      intact = snapshot(post.lastChild);
      return post;
    };
    replayArchive(77,16,source,(post,[foe,player,copy]) => {
      assert.equal(foe.querySelectorAll('li').length,8);
      assert.equal(foe.querySelector('.spoiler_title').style.cursor,'pointer');
      assert.equal(player.querySelectorAll('li').length,7);
      checkCopy(copy,'200',false,state);
      assert.equal(post.querySelector('.fdc-warning-title,[data-partial]'),null);
      assert.equal(post.lastChild.outerHTML,signature);
      assert.equal(post.lastChild.previousSibling.outerHTML,clear);
      intact();
    },{expected:3});
  }
});

test('Mirage nommé · une signature ne justifie aucune autre coupure', () => {
  for (const end of [
    signature, 'Récit.' + clear + signature, clear + 'Récit.' + signature, clear + '<br>' + signature,
    clear.replace('</div>','Récit.</div>') + signature, clear.replace('clear','clear autre') + signature,
    clear + signature.replace('signature_div','signature'), clear + signature.replace('<div','<div hidden'),
    clear + signature + 'Récit.', clear + signature + '<div></div>',
  ]) replayArchive(77,17,signedArchive(signedDuel,end),noCopy);
  for (const source of [
    signedArchive(signedDuel,clear + signature,'Dim 31 Déc 2023 - 23:59'),
    signedArchive(signedDuel + '<br>Récit.'), signedArchive(signedDuel.replace(spell,'')),
    signedArchive(signedDuel.replace(image,'Image de Lion')), signedArchive(last),
    signedArchive(title + rival + versus + open + '</ul>'),
  ]) replayArchive(77,18,source,noCopy);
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

const abyss = hp => title + actor('hybride','Dame Ara') + abilities + '<ul>' +
  avatar.replace(' :</em>','</em> :') + '</ul><br>' + head('bestiaire-nom','Mirage',hp) +
  '<br><br>' + actor('humain','Urua') + abilities + '/';

test('Abysses · le Mirage devant Urua garde son K.O écrit et les PV des deux premiers tours', () => {
  for (const [id,hp] of [[145951,'1000'],[152555,'1000'],[155698,'K.O']]) {
    replayArchive(5912,id,abyss(hp),(post,[owner,copy,next]) => {
      checkCopy(copy,hp,hp==='K.O',null);
      assert.equal(owner.querySelectorAll('li').length,1);
      assert.equal(next.dataset.personnage,'urua');
      assert.equal(post.querySelector('.fdc-warning-title'),null);
    },{expected:3});
  }
});

test('Abysses · le K.O littéral exige la bonne adresse, l’Avatar et le triplet suivant', () => {
  const html = abyss('K.O');
  replayArchive(5911,155698,html,noCopy);
  replayArchive(5912,155697,html,noCopy);
  replayArchive(6207,147823,east.replace('>1000<','>K.O<'),noCopy);
  for (const source of [abyss('0'),abyss('KO?'),abyss('500'),html.replace('Urua','Hôte'),
    html.replace('Dame Ara','Autre'),html.replace('Crée','Observe'),html.replace('>Mirage<',' hidden>Mirage<'),
    html.replace('>K.O<',' hidden>K.O<'),html.replace('<br><br><strong class="humain">','<br>Récit<br><strong class="humain">'),
    datedArchive(html,'Dim 31 Déc 2023 - 23:59')]) replayArchive(5912,155698,source,noCopy);
});
