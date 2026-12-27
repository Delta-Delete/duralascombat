import { test } from 'node:test';
import assert from 'node:assert/strict';
import { datedArchive, replayArchive, snapshot } from '../archive.mjs';
import { message, preview } from '../helpers.mjs';

// Fragments réduits, hors des sujets d'origine. Garder les marqueurs utiles.
const play=(html,expected,inspect)=>replayArchive(9571,89124,html,inspect,{expected});
const rows=card=>card.querySelectorAll(':scope>ul>li').length;
const partial=/Lecture partielle|Tour partiellement/;
const role=(c,name)=>'<strong class="'+c+'">'+name+'</strong>';
const label=name=>'<span class="bestiaire-champ">'+name+'</span> :';
const actor=(name,hp=100)=>name+' : '+role('vitalité',hp)+'<br>'+label('Vitesse')+' '+role('vitesse',90)+'<br>'+label('Dégâts')+' '+role('dégâts',80)+'<br>';
const title='<div class="titre">Traque des ombres - T1</div><br><br>',cap=label('Capacités spéciales');
const line=actor(role('nain','Yvan'));
const enemy=actor(role('bestiaire-nom','Ombre'));
const sep='<br><br>__________<br><br>Contre la Team Ombre<br><br>';
const effects='<i>- Protecteur : Garde <font color="#6ca9ec">[Imblocable]</font>.<br>- Départ : Accélère.<br>- Réveil : Relève.<br>- Retour : Soigne.</i>';
const dashed=title+line+cap+'<br>'+effects+sep+enemy;
test('Tirets • isoler les quatre effets sans emporter l’annonce du camp adverse',()=>{
  play(dashed,2,(post,[first,second])=>{
    assert.deepEqual([rows(first),rows(second)],[4,0]);
    assert.equal(first.querySelectorAll('li[data-fdc-legacy-state="unknown"]').length,3);
    assert.equal(first.querySelector('li[data-fdc-state="shield"] font').textContent,'[Imblocable]');
    assert.match(post.textContent,/__________Contre la Team Ombre/);
    assert.doesNotMatch(first.textContent,/Contre la Team/);
    assert.doesNotMatch(post.textContent,partial);
  });
});
test('Tirets • laisser natifs le récit, la note, les listes et les annonces incomplètes',()=>{
  for(const sample of [dashed.replace('- Retour','- Note'),dashed.replace('- Retour','Retour'),
    dashed.replace('Team','une'),dashed.replace(enemy,'Personne')]){
    play(sample,sample.includes('Personne')?1:2,(post,[first])=>{
      assert.equal(rows(first),0);
      assert.match(post.textContent,partial);
      assert.match(post.textContent,/Retour|Note/);
    });
  }
});
const strike=html=>'<span><strike>'+html+'</strike></span>';
const loot=label('Butin')+' Lot.';
const spoiler='<dl class="codebox spoiler"><dt class="spoiler_title">Spoiler:</dt><dd><div class="spoiler_content hidden" hidden="until-found">Actions possibles.</div></dd></dl>';
const li=html=>'<li class="capacité_spéciale">'+html+'</li>';
const list=li('<strike><em>Furtivité</em> : Choix'+spoiler+'.</strike><br>')+
  ['Cape','Livre','Approche','Hache','Armes','Armure'].map(t=>li('<em>'+t+'</em> : Bonus.')).join('');
const wrap=strike(enemy+loot)+'<br><br>'+enemy.replace('Ombre','Flamme')+loot+'<br><br><div class="combat-séparation">Contre</div><br><br>'+line+cap+'<br><span><strike></strike>'+list+'</span>';
test('Puces • conserver la première capacité barrée, son volet et le combattant barré à PV positifs',()=>{
  const bare=wrap.replace('<span><strike></strike>','').slice(0,-7);
  for(const sample of [wrap,wrap.replace('<strike></strike>',''),bare,wrap.replace(strike(enemy+loot),enemy+loot)]){
    let original;
    play((document,id)=>{
      const post=message(document,sample,id);
      original=post.querySelector('dl');
      return post;
    },3,(post,cards)=>{
      assert.deepEqual(cards.map(rows),[0,0,7]);
      assert.equal(post.querySelectorAll('[data-ko]').length,0);
      assert.equal(cards[0].querySelector('.fdc-head .vitalité').textContent,'100');
      assert.equal(cards[2].querySelector('li strike em').textContent,'Furtivité');
      assert.ok(cards[2].querySelector('li strike dl')===original);
      assert.equal(post.querySelectorAll('dl').length,1);
      assert.doesNotMatch(post.textContent,partial);
    });
  }
});
test('Puces • ne pas déplacer une enveloppe masquée, ambiguë ou contenant une autre fiche',()=>{
  for(const sample of [wrap.replace('<span><strike></strike>','<span>Récit.'),wrap.replace('Furtivité</em>','Furtivité</em>'+enemy),
    wrap.replace('<span><strike></strike>','<span hidden>'),wrap.replace('codebox spoiler','intrus'),
    wrap.replace('<em>Furtivité','<em hidden>Furtivité')]){
    play(sample,2,(post,cards)=>{
      assert.deepEqual(cards.map(rows),[0,0]);
      assert.equal(post.querySelectorAll('dl').length,1);
      assert.ok(!post.querySelector('[data-fdc] dl'));
      assert.match(post.textContent,partial);
    });
  }
});
const rapid='<i>Rapidité</i> : Peut lancer deux attaques sur '+role('naga','Mira')+', '+role('invocation','Auxiliaire {Mira}')+'.';
const speed=title+line+cap+' '+rapid+'<br><br>'+enemy;
test('Rapidité • les cibles en couleur restent dans la ligne, le combattant suivant est distinct',()=>{
  play(speed,2,(post,cards)=>{
    assert.deepEqual(cards.map(rows),[1,0]);
    assert.deepEqual([...cards[0].querySelectorAll('li strong')].map(n=>n.textContent),['Mira','Auxiliaire {Mira}']);
    assert.equal(cards[1].dataset.personnage,'ombre');
    assert.doesNotMatch(post.textContent,partial);
  });
  for(const sample of [speed.replace('Mira}</strong>.','Mira}</strong>'),speed.replace('naga','intrus'),
    speed.replace('sur ', 'sur notre coutume ')]){
    play(sample,2,(post,cards)=>{
      assert.deepEqual(cards.map(rows),[0,0]);
      assert.match(post.textContent,partial);
      assert.equal(post.querySelectorAll('strong.invocation').length,1);
    });
  }
});
const picture='<i><a href="https://i.pinimg.com/originals/ab/cd.jpg" class="postlink" target="_blank" rel="nofollow">Koross V2</a></i> : Bonus. [Imblocable]';
const commander=actor(role('bestiaire-nom','<span class="icon boss" title="{Boss}"></span>Koross, le général aventurier')+' {Classe aventurière}')+cap+
  ' <i>Protection</i> : Bonus.<br><i>Colossal</i> : Bonus.<br>'+strike('<i>Anti-furtif</i> : Bonus.')+'[Imblocable]<br>'+picture+'<br>'+rapid;
const lieutenant=actor(role('bestiaire-nom','Sous-général')+' {Classe magique}')+cap+' '+rapid+'<br>'+spoiler;
const allies=actor(role('elfe','Ehawee'))+'<br>'+role('invocation','Mirage {Ehawee}')+' : '+role('vitalité',1000)+' <br><div class="bestiaire-séparation"></div><br>';
const battle='<div class="titre">[Bataille] L’Armée de Koross - Les Dùralassiens - T1</div><br><br>'+allies+lieutenant+'<br><br>'+commander;
const ko=battle.replace('T1','T3').replace(picture,strike(picture)).replace(lieutenant,strike(lieutenant.replace('100</strong>','0</strong> (-334/t)')));
test('Bataille • distinguer les deux officiers, le mirage et les cibles même au tour barré',()=>{
  for(const sample of [battle,ko]){
    let link;
    play((document,id)=>{
      const post=message(document,sample,id);
      link=post.querySelector('a');
      return post;
    },4,(post,cards)=>{
      const [,mirage,officer,boss]=cards;
      assert.deepEqual(cards.map(rows),[0,0,1,5]);
      assert.equal(mirage.dataset.personnage,'mirage {ehawee}');
      assert.equal(mirage.querySelector('.vitalité').textContent,'1000');
      assert.equal(officer.querySelector('.fdc-role').textContent,'{Classe magique}');
      assert.equal(officer.hasAttribute('data-ko'),sample===ko);
      if(sample===ko)assert.match(officer.querySelector('.vitalité').textContent,/^0 \(-334\/t\)$/);
      assert.equal(boss.querySelector('.fdc-role').textContent,'{Classe aventurière}');
      assert.equal(boss.querySelectorAll('li[data-fdc-state="shield"]').length,2);
      assert.equal(boss.querySelectorAll('li[data-fdc-legacy-state="unknown"]').length,3);
      assert.ok(boss.querySelector('li i a')===link);
      assert.equal(!!link.closest('strike'),sample===ko);
      assert.doesNotMatch(post.textContent,partial);
    });
  }
});
test('Bataille • exclure les faux rôles et conserver le lien inconnu hors carte',()=>{
  for(const sample of [battle.replace('Koross - Les','Test - Les'),battle.replace('Classe magique','Classe inconnue')])play(sample,0);
  play(battle.replace('ab/cd.jpg','ab/cd.png'),4,(post,cards)=>{
    assert.equal(rows(cards.at(-1)),0);
    assert.match(post.textContent,partial);
    assert.equal(post.querySelectorAll('a.postlink').length,1);
    assert.ok(!post.querySelector('[data-fdc] a.postlink'));
  });
});
test('Vitesse des joueurs • ne jamais proposer le sous-total précédant les auxiliaires',()=>{
  const divider='<div class="bestiaire-séparation"></div><br>';
  const partner=actor(role('elfe','Mira'));
  const opposing='<div class="combat-séparation">Contre</div><br>'+enemy;
  for(const published of ['auto','250']){
    const banner=label('Vitesse des joueurs')+' '+role('vitesse',published)+'<br>';
    const start=banner+line+divider;
    const cases=[
      [battle.replace(allies,start+allies+'<hr><br>'),null],
      [ko.replace(allies,start.replace('100</strong>','0</strong>')+allies+'<hr><br>'),null],
      [title+start+partner+actor(role('invocation','Auxiliaire'))+opposing,null],
      [title+start+partner+opposing,180],
      [title+banner+line+opposing,90]
    ];
    for(const [html,total] of cases){
      const {document,hud}=preview();
      const post=message(document,html),restored=snapshot(post);
      hud.enhancePost(post);
      const team=post.querySelector('[data-fdc-team]'),result=hud.compare(team);
      assert.equal(result.published,published);
      assert.equal(result.total,total);
      assert.equal(result.reason,total===null?'limite':'');
      assert.equal(team.querySelector('.vitesse').textContent,published==='auto'&&total!==null?String(total):published);
      if(total===null){
        assert.equal(team.dataset.calcul,published==='auto'?'indisponible':undefined);
        if(published!=='auto')assert.doesNotMatch(post.textContent,/Vitesse d’équipe/);
      }
      hud.restore(post);
      restored();
    }
  }
});

const duelTitle='<div class="titre">[DUEL] Yvan - Érudit - T3</div><br><br>';
const note='A noter :<br>Equipement : retrait du casque (-405 Vita).<br>Consommable : une '+
  '<font color="#17ce68"><strong>potion</strong></font> (+10% par tour)';
const divider='<div class="bestiaire-séparation"></div><br><br>';
const second=actor(role('humain','Érudit'),1).replace(label('Vitesse'),label('Aura')+' '+
  role('aura exaltée','1600 (753+847)')+'<br>'+label('Vitesse'));
const raw='- Affaiblissement : Perte de puissance. [Imblocable]<br>'+
  '- Cumul de dégâts : Les dégâts des joueurs sont cumulés dans l’aura. [Imblocable]<br>'+
  '- Compte à rebours : Fin au cinquième tour. [Imblocable]';
const duelNotes=duelTitle+line+cap+'<br>'+effects.replace('<br>- Retour : Soigne.','')+'<br><br>'+
  note+'<br><br>'+divider+second+cap+'<br>'+raw;

test('Duel • garder les notes hors carte et distinguer le cumul de dégâts de la valeur d’aura',()=>{
  for(const [topic,id,end] of [[6828,157896,'<br><br>___________'],[6828,157904,''],[9351,204203,'']]){
    let potion;
    replayArchive(topic,id,(doc,id)=>{
      const post=message(doc,duelNotes+end,id);
      potion=post.querySelector('font[color="#17ce68"]');
      return post;
    },(post,[a,b])=>{
      assert.deepEqual([rows(a),rows(b)],[3,3]);
      assert.equal(a.querySelectorAll('li[data-fdc-legacy-state="unknown"]').length,2);
      assert.equal(a.querySelector('li[data-fdc-state="shield"] font').textContent,'[Imblocable]');
      assert.equal(b.querySelectorAll('li[data-fdc-state="shield"]').length,3);
      assert.equal(b.querySelector('.vitalité').textContent,'1');
      assert.equal(b.querySelector('.aura').textContent,'1600 (753+847)');
      assert.equal(b.querySelector('.dégâts').textContent,'80');
      assert.ok(!post.querySelector('[data-ko],[data-partial],li[data-fdc-state="normal"]'));
      assert.equal(post.querySelector('font[color="#17ce68"]'),potion);
      assert.match(post.textContent,/A noter.*Equipement.*Consommable.*potion.*Érudit/);
      assert.doesNotMatch(a.textContent+b.textContent,/A noter|Equipement|Consommable|potion|___/);
      assert.match(post.textContent,/État non renseigné/);
      assert.doesNotMatch(post.textContent,partial);
      if(end)assert.match(post.textContent,/___________/);
    },{expected:2});
  }
});

test('Duel • ne pas attribuer l’état voisin à un effet sans marqueur explicite',()=>{
  play(duelNotes.replace('l’aura. [Imblocable]','l’aura.'),2,(_,[,b])=>{
    const middle=b.querySelector('li:nth-child(2)');
    assert.equal(middle.dataset.fdcLegacyState,'unknown');
    assert.equal(middle.dataset.fdcState,undefined);
    assert.equal(b.querySelectorAll('li[data-fdc-state="shield"]').length,2);
  });
});

test('Duel • refuser chaque suite ambiguë sans écarter la liste vérifiée de l’autre camp',()=>{
  for(const [html,bad] of [
    [duelNotes.replace('A noter','Récit'),0],
    [duelNotes.replace('Consommable','Suite'),0],
    [duelNotes.replace('- Départ','- Exemple'),0],
    [duelNotes.replace('dans l’aura','dans la cour'),1],
    [duelNotes.replace('Cumul de dégâts','Dégâts'),1],
    [duelNotes+'<br>Une suite racontée.',1],
    [duelNotes+'<br>________<br>- Suite : exemple.',1]
  ])play(html,2,(post,cards)=>{
    assert.equal(rows(cards[bad]),0);
    assert.equal(rows(cards[1-bad]),3);
    assert.match(post.textContent,partial);
  });
});

test('Duel • laisser la source de 2023 et les citations intactes',()=>{
  replayArchive(9351,204204,datedArchive(duelNotes,'Dim 31 Déc 2023 - 23:59'),null,{expected:0});
  replayArchive(9351,204205,'<blockquote>'+duelNotes+'</blockquote>',null,{expected:0});
});
