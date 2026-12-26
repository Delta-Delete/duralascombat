import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';
import {message} from '../helpers.mjs';

const title='<div class="titre">Combat Nord contre Sud</div><br>';
const vs='<br><div class="combat-séparation">Contre</div><br>';
const label=s=>'<span class="bestiaire-champ">'+s+'</span> : ';
const actor=name=>'<strong class="humain">'+name+'</strong> : <strong class="vitalité">80</strong><br>'+
  label('Vitesse')+'<strong class="vitesse">60</strong><br>'+label('Dégâts')+'<strong class="dégâts">42</strong>';
const power=(value,state='')=>'<li class="capacité_spéciale'+state+'">'+value+'</li>';
const caption='<br>'+label('Capacités spéciales')+'<br>';
const previous=actor('Nord')+caption+power('<em>Armure : réduit les dégâts.</em>',' active');
const shield=power('<em>Gardien</em> : protège les alliés.',' imblocable');
const attack=power('<em>Danse : frappe à nouveau.</em>');
const end=vs+actor('Sud');
const retired=value=>'<span><strike>'+value+'</strike></span>';
const play=(html,verify)=>replayArchive(9189,48102,title+html,verify,{expected:2});

test('Suite dans une italique rouverte, conserver les puces et laisser le camp suivant à sa place',()=>{
  let original;
  replayArchive(9389,48107,(doc,id)=>{
    const post=message(doc,title+previous+'<em><br>'+shield+'<br>'+attack+'<em>'+end+'</em></em>',id);
    original=post.querySelector('li.imblocable');
    return post;
  },(post,[north,south])=>{
    assert.equal(north.querySelector('li.imblocable'),original);
    assert.deepEqual([...north.querySelectorAll('li')].map(n=>n.dataset.fdcState),['normal','shield','normal']);
    assert.equal(north.contains(south),false);
    assert.equal(north.querySelector('.combat-séparation'),null);
    assert.equal(south.closest('em').parentElement.localName,'em');
  },{expected:2});
});
test('Une seule suite avant un autre allié, sans faire entrer sa carte dans la liste',()=>{
  replayArchive(9489,48108,title+previous+'<em><br>'+shield+'<br><br>'+actor('Est')+end+'</em>',(post,[north,east])=>{
    assert.equal(north.querySelectorAll('li').length,2);
    assert.equal(east.querySelector('li'),null);
  },{expected:3});
});
const action=power('<em>Action de boss<em> :</em></em>',' imblocable');
const variants='<ul><li>Frappe de glace, lance un dé.</li><li><strike>Frappe de feu.</strike> 2 T</li></ul>';
const withAction=body=>previous+'<em><em><br>'+action+'<em><br>'+body+end+'</em></em></em>';
test('Les variantes d’une action décrivent la même capacité, sans pictogramme supplémentaire',()=>{
  play(withAction(variants),(post,[north])=>{
    assert.equal(north.querySelector('li.imblocable')?.dataset.fdcState,'shield');
    assert.equal(north.querySelectorAll('li li').length,2);
    assert.equal(north.querySelector('li li[data-fdc-state]'),null);
    assert.equal(north.querySelector('li li strike').textContent,'Frappe de feu.');
  });
});
for(const [labelText,content] of [
  ['texte libre',shield+'<br>Le juge revient.'],
  ['citation','<blockquote>'+shield+'</blockquote>'],
  ['attribut masqué',shield.replace('<em>','<em hidden>')],
  ['ligne de code',shield.replace('protège','<code>protège</code>')],
  ['statistique libre',shield+'<strong class="aura">321</strong>'],
  ['puce non signée',shield+'<li>Note</li>']
]){
  test('Conserver la suite native en cas de '+labelText,()=>{
    play(previous+'<em><br>'+content+end+'</em>',(post,[north])=>{
      assert.equal(north.querySelector('li.imblocable'),null);
      assert.ok(post.querySelector('li.imblocable'));
    });
  });
}
test('Une liste de détails cachés ne qualifie pas une nouvelle action',()=>{
  play(withAction(variants.replace('<li>','<li hidden>')),(post,[north])=>{
    assert.equal(north.querySelector('li.imblocable'),null);
    assert.equal(north.querySelector('ul ul'),null);
  });
});
const struck='<strike><em>Drain</em> : regagne des points.</strike>';
test('La puce séparée de la fiche barrée conserve sa barre et son butin',()=>{
  const loot='<br>'+label('Butin')+'x1 Objet<br><br>';
  play(retired(actor('Nord')+caption)+power(struck+loot)+end,(post,[north])=>{
    assert.equal(north.dataset.empty,undefined);
    assert.equal(north.dataset.retired,'1');
    assert.equal(north.querySelector('li strike em')?.textContent,'Drain');
    assert.match(north.querySelector('[data-fdc-loot]')?.textContent,/x1 Objet/);
    assert.equal(post.querySelectorAll('[data-fdc-loot]').length,1);
  });
});
test('Les effets nus séparés de statistiques barrées gardent la classe du juge',()=>{
  play(retired(actor('Nord'))+'<br>'+shield+end,(post,[north])=>{
    assert.equal(north.querySelector('li')?.dataset.fdcState,'shield');
    assert.equal(north.querySelector('li strike'),null);
  });
});
const empty=retired('');
const unusable=power('<strike><em>Sort</em> : Inutilisable.</strike><br>'+empty);
const block=power(struck+' [Bloqué par le totem]');
test('Une barre seule ne donne pas un statut, le blocage explicite reste distinct',()=>{
  play(actor('Nord')+'<br>'+empty+unusable+block+shield+end,(post,[north])=>{
    const [a,b,c]=north.querySelectorAll('li');
    assert.equal(a.dataset.fdcLegacyState,'unknown');
    assert.equal(a.dataset.fdcState,undefined);
    assert.equal(b.dataset.fdcState,'blocked');
    assert.equal(c.dataset.fdcState,'shield');
  });
});
test('Une suite de texte ordinaire après une barre ne devient pas une liste de capacités',()=>{
  play(actor('Nord')+'<br>'+empty+unusable+'<br>Récit<br>'+shield+end,(post,[north])=>{
    assert.equal(north.querySelector('li'),null);
  });
});
test('Une annotation de fin ne doit pas être absorbée dans la fiche barrée',()=>{
  play(retired(actor('Nord')+caption)+power(struck+'<br>Récit')+end,(post,[north])=>{
    assert.equal(north.querySelector('li'),null);
    assert.match(post.textContent,/Récit/);
  });
});
test('Ces reprises de combat ne concernent pas les fiches du répertoire',()=>{
  replayArchive(9652,48103,previous+'<em><br>'+shield+end+'</em>',(post,[north])=>{
    assert.equal(north.querySelector('li.imblocable'),null);
  },{fiche:true,expected:2});
});
