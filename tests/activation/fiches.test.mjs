import assert from 'node:assert/strict';
import {test} from 'node:test';
import {replayArchive} from '../archive.mjs';
import {message} from '../helpers.mjs';

const caption = name => '<span class="bestiaire-champ">'+name+'</span> : ';
const actor = (name,kind='humain') => '<strong class="'+kind+'">'+name+'</strong> : <strong class="vitalité">80</strong><br>'+
  caption('Vitesse')+'<strong class="vitesse">60</strong> <br>'+caption('Dégâts')+'<strong class="dégâts">42</strong>';
const cap = '<br>'+caption('Capacités spéciales');
const code = '<dl class="codebox"><dt>Code:</dt><dd class="code">&lt;strong&gt;Autre nom&lt;/strong&gt;</dd></dl>';
const book = '<dl class="codebox spoiler"><dt class="spoiler_title">Partitions:</dt><dd><div class="spoiler_content" hidden>Air [Bloquée]</div></dd></dl>';
const music = 'Talent des dunes : réduit les malus.<br><br>'+caption('Capacités spéciales')+'Grand instrument à corde (3 partitions);<br>'+book;
const roll = 'Peut utiliser le Dé - Soin. Peut également utiliser deux objets par combat.<br><br>Souffle: augmente la valeur de soin de 20% /';
const bullets = '<i>- <strong>Armure</strong> : réduit les dégâts <font color="#ff0000">[Imblocable]</font>. Puis riposte.<br>'+
  '- <strong>Lame</strong> : gagne <font color="#ff9933">+12</font> dégâts [Utilisée].</i>';
const record = value => actor('Nord')+cap+value+'<br><br>\t'+code;
const play = (value,verify) => replayArchive(9797,55555,record(value),verify,{fiche:true,expected:1});
const complete = root => assert.doesNotMatch(root.textContent,/Lecture partielle|Fiche non convertie/);

test('Fiche sans capacité explicitement terminée par deux marques vides',()=>{
  play('- /',(post,[card])=>{
    complete(post);
    assert.equal(card.dataset.empty,'1');
    assert.equal(card.querySelector('li'),null);
    assert.equal(card.dataset.personnage,'nord');
    assert.equal(post.querySelector('.codebox').closest('[data-fdc]'),null);
  });
});
test('Le dé reste une note, la ligne signée sans état reste sans picto',()=>{
  play(roll,(post,[card])=>{
    complete(post);
    const [note,item]=card.querySelectorAll('li');
    assert.match(note.textContent,/Peut utiliser le Dé/);
    assert.equal(note.dataset.fdcLegacyNote,'1');
    assert.match(item.textContent,/Souffle:/);
    assert.equal(item.dataset.fdcLegacyState,'unknown');
    assert.equal(card.querySelector('[data-fdc-state]'),null);
    assert.match(post.textContent,/État non renseigné/);
  });
});
test('Deux libellés de capacités consécutifs et un répertoire repliable séparé',()=>{
  let original,body,clicks=0;
  replayArchive(9787,52525,(document,id)=>{
    const post=message(document,record(music),id);
    original=post.querySelector('.spoiler');
    body=original.outerHTML;
    original.addEventListener('click',()=>clicks++);
    return post;
  },(post,[card])=>{
    complete(post);
    assert.equal(card.querySelectorAll('li').length,2);
    assert.equal(card.querySelector('li').dataset.fdcLegacyState,'unknown');
    assert.equal(card.querySelector('li:last-child').dataset.fdcLegacyNote,'1');
    assert.equal(card.querySelector('[data-fdc-state],.codebox'),null);
    assert.equal(post.querySelector('.spoiler'),original);
    assert.equal(original.outerHTML,body);
    original.click();assert.equal(clicks,1);
  },{fiche:true,expected:1});
});
test('Liste en italique avec titres gras et montants colorés, seul un état terminal est lu',()=>{
  let color;
  replayArchive(9767,55155,(doc,id)=>{
    const post=message(doc,record('<br>'+bullets),id);
    color=post.querySelector('font');
    return post;
  },(post,[card])=>{
    complete(post);
    const [a,b]=card.querySelectorAll('li');
    assert.equal(a.querySelector('font'),color);
    assert.equal(a.dataset.fdcLegacyState,'unknown');
    assert.equal(b.dataset.fdcState,'used');
    assert.equal(b.querySelector('font').textContent,'+12');
  },{fiche:true,expected:1});
});

const skill = (name,inside='') => '<li class="capacité_spéciale"><em>'+name+'</em> : Effet.<br>'+inside+'</li>';
const summon = actor('Éclat','invocation');
const gear = '<br><div align="center"><strong>Équipement</strong></div><br><strong>Tête:</strong> Couronne';
const broken = (stats=summon, end=code+gear) => actor('Nord')+cap+'<br>'+skill('Premier','<br>'+actor('Sud')+cap+'<br>')+
  skill('Second')+skill('Troisième','<br>'+stats+'<br><br>\t'+end);
test('Une invocation dans la dernière puce précède le code et son équipement, sans les absorber',()=>{
  let saved;
  replayArchive(9757,55551,(doc,id)=>{
    const post=message(doc,broken(),id);
    saved=[...post.querySelectorAll('li,dl.codebox,div[align]')];
    return post;
  },(post,cards)=>{
    complete(post);
    assert.deepEqual(cards.map(c=>c.dataset.personnage),['nord','sud','éclat']);
    assert.deepEqual(cards.map(c=>[...c.querySelectorAll('li')].map(n=>n.textContent.trim())),[['Premier : Effet.'],['Second : Effet.','Troisième : Effet.'],[]]);
    assert.deepEqual(cards.map(c=>c.querySelectorAll('li[data-fdc-state="normal"]').length),[1,2,0]);
    assert.equal(cards[2].querySelector('.vitesse').textContent,'60');
    assert.equal(post.querySelector('[data-fdc] [data-fdc], [data-fdc] .codebox, [data-fdc] [align]'),null);
    saved.forEach(n=>assert.ok(post.contains(n)));
  },{fiche:true,expected:3});
});
for(const [label,value] of [
  ['texte libre',roll.replace('Souffle:','Il repart.')],
  ['attribut masqué','<br>'+bullets.replace('<strong>','<strong hidden>')],
  ['citation brute',roll.replace('Souffle:', '[quote]Souffle:')],
  ['note non bornée','- /<br>Tour suivant'],
  ['état ajouté dans un lien','<br>'+bullets.replace('[Utilisée]','<a href="#x">[Utilisée]</a>')],
  ['ligne incomplète','<br>'+bullets.replace('- <strong>Lame','<strong>Lame')],
  ['spoiler sans rapport',music.replace('Partitions:', 'Récit:')]
]){
  test('Fiche au format incertain, conserver la suite native — '+label,()=>{
    play(value,(post,[card])=>{
      assert.equal(card.dataset.partial,'1');
      assert.equal(card.querySelector('li,.codebox'),null);
    });
  });
}
for(const [label,body] of [
  ['nom masqué',broken(summon.replace('invocation','invocation blur'))],
  ['PV cachés',broken(summon.replace('class="vitalité"','hidden class="vitalité"'))],
  ['chiffre manquant',broken(summon.replace('60',''))],
  ['mention de joueur',broken(actor('Éclat'))],
  ['autre personnage après le code',broken(summon,code+'<br>'+actor('Ouest'))],
  ['citation après le code',broken(summon,code+gear+'<blockquote>Extrait</blockquote>')],
  ['nom dans un spoiler',broken('<div class="spoiler">'+summon+'</div>')],
  ['autre rubrique',broken(summon,'<br>Récit<br>'+code)]
]){
  test('Ne pas sortir un personnage incertain de sa puce — '+label,()=>{
    replayArchive(9747,55515,body,post=>{
      assert.equal(post.querySelector('[data-personnage="éclat"]'),null);
      assert.equal(post.querySelector('li .vitalité').textContent,'80');
    },{fiche:true});
  });
}
const title='<div class="titre">Combat Nord contre Sud</div>';
const sep='<div class="bestiaire-séparation"></div>';
const duel=title+actor('Nord')+sep+actor('Sud');
for(const [label,html] of [
  ['citation brute ouverte','[quote="Arbitre"]'+duel],
  ['citation HTML','<blockquote>'+duel+'</blockquote>'],
  ['action rapportée',title+'<ul><li>Nord tire <strong class="vitalité">80</strong> puis gagne <strong class="vitesse">10</strong>.</li></ul>'],
  ['carte tierce',title+'<div class="ny-carte-tcg">'+actor('Nord')+'</div>'+sep+actor('Sud')],
  ['adversaire flouté','<i>Sud commence le combat</i>'+actor('Nord')+'<br>'+actor('Sud').replace('<strong class="humain">Sud</strong>','<span class="blur"><strong>Sud</strong></span>')],
]){
  test('Combat conservé intégralement — '+label,()=>replayArchive(9737,55535,html,null,{expected:0}));
}
test('Une fiche ordinaire ne devient pas un combat',()=>{
  replayArchive(9727,55545,record(roll),null,{expected:0});
  replayArchive(9727,55546,broken(),null,{expected:0});
});
