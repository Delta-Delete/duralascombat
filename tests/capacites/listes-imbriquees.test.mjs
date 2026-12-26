import assert from 'node:assert/strict';
import {test} from 'node:test';
import {message} from '../helpers.mjs';
import {replayArchive} from '../archive.mjs';

// SOC-008. Noms, adresses et effets inventés. Le contrôle de restauration
// compare aussi chaque nœud d'origine et sa place parmi ses voisins.
const title='<div class="titre">Combat</div><br>';
const actor=name=>'<strong class="humain">'+name+'</strong> : <strong class="vitalité">80</strong><br>'+
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">20</strong><br>'+
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">9</strong>';
const heading='<br><span class="bestiaire-champ">Capacités spéciales</span> : ';
const versus='<br><div class="combat-séparation">Contre</div><br>';
const second=versus+actor('Sud');
const entry=(name,state='',body='Effet.')=>'<li class="capacité_spéciale'+state+'"><em>'+name+'</em> : '+body+'</li>';
const list=body=>'<ul>'+body+'</ul>';
const attack=entry('Frappe',' utilisée'),defense=entry('Garde',' imblocable');
const hidden=entry('Détail',' volée');
const spoiler=(name,body)=>'<dl class="codebox spoiler"><dt class="spoiler_title">'+name+'</dt>'+
  '<dd><div class="spoiler_content hidden" hidden>'+body+'</div></dd></dl>';
const effect=entry('Source de runes');
const tail=list(attack)+'<br>'+list(defense);
const check=(content,fn,options={})=>replayArchive(90001,900002,title+actor('Nord')+heading+content+second,fn,{expected:2,...options});
const states=card=>[...card.querySelectorAll('li[data-fdc-state]')].map(n=>n.dataset.fdcState);

for(const [name,part] of [['liste',tail],['puces',attack+'<br>'+defense]]){
  test('Suite de capacités après la barre oblique • '+name,()=>{
    check('/<br>'+part,(post,[north,south])=>{
      assert.deepEqual(states(north),['used','shield']);
      assert.ok(!north.dataset.empty&&!north.dataset.partial);
      assert.equal(north.querySelectorAll(':scope > .bestiaire-champ').length,1);
      assert.deepEqual(states(south),[]);
    });
  });
}
for(const [name,note] of [['modificateur',' [Ralenti -10%]'],['montant',' (<strong>12</strong> pour la prochaine attaque)']]){
  test('Précision sur les dégâts conservée avant le titre • '+name,()=>{
    replayArchive(90001,900002,title+actor('Nord')+note+heading+attack+second,(post,[north])=>{
      assert.equal(north.querySelector('.fdc-note')?.innerHTML,note);
      assert.deepEqual(states(north),['used']);
    },{expected:2});
  });
}
test('Les statistiques barrées n’étendent pas la barre aux puces ni à leurs partitions',()=>{
  const inner=spoiler('Partitions',list(hidden));
  replayArchive(90001,900002,title+'<span><strike>'+actor('Nord')+'</strike></span>'+heading+
    entry('Concert','',inner)+second,(post,[north])=>{
    assert.deepEqual(states(north),['normal']);
    assert.equal(north.querySelector('dl')?.outerHTML,inner);
  },{expected:2});
});
test('Les italiques refermées puis rouvertes laissent la prochaine fiche à sa place',()=>{
  const content='<em><em>'+actor('Nord')+heading+'<br></em></em>'+attack+
    '<em><em><br>'+defense+'<br>'+actor('Est')+'</em></em>';
  replayArchive(90001,900002,title+content+second,(post,[north,east,south])=>{
    assert.deepEqual(states(north),['used','shield']);
    assert.equal(east.dataset.personnage,'est');
    assert.deepEqual(states(east),[]);
    assert.deepEqual(states(south),[]);
  },{expected:3});
});
for(const [name,note] of [['ponctuation','&lt;'],['terrain',' (Malus de terrain réduit à -8%)'],['annotation','<font color="red">(Volée)</font>']]){
  test('Les annotations intercalées conservent leur ordre et les états • '+name,()=>{
    check(attack+note+'<br>'+defense+note+'<br>'+effect,(post,[north])=>{
      assert.deepEqual(states(north),['used','shield','normal']);
      assert.deepEqual([...north.querySelectorAll('.fdc-note')].map(n=>n.innerHTML),[note,note]);
    });
  });
}
test('Une liste finale de capacités natives garde sa hiérarchie. Les partitions restent opaques',()=>{
  const inner=spoiler('Partitions',list(hidden));
  const content=entry('Accord','','Gain.<br>'+list(attack+'<br>'+entry('Reprise',' imblocable',inner)));
  check(content,(post,[north])=>{
    assert.deepEqual(states(north),['normal','used','shield']);
    assert.equal(north.querySelectorAll(':scope > ul > li').length,1);
    assert.equal(north.querySelector('dl')?.outerHTML,inner);
  });
});
for(const sub of [list(attack),list(attack+'<li>Explication</li>'),list(attack+defense)+'Fin.']){
  test('Une sous-liste ambiguë reste intacte • '+sub.length,()=>{
    check(entry('Détail','','Choix.<br>'+sub),(post,[north])=>{
      assert.deepEqual(states(north),['normal']);
      assert.ok(north.innerHTML.includes(sub));
    });
  });
}
test('Des statistiques imbriquées ne deviennent pas un autre combattant',()=>{
  const inner=list(attack+entry('Autre','',actor('Est')));
  check(entry('Détail','','Choix.<br>'+inner),(post,[south])=>{
    assert.equal(south.dataset.personnage,'sud');
    assert.ok(post.innerHTML.includes(inner));
  },{expected:1});
});
test('Précision du forum suivie de plusieurs listes • lien, nœuds, ordre et état conservés',()=>{
  const detail=spoiler('Nombre de runes','<a href="/t24">Voir</a>');
  let original,link;
  replayArchive(90001,900002,(doc,id)=>{
    const post=message(doc,title+actor('Nord')+heading+list(effect)+detail+tail+second,id);
    original=post.querySelector('dl');link=post.querySelector('a');
    return post;
  },(post,[north])=>{
    assert.deepEqual(states(north),['normal','used','shield']);
    assert.equal(north.querySelector('dl'),original);
    assert.equal(north.querySelector('a'),link);
    assert.equal(original.outerHTML,detail);
    assert.ok(original.previousElementSibling.contains(north.querySelector('li')));
    assert.ok(original.nextElementSibling.contains(north.querySelector('li.utilisée')));
    assert.ok(!north.dataset.partial);
  },{expected:2});
});
for(const [name,detail,fiche] of [
  ['titre étranger',spoiler('Apparence','Texte.')],
  ['contenu protégé',spoiler('Runes','<blockquote>Texte.</blockquote>')],
  ['autre joueur',spoiler('Runes',actor('Est'))],
  ['annuaire',spoiler('Runes','Texte.'),true]
]){
  test('Rattachement incertain signalé sans toucher au spoiler • '+name,()=>{
    check(list(effect)+detail+tail,(post,[north])=>{
      assert.deepEqual(states(north),['normal']);
      assert.equal(north.dataset.partial,'1');
      assert.ok(post.querySelector('[data-fdc-anomalies]'));
      assert.ok(post.innerHTML.includes(detail+tail));
    },{fiche});
  });
}
for(const block of ['<span class="bestiaire-champ">Malus</span> :','Une histoire commence.','<blockquote>'+attack+'</blockquote>']){
  test('Le nouveau rattachement s’arrête aux autres rubriques • '+block.slice(0,20),()=>{
    check('/<br>'+attack+'<br>'+block+'<br>'+defense,(post,[north])=>{
      assert.deepEqual(states(north),['used']);
      assert.ok(post.innerHTML.includes(block+'<br>'+defense));
    });
  });
}
test('Une puce barrée et des notes libres ne sont jamais relues implicitement',()=>{
  const rest='<span><strike>'+attack+'</strike></span><br>Une note libre.<br>'+defense;
  check(effect+'<br>'+rest,(post,[north])=>{
    assert.equal(north.dataset.partial,'1');
    assert.ok(post.innerHTML.includes(rest));
  });
});

test('Annuaire • précisions alternées, dernière capacité et invocation distincte',()=>{
  const text=spoiler('Une légende','Texte.')+attack+spoiler('Origine','Autre texte.')+defense;
  const summon=actor('Reflet').replace('class="humain"','class="invocation"');
  const hp=entry('Appel','','<strong class="vitalité">40</strong>');
  replayArchive(90001,900002,title+actor('Nord')+heading+effect+text+hp+'<br>'+summon,(post,[north,other])=>{
    assert.deepEqual(states(north),['normal','used','shield','normal']);
    assert.equal(north.querySelectorAll('dl').length,2);
    assert.ok(!north.dataset.partial);
    assert.equal(other.dataset.personnage,'reflet');
  },{expected:2,fiche:true});
});
test('Annuaire • les notes séparées de la fiche et les contenus protégés restent intacts',()=>{
  const detail=spoiler('Information','<blockquote>Texte.</blockquote>');
  const rest=detail+defense+'<hr>';
  check(effect+rest,(post,[north])=>{
    assert.equal(north.dataset.partial,'1');
    assert.ok(post.innerHTML.includes(rest));
  },{fiche:true});
});
for(const target of ['Sud','Autre']){
  test('Puces après de véritables notes de vol • cible '+target,()=>{
    const notes='<span><strike>'+attack+'</strike></span><br>- <i>Garde</i> : défense accrue (volé à '+target+')<br>';
    check(list(effect)+'<br>'+notes+defense,(post,[north])=>{
      assert.equal(north.contains(post.querySelector('.imblocable')),target==='Sud');
      assert.equal(!!north.dataset.partial,target!=='Sud');
      assert.ok(post.innerHTML.includes(notes));
    });
  });
}
test('Dernière puce barrée devant une séparation • conserver la barre sans inventer un état',()=>{
  const marked='<span><strike>'+effect+'</strike></span>';
  check(list(defense)+'<br>'+marked,(post,[north])=>{
    assert.ok(north.innerHTML.includes(marked));
    assert.deepEqual(states(north),['shield']);
    assert.ok(!north.dataset.partial);
  });
});
