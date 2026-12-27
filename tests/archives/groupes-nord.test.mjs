import { test } from 'node:test';
import assert from 'node:assert/strict';
import { replayArchive } from '../archive.mjs';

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
