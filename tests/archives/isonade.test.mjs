import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';

const title=text=>'<div class="titre">'+text+'</div><br><br>';
const header=text=>'<span class="bestiaire-champ">'+text+'</span>';
const spoiler=text=>'<dl class="codebox spoiler"><dt class="spoiler_title">'+text+':</dt>'+
  '<dd><div class="spoiler_content" hidden>Tour 1 : Protection.<br>Tour 2 : Soin.</div></dd></dl>';
const block=(name,race,hp,aura=false,printed=true,note='')=>{
  const label=printed?header:text=>text;
  return '<strong class="'+race+'">'+name+'</strong> : <strong class="vitalité">'+hp+'</strong>'+note+'<br>'+
    (aura?label('Aura')+' : <strong class="aura">200</strong><br>':'')+
    label('Vitesse')+' : <strong class="vitesse">30</strong><br>'+
    label('Dégâts')+' : <strong class="dégâts">10</strong><br>'+
    (printed?header('Capacités spéciales')+' :<br>':'Bonus : ');
};
const row=(text,description='Effet.',state='')=>'<li class="capacité_spéciale'+state+'"><em>'+text+'</em> : '+description+'<br></li>';
const versus='<div class="combat-séparation">Contre</div><br><br>';
const player=block('Yọr','géant',1641,true);
const last=block('Isonade','bestiaire-nom',2000);
const first=title('Intruses CONTRE Isonade')+'Vitesse des aventuriers : <strong class="vitesse">758</strong><br><br>'+
  block('Lashgob','peau-verte',3050)+row('A')+row('B')+row('C','Action.',' active')+row('D','Action.',' imblocable');
const middle=row('Contrecoup','Action.<br><br>'+player)+row('E')+row('F')+row('G')+row('H');
const end=row('Augure des aurores',spoiler("L'effet dépend du tour")+'<br><br>'+versus+last)+
  row('Vagues')+row('Tempête','Action.<br>'+header('Butin')+' : 1 ticket');
const nested=first+middle+end;
const count=card=>card.querySelectorAll('li').length;

test('Isonade • extraire les deux têtes des puces et conserver les effets, l’aura et le butin',()=>{
  replayArchive(4834,126795,nested,(post,cards)=>{
    assert.deepEqual(cards.map(count),[5,5,2]);
    assert.deepEqual(cards.map(c=>c.dataset.personnage),['lashgob','yọr','isonade']);
    assert.equal(cards[1].querySelector('.aura').textContent,'200');
    assert.equal(cards[1].querySelectorAll('li dl.spoiler').length,1);
    assert.equal(cards[0].querySelectorAll('[data-fdc-state="shield"]').length,1);
    assert.equal(post.querySelectorAll('[data-fdc-loot]').length,1);
    assert.match(post.textContent,/758/);
    assert.doesNotMatch(post.textContent,/Tour partiellement converti/);
  },{expected:3});
});
test('Isonade • ne pas déplacer une tête seule quand la seconde limite manque ou est protégée',()=>{
  for(const [id,html] of [[126796,nested],[126795,nested.replace(versus,'')],[126795,nested.replace(player,'<blockquote>'+player+'</blockquote>')],
    [126795,nested.replace(versus,'<ul><li>Suite</li></ul>'+versus)],[126795,nested.replace('Contrecoup','Autre')]])
    replayArchive(4834,id,html,null,{expected:0});
});

const effect=text=>'<i>'+text+'</i> : Action.';
const crossed=html=>'<span><strike>'+html+'</strike></span>';
const legacy=(turn=1)=>title('Combat Garzvorgh, Dranosh - Isonade - T'+turn)+
  'Vitesse du groupe : <strong class="vitesse">1826</strong><br><br>'+
  block('Dranosh','peau-verte',220,false,false)+effect('Aura du berserker')+'<br>'+effect('Kama')+'<br><br>'+
  block('Garzvorgh dit "Kalevala"','peau-verte',3212,turn===1,false)+[effect('Voleur'),effect("Boussole d'exploration"),
    effect('Pickpocket'),crossed(effect('Trident abyssal')),crossed('<i>Menpō</i> (Effet temporaire)'),
    '<i>Björgh </i>: '+spoiler('Spoiler')].join('<br>')+
  '<br><div class="bestiaire-séparation"></div><br><br><u>Ennemi</u> !<br><br>'+
  block('Isonade','créature',291,false,false,turn===3?' [Touchable seulement par les C.C]':'')+
  crossed(effect('Caché sous les vagues'))+'<br>'+effect('Avis de tempête');

test('Isonade • quatre tours à libellés texte, conserver les restrictions, les titres et les rayures sans inventer d’état',()=>{
  for(const [i,id] of [117612,117804,117945,118019].entries())
    replayArchive(4338,id,legacy(i+1),(post,cards)=>{
      assert.deepEqual(cards.map(count),[2,6,2]);
      assert.equal(cards[1].querySelectorAll('.aura').length,i===0?1:0);
      assert.equal(cards[1].querySelectorAll('li dl.spoiler').length,1);
      assert.equal(post.querySelectorAll('li strike').length,3);
      assert.equal(post.querySelectorAll('li[data-fdc-legacy-state="unknown"]').length,10);
      assert.equal(cards[2].querySelector('.vitalité').textContent,i===2?'291 [Touchable seulement par les C.C]':'291');
      assert.match(post.textContent,/État non renseigné/);
      assert.doesNotMatch(post.textContent,/Tour partiellement converti/);
    },{expected:3});
});
test('Isonade • une ligne ambiguë laisse la fiche native et signale le tour incomplet',()=>{
  for(const html of [legacy().replace('Pickpocket','Récit'),legacy().replace('Voleur','<span hidden>Voleur</span>'),
    legacy().replace('Björgh </i>: ','Björgh </i>: autre '),legacy().replace('Aura : <strong','Événement : <strong')])
    replayArchive(4338,117612,html,(post,cards)=>{
      assert.deepEqual(cards.map(c=>c.dataset.personnage),['dranosh','isonade']);
      assert.equal(post.querySelector('dl.spoiler').closest('[data-fdc]'),null);
      assert.match(post.textContent,/Tour partiellement converti/);
    },{expected:2});
  replayArchive(4338,117613,legacy(),null,{expected:0});
  replayArchive(4338,117612,'<blockquote>'+legacy()+'</blockquote>',null,{expected:0});
});
