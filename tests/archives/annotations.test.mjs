import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';

const label=n=>'<span class="bestiaire-champ">'+n+'</span> : ';
const value=(k,n)=>'<strong class="'+k+'">'+n+'</strong>';
const actor=(name,note='')=>value('humain',name)+' : '+value('vitalité',4690)+'<br>'+note+
  label('Vitesse')+value('vitesse',-69)+'<br>'+label('Dégâts')+value('dégâts',80)+'<br>';
const duel=(left,right=actor('Aeden'))=>'<div class="titre">Combat</div><br>'+left+
  '<br><div class="combat-séparation">Contre</div><br>'+right;
const cap=label('Capacités spéciales')+'<br>';
const li=(name,text)=>'<li class="capacité_spéciale"><em>'+name+'</em> : '+text+'</li>';
const blocked='<li class="capacité_spéciale bloquée">'+value('invocation','Sponk, le bébé teeban')+
  ' : '+value('vitalité',750)+'<br>'+label('Vitesse')+value('vitesse',500)+' <br>'+
  label('Dégâts')+value('dégâts',300)+'</li>';
const invocation=actor('Lanceur')+cap+li('Télépathie','Invoque Sponk.')+'<br><br>'+blocked;
test('Invocation • le triplet occupe la puce entière, le blocage reste sur le lanceur',()=>{
  for(const id of [152504,154472,155295]){
    replayArchive(6502,id,duel(invocation),(p,cards)=>{
      assert.equal(cards[0].querySelector('li.bloquée[data-fdc-state="blocked"]').textContent,'Invocation de Sponk');
      assert.equal(cards[1].querySelector('.vitalité').textContent,'750');
      assert.equal(cards[1].querySelector('.vitesse').textContent,'500');
      assert.equal(cards[1].querySelector('.dégâts').textContent,'300');
      assert.equal(p.querySelector('li [data-fdc]'),null);
    },{expected:3});
  }
  for(const [id,content] of [[152505,invocation],[152504,invocation.replace('500','parfois')],
    [152504,invocation.replace('300</strong>','300</strong> exemple')]]){
    replayArchive(6502,id,duel(content),p=>assert.equal(p.querySelectorAll('li.bloquée .vitalité').length,1));
  }
});
const note=(title,hp)=>label(title)+hp+'<br>';
const artefact=cap+li('Mirage (Artefact)','Crée une image.');
test('Mirage • valeur écrite entre vitalité et vitesse, libellé barré à zéro',()=>{
  for(const [id,title,hp] of [[128912,'Mirage',1000],[128947,'<span><strike>Mirage</strike></span>',0]]){
    const text=duel(actor('Elijah',note(title,hp))+artefact);
    replayArchive(5164,id,text,(p,[a])=>{
      assert.equal(a.querySelector('.vitalité').textContent,'4690');
      assert.equal(a.querySelector('.vitesse').textContent,'-69');
      assert.ok(a.textContent.includes('Mirage : '+hp));
      assert.equal(a.querySelectorAll('strike').length,hp?0:1);
      assert.equal(p.querySelectorAll('[data-ko]').length,0);
    },{expected:2});
    for(const bad of [text.replace('Mirage (Artefact)','Épée'),text.replace(' : '+hp+'<br>',' : '+hp+' dégâts<br>')]){
      replayArchive(5164,id,bad,p=>assert.equal(p.querySelector('[data-fdc] [class="bestiaire-champ"] strike'),null),{expected:0});
    }
  }
});
const image=value('bestiaire-nom','Image rémanente')+' : '+value('vitalité',845)+'<br>';
const ara=actor('Dame Ara')+cap+li('Mirage','Crée une image.')+'<br><br>';
test('Image rémanente • un effet étoilé seul ne prouve aucun état et ne crée aucune vitesse',()=>{
  const text=duel(ara+image+"* <em>Mirage</em> : Prends les dégâts à la place d'Ara. <br>");
  replayArchive(4255,113454,text,(_,cards)=>{
    assert.equal(cards[1].querySelector('.vitalité').textContent,'845');
    assert.equal(cards[1].querySelector('.vitesse,.dégâts'),null);
    assert.ok(cards[1].querySelector('li[data-fdc-legacy-state="unknown"]'));
  },{expected:3});
  replayArchive(4255,113454,'<blockquote>'+text+'</blockquote>',null,{expected:0});
});
const heart='<img class="emojione" alt="♥" title=":hearts:" width="20" height="20">';
const draw=(name,end)=>'* <em>'+name+'</em> : Si la lame piochée est '+heart+', '+end+'<br>';
test('Tarot • les deux cœurs en milieu de phrase restent lisibles et les images sont rétablies',()=>{
  const html=duel(actor('Azriel')+cap+draw('Tarolex doré','les alliés perdent des dégâts.')+
    draw('Tarot Toro','invoque une lame.'));
  replayArchive(3336,94448,html,(p,cards)=>{
    assert.equal(cards[0].querySelectorAll('li').length,2);
    assert.equal(cards[0].textContent.split('♥').length,3);
  },{expected:2});
  replayArchive(3336,94448,html.replace('alt="♥"','alt="logo"'),p=>assert.equal(p.querySelectorAll('img.emojione').length,2));
});
