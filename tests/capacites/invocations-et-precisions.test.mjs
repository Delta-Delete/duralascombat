import assert from 'node:assert/strict';
import {test} from 'node:test';
import {replayArchive} from '../archive.mjs';
import {message} from '../helpers.mjs';

const actor=(name,race='humain')=>'<strong class="'+race+'">'+name+'</strong> : <strong class="vitalité">300</strong><br>'+
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">12</strong> <br>'+
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">30</strong>';
const label='<span class="bestiaire-champ">Capacités spéciales</span> : ';
const start='<div class="titre">Combat</div><br>'+actor('Nord')+'<br>'+label;
const end='<br><div class="combat-séparation">Contre</div><br>'+actor('Sud');
const check=(content,inspect,finish=end)=>replayArchive(9900,990001,start+content+finish,inspect,{expected:finish?2:1});
const line=(name,body)=>'* <em>'+name+'</em> : '+body;
const item='<li class="capacité_spéciale"><em>Défense</em> : reste en place.</li>';
const spoiler=(name,body)=>'<dl class="codebox spoiler"><dt class="spoiler_title">'+name+':</dt>'+
  '<dd><div class="spoiler_content hidden" hidden>'+body+'</div></dd></dl>';

test('Une invocation entièrement bloquée reste une capacité sans combattant ni vitesse ajoutée',()=>{
  const blocked='<li class="capacité_spéciale bloquée">'+actor('Ombre','invocation')+'</li>';
  const publication='<em>Vitesse totale de l’équipe : <strong class="vitesse">auto</strong></em><br>';
  replayArchive(9900,990001,start.replace(actor('Nord'),publication+actor('Nord'))+item+'<br>'+blocked+end,(post,[north])=>{
    assert.equal(north.dataset.partial,undefined);
    assert.equal(north.querySelector('li.bloquée')?.dataset.fdcState,'blocked');
    assert.equal(north.querySelector('li .invocation')?.textContent,'Ombre');
    assert.equal(post.querySelector('[data-fdc-team] .vitesse')?.textContent,'12');
  },{expected:2});
});
for(const [name,actorText] of [['ajout narratif',actor('Ombre','invocation')+' puis il repart.'],
  ['chiffre masqué',actor('Ombre','invocation').replace('class="vitesse"','hidden class="vitesse"')],
  ['autre joueur',actor('Autre')]]){
  test('Pas d’invocation bloquée si la puce est ambiguë • '+name,()=>{
    const extra='<li class="capacité_spéciale bloquée">'+actorText+'</li>';
    check(item+'<br>'+extra,(post,[north])=>{
      assert.equal(north.dataset.partial,'1');
      assert.ok(post.innerHTML.includes(extra));
    });
  });
}
for(const [name,raw] of [['point','.'],['barre','/[']]){
  test('Marqueur isolé en fin de message sans retour à la ligne • '+name,()=>{
    check(raw,(post,[north])=>{
      assert.equal(north.dataset.partial,undefined);
      assert.equal(north.dataset.empty,'1');
    },'');
  });
}
test('Une précision personnelle de fin de fiche reste visible sans état inventé',()=>{
  const note='aime le pain chaud.';
  check(note,(post,[north])=>{
    const row=north.querySelector('li');
    assert.equal(row?.textContent,note);
    assert.equal(row.dataset.fdcLegacyNote,'1');
    assert.equal(row.dataset.fdcState,undefined);
  });
});
test('Une phrase libre après une précision ne devient pas une capacité',()=>{
  const raw='aime la pluie.<br>Il quitte le terrain.';
  check(raw,(post,[north])=>{
    assert.equal(north.dataset.partial,'1');
    assert.ok(post.innerHTML.includes(raw));
  });
});
test('Une ligne barrée entre des rubriques répétées garde sa barre et son texte',()=>{
  const crossed='<span><strike>'+label+'Éclat : gagne 5 points.</strike></span>';
  check('Utilise le dé Mage<br>'+label+'Lueur : en début de tour.<br>'+crossed+'<br>'+label+'Foudre : frappe.',(post,[north])=>{
    assert.equal(north.dataset.partial,undefined);
    assert.equal(north.querySelectorAll('li').length,4);
    assert.equal(north.querySelector('strike')?.textContent,'Capacités spéciales : Éclat : gagne 5 points.');
  });
});
test('Les partitions gardent leur nœud, leur contenu et leur lien. La mention reste hors fiche',()=>{
  const detail=spoiler('Partitions','<a href="/t55">Voir</a> [Volée]');
  const extra='<a class="mentiontag" href="/u22">@Nord</a> est le plus rapide, il débute le combat.';
  let original;
  replayArchive(9900,990001,(doc,id)=>{
    const html=start+'Climat; Pluie : brouillard.<br>'+label+'Grand instrument à corde (3 partitions);<br>'+detail+'<br>'+extra+end;
    const post=message(doc,html,id);original=post.querySelector('dl');return post;
  },(post,[north])=>{
    assert.equal(north.querySelector('dl'),original);
    assert.equal(original.outerHTML,detail);
    assert.equal(original.closest('li').dataset.fdcState,undefined);
    assert.ok(post.innerHTML.includes(extra));
    assert.equal(north.querySelector('a.mentiontag'),null);
  },{expected:2});
});
test('Deux spoilers consécutifs puis une nouvelle puce gardent leur ordre sans prêter leur état',()=>{
  const detail=spoiler('L’effet varie selon le tour','Bonus [Volée]')+spoiler('L’effet varie selon la lame','Gain [Bloquée]');
  const raw='<br>'+line('Atout',detail)+line('Deuxième jeu',spoiler('Spoiler','Avantage [Imblocable]'));
  check(raw,(post,[north])=>{
    assert.equal(north.dataset.partial,undefined);
    assert.equal(north.querySelectorAll('ul > li').length,2);
    assert.equal(north.querySelectorAll('dl').length,3);
    assert.equal(north.querySelector('li[data-fdc-state]'),null);
    assert.ok(north.innerHTML.includes(detail));
  });
});
for(const [name,bad] of [
  ['spoiler de récit',spoiler('Discussion','Discours')],
  ['spoiler masqué',spoiler('Spoiler','Discours').replace('<dl ','<dl hidden ')],
  ['contenu cité',spoiler('L’effet varie selon le tour','<blockquote>Exemple</blockquote>')]
]){
  test('Une suite douteuse reste native • '+name,()=>{
    const raw='<br>'+line('Jeu',bad)+'<br>'+line('Défense','Gagne deux points.');
    check(raw,(post,[north])=>{
      assert.equal(north.dataset.partial,'1');
      assert.ok(post.innerHTML.includes(raw));
    });
  });
}
test('Une cible nommée dans le pouvoir Vitesse ne devient pas combattante',()=>{
  const targets='<span class="invocation">Étoile</span>, <span class="invocation">Glace</span>.';
  check('<br>'+line('Garde','Gain.')+'<br>'+line('Vitesse','Attaque deux fois sur : '+targets),(post,[north])=>{
    assert.equal(north.dataset.partial,undefined);
    assert.ok(north.innerHTML.includes(targets));
    assert.equal(north.querySelectorAll('li').length,2);
  });
});
test('Une vitesse isolée sans effet garde son intitulé sans statut inventé',()=>{
  check('<br>'+line('Vitesse',''),(post,[north])=>{
    assert.equal(north.dataset.partial,undefined);
    assert.equal(north.querySelector('li')?.dataset.fdcLegacyState,'unknown');
    assert.equal(north.querySelector('li')?.textContent.trim(),'Vitesse :');
  });
});
test('Une description barrée avec validation explicite et pictogramme reste utilisée',()=>{
  const icon='<img class="emojione" alt="♣" src="/carte.png">';
  const raw='<br>'+line('Lame','<br>'+icon+' : <span><strike>Gain.</strike></span> <font color="green">[Fait]</font>')+
    '<br>'+line('Courage','Avantage.');
  check(raw,(post,[north])=>{
    assert.equal(north.dataset.partial,undefined);
    assert.equal(north.querySelector('li')?.dataset.fdcState,'used');
    assert.equal(north.querySelector('strike')?.textContent,'Gain.');
    assert.equal(north.querySelector('img')?.getAttribute('alt'),'♣');
  });
});
test('Le chiffre et la barre du mirage à zéro restent dans la dernière puce',()=>{
  const zero='<span><strike><strong class="bestiaire-nom">Double</strong> : <strong class="vitalité">0</strong> </strike></span>';
  const final='<li class="capacité_spéciale"><em>Élan</em> : Avance.<br>'+zero+'</li>';
  const source='<div class="titre">Combat</div><br>'+actor('Nord')+' (<strong>12</strong> pour la prochaine attaque)<br>'+label+item+final+end;
  replayArchive(9900,990001,source,(post,[north])=>{
    assert.equal(north.dataset.partial,undefined);
    assert.equal(north.querySelectorAll('li').length,2);
    assert.ok(north.innerHTML.includes(zero));
  },{expected:2});
});
