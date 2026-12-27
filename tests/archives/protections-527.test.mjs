import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';

const label=k=>'<span class="bestiaire-champ">'+k+'</span> : ';
const value=(k,n)=>'<strong class="'+k+'">'+n+'</strong>';
const pair=(s,d)=>label('Vitesse')+value('vitesse',s)+'<br>'+label('Dégâts')+value('dégâts',d);
const head=(k,name,hp)=>value(k,name)+' : '+value('vitalité',hp);
const player=(name,k='humain',note='')=>head(k,name,400)+note+'<br>'+pair(150,90)+'<br>';
const title=name=>'<div class="titre">'+name+'</div><br><br>';
const divider='<br><div class="combat-séparation">Contre</div><br><br>';
const cap=label('Capacités spéciales')+'<br>';
const power=n=>'<li class="capacité_spéciale"><em>'+n+'</em> : Action.</li>';
const lost='<span><strike>'+head('bestiaire-nom','Mirage',0)+'</strike></span>';
const noMirage=(_,cards)=>assert.ok(!cards.some(c=>c.dataset.personnage==='mirage'));
const getMirage=cards=>cards.find(c=>c.dataset.personnage==='mirage');

test('Elijah • les deux blocs barrés ou les pertes rouges restent liés à un seul Mirage K.O.',()=>{
  const zeros=pair(0,0);
  const split='<span><strike><span class="bestiaire-nom">Mirage</span> : '+value('vitalité',0)+
    '</strike></span> -1000<br><span><strike>'+zeros+'</strike></span>';
  const red='<span class="bestiaire-name">Mirage</span> : '+value('vitalité',0)+
    ' <font color="red">-547 -240</font><br>'+zeros;
  for(const [t,id,rival,heading,tail] of [
    [5220,130073,'Eyara','[Auto-DUEL] Eyara CONTRE Elijah T3',red],
    [5797,140324,'Alyena','[Auto-Duel] Alyena versus Elijah [TOUR 2]',split],
    [5797,141526,'Alyena','[Auto-Duel] Alyena versus Elijah [TOUR 3]',split]
  ]){
    const base=title(heading)+player(rival)+divider+player('Elijah')+cap+power('Mirage')+'<br><br>';
    replayArchive(t,id,base+tail,(_,cards)=>{
      const copy=getMirage(cards);
      assert.equal(copy.dataset.ko,'1');
      assert.equal(copy.querySelector('img'),null);
      assert.equal(copy.querySelector('.vitalité .fdc-note').textContent.trim(),tail===red?'-547 -240':'-1000');
      if(tail===red)assert.ok(copy.querySelector('font[color="red"]'));
      assert.equal(copy.querySelector('.vitesse').textContent,'0');
      assert.equal(copy.querySelector('.dégâts').textContent,'0');
    },{expected:3});
    for(const danger of [tail.replace(/-(547|1000)/,'si -$1'),tail.replace('vitesse">0','vitesse">8'),
      '<blockquote>'+tail+'</blockquote>',tail.replace('class="bestiaire-n','hidden class="bestiaire-n')])
      replayArchive(t,id,base+danger,noMirage);
    replayArchive(t,id+1,base+tail,noMirage);
  }
});

test('Hilda • deux noms barrés à zéro, vitesse et dégâts publiés conservés',()=>{
  const summon=name=>'<strike>'+head('invocation',name,0)+'</strike><br>'+pair(158,121)+
    '<br>'+label('Capacités spéciales')+'/<br><br>';
  const one=summon('Teiwaz, Ours gardien'),two=summon('Is, Marmotte gardienne');
  const duel=s=>title('[Auto-DUEL] Hilda CONTRE Melhyndil')+player('Hilda')+s+divider+player('Melhyndil');
  for(const [id,s] of [[134097,one],[134129,one+two]]){
    replayArchive(5486,id,duel(s),(_,cards)=>{
      for(const actor of cards.slice(1,-1)){
        assert.equal(actor.dataset.ko,'1');
        assert.equal(actor.querySelector('.vitesse').textContent,'158');
        assert.equal(actor.querySelector('.dégâts').textContent,'121');
      }
    },{expected:id===134097?3:4});
    replayArchive(5486,id,duel(s.replace('vitalité">0','vitalité">2')),(_,cards)=>
      assert.ok(!cards.some(c=>c.dataset.personnage.startsWith('teiwaz'))));
  }
});

test('Ehawee et Constantïn • la perte barrée et la marque de protection restent dans les notes',()=>{
  const strike=' <span><strike>(-317/tour)</strike></span>';
  const solo=title('La gentille garde Zéphyr CONTRE la garde Zéphyr qui a peur du feu')+
    'Vitesse des Gars : '+value('vitesse',623)+'<br><br>'+player('Urua')+player('Diagoras')+divider+
    'Vitesse de la fille : '+value('vitesse',1219)+'<br><br>'+player('Ehawee','elfe',strike);
  replayArchive(4309,114738,solo,(p,cards)=>{
    assert.equal(cards[2].querySelector('.vitalité .fdc-note strike').textContent,'(-317/tour)');
    assert.ok(!cards[2].dataset.ko);
    assert.ok([...p.querySelectorAll('[data-fdc-team]')].some(n=>n.textContent.includes('1219')));
  },{expected:3});
  const note=' ⌫ (protégé par Varnas)';
  const fish=title('Les pêcheurs fous CONTRE Mégalodon T.1')+
    player('Constantïn','vampire',note)+player('Varnas')+divider+player('Mégalodon');
  replayArchive(6483,152203,fish,(_,cards)=>{
    assert.equal(cards[0].querySelector('.vitalité .fdc-note').textContent.trim(),note.trim());
    assert.ok(!cards[0].dataset.ko);
  },{expected:3});
  replayArchive(6483,152203,fish.replace('protégé','soigné'),p=>
    assert.equal(p.querySelector('.vitalité .fdc-note'),null));
});

test('Duel • fermer chaque description de DIV sans absorber ses voisins',()=>{
  const div=name=>'<div class="capacité_spéciale"><em>'+name+' :</em> Effet.<br>';
  const match=title('[Duel] Kaïna contre Aeden [T1]')+player('Kaïna')+cap+div('Nunchaku')+
    power('Prison')+divider+player('Aeden')+cap+div('Nunchaku')+div('Mage')+div('Régénération')+'</div>'.repeat(4);
  replayArchive(4493,118227,match,(p,cards)=>{
    assert.deepEqual(cards.map(c=>c.querySelectorAll('li').length),[2,3]);
    assert.equal(p.querySelector('li [data-fdc]'),null);
    assert.ok(!cards[0].textContent.includes('Aeden'));
  },{expected:2});
  for(const invalid of [match.replace('Mage','Exemple'),match.replace('>Mage',' hidden>Mage')])
    replayArchive(4493,118227,invalid,p=>assert.equal(p.querySelectorAll('div.capacité_spéciale').length,4));
});

test('Sauvetage • deux Rongeurs distincts, B barré à 400 reste retiré, sans K.O.',()=>{
  const enemy=name=>'<strong>Rongeur d\'os '+name+'</strong> : '+value('vitalité',400)+'<br>'+pair(600,200)+
    '<br>'+label('Capacités spéciales')+'<i>Rapidité</i> : Peut attaquer 2x Ara.';
  const rescue=title('[Quête spéciale 03] Combat de libération de Kaïna - T2')+
    player('Charlotte Roseline III')+player('Dame Ara','hybride')+label('Capacités spéciales')+
    '<i>Protection</i> : Bonus.<br><br><strong>Mirage</strong> : '+value('vitalité',1000)+
    '<br><br><div class="bestiaire-séparation"></div><br><br><u>Ennemis</u> :<br><br>'+
    enemy('A')+'<br><br><span><strike>'+enemy('B')+'</strike></span>';
  replayArchive(4447,117930,rescue,(_,cards)=>{
    assert.equal(getMirage(cards).querySelector('.vitalité').textContent,'1000');
    assert.equal(cards[4].dataset.retired,'1');
    assert.ok(!cards[4].dataset.ko);
  },{expected:5});
  replayArchive(4447,117930,rescue.replace('Mirage','Totem'),noMirage);
});

test('Abysses • le Mirage K.O. à PV seuls ne prend pas les stats de son voisin',()=>{
  const scene=title('Combat')+player('Dame Ara','hybride')+cap+power('Protection')+'<br>'+lost+
    '<br>'+player('Urua')+divider+player('Mégalodon');
  for(const id of [130213,133108,135987,137116,139825]){
    replayArchive(5092,id,scene,(_,cards)=>{
      assert.equal(cards[1].dataset.ko,'1');
      assert.equal(cards[1].querySelector('.vitesse'),null);
      assert.equal(cards[2].querySelector('.vitesse').textContent,'150');
    },{expected:4});
    replayArchive(5092,id,scene.replace('vitalité">0','vitalité">7'),noMirage);
  }
  replayArchive(5093,130213,scene,noMirage);
});

test('Mirage avant le séparateur • conserver le Totem ou la citation dans son effet',()=>{
  const terrain='<li class="capacité_spéciale"><em>Totem</em> : '+head('bestiaire-nom','Totem',100)+'</li>';
  const owner=title('[Combat] Dame Ara CONTRE Rowtag [T2]')+terrain+'<br>'+player('Dame de fer','hybride')+cap+
    power('Mirage')+'<li class="capacité_spéciale"><em>Régénération</em> : Entravée.<br><br>';
  const text=owner+lost+divider+player('Rowtag, la revanche')+cap+'</li>'+power('Soin');
  replayArchive(4622,121148,text,(p,cards)=>{
    assert.equal(getMirage(cards).dataset.ko,'1');
    assert.equal(p.querySelector('li .vitalité').textContent,'100');
    assert.equal(p.querySelector('li [data-fdc]'),null);
  },{expected:3});
});

test('Explorateurs • ne pas attribuer les PV écrits dans le simulacre à Corbeau',()=>{
  const html='<div align="center">Trio d\'explorateurs - Créatures aquatiques</div><br>'+
    '<u>Équipe d\'explorateurs:</u><br>'+player('Corbeau')+cap+power('Mirage')+'<br>'+
    head('invocation','Image rémanente de <span class="humain">Corbeau</span>',200)+'<br>'+
    player("Mowgl'ia")+player('Lana')+'<br><u>Équipe aquatique :</u><br>Isonade : <font color="green">159</font>';
  replayArchive(4269,114038,html,(p,cards)=>{
    assert.deepEqual(cards.map(c=>c.querySelector('.vitalité').textContent),['400','200','400','400']);
    assert.equal(cards[1].querySelector('img'),null);
    assert.equal(p.querySelector('font').textContent,'159');
    assert.match(p.textContent,/Tour partiellement converti/);
  },{expected:4});
});

test('Isonade • contrôler les couleurs et garder la récompense et la consigne à part',()=>{
  const front='<div align="center">Trio d\'explorateurs - Créatures aquatiques</div><br>'+
    '<u>Équipe d\'explorateurs:</u><br>'+player('Corbeau')+cap+power('Mirage')+'<br>'+
    head('invocation','Image rémanente de <span class="humain">Corbeau</span>',200)+'<br>'+
    player("Mowgl'ia")+player('Lana')+'<br><u>Équipe aquatique :</u><br>';
  const enemy='Vitesse cumulée de l\'équipe aquatique: <font color="orange">400</font><br><br>'+
    'Isonade : <font color="green">613</font><br>Vitesse : <font color="orange">400</font><br>'+
    'Dégâts : <font color="red">800</font><br>'+
    '<span><strike><em>Caché sous les vagues</em> : Priorité.</strike></span> [Imblocable]<br>'+
    '<em>Avis de tempête</em> : Attention.<br><em>Butin</em> : Un aileron.<br><br>Rejouer !';
  replayArchive(4269,114394,front+enemy,(p,cards)=>{
    const fish=cards[4];
    assert.equal(fish.dataset.personnage,'isonade');
    assert.equal(fish.querySelector('.vitalité').textContent,'613');
    assert.equal(fish.querySelector('.dégâts').textContent,'800');
    assert.equal(fish.querySelectorAll('li').length,2);
    assert.ok(fish.querySelector('li strike'));
    assert.doesNotMatch(fish.textContent,/Butin|Rejouer/);
    assert.match(p.textContent,/Un aileron/);
    assert.match(p.textContent,/Rejouer/);
  },{expected:5});
  replayArchive(4269,114394,front+enemy.replace('color="green"','color="blue"'),p=>{
    assert.equal(p.querySelector('[data-personnage="isonade"]'),null);
    assert.match(p.textContent,/Tour partiellement converti/);
  });
});
