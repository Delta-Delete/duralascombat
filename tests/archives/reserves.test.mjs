import { test } from 'node:test';
import assert from 'node:assert/strict';
import { replayArchive } from '../archive.mjs';

// Scènes inventées. Aucune adresse de message réservé n'est nécessaire.
const play=(html,expected,inspect)=>replayArchive(9821,55210,html,inspect,{expected});
const value=(kind,n)=>'<strong class="'+kind+'">'+n+'</strong>';
const label=name=>'<span class="bestiaire-champ">'+name+'</span> : ';
const actor=(name,damage=20)=>value('humain',name)+' : '+value('vitalité',100)+'<br>'+
  label('Vitesse')+value('vitesse',60)+'<br>'+label('Dégâts')+value('dégâts',damage);
const title='<div class="titre">Combat à la jetée</div><br>';
const versus='<div class="combat-séparation">Contre</div>';
const order=name=>'<ul><li class="capacité_spéciale"><em>'+name+'</em> : +'+value('vitesse',4)+'</li></ul>';
const officer=(name,action)=>actor('CAPITAINE '+name,'-')+'<br>'+label('Capacités de CAPITAINE')+order(action);
const duel=title+officer('Soleil','Virage')+versus+officer('Lune','Repli');
const opened=duel.replace('</li></ul>','')+'</li></ul>';
test('Capitaines • les manœuvres gardent leur propriétaire même si la liste ne ferme pas',()=>{
  for(const sample of [duel,opened,duel.replace('</li></ul>','<br>')+'</li></ul>',duel.replace('</ul>','')+'</ul>']){
    play(sample,2,(post,cards)=>{
      assert.deepEqual(cards.map(c=>c.dataset.personnage),['capitaine soleil','capitaine lune']);
      assert.deepEqual(cards.map(c=>c.querySelector('li em').textContent),['Virage','Repli']);
      for(const card of cards){
        assert.equal(card.querySelectorAll('li').length,1);
        assert.equal(card.querySelector('.fdc-head .vitesse').textContent,'60');
        assert.equal(card.querySelector('.fdc-head .dégâts').textContent,'-');
        assert.equal(card.querySelector('li .vitesse').textContent,'4');
        assert.ok(card.textContent.includes('Capacités de CAPITAINE'));
      }
      assert.equal(post.querySelectorAll('[data-fdc-team],[data-ko]').length,0);
      assert.equal(post.querySelectorAll('.combat-séparation').length,1);
    });
  }
});
test('Capitaines • rejeter le modèle isolé, le récit, la séparation ambiguë et les exemples dans le texte',()=>{
  for(const sample of [title+officer('Vent','Amure'),opened.replace('Contre','plus tard'),opened.replace('CAPITAINE Lune','Lune'),
    opened.replace('CAPITAINE Lune','CAPITAINE Soleil'),opened.replace('Combat','Récit'),
    opened.replace('>-<','>50<'),opened.replace('Capacités de CAPITAINE','Exemple'),
    opened.replace('class="combat-séparation"','hidden class="combat-séparation"'),
    opened.replace('Virage','Virage<ul><li>Rappel</li></ul>'),opened.replace(versus,'Exemple à suivre'+versus),
    opened.replace('Virage','<span hidden>Virage</span>'),opened.replace('Virage','<q>Virage</q>')]){
    play(sample,0);
  }
});
const team="Vitesse de l'équipe : "+value('vitesse',60)+'<br>';
const signal='<a class="mentiontag" href="/u9999">@Brume</a> reprend la main et commence le tour !<br><br>';
const counter=value('bestiaire-nom','Totem {Renforcé}')+' : '+value('vitalité','{3 vies}')+'<br>'+order('Ancrage').replace(value('vitesse',4),'4')+'<br>';
const next=actor('Brume')+versus+actor('Sable');
const combat=title+counter+signal+team+next;
test('Totem • l’annonce d’initiative précède un bandeau confirmé ou la prochaine carte',()=>{
  for(const sample of [combat,combat.replace(team,''),combat.replace(signal,'')]){
    play(sample,3,(post,cards)=>{
      assert.equal(cards[0].querySelector('.vitalité').textContent,'{3 vies}');
      assert.equal(cards[0].querySelectorAll('.fdc-head .vitesse,.fdc-head .dégâts').length,0);
      assert.equal(cards[0].querySelectorAll('li').length,1);
      const mention=post.querySelector('a.mentiontag');
      if(mention){
        assert.ok(cards[0].compareDocumentPosition(mention)&4);
        assert.ok(mention.compareDocumentPosition(cards[1])&4);
        assert.equal(mention.closest('[data-fdc]'),null);
      }
      assert.doesNotMatch(post.textContent,/Tour partiellement converti|Lecture partielle/);
    });
  }
});
test('Totem • la prose, le lien masqué et le bandeau sans fiche ne délimitent rien',()=>{
  for(const sample of [combat.replace('+4','+'+value('vitesse',4)),combat.replace('Totem','Stèle'),combat.replace('reprend la main et commence le tour !','raconte la suite.'),
    combat.replace('/u9999','/t9999'),combat.replace('class="mentiontag"','hidden class="mentiontag"'),
    combat.replace(signal,'<blockquote>'+signal+'</blockquote>'),combat.replace(team,team+'Récit.<br>'),
    combat.replace('commence le tour !','commence le tour si elle gagne !'),combat.replace(team,'Vitesse : 50<br>')]){
    replayArchive(9821,55210,sample,(post,cards)=>{
      assert.ok(!cards.some(c=>c.textContent.includes('{3 vies}')));
      assert.ok(post.textContent.includes('{3 vies}'));
    });
  }
});
const colored=(name,n)=>name+' : <font color="#008000">'+n+'</font><br>Vitesse : <font color="#FFFF00">40</font><br>'+
  'Dégâts : <font color="#cc0000">10</font><br>';
const condition='Dé de ralliement : 3 (+1 selon le terrain)';
const reward='Butin : un éclat.';
const old='<div align="center">Début du combat Soleil - Lune</div><br>'+colored('Soleil',70)+
  '<i>Brise :</i> effet.<br><br>VS<br><br>'+colored('Lune',90)+condition+'<br>'+reward+'<br>';
test('Ralliement • la condition reste une ligne sans état, le butin est séparé',()=>{
  play(old,2,(post,cards)=>{
    const row=cards[1].querySelector('li');
    assert.equal(row.dataset.fdcLegacyState,'unknown');
    assert.equal(row.hasAttribute('data-fdc-state'),false);
    assert.equal(row.textContent,condition);
    assert.equal(cards[1].querySelector('.vitesse').textContent,'40');
    assert.equal(cards[1].querySelector('.dégâts').textContent,'10');
    assert.ok(!cards[1].textContent.includes(reward));
    assert.ok(post.textContent.includes(reward));
    assert.doesNotMatch(post.textContent,/Tour partiellement converti|Lecture partielle/);
  });
});
test('Ralliement • un autre intitulé, une condition tronquée ou un butin incertain restent natifs',()=>{
  for(const sample of [old.replace('ralliement','voyage'),old.replace('terrain)','terrain'),old.replace(reward,'Récit.'),
    old.replace(reward,'<span hidden>'+reward+'</span>'),old.replace(condition,'<code>'+condition+'</code>'),
    old.replace('3 (+1','3 (+1 : Vitesse 25'),old+'Un autre passage.']){
    replayArchive(9821,55210,sample,(post,cards)=>{
      assert.ok(!cards.some(c=>c.textContent.includes('selon le terrain')));
      assert.ok(post.textContent.includes('selon le terrain'));
    });
  }
});
test('Réserves • ne jamais activer une citation, du code ou une zone protégée',()=>{
  for(const sample of [duel,opened,combat,old]){
    for(const html of ['<blockquote>'+sample+'</blockquote>','<pre>'+sample+'</pre>',
      '<div class="signature">'+sample+'</div>','[quote]'+sample+'[/quote]'])play(html,0);
  }
});
