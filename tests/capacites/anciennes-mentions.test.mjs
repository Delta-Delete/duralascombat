import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';

const title='<div class="titre">Combat</div><br>';
const field=name=>'<span class="bestiaire-champ">'+name+'</span>';
const actor=(name,note='')=>'<strong class="humain">'+name+'</strong> : <strong class="vitalité">80</strong>'+note+'<br>'+
  field('Vitesse')+' : <strong class="vitesse">30</strong><br>'+field('Dégâts')+' : <strong class="dégâts">9</strong><br>';
const label=field('Capacités spéciales')+' : ';
const split='<br><br><div class="combat-séparation">Contre</div><br>';
const duel=(abilities,note='')=>title+actor('Aube',note)+abilities+split+actor('Soir');
const check=(html,inspect,expected=2)=>replayArchive(8467,61233,html,inspect,{expected});

test('Rubrique vide • ne rien inventer pour une réponse isolée, même avec espaces insécables',()=>{
  for(const answer of ['non','0','&nbsp;0','//','/ / /','<br>'+field('Butin')+' : 10 Po'])
    check(duel(label+answer), (post,[first])=>{
      assert.equal(first.querySelectorAll('li').length,0);
      assert.ok(!first.dataset.partial);
      assert.ok(!first.textContent.includes('Butin'));
      if(answer.includes('Butin'))assert.ok(post.textContent.includes('10 Po'));
    });
  for(const text of ['non applicable','0/tour','// Test','Défense : 0/30'])
    check(duel(label+text),post=>assert.ok(post.textContent.includes(text)));
});

test('Bonus par tour • reconnaître les deux montants dans le même effet sans créer un combattant',()=>{
  const ability='<li class="capacité_spéciale utilisée"><em>Seigneur et maître</em> : Une unité gagne '+
    '<span class="dégâts">30</span> dégâts/tour et <span class="vitesse">50</span> vitesse/tour.</li>';
  const between=item=>'<div class="titre">Aube contre Soir</div><br>'+actor('Aube')+item+'<br>'+actor('Soir');
  const list=item=>'<div class="sans_br">'+label+'<ul>'+item+'</ul></div>';
  check(between(list(ability)),(_, [first])=>{
    assert.equal(first.querySelector('li').dataset.fdcState,'used');
    assert.equal(first.querySelector('li .vitesse').textContent,'50');
    assert.equal(first.querySelector('.fdc-stats .vitesse').textContent,'30');
    assert.ok(!first.dataset.partial);
  });
  for(const bad of [ability.replace('vitesse/tour','PV'),ability.replace('Seigneur et maître','Récit'),
    ability.replace('dégâts/tour et','</li><li class="capacité_spéciale">')])
    check(between(list(bad)),(_, [first])=>assert.ok(first.dataset.partial));
});

test('Classes historiques • reconnaître les graphies attestées après le triplet et garder un état inconnu',()=>{
  for(const typo of ['class="capacité_spéciame"','class="capacitè_spéciale"','"capacité_spéciale"=""','classécapacité_spéciale"=""']){
    const row='<li '+typo+'><em>Vitesse</em> : Attaque deux fois.</li>';
    check(duel(label+'<br>'+row),(_, [first])=>{
      assert.equal(first.querySelector('li')?.dataset.fdcLegacyState,'unknown',typo);
    });
    check(duel('<blockquote>'+label+row+'</blockquote>'),(_,cards)=>assert.ok(!cards.some(c=>c.querySelector('li'))));
  }
  check(duel(label+'<br><li class="equipement"><em>Armure</em> : Rouge.</li>'),(_,cards)=>assert.ok(!cards.some(c=>c.querySelector('li'))),1);
});

test('Deux notes de statistiques • garder les classes de couleur et le détail de chaque variation',()=>{
  const gain=' (+<span class="stat-bonus">11</span>/tour)';
  for(const note of [gain+gain,gain+' (-<span class="stat-malus">8</span>/tour)',
    gain+' (-<span class="feu">8</span>/tour)',' (+12/tour (20-8))']){
    check(duel('',note),(_, [first])=>{
      const hp=first.querySelector('.vitalité');
      assert.ok(hp.textContent.includes(note.replace(/<[^>]+>/g,'')));
      if(note.includes('feu'))assert.equal(hp.querySelector('.feu').textContent,'8');
    });
  }
  const bad=gain+' (+<span class="feu">8</span>/tour)';
  replayArchive(8467,61233,duel('',bad),(_,cards)=>assert.ok(!cards.some(c=>c.querySelector('.feu'))));
});

test('Deck • la précision initiale et les deux puces restent sur la carte qui les porte',()=>{
  const rows='<li><em>Deck front combiné :</em> Résiste.</li><br><li><em>And my axe ! :</em> Frappe.</li>';
  const html=title+actor('Aube')+split+actor('Roi des Lames (Hélène)')+label+'5% de dégâts aux alliés, puis 3%/tour<br>'+rows;
  replayArchive(3767,103576,html,(_,cards)=>{
    assert.equal(cards[1].querySelectorAll('li[data-fdc-legacy-state="unknown"]').length,3);
  });
  replayArchive(3767,103576,html.replace('And my axe !','Butin'),(post,cards)=>{
    assert.ok(cards[1].dataset.partial);
    assert.ok(!cards[1].querySelector('li'));
    assert.ok(post.querySelector('li'));
  });
});
