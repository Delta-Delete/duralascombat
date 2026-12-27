import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive,snapshot} from '../archive.mjs';
import {message,read} from '../helpers.mjs';
import {parseHTML} from '../dom.mjs';

const title='<div class="titre">[PNJ] Guetteur des dunes CONTRE Ilyane</div>';
const initiative='<br><br><em>Ilyane attaque en premier.</em><br><br>';
const divider='<div style="border-bottom: 1px solid #CDCDCD; text-align: center; text-transform: uppercase; width: 100%;">Contre</div>';
const mercenary=(hp=100)=>'<strong>Guetteur des dunes</strong> : <span class="vitalité">'+hp+'</span><br>'+
  '<u>Vitesse</u> : <span class="vitesse">120</span><br><u>Dégâts</u> : <span class="dégâts">19</span><br>'+
  '<u>Butin</u> : 10 pièces d’or';
const rival='<strong class="thérianthrope">Ilyane</strong> : <span class="vitalité">109</span><br>'+
  '<span class="bestiaire-champ">Vitesse</span> : <span class="vitesse">121</span><br>'+
  '<span class="bestiaire-champ">Dégâts</span> : <span class="dégâts">38</span>';
const duel=(hp,prior='')=>'<div>'+prior+title+initiative+mercenary(hp)+'<br><br>'+divider+'<br><br>'+rival+'</div>';
const names=cards=>cards.map(n=>n.querySelector('.fdc-head > strong').textContent);
const stats=card=>['vitalité','vitesse','dégâts'].map(k=>card.querySelector('.fdc-stats > .'+k).textContent);

for(const [hp,prior] of [[100,''],[33,'Action du tour précédent.<br><br>']]){
  test('Ancien duel • premier camp sans classe et libellés soulignés, '+hp+' PV',()=>{
    replayArchive(80001,20001,duel(hp,prior),(post,cards)=>{
      assert.deepEqual(names(cards),['Guetteur des dunes','Ilyane']);
      assert.deepEqual(stats(cards[0]),[String(hp),'120','19']);
      assert.deepEqual(stats(cards[1]),['109','121','38']);
      assert.equal(post.querySelector('[data-fdc-loot]').textContent,'Butin : 10 pièces d’or');
      assert.ok(!cards[0].textContent.includes('Butin'));
      assert.equal(post.querySelector('[data-fdc-versus]').textContent,'Contre');
      assert.ok(post.querySelector('[data-fdc-title]'));
      assert.equal(post.querySelectorAll('.fdc-warning-title').length,0);
    },{expected:2});
  });
}

test('Ancien duel • le camp sans classe peut aussi venir après le séparateur',()=>{
  const text=title.replace('Guetteur des dunes CONTRE Ilyane','Ilyane contre Guetteur des dunes')+
    initiative+rival+'<br>'+divider+'<br>'+mercenary();
  replayArchive(80002,20002,text,(_,cards)=>assert.deepEqual(names(cards),['Ilyane','Guetteur des dunes']));
});

for(const [label,html] of [
  ['mauvais adversaire',duel().replace('CONTRE Ilyane','CONTRE Mylène')],
  ['pas de titre',duel().replace(title,'')],
  ['nom dans un lien',duel().replace('<strong>Guetteur des dunes','<strong><a href="/u12">Guetteur des dunes</a>')],
  ['libellé masqué',duel().replace('<u>Dégâts','<u hidden>Dégâts')],
  ['vitesse recopiée',duel().replace('class="dégâts"','class="vitesse"')],
  ['opposition masquée',duel().replace('border-bottom','display:none;border-bottom')],
  ['adversaire incomplet',duel().replace('class="dégâts">38','>38')],
  ['deux séparateurs',duel().replace(divider,divider+divider)],
  ['citation', '<blockquote>'+duel()+'</blockquote>'],
  ['spoiler brut', '[spoiler]'+duel()+'[/spoiler]'],
  ['nom dupliqué',duel().replaceAll('Ilyane','Guetteur des dunes')]
]){
  test('Ancien duel • refuser le nom libre si '+label,()=>{
    replayArchive(80003,20003,html,(_,cards)=>{
      assert.ok(cards.every(c=>c.querySelector('.fdc-head > strong').classList.contains('thérianthrope')));
    });
  });
}

const title2='<div align="center">Début du combat Airelle vs Saule</div><br>';
const vit=n=>'<font color="#ffcc00">'+n+'</font>';
const dmg=n=>'<font color="#ff0000">'+n+'</font>';
const health=(name,hp)=>name+' : <font color="#009900">'+hp+'</font><br>';
const first=health('Airelle',120)+'Vitesse : '+vit(40)+'<br>Dégâts : '+dmg(55);
const other=health('Saule',250)+'Dégâts : '+dmg(60)+'<br>Vitese : '+vit(90);
const powers='Pouvoirs ; <i>Éclair ; Frappe sa cible</i><br><i>Barrière : Absorbe un coup.</i>';
const deck='<dl class="codebox spoiler"><dt>Decks</dt><dd><div class="spoiler_content" hidden>Ne pas lire</div></dd></dl>';

test('Anciennes couleurs • pouvoirs dans les deux ordres, sans fusionner les decks',()=>{
  let original;
  replayArchive(80004,20004,(doc,id)=>{
    const html=title2+first+'<br>Capacité : Brasier : Brûle sa cible.<br><br>VERSUS<br>'+
      other+'<br>'+powers+'<br>'+deck;
    const post=message(doc,html,id);
    original=snapshot(post.querySelector('dl'));
    return post;
  },(post,cards)=>{
    original();
    assert.deepEqual(names(cards),['Airelle','Saule']);
    assert.equal(cards[0].querySelector('li').textContent,'Brasier : Brûle sa cible.');
    assert.deepEqual(stats(cards[1]),['250','90','60']);
    assert.deepEqual([...cards[1].querySelectorAll('li')].map(n=>n.textContent),['Éclair ; Frappe sa cible','Barrière : Absorbe un coup.']);
    assert.equal(cards[1].querySelectorAll('[data-fdc-legacy-state="unknown"]').length,2);
    assert.ok(!post.querySelector('[data-fdc] dl'));
    assert.doesNotMatch(post.textContent,/partiel/i);
  });
});

test('Anciennes couleurs • libellés confirmés, répétitions entre deux tours',()=>{
  const pair=first.replace('Dégâts','Dégats')+'<br>VERSUS<br>'+other.replace('Vitese :','Vitesse ;');
  replayArchive(80005,20005,title2+pair+'<br><br>'+title2+pair,(_,cards)=>{
    assert.deepEqual(names(cards),['Airelle','Saule','Airelle','Saule']);
  });
});

test('Anciennes couleurs • narration avant le titre et perte périodique inchangées',()=>{
  const text='Le coup part.<font color="#ffffff">Combat : Airelle / Saule</font><br>'+
    '<div align="center">L’équipe B commence le combat</div><br>'+
    first.replace('120</font>','120</font> Miasme : -151/tour.')+'<br>'+other;
  replayArchive(80006,20006,text,(post,cards)=>{
    assert.equal(post.textContent.split('Le coup part.').length,2);
    assert.match(cards[0].textContent,/120.*Miasme : -151\/tour\./);
    assert.equal(post.textContent.split('Miasme').length,2);
  },{expected:2});
});

for(const [title,tail] of [
  ['sans couleur',other.replace(vit(90),'90')],
  ['mauvaise couleur',other.replace(vit(90),dmg(90))],
  ['mauvais champ',other.replace('Vitese','Vigilance')],
  ['vitesse masquée',other.replace(vit(90),'<font color="orange" hidden>90</font>')]
])test('Anciennes couleurs • ne pas inventer une vitesse '+title,()=>{
  replayArchive(80007,20007,title2+first+'<br>VERSUS<br>'+tail,null,{expected:0});
});

test('Anciennes couleurs • conserver une suite ambiguë sans avaler le récit',()=>{
  const text=title2+first+'<br>VERSUS<br>'+other+'<br>'+powers+'<br><i>Le récit reprend.</i>';
  replayArchive(80008,20008,text,(post,cards)=>{
    assert.ok(!cards[1].querySelector('li'));
    assert.match(post.textContent,/Le récit reprend\./);
    assert.match(post.textContent,/Lecture partielle/i);
  },{expected:2});
});

test('Anciennes couleurs • un exemple de code suivi de sa copie reste intact',()=>{
  const text='<dl class="codebox"><dt>Code</dt><dd class="code">[center]Début du combat Airelle vs Saule[/center]</dd></dl>'+
    title2+first.replace('Dégâts','Dégats')+'<br>VERSUS<br>'+other.replace('Vitese','Vitesse');
  replayArchive(80009,20009,text,null,{expected:0});
});

test('Anciennes couleurs • conserver le libellé et les équipements des capacités sans intitulé',()=>{
  const text=title2+first+'<br>Capacité : Utilise le dé de mage.<br>Anneau (+10% de vitesse/tour)<br><br>VS.<br><br>'+
    other.replace('Vitese','Vitesse');
  replayArchive(80010,20010,text,(post,cards)=>{
    assert.deepEqual([...cards[0].querySelectorAll('li')].map(n=>n.textContent),
      ['Capacité : Utilise le dé de mage.','Anneau (+10% de vitesse/tour)']);
    assert.doesNotMatch(post.textContent,/Lecture partielle/i);
  },{expected:2});
});

for(const effect of ['Régénère sa vitalité.', '<span><strike>Régénère sa vitalité.</strike></span>']){
  test('Anciennes couleurs • effet en italique précédé par une indentation insécable '+effect.length,()=>{
    const text=title2+first+'<br> &nbsp; &nbsp; <i>Source :</i> '+effect+'<br><br> ---VS---<br><br>'+other;
    replayArchive(80011,20011,text,(post,cards)=>{
      assert.deepEqual([...cards[0].querySelectorAll('li')].map(n=>n.textContent.trim()),['Source : Régénère sa vitalité.']);
      assert.equal(!!cards[0].querySelector('li strike'),effect.startsWith('<'));
      assert.doesNotMatch(post.textContent,/Lecture partielle/i);
    },{expected:2});
  });
}

test('Le pilote du forum déclenche aussi la lecture quand les deux adversaires ont les mêmes coquilles',async()=>{
  const text=(title2+first+'<br>VERSUS<br>'+other).replaceAll('Vitesse','Vitese').replaceAll('Dégâts :','Dégats ;');
  replayArchive(80012,20012,text,null,{expected:2});
  const {document}=parseHTML('<html><head></head><body></body></html>');
  const script=document.createElement('script'),scope={};
  document.head.append(script);
  document.currentScript=script;
  const post=message(document,text,20012),restore=snapshot(post);
  const init=new Function('window','document','location','fetch',read('moteur.js'));
  init(scope,document,new URL('https://forum.invalid/t80012-essai'),async()=>
    ({ok:true,text:async()=>read('hud.css'),json:async()=>({version:1,portraits:[]})}));
  assert.equal(await script.duralasStart('https://hud.invalid/','test'),true);
  assert.deepEqual(names([...post.querySelectorAll('[data-fdc]')]),['Airelle','Saule']);
  scope.DuralasHUD.restore(post);
  restore();
});
