import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';
import {message} from '../helpers.mjs';

const title='<div class="titre">Combat</div><br>';
const actor=name=>'<strong class="humain">'+name+'</strong> : <strong class="vitalité">70</strong><br>'+
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">30</strong><br>'+
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">10</strong>';
const colored=name=>name+' : <font color="green">70</font><br>Vitesse : <font color="orange">30</font><br>'+
  'Dégâts : <font color="red">10</font>';
const label='<span class="bestiaire-champ">Capacités spéciales</span> : ';
const split='<br><br><div class="combat-séparation">Contre</div><br>';
const duel=(bonus,make=actor)=>title+make('Aube')+'<br>'+bonus+split+make('Soir');
const rows=c=>[...c.querySelectorAll('li')];
const states=c=>rows(c).map(n=>n.dataset.fdcLegacyState||n.dataset.fdcState||'');
const check=(html,inspect,expected=2)=>replayArchive(8468,41239,html,inspect,{expected});

test('Rubrique mixte • rattacher les trois puces natives et garder le libellé et le malus',()=>{
  const text='Capacités spéciales et malus';
  const box='<div class="sans_br">'+label.replace('Capacités spéciales',text)+'<ul><br>'+
    ['utilisée','','bloquée'].map((state,i)=>'<li class="capacité_spéciale '+state+'"><em>Effet '+i+'</em> : Texte.</li>').join('<br>')+
    '</ul></div>';
  let original;
  check((doc,id)=>{
    const post=message(doc,duel(box),id);
    original=post.querySelector('ul');
    return post;
  },(post,[first,second])=>{
    assert.ok(first.querySelector('ul')===original);
    assert.deepEqual(states(first),['used','normal','blocked']);
    assert.ok(first.textContent.includes(text));
    assert.equal(rows(second).length,0);
    assert.ok(!post.querySelector('[data-partial]'));
  });
  for(const other of [box.replace(text,'Équipement et malus'),'<blockquote>'+box+'</blockquote>'])
    check(duel(other),(_,cards)=>assert.ok(!cards.some(c=>rows(c).length)));
  check(duel(box.replace('<ul>','<ul title="autre">')),(_, [first])=>{
    assert.equal(first.dataset.partial,'1');
    assert.equal(rows(first).length,0);
  });
});

test('Puce ronde • garder le symbole, la rayure et une compétence nommée Vitesse',()=>{
  const lines='• <span><strike><i>Garde</i> : Protège.</strike></span><br>'+
    '• <i>Vitesse</i> : Peut lancer un dé supplémentaire par tour';
  check(duel(label+'<br>'+lines),(_, [first])=>{
    assert.deepEqual(states(first),['unknown','unknown']);
    assert.ok(rows(first).every(li=>li.textContent.startsWith('•')));
    assert.equal(first.querySelectorAll('strike').length,1);
    assert.equal(first.querySelector('.vitesse').textContent,'30');
  });
  for(const content of [lines.replace('Peut lancer un dé supplémentaire par tour','100'), '• Étranger : Ce récit reste en dehors.'])
    check(duel(label+'<br>'+content),(_, [first])=>assert.equal(rows(first).length,0));
});

test('Archives • espaces fragmentés avant un libellé et texte intercalé',()=>{
  const block=label+'x Garde : Protège.<br>× Soin : Soigne.';
  for(const space of [true,false]){
    check((doc,id)=>{
      const post=message(doc,duel(block),id);
      const h=post.querySelectorAll('.bestiaire-champ')[2];
      for(const token of [' ','\u00a0',space?'\u202f':'Commentaire',' '])h.before(doc.createTextNode(token));
      return post;
    },(_, [first])=>assert.deepEqual(states(first),space?['unknown','unknown']:[]));
  }
});

test('Bonus en italique • séparer les effets et conserver les précisions internes',()=>{
  const lines=['Garde : Armure : renforcée.','Masque : Résistance.','Poison : Perd 3 PV.','Vue : Gagne une attaque.'];
  const bonus=text=>'Bonus : <i>'+text+'</i>';
  check(duel(bonus(lines.join('<br>')),colored),(_, [first])=>{
    assert.deepEqual(rows(first).map(n=>n.textContent),lines);
    assert.deepEqual(states(first),['unknown','unknown','unknown','unknown']);
  });
  for(const suffix of ['si la cible est blessée.','Tour 2 : Protège.','Dégâts : 90','<span hidden>Masque : caché.</span>'])
    check(duel(bonus(lines[0]+'<br>'+suffix),colored),(_, [first])=>assert.ok(rows(first).length<=1));
});

test('Ligne de dé historique • les effets restent avec l’invocateur, le récit reste natif',()=>{
  const list=lines=>lines.map(s=>'<i><span style="font-size: 12px">'+s+'</span></i>').join('<br>');
  const lines=['Utilise le dé Abyssal','Appel : Invoque un allié.','Pierre : Protège une fois.','Flèche : Gagne un coup.'];
  const form=items=>title+colored('Aube')+'<br>'+list(items)+'<br><br>'+colored('Allié')+split+colored('Soir');
  check(form(lines),(_, [first,ally])=>{
    assert.deepEqual(rows(first).map(n=>n.textContent),lines);
    assert.ok(rows(first)[0].hasAttribute('data-fdc-legacy-note'));
    assert.deepEqual(states(first).slice(1),['unknown','unknown','unknown']);
    assert.equal(rows(ally).length,0);
  },3);
  for(const values of [['La brume tombe.',lines[1]],[lines[0],'Ils avancent dans la forêt.']])
    check(form(values),(_, [first])=>assert.equal(rows(first).length,0),3);
});

const healing='Si la vie descend en-dessous de 38% (320), la vie du joueur est entièrement régénérée';
const favor='<em><span><strike>Faveur de Lagmarù</strike></span></em><strike> : '+healing+'</strike>. [Activé]';
const plain=(html,cls='')=>duel(label+'<ul><li'+cls+'>'+html+'</li></ul>',colored);

test('Effet unique • activation confirmée par une rayure complète et un marqueur final',()=>{
  check(plain(favor),(_, [first])=>{
    assert.deepEqual(states(first),['used']);
    assert.equal(first.querySelectorAll('strike').length,2);
    assert.ok(first.textContent.includes('[Activé]'));
  });
  const special='Spécialisation : <span><strike>Maîtrise parfaite : La première attaque réussie gagne 60% de dégâts.</strike></span> [Activé]';
  check(duel(special+'<br>Capacités spéciales : Utilise le dé humain',colored),(_, [first])=>assert.equal(states(first)[0],'used'));
  const old='Bonus : <span><strike><i>Faveur de Lagmarù</i> : Si la vitalité descend en dessous de 25%, elle est régénérée une fois</strike></span>[Activé]';
  check(duel(old,colored),(_, [first])=>assert.deepEqual(states(first),['used']));
});

test('État historique • une rayure partielle, un effet durable ou un marqueur cité ne prouvent aucun usage',()=>{
  for(const html of [favor.replaceAll(/<\/?strike>/g,''),favor.replace('Faveur de Lagmarù','Garde permanente'),
    favor.replace(healing,'Une partie</strike> '+healing+'<strike>'),favor.replace('[Activé]','<span hidden>[Activé]</span>'),
    favor.replace('[Activé]','<a href="#usage">[Activé]</a>'), favor.replace('[Activé]','[Activé] si besoin')])
    check(plain(html),(_, [first])=>assert.ok(!states(first).includes('used')));
});

test('Archives colorées • une indentation fragmentée devant le bonus ne change pas son attribution',()=>{
  const text='Bonus : <i>Garde :</i> Protège.<br> <i>Écho :</i> Soigne.';
  check((doc,id)=>{
    const post=message(doc,duel(text,colored),id);
    const heading=post.querySelector('i').previousSibling;
    for(const token of ['\u00a0',' ','\u00a0'])heading.before(doc.createTextNode(token));
    return post;
  },(_, [first,other])=>{
    assert.deepEqual(rows(first).map(n=>n.textContent.trim()),['Garde : Protège.','Écho : Soigne.']);
    assert.equal(rows(other).length,0);
    assert.ok(!first.dataset.partial);
  });
});
