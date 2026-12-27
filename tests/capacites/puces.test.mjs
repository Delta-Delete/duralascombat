import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';
import {message} from '../helpers.mjs';

const label=s=>'<span class="bestiaire-champ">'+s+'</span> : ';
const actor=(name,kind='humain')=>'<strong class="'+kind+'">'+name+'</strong> : <strong class="vitalité">80</strong><br>'+
  label('Vitesse')+'<strong class="vitesse">60</strong><br>'+label('Dégâts')+'<strong class="dégâts">42</strong>';
const power=body=>'<li class="capacité_spéciale">'+body+'</li>';
const start='<div class="titre">Combat Nord contre Sud</div><br>'+actor('Nord')+'<br>'+label('Capacités spéciales')+
  '<br>'+power('<em>Vol</em> : le personnage vole.');
const end='<br><div class="combat-séparation">Contre</div><br>'+actor('Sud');
const odd='<li class="«&nbsp;capacité_spéciale&quot;"><em>Protection</em> : réduit les malus.</li>';
const spoiler='<dl class="codebox spoiler"><dt class="spoiler_title">Stats du Veilleur:</dt><dd><div class="spoiler_content" hidden>450 [Utilisée]</div></dd></dl>';
const summon=tail=>'<li class"capacité_spéciale"=""><em>Appel</em> : Invoque automatiquement un Veilleur au début du combat.<br>'+spoiler+tail+'</li>';
const guest=actor('Veilleur','invocation');
const gift=power('<em>Don du Veilleur</em> : offre 10 points à ses alliés.');
const play=(body,verify,expected=3)=>replayArchive(9696,48541,start+'<br>'+body+end,verify,{expected});
test('Guillemets hétérogènes après une vraie puce, pas de picto actif par défaut',()=>{
  play(odd+'<br>'+guest,(post,[north])=>{
    assert.equal(north.querySelectorAll('li').length,2);
    const item=north.querySelector('li:last-child');
    assert.equal(item.dataset.fdcLegacyState,'unknown');
    assert.equal(item.dataset.fdcState,undefined);
    assert.match(post.textContent,/État non renseigné/);
  });
});
test('Le spoiler reste celui du forum, la puce sans signe égal ne reprend aucun état caché',()=>{
  let original;
  replayArchive(9796,48542,(doc,id)=>{
    const post=message(doc,start+'<br>'+summon('')+'<br>'+guest+end,id);
    original=post.querySelector('.spoiler');
    return post;
  },(post,[north,other])=>{
    assert.equal(north.querySelector('li[data-fdc-legacy-state="unknown"] .spoiler'),original);
    assert.equal(other.dataset.personnage,'veilleur');
    assert.equal(north.querySelector('li[data-fdc-state="used"]'),null);
  },{expected:3});
});
test('L’invocation imbriquée retrouve sa puce nommée, séparément de son propriétaire',()=>{
  play(summon('<br>'+guest+'<br>')+gift+'<br>'+actor('Est'),(post,[north,other])=>{
    assert.equal(north.querySelector('[data-fdc]'),null);
    assert.equal(north.querySelectorAll('li').length,2);
    assert.equal(other.querySelector('li em')?.textContent,'Don du Veilleur');
  },4);
});
test('La rubrique malus qui suit le spoiler reste hors carte',()=>{
  play(summon('<br>'+label('Malus'))+power('<em>Malédiction</em> : -10 points.')+'<br>'+guest,(post,[north])=>{
    assert.equal(north.querySelectorAll('li').length,2);
    assert.doesNotMatch(north.textContent,/Malus|Malédiction/);
    assert.match(post.textContent,/Malus.*Malédiction/);
  });
});
for(const [kind,value] of [
  ['autre classe',odd.replace('capacité_spéciale','classe_inconnue')],
  ['titre caché',odd.replace('<em>','<em hidden>')],
  ['liste protégée','<blockquote>'+odd+'</blockquote>'],
  ['spoiler sans correspondance',summon('').replace('Stats du Veilleur','Stats du Soldat')],
  ['texte libre après le spoiler',summon('<br>Ce jour-là...')],
  ['mention de joueur',summon('').replace('un Veilleur','un Voyageur')]
]){
  test('Puce incertaine conservée hors de la liste de capacités — '+kind,()=>{
    play(value+'<br>'+guest,(post,[north])=>{
      assert.equal(north.querySelectorAll('li').length,1);
      assert.match(post.textContent,/Protection|Appel/);
    });
  });
}

test('Le malus explicitement actif rejoint le lanceur, son invocation reste d’état inconnu',()=>{
  const penalty='<li class="capacité_spéciale active"><em>Malédiction</em> : -10 points.</li>';
  const first=summon('<br>'+label('Malus')+'<br>');
  play(first+penalty+'<br>'+guest,(post,[north,other])=>{
    assert.equal(north.querySelectorAll('li').length,3);
    const call=north.querySelector('li[data-fdc-legacy-state="unknown"]');
    assert.match(call.textContent,/Appel/);
    assert.ok(call.querySelector('dl.spoiler'));
    assert.equal(call.dataset.fdcState,undefined);
    assert.equal(north.querySelector('li.active').dataset.fdcState,'normal');
    assert.doesNotMatch(other.textContent,/Malédiction/);
    assert.match(post.textContent,/État non renseigné/);
  });
  for(const sample of [first.replace('Stats du Veilleur','Stats du Géant')+penalty,
    first+penalty.replace(' active',' inactive'),first+penalty.replace(' active',' active autre'),
    first+penalty.replace(' : -10 points.','')]){
    play(sample+'<br>'+guest,(post,[north])=>{
      assert.doesNotMatch(north.textContent,/Malédiction/);
      assert.match(post.textContent,/Malédiction/);
    });
  }
});
