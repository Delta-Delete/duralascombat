import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';

const label=text=>'<span class="bestiaire-champ">'+text+'</span> : ';
const effects=['imblocable','utilisée','active','active'].map((state,i)=>
  '<li class="capacité_spéciale '+state+'"><em>'+['Animiste','Soin','Chance','Garde'][i]+'</em> : Un effet.</li>').join('<br><br>');
function fighter(role,name,hp,broken=false){
  return '<strong class="'+role+'">'+name+'</strong> : <strong class="vitalité">'+hp+'</strong><br>'+
    label('Vitesse')+'<strong class="vitesse">30</strong><br>'+
    label('Dégâts')+'<strong class="dégâts">1132'+(broken?'/strong&gt;':'</strong>')+'<br>'+
    label('Capacités spéciales')+'<ul>'+(role==='elfe'?effects:'')+'</ul><br><br>';
}
function turn(broken){
  return 'Combat : <br>'+fighter('elfe','Sylve',220,broken)+
    fighter('invocation','<span><strike>Esprit A</strike></span>',0)+fighter('invocation','Esprit B',98)+
    'VS<br><br>Farfadet x 8<br>Famille : Fées<br>Description : Créature imaginaire.<br>'+
    'Statistiques de base : Vitalité : 85 ; Vitesse : 80 ; Dégâts : 25<br>'+
    'Capacités spéciales : /<br>Butin : /'+(broken?'</strong>':'');
}

test('Autogestion • les trois cartes et quatre effets appartiennent aux alliés, le bestiaire reste lisible',()=>{
  for(const broken of [false,true])for(const crossed of [false,true]){
    const html=turn(broken).replace('Farfadet x 8',crossed?'<span><strike>Farfadet x 8</strike></span>':'Farfadet x 8');
    replayArchive(995,731,html,(post,cards)=>{
      assert.deepEqual(cards.map(c=>c.querySelector('.vitalité').textContent),['220','0','98']);
      assert.equal(cards[0].querySelector('.dégâts').textContent,'1132');
      assert.deepEqual(cards.map(c=>c.querySelectorAll('li').length),[4,0,0]);
      assert.equal(post.querySelectorAll('[data-ko]').length,1);
      assert.equal(post.querySelector('[data-fdc-team]'),null);
      assert.match(post.querySelector('[data-fdc-legend]').textContent,/partiellement converti/i);
      assert.match(post.textContent,/Farfadet x 8.+Statistiques de base.+Butin/);
      assert.ok(cards.every(c=>!c.textContent.includes('Farfadet')));
    },{expected:3});
  }
});

test('Autogestion • restaurer aussi le nœud de dégâts mal fermé si une preuve manque',()=>{
  const text=turn(true);
  for(const html of [text.replace('VS','ou'),text.replace(' x 8',' x 0'),text.replace('Famille','Origine'),
    text.replace('Animiste','Ruse'),text.replace('Vitalité : 85','Vitalité : ?'),
    text.replace('1132/strong','1132?/strong'),text.replace('Esprit B','<span hidden>Esprit B</span>'),
    text.replace('Farfadet','<a>Farfadet</a>'),'<blockquote>'+text+'</blockquote>'])
    replayArchive(995,731,html,null,{expected:0});
});
