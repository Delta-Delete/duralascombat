import { test } from 'node:test';
import assert from 'node:assert/strict';
import { datedArchive, replayArchive } from '../archive.mjs';
import { message } from '../helpers.mjs';

// Schémas synthétiques. Le relecteur vérifie également la deuxième lecture
// puis la remise en place des objets d'origine, y compris les nœuds texte.
const title='<div class="titre">Combat</div><br>';
const versus='<div class="combat-séparation">Contre</div>';
const cap='<span class="bestiaire-champ">Capacités spéciales</span> :<br>';
const item=(body,state='')=>'<li class="capacité_spéciale'+state+'">'+body+'</li>';
const power=(name,state='')=>item('<em>'+name+'</em> : effet',state);
const health=(cls,name,hp,tag='')=>'<strong class="'+cls+'">'+name+'</strong>'+tag+' : <strong class="vitalité">'+hp+'</strong>';
const stats=(v,d,note='')=>'<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">'+v+'</strong>'+note+
  '<br><span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">'+d+'</strong>';
const actor=(name,cls='humain')=>health(cls,name,99)+'<br>'+stats(21,13);
const struck=s=>'<span><strike>'+s+'</strike></span>';
const count=(card)=>card.querySelectorAll(':scope > ul > li').length;

test('Ma’ui conserve Piège, les invocations et le butin retrouvent chacun leur place',()=>{
  const bonus='<strong class="stat-bonus"></strong>';
  const owner=health('humain','Gealbhan',120)+bonus+'<br>'+stats(24,16,bonus)+'<br>'+cap+'<ul>'+power('Mirage')+'</ul>';
  const boss=actor("Ma'ui - L'Arlequine maudite",'abyssal')+'<br>'+cap+'<ul>'+power('A')+power('B')+power('C');
  for(const ko of [false,true]){
    const mirror=health('invocation','Mirage de Gealbhan',ko?'K.O':42);
    const loot='<em><br><span class="bestiaire-champ">Butin</span> : 1 fiole d’eau élémentaire et un indice<br><br>'+
      health('invocation','Chagrin sournois 1',ko?'K.O':100)+'<br>'+stats(50,34)+'</em>';
    const html=title+owner+'<br><br>'+(ko?struck(mirror):mirror)+'<br>'+versus+'<br>'+boss+
      item('<em>Piège</em> : gel'+(ko?loot:''))+(ko?'':loot)+'</ul>';
    replayArchive(6870,ko?162404:160629,html,(post,cards)=>{
      assert.deepEqual(cards.map(count),[1,0,4,0]);
      assert.equal(post.querySelectorAll('[data-ko]').length,ko?2:0);
      assert.match(cards[2].textContent,/Piège/);
      assert.doesNotMatch(cards[2].textContent,/Butin|Chagrin/);
      assert.match(post.textContent,/fiole/);
    },{expected:4});
  }
});

const emptyBonus='<strong class="stat-bonus"></strong>';
const pitiponk=title.replace('Combat','Gealbhan contre Pitiponk')+health('humain','Gealbhan',120)+' '+emptyBonus+
  '<br>'+stats(24,16,' '+emptyBonus)+'<br>'+cap+'<ul>'+power('Mirage')+
  '<li class="capacité_spéciale_imblocable"><em>Élan</em> : effet [Imblocable]</li></ul><br>'+
  health('humain','Mirage de Gealbhan',60)+'<br><br>'+versus+'<br>Vitesse de Pitiponk: 21<br><br>'+
  actor('Pitiponk','bestiaire-nom')+'<br>'+cap+'<ul>'+power('Brume',' utilisée')+'</ul>'+
  '<br><br>Récit de la rencontre.<br>Récapitulatif : <strong class="dégâts">8</strong>';

test('Pitiponk • les deux bonus vides ne changent ni la classe du Mirage ni le texte après le combat',()=>{
  for(const id of [163862,163864]){
    const body=id===163862?pitiponk:pitiponk.replace('Pitiponk</div>','Pitiponk [T2]</div>').replace('>60<','>47<');
    replayArchive(7173,id,body,(post,[a,b,c])=>{
      assert.deepEqual([a,b,c].map(count),[2,0,1]);
      assert.equal(a.querySelector('li.capacité_spéciale_imblocable').dataset.fdcState,'shield');
      assert.equal(b.dataset.fdcEffect,'auxiliaire');
      assert.equal(b.querySelector('.fdc-head > strong').className,'humain');
      assert.equal(b.querySelector('.vitalité').textContent,id===163862?'60':'47');
      assert.equal(b.querySelector('.vitesse,.dégâts,.fdc-art img'),null);
      assert.equal(c.querySelector('li').dataset.fdcState,'used');
      assert.doesNotMatch(c.textContent,/Récit|Récapitulatif/);
      assert.match(post.textContent,/Récit de la rencontre\.Récapitulatif : 8/);
      assert.equal(post.querySelector('[data-ko],.fdc-warning-title'),null);
    },{expected:3});
  }
});

test('Pitiponk • laisser le tour antérieur à 2024 dans sa présentation originale',()=>{
  for(const [date,expected] of [['Dim 31 Déc 2023 - 23:59',0],['Lun 1 Jan 2024 - 0:00',3]])
    replayArchive(7173,163862,datedArchive(pitiponk,date),null,{expected});
});

for(const [kind,body,topic=7173,id=163862] of [
  ['autre sujet',pitiponk,7174],['autre tour',pitiponk,7173,163863],
  ['bonus réel',pitiponk.replace(emptyBonus,'<strong class="stat-bonus">+50</strong>')],
  ['autre classe',pitiponk.replace('stat-bonus','stat-bonus masqué')],
  ['capacité absente',pitiponk.replace('>Mirage<','>Écho<')],
  ['capacité cachée',pitiponk.replace('<em>Mirage','<em hidden>Mirage')],
  ['propriétaire différent',pitiponk.replace('Mirage de Gealbhan','Mirage de Nuit')],
  ['PV masqués',pitiponk.replace('>60<',' hidden>60<')],
  ['vitesse du double',pitiponk.replace(versus,stats(12,6)+'<br>'+versus)],
  ['adversaire absent',pitiponk.replace('>Pitiponk<','>Brouillard<')],
  ['bloc réservé','<blockquote>'+pitiponk+'</blockquote>']
])test('Pitiponk • aucune qualification du double avec '+kind,()=>{
  replayArchive(topic,id,body,post=>{
    assert.equal(post.querySelector('[data-fdc-effect]'),null);
    assert.equal(post.querySelectorAll('strong.stat-bonus').length,2);
    if(kind==='bonus réel')assert.equal(post.querySelector('strong.stat-bonus').textContent,'+50');
  });
});

const desertMirror=hp=>health('humain','Mirage de Gealbhan',hp);
function desertTurn(hp){
  const first=hp===747;
  const zombie=health('bestiaire-nom','Zombie 1',first?30:'K.O');
  return title.replace('Combat','Aventuriers contre Groupe de Zombie [T'+(first?1:2)+']')+
    'Vitesse des Aventuriers : <strong class="vitesse">95</strong><br><br>'+actor('Nymeris','vampire')+'<br><br>'+
    health('humain','Gealbhan',120)+' '+emptyBonus+'<br>'+stats(first?'24 (+25+5%)':24,16,' '+emptyBonus)+'<br>'+cap+
    '<ul>'+power('Artiste',first?'':' utilisée')+'<br>'+power('Mirage')+(hp?'':'<br>'+power('Réserve'))+'</ul><br><br>'+
    (hp?desertMirror(hp):struck(desertMirror(0)))+'<br><br>'+versus+
    '<br><br>Vitesse de Groupe de Zombie : <strong class="vitesse">73</strong><br><br>'+
    (first?zombie:struck(zombie))+'<br>'+stats(22,31)+'<br><br>'+actor('Zombie 2','bestiaire-nom');
}

test('Désert • le double à PV seuls conserve sa classe et son propre état, même si le premier Zombie est barré',()=>{
  for(const [id,hp] of [[161223,747],[161804,207],[163569,0]]){
    replayArchive(6952,id,datedArchive(desertTurn(hp),'Lun 1 Jan 2024 - 0:00'),(post,[ally,owner,copy,foe])=>{
      assert.equal(ally.dataset.personnage,'nymeris');
      assert.equal(owner.dataset.personnage,'gealbhan');
      assert.equal(count(owner),hp?2:3);
      assert.equal(owner.querySelector('li').dataset.fdcState,hp===747?'normal':'used');
      assert.equal(copy.dataset.fdcEffect,'auxiliaire');
      assert.equal(copy.querySelector('.fdc-head > strong').className,'humain');
      assert.equal(copy.querySelector('.vitalité').textContent,String(hp));
      assert.equal(copy.querySelector('.vitesse,.dégâts,.fdc-art img,li'),null);
      assert.equal(copy.hasAttribute('data-ko'),!hp);
      assert.equal(foe.hasAttribute('data-ko'),hp!==747);
      assert.deepEqual([...post.querySelectorAll('[data-fdc-team] .vitesse')].map(n=>n.textContent),['95','73']);
      assert.deepEqual([...post.querySelectorAll('.fdc-warning-title')].map(n=>n.textContent),['Vitesse d’équipe · Écart à vérifier']);
    },{expected:5});
  }
});

test('Désert • une ambiguïté laisse les bonus et le double dans le message d’origine',()=>{
  const body=desertTurn(0),bar=struck(desertMirror(0));
  for(const [html,topic=6952,id=163569] of [
    [body,6953],[body,6952,163570],[datedArchive(body,'Dim 31 Déc 2023 - 23:59')],
    [body.replace(emptyBonus,'<strong class="stat-bonus">+25</strong>')],
    [body.replace('>Mirage<','>Réserve<')],[body.replace('<em>Mirage','<em hidden>Mirage')],
    [body.replace('Mirage de Gealbhan','Mirage de Nymeris')],
    [body.replace(bar,desertMirror(0))],[body.replace(bar,struck(desertMirror(1)))],
    [body.replace(bar,struck(desertMirror('K.O')))],[body.replace(bar,struck(desertMirror('0 (1-1)')))],
    [body.replace(bar,'<span class="spoiler">'+bar+'</span>')],[body.replace(bar,'<blockquote>'+bar+'</blockquote>')],
    [body.replace(versus,stats(44,55)+'<br>'+versus)],[body.replace(versus,'')],
    [body.replace('>Zombie 1<','>Autre<')],[body.replace('>73<',' hidden>73<')]
  ])replayArchive(topic,id,html,post=>{
    assert.equal(post.querySelector('[data-fdc-effect]'),null);
    assert.equal(post.querySelectorAll('strong.stat-bonus').length,2);
  });
});

function crabTurn(hp,final=false){
  const shell=(name)=>health('bestiaire-nom',name,final?0:99)+'<br>'+stats(21,13);
  const crab=name=>final?struck(shell(name)):shell(name);
  return title.replace('Combat','Gealbhan contre la famille des crabes géants'+(hp?'':' [T4]'))+
    '<em>Gealbhan commence le combat</em><br><br>Vitesse de Gealbhan : 24<br><br>'+
    health('humain','Gealbhan',120)+' '+emptyBonus+'<br>'+stats(24,16,' '+emptyBonus)+'<br>'+cap+
    '<ul><li class="capacité_spéciale_imblocable"><em>Danselame</em> : effet [Imblocable]</li><br>'+
    power('Mirage')+'</ul><br>'+(hp?desertMirror(hp):struck(desertMirror(0)+'<br>'))+
    '<br><br>'+versus+'<br>Vitesse des crabes géants : '+(final?0:105)+'<br><br>'+
    crab('Crabe géant')+'<br>'+cap+'<ul>'+power('Pince-masse')+'</ul><br>'+
    [1,2,3,4].map(i=>crab('Bébé crabe géant '+i)).join('<br><br>')+'<br><br>Suite du récit.';
}

test('Crabes • le Mirage reste humain avec ses seuls PV, le zéro barré inclut un retour',()=>{
  for(const [id,hp,final] of [[162276,60,false],[162290,0,false],[162299,0,true]]){
    replayArchive(7067,id,crabTurn(hp,final),(post,cards)=>{
      const [owner,copy,foe]=cards;
      assert.deepEqual(cards.map(count),[2,0,1,0,0,0,0]);
      assert.equal(owner.dataset.personnage,'gealbhan');
      assert.equal(owner.querySelector('li').dataset.fdcState,'shield');
      assert.equal(foe.dataset.personnage,'crabe géant');
      assert.equal(copy.dataset.fdcEffect,'auxiliaire');
      assert.equal(copy.querySelector('.fdc-head > strong').className,'humain');
      assert.equal(copy.querySelector('.vitalité').textContent,String(hp));
      assert.equal(copy.querySelector('.vitesse,.dégâts,.fdc-art,img'),null);
      assert.equal(copy.hasAttribute('data-ko'),!hp);
      assert.equal(post.querySelectorAll('[data-ko]').length,final?6:hp?0:1);
      assert.deepEqual([...post.querySelectorAll('[data-fdc-team] .vitesse')].map(n=>n.textContent),['24',final?'0':'105']);
      assert.equal(post.querySelector('[data-partial],[data-retired]'),null);
      assert.ok(post.firstElementChild.textContent.endsWith('Suite du récit.'));
    },{expected:7});
  }
});

test('Crabes • écarter les autres adresses et refuser les preuves ambiguës du Mirage',()=>{
  const body=crabTurn(0),bar=struck(desertMirror(0)+'<br>');
  for(const [html,topic=7067,id=162290] of [
    [body,7068],[body,7067,162291],[datedArchive(body,'Dim 31 Déc 2023 - 23:59')],
    [body.replace(emptyBonus,'<strong class="stat-bonus">+25</strong>')],
    [body.replace('>Mirage<','>Réserve<')],[body.replace('<em>Mirage','<em hidden>Mirage')],
    [body.replace('Mirage de Gealbhan','Mirage de Nuit')],[body.replace('>Crabe géant<','>Autre<')],
    [body.replace('Vitesse de Gealbhan','Vitesse de Nuit')],[body.replace('Vitesse des crabes géants','Total')],
    [body.replace('>Contre<','>Versus<')],[body.replace(bar,desertMirror(0))],
    [body.replace(bar,struck(desertMirror(1)+'<br>'))],[body.replace(bar,struck(desertMirror(0)+'<br><br>'))],
    [body.replace(bar,struck(desertMirror(0)+'<br hidden>'))],[body.replace(bar,'<blockquote>'+bar+'</blockquote>')],
    [desertTurn(0).replace(struck(desertMirror(0)),bar),6952,163569]
  ])replayArchive(topic,id,html,post=>{
    assert.equal(post.querySelector('[data-fdc-effect]'),null);
    assert.equal(post.querySelectorAll('strong.stat-bonus').length,2);
  });
});

test('Les deux notes de terrain ne retirent ni la furtivité ni le rôle de Diagoras',()=>{
  const quest='<div class="titre">[Quête]Une contrée glaciale</div><br>';
  const ally=health('hybride','Diagoras',90,' {Compagnon}')+'<br>'+stats(55,33);
  const foe=health('bestiaire-nom','Lynx',28)+' [Invisible T1] (-400/t)<br>'+stats(7,55)+
    ' (900 T1 - puis 750 à la fin du T1) (-400/t)<br>'+cap+'<ul>'+power('Approche furtive')+'</ul>';
  const html=quest+ally+'<br><div class="bestiaire-séparation">VERSUS</div><br>'+foe;
  replayArchive(4545,123878,html,(post,[a,b])=>{
    assert.equal(a.querySelector('.fdc-role').textContent,'{Compagnon}');
    assert.match(post.textContent,/\[Quête\]/);
    assert.equal(count(b),1);
    assert.match(b.textContent,/Invisible T1/);
    assert.match(b.textContent,/900 T1 - puis 750 à la fin du T1/);
    assert.equal((b.textContent.match(/-400\/t/g)||[]).length,2);
    assert.equal(b.dataset.ko,undefined);
  },{expected:2});
  replayArchive(4546,123878,html,undefined,{expected:0});
});

test('Urua et Zu’kun Gal gardent les précisions contiguës, sans remplacer la valeur publiée',()=>{
  for(const [topic,id,name,first,second] of [[3412,98193,'Urua',' (Avec les 10%) (+105/tour)',' (Avec les 10%) (-108/tour)'],
    [6373,158664,"Zu'kun Gal",' (+250/t) (base : 1945)',' (base : 372)']]){
    const html=title+health('humain',name,1234)+first+'<br>'+stats(390,581,second)+'<br>'+cap+power('A')+'<br>'+versus+'<br>'+actor('B');
    replayArchive(topic,id,html,(post,[card])=>{
      assert.equal(count(card),1);
      assert.ok(card.textContent.includes(first.trim())&&card.textContent.includes(second.trim()));
      assert.match(card.textContent,/1234/);
    },{expected:2});
  }
});

test('La puce de renfort se termine avant le butin et le véritable Gjenganger',()=>{
  for(const ko of [false,true]){
    const first=health('bestiaire-nom','Askafroa 1',ko?0:100)+'<br>'+stats(400,400)+'<br>'+cap;
    const second=health('bestiaire-nom','Gjenganger 1',0)+'<br>'+stats(200,200);
    const call='<em>Renfort</em> : un Gjenganger (400/200/200) rejoint le combat<br><u>Butin ?</u> X1 émeraude';
    const html=title+actor('Nymeris')+'<br>'+item('<em>Corruption</em> : poison<br>'+versus+'<br>'+(ko?struck(first):first))+
      item((ko?'<strike>'+call+'</strike>':call)+'<br><br>'+struck('<br>'+second));
    replayArchive(6464,ko?151847:151835,html,(post,cards)=>{
      assert.deepEqual(cards.map(count),[1,1,0]);
      assert.match(cards[1].textContent,/400\/200\/200/);
      assert.doesNotMatch(cards[1].textContent,/Butin/);
      assert.match(post.textContent,/émeraude/);
      assert.equal(post.querySelectorAll('[data-ko]').length,ko?2:1);
    },{expected:3});
  }
});

test('Deux archers retirés conservent 350 PV et deux effets chacun, avec le nom échappé',()=>{
  const archers=[3,4].map(number=>{
    const start=number===3?health('bestiaire','Gobelin archer 3',350):
      'strong class="bestiaire"&gt;Gobelin archer 4 : <strong class="vitalité">350</strong>';
    return '<br><br>'+(number===4?'&lt;':'')+struck(start+'<br>'+stats(500,250)+'<br>'+cap.replace('<br>',' '))+
      '<br>'+power('Hordes grouillantes')+'<br>'+power('Flèches enflammées');
  }).join('');
  const html=title+archers+'<br><div class="bestiaire-séparation"></div><br>'+actor('Est');
  replayArchive(6619,154920,html,(post,cards)=>{
    assert.deepEqual(cards.map(count),[2,2,0]);
    assert.equal(post.querySelectorAll('[data-retired]').length,2);
    assert.equal(post.querySelectorAll('[data-ko]').length,0);
    for(const card of cards.slice(0,2))assert.equal(card.querySelector('.vitalité').textContent,'350');
  },{expected:3});
  replayArchive(6619,154920,html.replace('Gobelin archer 4','Autre'),post=>{
    assert.equal(post.querySelector('[data-personnage="autre"]'),null);
    assert.match(post.textContent,/strong class="bestiaire">Autre/);
  });
});

// Cas distinct des tours de Gealbhan. Une autre Abyssale figure aussi
// sous les italiques englobants, avant le véritable camp de Ma’ui.
const deck='<dl class="codebox spoiler"><dt>Effet</dt><dd><div class="spoiler_content" hidden>Invoque un Chagrin.</div></dd></dl>';
const prize='<span class="bestiaire-champ">Butin</span> : 1 fiole d’eau élémentaire et un indice';
const lion=actor('Lion géant','bestiaire')+'<br>'+cap+'/';
const sorrow=actor('Chagrin sournois 1','invocation')+'<br>'+cap+'/';
const party=title+'<em>Vitesse de l’équipe : <strong class="vitesse">73</strong></em><br>'+actor('Vent')+
  '<br><em><em><br>'+actor('Lune','abyssal')+'<br><div align="center"><div class="titre2">Contre</div></div><br>'+
  actor("Ma'ui - L'Arlequine maudite",'abyssal')+'<br>'+cap+'<ul>'+power('Abyssal')+
  item('<em>Télépathie</em> : Invoque un lion géant (500 / 400 / 200).',' utilisée')+
  item('<em>Deck</em> : effets<br>'+deck+deck+deck)+
  item('<em><em>Piège<em> : gel<br><br>'+prize+'<br><br>'+lion+'<br><br>'+sorrow+'</em></em></em>')+'</ul></em></em>';

test('Piège de Ma’ui, le butin précède le Lion et le Chagrin, les trois decks restent avec leur propriétaire',()=>{
  let original;
  replayArchive(6822,160627,(doc,id)=>{
    const post=message(doc,party,id);
    original=[...post.querySelectorAll('dl')].map(n=>[n,n.outerHTML]);
    return post;
  },(post,cards)=>{
    const boss=cards[2];
    assert.deepEqual(cards.map(c=>c.dataset.personnage),['vent','lune',"ma'ui - l'arlequine maudite",'lion géant','chagrin sournois 1']);
    assert.equal(count(boss),4);
    assert.equal(boss.querySelector('li.utilisée').dataset.fdcState,'used');
    assert.equal(boss.querySelector('li:last-child').textContent,'Piège : gel');
    for(const [n,markup] of original){assert.ok(boss.contains(n));assert.equal(n.outerHTML,markup)}
    assert.ok(!post.querySelector('[data-ko],[data-partial],.fdc-warning-title,li [data-fdc]'));
    assert.equal(post.querySelector('[data-fdc-team] .vitesse').textContent,'73');
    const loot=post.querySelector('[data-fdc-loot]');
    assert.match(loot.textContent,/fiole d’eau élémentaire et un indice/);
    assert.equal(loot.closest('[data-fdc],li,ul'),null);
    assert.ok(boss.compareDocumentPosition(loot)&4);
    assert.ok(loot.compareDocumentPosition(cards[3])&4);
  },{expected:5});
});

for(const [kind,source,topic=6822,id=160627] of [
  ['autre sujet',party,6823],['autre tour',party,6822,160628],['duel de Gealbhan',party,6870,160629],
  ['butin cité',party.replace(prize,'<blockquote>'+prize+'</blockquote>')],
  ['butin dans un spoiler',party.replace(prize,'<span class="spoiler">'+prize+'</span>')],
  ['invocation en note seule',party.replace(lion,'')],
  ['invocation incomplète',party.replace(sorrow,health('invocation','Chagrin sournois 1',100))],
  ['citation brute',party.replace(lion,'[quote]'+lion+'[/quote]')],
  ['carte personnalisée',party.replace(sorrow,'<div class="FdCBase">'+sorrow+'</div>')],
  ['branche masquée',party.replace(lion,lion.replace('class="bestiaire"','hidden class="bestiaire"'))],
  ['mention dans la suite',party.replace(sorrow,sorrow+'<br>À confirmer.')],
  ['note après les italiques',party.replace(sorrow+'</em>',sorrow+'</em>À confirmer.')]
])test('Piège de Ma’ui, aucune extraction avec '+kind,()=>{
  replayArchive(topic,id,source,(post,cards)=>{
    assert.ok(!cards.some(c=>['lion géant','chagrin sournois 1'].includes(c.dataset.personnage)));
    assert.ok([...post.querySelectorAll('li .bestiaire-champ')].some(n=>n.textContent==='Butin'));
    assert.equal(post.querySelectorAll('dl').length,3);
  });
});
