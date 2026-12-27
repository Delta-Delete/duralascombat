import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';
import {message} from '../helpers.mjs';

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

const subject="[Quête spéciale][Auto-géré] Apprivoisement d'un Élan blanc";
function tame(rate,ending=''){
  return fighter('elfe','Sylve',220)+fighter('invocation','Esprit A',0)+fighter('invocation','Esprit B',98)+
    'VS<br><br>Élan blanc {Espèce protégée}'+ending+'<br><br><img src="https://forum.invalid/elan.png" alt="Élan"><br><br>'+
    'Taux d’apprivoisement : '+rate+' <br>Vitesse : 700 <br>Dégâts : 240<br><br>'+
    'Capture/Apprivoisement : le taux gagne 15% sur un coup réussi.<br>Feinte : le premier coup compte double.<br>'+
    'Butin : monture, 200 de vitalité,&nbsp;40 de vitesse.';
}
function managedTurn(html,title=subject){
  return (doc,id)=>{
    doc.title=title;
    return message(doc,html,id);
  };
}
test('Autogestion • la jauge courante est indépendante des PV, des K.O. et du butin',()=>{
  for(const [i,rate] of ['50%','65%','0%','100%'].entries()){
    const ending=i===1?' amadoué':'',html=tame(rate,ending);
    let image;
    replayArchive(995+i,742+i,(doc,id)=>{
      const post=managedTurn(html)(doc,id);
      if(i===2){
        doc.title='Nouvelle notification';
        doc.body.insertAdjacentHTML('afterbegin','<h1 class="cattitle">'+subject+'</h1>');
      }
      image=post.querySelector('img');
      return post;
    },(post,cards)=>{
      assert.deepEqual(cards.map(c=>c.dataset.personnage),['sylve','esprit a','esprit b','élan blanc']);
      assert.deepEqual(cards.map(c=>c.querySelectorAll('li').length),[4,0,0,2]);
      assert.equal(post.querySelectorAll('[data-ko]').length,1);
      const pet=cards[3];
      assert.equal(pet.querySelector('[data-fdc-gauge="apprivoisement"]').textContent,'Taux d’apprivoisement : '+rate);
      assert.equal(pet.querySelector('.vitesse').textContent,'700');
      assert.equal(pet.querySelector('.dégâts').textContent,'240');
      assert.equal(pet.querySelector('.vitalité'),null);
      assert.equal(pet.dataset.ko,undefined);
      assert.equal(pet.querySelector('.fdc-role').textContent,'{Espèce protégée}'+ending);
      assert.equal(pet.querySelector('img'),image);
      assert.deepEqual([...pet.querySelectorAll('li')].map(li=>li.textContent),[
        'Capture/Apprivoisement : le taux gagne 15% sur un coup réussi.','Feinte : le premier coup compte double.']);
      assert.equal(pet.querySelectorAll('li[data-fdc-legacy-state="unknown"]').length,2);
      assert.doesNotMatch(pet.textContent,/Butin/);
      assert.match(post.textContent,/VS.*Butin : monture, 200 de vitalité,\s40 de vitesse\./);
      assert.doesNotMatch(post.querySelector('[data-fdc-legend]').textContent,/partiellement converti/i);
      assert.equal(post.querySelector('.titre,[data-fdc-team]'),null);
    },{expected:4});
  }
});

test('Autogestion • refuser le taux ambigu, la créature non attestée et le contenu masqué',()=>{
  const text=tame('65%');
  for(const title of ['',subject.replace('Élan blanc','Autre animal'),subject.replace('[Auto-géré]','')])
    replayArchive(995,742,managedTurn(text,title),null,{expected:0});
  replayArchive(995,742,(doc,id)=>{
    const post=managedTurn(text,'Récit')(doc,id);
    doc.body.insertAdjacentHTML('afterbegin','<div class="postbody"><h1 class="cattitle">'+subject+'</h1></div>');
    return post;
  },null,{expected:0});
  for(const html of [tame('101%'),tame('50'),tame('0% si échec'),text.replace('VS','ou'),
    text.replace('Taux d’apprivoisement','Vitalité'),text.replace('Vitesse : 700','Statistiques de base : Vitesse : 700'),
    text.replace('Dégâts : 240','Dégâts : 240 ou 350'),text.replace('Capture/Apprivoisement','Soin'),
    text.replace('Feinte','Vitalité'),text.replace('Butin','Origine'),text.replace('Espèce protégée','Familier'),
    text.replace('Animiste','Soin'),text.replace('<img','<img hidden'),text.replace('65%','<span hidden>65%</span>'),
    '<blockquote>'+text+'</blockquote>'])
    replayArchive(995,742,managedTurn(html),null,{expected:0});
});

test('Autogestion • un apprivoisement antérieur à 2024 reste dans son format initial',()=>{
  replayArchive(995,746,(doc,id)=>{
    doc.title=subject;
    doc.body.innerHTML='<table><tbody><tr class="post" id="p'+id+'"><td><table><tbody><tr><td>'+
      '<span class="postdetails"><img>Sujet <img>Dim 31 Déc 2023 - 23:59</span></td></tr>'+
      '<tr><td><div class="postbody"><div>'+tame('50%')+'</div></div></td></tr></tbody></table></td></tr></tbody></table>';
    return doc.querySelector('.postbody');
  },null,{expected:0});
});

test('Autogestion • les deux titres du forum doivent concorder, le panneau des sujets similaires ne compte pas',()=>{
  for(const other of [subject,'Autre animal']){
    replayArchive(995,743,(doc,id)=>{
      const post=managedTurn(tame('65%'),'Titre de fenêtre')(doc,id);
      const banner=t=>'<div class="t-title"><h1 class="cattitle">'+t+'</h1></div>';
      doc.body.insertAdjacentHTML('afterbegin',banner('&nbsp;'+subject));
      doc.body.insertAdjacentHTML('beforeend',banner(other)+
        '<div class="catBottom"><h1 class="cattitle">Sujets similaires</h1></div>');
      return post;
    },null,{expected:other===subject?4:0});
  }
});
