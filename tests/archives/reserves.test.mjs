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

const memberSignal=signal.replace('class="mentiontag"','class="mentiontag tooltipstered" rel="nofollow" data-id="9999"');
test('Totem • la mention du thème peut suivre une liste ou trois puces libres',()=>{
  const move='<li class="capacité_spéciale"><em>Effet</em> : agit sur <strong>la cible</strong>.<br></li>';
  for(const grouped of [true,false]){
    const lines=grouped?'<ul>'+move.repeat(4)+'</ul>':move.repeat(3);
    const who=grouped?memberSignal:memberSignal.replace('reprend la main et commence le tour !','commence le tour.');
    const body=title+value('bestiaire-nom','Totem {Garde}')+' : '+value('vitalité','{1 vie}')+'<br>'+lines+'<br>'+who+team+next;
    play(body,3,(post,cards)=>{
      assert.equal(cards[0].querySelectorAll('li').length,grouped?4:3);
      assert.equal(cards[0].querySelector('.vitalité').textContent,'{1 vie}');
      assert.equal(post.querySelector('a.mentiontag').closest('[data-fdc]'),null);
      assert.equal(post.querySelectorAll('[data-fdc-team]').length,1);
      assert.doesNotMatch(post.textContent,/Lecture partielle|Tour partiellement/);
    });
    for(const bad of ['commence le tour sous condition.','commence un autre tour.']){
      const altered=body.replace(who,memberSignal.replace('reprend la main et commence le tour !',bad));
      play(altered,2);
    }
  }
});

const fleetOrder=(n,locked=false)=>'<li class="capacité_spéciale'+(locked?' bloquée':'')+'"><em>Ordre '+n+
  '</em> : effet de '+value(n===3?'vitalité':n===2?'dégâts':'vitesse',n+4)+' sur <strong class="humain">un marin</strong>.</li>';
const fleetOrders=locked=>'<ul>'+[1,2,3,4].map(n=>fleetOrder(n,locked&&n===1)).join('<br>')+'<br><br>';
const fleet=title+'<div align="center">Les navires attendent l’initiative du combat.</div><br>'+team+
  actor('CAPITAINE Aube','-').replace('humain','abyssal')+'<br>'+label('Capacités de CAPITAINE')+fleetOrders(false)+
  versus+'<br>'+team+actor('CAPITAINE Crépuscule','-')+'<br>'+label('Capacités de CAPITAINE')+fleetOrders(true)+
  '<div align="center">Annonce de fin de tour.</div></ul></ul>';
test('Capitaines • deux bandeaux, huit manœuvres, valeurs internes et note finale hors carte',()=>{
  play(fleet,2,(post,cards)=>{
    assert.deepEqual(cards.map(c=>c.querySelectorAll('li').length),[4,4]);
    assert.deepEqual(cards.map(c=>c.querySelector('.fdc-head .dégâts').textContent),['-','-']);
    assert.equal(post.querySelectorAll('[data-fdc-team]').length,2);
    assert.equal(post.querySelectorAll('li .vitalité').length,2);
    assert.equal(post.querySelectorAll('li.bloquée').length,1);
    assert.ok(!cards.some(c=>c.textContent.includes('fin de tour')));
    assert.ok(post.textContent.includes('fin de tour'));
  });
});
test('Capitaines • une fiche dans un effet, une note masquée ou un bandeau isolé ne suffisent pas',()=>{
  for(const bad of [fleet.replace(team,''),fleet.replace('fin de tour','section libre'),
    fleet.replace('effet de ',actor('Intrus')),fleet.replace('align="center">Annonce','hidden align="center">Annonce'),
    fleet.replace('class="vitalité">7','class="vitalité">sept')])play(bad,0);
});
test('Ralliement • les chiffres du butin ne font pas partie de la condition',()=>{
  const line='Butin : +12 pièces et +3 objets.';
  play(old.replace(reward,line),2,(post,cards)=>{
    assert.equal(cards[1].querySelector('li').textContent,condition);
    assert.ok(!cards[1].textContent.includes(line));
    assert.ok(post.textContent.includes(line));
  });
});

const captainLink=(id,name)=>'<a class="mentiontag tooltipstered" href="/u'+id+'" rel="nofollow" data-id="'+id+'">@'+name+'</a>';
const captainTitle='COMBAT &nbsp;'+captainLink(9001,'Aube')+' Vs. &nbsp;'+captainLink(9002,'Crépuscule')+' T.1';
const captainNote='Capitaine Aube commence la traversée.';
const markedFleet=fleet.replace('Combat à la jetée',captainTitle)
  .replace('Les navires attendent l’initiative du combat.','<div style="text-align: left"><br><em>Combat des navires</em> :<br>Choisissez vos ordres.<br></div>')
  .replaceAll(team,"vitesse de l'équipe : "+value('vitesse',' 60 ')+'<br><br>')
  .replaceAll('Ordre 1','Ordre de <strong>'+value('abyssal','la vigie')+'</strong>')
  .replaceAll('Ordre 2','Ordre de '+value('humain','la barre'))
  .replaceAll('Ordre 3','Ordre de <strong>'+value('entomothrope','la garde')+'</strong>')
  .replaceAll('Ordre 4','<strong>Repli</strong>')
  .replace('Annonce de fin de tour.',captainNote);
test('Capitaines • mentions du forum, manœuvres en gras et initiative finale',()=>{
  for(const [html,blocked] of [[markedFleet.replace(' bloquée',''),0],[markedFleet.replace('T.1','T.2'),1]]){
    play(html,2,(post,cards)=>{
      assert.deepEqual(cards.map(c=>c.querySelectorAll('li').length),[4,4]);
      assert.equal(post.querySelectorAll('[data-fdc-team]').length,2);
      assert.equal(post.querySelectorAll('li.bloquée').length,blocked);
      assert.equal(post.querySelectorAll('.titre a.mentiontag').length,2);
      assert.equal(post.querySelectorAll('[data-fdc] a.mentiontag').length,0);
      assert.deepEqual(cards.map(c=>c.querySelector('.fdc-head .dégâts').textContent),['-','-']);
      assert.ok(cards.every(c=>!c.textContent.includes(captainNote)));
      assert.ok(post.textContent.includes(captainNote));
      assert.doesNotMatch(post.textContent,/Lecture partielle|Tour partiellement/);
    });
  }
});
test('Capitaines • refuser les mentions incertaines, les titres de manœuvre ambigus et les notes étrangères',()=>{
  for(const html of [markedFleet.replace('/u9001','/t9001'),markedFleet.replace('9001" rel','9002" rel'),
    markedFleet.replace('@Aube','@Inconnu'),markedFleet.replace(' Vs. ',' et '),markedFleet.replace('T.1','en récit'),
    markedFleet.replace('href','hidden href'),markedFleet.replace('>Repli<','><em>Repli</em><'),
    markedFleet.replace('class="abyssal">la vigie','class="vitalité">la vigie'),
    markedFleet.replace('<strong>Repli','<strong hidden>Repli'),
    markedFleet.replace(captainNote,'Capitaine Intrus commence la traversée.'),
    markedFleet.replace(captainNote,'Capitaine Aube change de rôle.'),
    markedFleet.replace('align="center">'+captainNote,'hidden align="center">'+captainNote),
    '<blockquote>'+markedFleet+'</blockquote>','[quote]'+markedFleet+'[/quote]'])play(html,0);
});
