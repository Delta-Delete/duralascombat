import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';
import {message} from '../helpers.mjs';

const label=s=>'<span class="bestiaire-champ">'+s+'</span> : ';
const actor=name=>'<strong class="humain">'+name+'</strong> : <strong class="vitalité">80</strong><br>'+
  label('Vitesse')+'<strong class="vitesse">60</strong><br>'+label('Dégâts')+'<strong class="dégâts">42</strong>';
const start='<div class="titre">Combat Nord contre Sud</div><br>'+actor('Nord')+'<br>';
const caps=label('Capacités spéciales');
const end='<br><div class="combat-séparation">Contre</div><br>'+actor('Sud');
const check=(html,verify)=>replayArchive(9696,48541,html,verify,{expected:2});
const play=(body,verify)=>check(start+caps+body+end,verify);
const barred=s=>'<span><strike>'+s+'</strike></span>';
const spoiler=(title,body)=>'<dl class="codebox spoiler"><dt class="spoiler_title">'+title+
  ':</dt><dd><div class="spoiler_content" hidden>'+body+'</div></dd></dl>';

test('Puces × et titres avec équipement, état barré complet ou correction locale',()=>{
  const north='<br>× <em>Ruse</em> : '+barred('Bloque une capacité')+'. <strong>{Utilisée}</strong>'+
    '<br>× <em>Poison</em> : Inflige <span class="poison">50</span> de dégâts par tour.'+
    '<br>× <em>Résistance</em> (Armure) : '+barred('Ajoute 5 points')+'. <strong>{Utilisée}</strong>'+
    '<br>× <em>Appel :</em> '+barred('Un allié rejoint le combat')+'. <strong>{Utilisée}</strong>'+
    '<br>× <em>Tourbillon</em> : '+barred('15')+' 25 points.';
  const south='<br><em>Gardien</em> (écusson royal) : Gagne 7 de dégâts à chaque tour.'+
    '<br><em>Pierre</em> : '+barred('Protège le porteur')+'. <strong>{Bloquée}</strong>';
  check(start+caps+north+end+'<br>'+caps+south,(post,cards)=>{
    const rows=cards.map(card=>[...card.querySelectorAll('li')].map(li=>li.dataset.fdcState||li.dataset.fdcLegacyState));
    assert.deepEqual(rows,[['used','unknown','used','used','unknown'],['unknown','blocked']]);
    assert.ok(cards.every(card=>!card.dataset.partial));
    assert.equal(cards[0].querySelector('.poison').textContent,'50');
    assert.match(cards[1].textContent,/écusson royal/);
  });
});

test('Étoiles, phrases barrées et volet du forum conservés sans importer son état',()=>{
  const body='<br>* '+barred('<em>Sommeil</em> : Le porteur dort.')+' [inactive]'+
    '<br>* <em>Feinte !</em> : Bloque une attaque.'+
    '<br>* <em>Sort :</em> '+spoiler('Effet','Si le sort fonctionne [Utilisée]');
  let detail;
  check((doc,id)=>{
    const post=message(doc,start+caps+body+end,id);
    detail=post.querySelector('dl');
    return post;
  },(post,[north])=>{
    assert.equal(north.dataset.partial,undefined);
    assert.equal(north.querySelector('dl'),detail);
    assert.deepEqual([...north.querySelectorAll('li')].map(n=>n.dataset.fdcState||n.dataset.fdcLegacyState),
      ['inactive','unknown','unknown']);
  });
});

test('Notes et absences explicites seulement après le titre des capacités',()=>{
  for(const body of ['non.','//','Vitesse : Attaque deux fois sur Est.',
    'Utilise les partitions magiques.<br>'+spoiler('Liste des partitions magiques','Ronde')]){
    play(body,(post,[north])=>{
      assert.equal(north.dataset.partial,undefined);
      assert.equal(north.querySelectorAll('.vitesse').length,1);
      assert.equal(north.querySelectorAll('li').length,/^(non|\/)/.test(body)?0:1);
      if(body.includes('partitions'))assert.equal(north.querySelector('dl dd').textContent,'Ronde');
    });
  }
});

test('Une annexe Malus dans le même conteneur conserve sa liste et ses nœuds',()=>{
  const box='<div class="sans_br">'+caps+'<ul><li class="capacité_spéciale"><em>Sort</em> : Frappe.</li></ul>'+
    label('Malus')+'<ul><br><li class="capacité_spéciale bloquée"><em>Stupeur</em> : Ralentit.</li><br></ul></div>';
  check(start+box+end,(post,[north])=>{
    assert.equal(north.dataset.partial,undefined);
    const lists=north.querySelectorAll('ul');
    assert.equal(lists.length,2);
    assert.doesNotMatch(lists[0].textContent,/Stupeur/);
    assert.match(lists[1].textContent,/Stupeur/);
    assert.ok(lists[1].querySelector('.bloquée'));
  });
});

test('Pas de lecture silencieuse des suites incomplètes ou ambiguës',()=>{
  for(const body of ['non confirmé','* <em>poison</em> : Effet.<br>Une annotation libre.',
    '× <em>Sort</em> : <span hidden>secret</span>',
    '× <em>Sort</em> : <strong class="vitesse">20</strong>',
    '× <em>Sort :</em> '+spoiler('Journal','Résultat.'),
    '× <em>Sort</em> : Effet.<br>[break]Suite[/break]']){
    play(body,(post,[north])=>{
      assert.equal(north.dataset.partial,'1',body);
      assert.equal(north.querySelectorAll('li').length,0);
    });
  }
});

test('Une suite de quatre tours reste dans le deck, avec le picto et les corrections d’origine',()=>{
  const suit='<img class="emojione" alt="♠" src="https://test.invalid/pique.png">';
  const lead='× <em>Tarot :</em> '+suit+' : Invoque un cavalier.<br>× <em>Deck d’invocation</em> : ';
  const rounds=[1,2,3,4].map(i=>'Tour '+i+' : invoque '+i+' renforts ('+barred('15')+' 30).');
  const endDeck='<br>10 renforts maximum en même temps.';
  play(lead+rounds.join('<br>')+endDeck,(post,[north])=>{
    const powers=north.querySelectorAll('li');
    assert.equal(north.dataset.partial,undefined);
    assert.equal(powers.length,2);
    assert.equal(powers[0].querySelector('img').getAttribute('alt'),'♠');
    assert.equal(powers[1].querySelectorAll('strike').length,4);
    assert.equal(powers[1].dataset.fdcLegacyState,'unknown');
    assert.match(powers[1].textContent,/10 renforts maximum/);
  });
  rounds.splice(2,1);
  play(lead+rounds.join('<br>')+endDeck,(post,[north])=>{
    assert.equal(north.dataset.partial,'1');
    assert.equal(north.querySelectorAll('li').length,0);
  });
});

test('Les pertes de trois statistiques restent une description, sans ligne de vitesse en plus',()=>{
  const intro='× <em>Ronces</em> : Les ronces vous enlèvent :<br>';
  const losses=['vitalité','vitesse','dégâts'].map(k=>'- 12/tour en '+k+' (max 50).');
  play(intro+losses.join('<br>')+'<br>De plus les effets des potions doublent.<br>× <em>Rapidité</em> : +5.',
    (post,[north])=>{
      assert.equal(north.dataset.partial,undefined);
      assert.equal(north.querySelectorAll('li').length,2);
      assert.match(north.querySelector('li').textContent,/les effets des potions/);
      assert.equal(north.querySelectorAll('.vitesse').length,1);
    });
});

test('Croix tapée au clavier devant une panoplie, vitesse écrite comme capacité',()=>{
  const text='x <em>Assaut</em> [Panoplie] : '+barred('Augmente les dégâts de 5%.')+
    '. <strong>{Appliquée}</strong><br>× <em>Vitesse</em> : Attaque la cible deux fois.';
  play(text,(post,[north])=>{
    const powers=north.querySelectorAll('li');
    assert.equal(north.dataset.partial,undefined);
    assert.equal(powers.length,2);
    assert.equal(powers[0].dataset.fdcState,'used');
    assert.match(powers[0].textContent,/\[Panoplie\]/);
    assert.equal(powers[1].dataset.fdcLegacyState,'unknown');
    assert.equal(north.querySelectorAll('.vitesse').length,1);
  });
  play(text.replace('[Panoplie]','[État à définir]'),(post,[north])=>{
    assert.equal(north.dataset.partial,'1');
  });
});

const music='<br>'+barred('* <em>Appel</em> : Invoque un allié.')+' [Utilisée]'+
  '<br>* <em>Musique</em> : Joue les partitions.<br>'+spoiler('Partitions','Un exemple [Bloquée]')+
  '[break]* <em>Coiffe</em> : Réduit le premier coup.[/break]<br>* <em>Espoir</em> : Régénère les PV.';

test('Anciennes puces • conserver la partition et la paire de balises littérales sans déduire leur état',()=>{
  play(music,(post,cards)=>{
    const rows=[...cards[0].querySelectorAll('li')];
    assert.equal(rows.length,4);
    assert.equal(rows[0].dataset.fdcState,'used');
    assert.ok(rows[1].querySelector('dl.spoiler'));
    assert.equal(rows[2].textContent,'[break]* Coiffe : Réduit le premier coup.[/break]');
    assert.equal(rows[2].dataset.fdcLegacyState,'unknown');
    assert.match(rows[3].textContent,/Espoir/);
    assert.equal(post.querySelectorAll('dl.spoiler').length,1);
    assert.doesNotMatch(post.textContent,/Lecture partielle/);
  });
});

for(const [id,bad] of [
  ['balise non refermée',music.replace('[/break]','')],
  ['volet narratif',music.replace('Partitions:', 'Récit:')],
  ['intitulé dissimulé',music.replace('<em>Coiffe', '<em hidden>Coiffe')]
])test('Anciennes puces • laisser sur place si '+id,()=>{
  play(bad,(post,cards)=>{
    assert.ok(!cards[0].querySelector('dl.spoiler'));
    assert.ok(post.querySelector('dl.spoiler'));
    assert.match(post.textContent,/Espoir/);
  });
});
