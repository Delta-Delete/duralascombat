import assert from 'node:assert/strict';
import {test} from 'node:test';
import {replayArchive} from '../archive.mjs';
import {message} from '../helpers.mjs';

const title = '<div class="titre">[DUEL] Nord contre Sud</div><br>';
const vs = '<br><br><div class="combat-séparation">Contre</div><br><br>';
const old = '<br><br><div class="bestiaire-séparation"></div><br><br>';
const caption = s => '<span class="bestiaire-champ">'+s+'</span>';
const stats = '<br>'+caption('Vitesse')+' : <strong class="vitesse">90</strong><br>'+
  caption('Dégâts')+' : <strong class="dégâts">27</strong>';
const hp = (name, value='105') => '<strong class="humain">'+name+'</strong> : <strong class="vitalité">'+value+'</strong>';
const actor = (name,value) => hp(name,value)+stats;
const cap = '<br>'+caption('Capacités spéciales')+' : ';
const skill = s => '<li class="capacité_spéciale">'+s+'</li>';
const row = s => '<span><strike>'+s+'</strike></span>';
const mirror = '<strong class="bestiaire-nom">Mirage</strong> : <strong class="vitalité">25</strong>';
const play = (body, expected, check) => replayArchive(9777, 55555, title+body+vs+actor('Sud'), check, {expected});
const complete = root => assert.doesNotMatch(root.textContent,/Lecture partielle|partiellement converti|Fiche non convertie/i);

for (const tag of ['strong','span class="humain"']){
  test('Intitulés du duel en '+tag+' confirmés par deux valeurs typées',()=>{
    const body=actor('Nord').replace(/<span class="bestiaire-champ">(.*?)<\/span>/g,'<'+tag+'>$1</'+tag.split(' ')[0]+'>');
    play(body,2,(post,cards)=>{
      complete(post);
      assert.equal(cards[0].querySelector('.vitesse').textContent,'90');
    });
  });
}
test('Titre de statistique isolé ou masqué, aucun déclenchement',()=>{
  const text=actor('Nord').replace(caption('Vitesse'),'<strong hidden>Vitesse</strong>');
  replayArchive(9777,55555,title+text,null,{expected:0});
});
test('Le lien du nom reste actif et l’ancre du second nom garde son identifiant',()=>{
  const link='<a href="https://www.lemondededuralas.org/t173-regles#duel">Nord</a>';
  const anchor='<span class="bestiaire-nom" id="cible">Sud</span>';
  const named=s=>s+' : <strong class="vitalité">100</strong>'+stats;
  let before,clicks=0;
  replayArchive(9777,55555,(doc,id)=>{
    const post=message(doc,title+named(link)+vs+named(anchor),id);
    before=post.querySelector('a');
    before.addEventListener('click',e=>{e.preventDefault();clicks++});
    return post;
  },(post,cards)=>{
    assert.equal(cards[0].querySelector('a'),before);
    before.click();assert.equal(clicks,1);
    assert.equal(cards[1].querySelector('#cible').textContent,'Sud');
  },{expected:2});
});
test('Une valeur d’aura seule barrée reste barrée sans retrait du joueur',()=>{
  play(hp('Nord')+'<br>'+caption('Aura')+' :'+row(' <strong class="aura">23</strong>')+stats,2,(post,[n])=>{
    assert.equal(n.querySelector('.aura strike').textContent,'23');
    assert.equal(n.dataset.ko,undefined);
    assert.equal(n.dataset.retired,undefined);
  });
});
for (const note of ['<font color="#ce0bff">Non Paralysée</font>','<font color="red">-120/tour</font> [Paralysé]','<strong class="vampire">-400/tour</strong>']){
  test('L’annotation de PV reste lisible '+note,()=>{
    play(hp('Nord')+' '+note+stats,2,(post,[n])=>{
      assert.equal(n.querySelector('.vitalité').textContent,'105 '+note.replace(/<[^>]+>/g,''));
      assert.equal(n.querySelector('.vitesse').textContent,'90');
    });
  });
}
test('La vitesse vide et le malus suivant restent distincts et ne donnent aucun total',()=>{
  const body='<em>Vitesse totale de l’équipe : <strong class="vitesse">auto</strong></em><br>'+actor('Nord').replace('90</strong>','</strong> (-54/tour)');
  play(body,2,(post,[n])=>{
    assert.equal(n.querySelector('.vitesse').textContent,'? (-54/tour)');
    assert.equal(post.querySelector('[data-fdc-team] .vitesse').textContent,'auto');
    assert.equal(post.querySelector('[data-fdc-team]').dataset.calcul,'indisponible');
  });
});
test('Un séparateur de préambule reste distinct de la vraie opposition',()=>{
  replayArchive(9777,55555,title+'Nord commence.'+old+actor('Nord')+old+actor('Sud'),post=>{
    complete(post);assert.equal(post.querySelectorAll('[data-fdc-rule]').length,2);
  },{expected:2});
});
test('Un couple nom et KO barré garde les deux statistiques en dehors de la barre',()=>{
  play(actor('Nord')+'<br>'+row(hp('Écho','K.O')+' (+50/t)')+stats,3,(post,cards)=>{
    const n=cards[1];assert.equal(n.dataset.ko,'1');assert.equal(n.querySelector('.vitesse').textContent,'90');
    assert.match(n.querySelector('.vitalité').textContent,/K.O \(\+50\/t\)/);
    complete(post);
  });
});
test('Le compagnon barré garde son rôle au lieu de prendre celui de son maître',()=>{
  const partner=actor('Lune','0').replace(' : '," Compagnon d’Holy : ");
  play(actor('Nord')+'<br>'+row(partner),3,(post,cards)=>{
    assert.match(cards[1].querySelector('.fdc-role').textContent,/Compagnon d’Holy/);
    assert.equal(cards[1].dataset.ko,'1');complete(post);
  });
});
for(const value of ['<strongclass="vitalité">0','<strong class="vitalité">0/strong&gt;']){
  test('Triplet KO complet dans une balise mal fermée '+value,()=>{
    const bad=actor('Ouest').replace('<strong class="vitalité">105</strong>',value)+(value.includes('strongclass')?'</strongclass="vitalité">':'</strong>');
    play(actor('Nord')+'<br>'+row(bad),3,(post,cards)=>{
      assert.equal(cards[1].dataset.ko,'1');
      assert.equal(cards[1].querySelector('.vitalité').textContent,'0');complete(post);
    });
  });
}
test('Le butin du second combattant suit la liste barrée et garde son propre style',()=>{
  const target=actor('Ouest','0').replace('class="humain"','class="bestiaire-nom"');
  const end='<div class="sans_br"><strike>'+cap.slice(4)+'</strike><ul><strike><br>'+skill('<em>Don</em> : pouvoir')+
    '</strike><br><li><u>Butin ?</u> x30 minerais de fer + 10 points de faction</li></ul></div>';
  play(actor('Nord')+'<br><span><strike>'+target+'<br></strike>'+end+'</span>',3,(post,cards)=>{
    assert.match(cards[1].querySelector('[data-fdc-loot-item]').textContent,/30 minerais/);
    assert.equal(post.textContent.split('30 minerais').length,2);
  });
});
const summon='<em>Mirage</em> : Crée une image rémanente du personnage.';
const effect='<em>Mirage</em> : Subit les dégâts à la place de Nord.';
test('Le Mirage et son effet restent distincts des deux combattants',()=>{
  const main=actor('Nord')+cap+'<br>'+skill(summon)+'<br><br>'+mirror+cap+'<br>'+skill(effect);
  play(main,3,(post,cards)=>{
    complete(post);assert.equal(cards[1].dataset.fdcEffect,'auxiliaire');
    assert.match(cards[1].textContent,/Subit les dégâts/);assert.doesNotMatch(cards[0].textContent,/Subit les dégâts/);
  });
});
for(const [start,end] of [['<blockquote>','</blockquote>'],['<span hidden>','</span>'],['<span style="display:none">','</span>']]){
  test('Un Mirage masqué ou cité ne donne aucune preuve '+start,()=>{
    const main=actor('Nord')+cap+'<br>'+skill(start+summon+end)+'<br><br>'+mirror;
    replayArchive(9777,55555,title+main+vs+actor('Sud'),post=>{
      assert.equal(post.querySelectorAll('[data-fdc][data-personnage="mirage"]').length,0);
      assert.ok(post.querySelector('[hidden],blockquote,[style="display:none"]'));
    });
  });
}
test('Une ligne illisible ne fait pas interpréter le contenu d’une balise cassée',()=>{
  const text=hp('Repère','0/strong&gt;<br>Note sans vitesse')+'<br>';
  play(actor('Nord')+'<br>'+row(text),2,post=>{
    assert.match(post.textContent,/0\/strong>Note sans vitesse/);
  });
});
test('Une rubrique sans auteur entre plusieurs alliés et le camp adverse reste autonome',()=>{
  const marked=(label,cls)=>actor(label).replace('class="humain"','class="'+cls+'"').replace(' : ',' (allié) : ');
  const card=marked('Nord','humain')+'<br><br>'+marked('Ouest','humain')+'<br><br>'+marked('Poupée','invocation');
  const powers=skill('<em>Carte</em> : magie')+skill('<em>Robe</em> : magie');
  replayArchive(5578,135401,title+card+cap+'<br>'+powers+vs+marked('Sud','humain'),(post,cards)=>{
    const group=post.querySelector('[data-fdc-powers]');
    assert.ok(group);
    assert.equal(group.querySelectorAll('li[data-fdc-state]').length,2);
    assert.ok(!cards.some(n=>n.contains(group)||n.querySelector('li')));
    assert.match(post.textContent,/Attribution non précisée/);
    complete(post);
  },{expected:4});
});
