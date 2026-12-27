import {test} from 'node:test';
import assert from 'node:assert/strict';
import {message,preview} from '../helpers.mjs';
import {datedArchive,emptyRegistry,replayArchive,snapshot} from '../archive.mjs';

const {document,hud}=preview(emptyRegistry);
const title='<div class="titre">Combat contre deux groupes</div><br>';
const versus='<div class="combat-séparation">Contre</div><br>';
const label='Vitesse totale de l’équipe';
const speed=value=>'<strong class="vitesse">'+value+'</strong>';
const banner=value=>'<em>'+label+' : '+speed(value)+'</em><br>';
function fighter(name,hp,v,kind='humain',damage=20){
  return '<strong class="'+kind+'">'+name+'</strong> : <strong class="vitalité">'+hp+'</strong><br>'+
    '<span class="bestiaire-champ">Vitesse</span> : '+speed(v)+'<br>'+
    '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">'+damage+'</strong><br>';
}
const alpha=fighter('Alpha',100,190),beta=fighter('Beta',100,305);
const enemy=banner('auto')+fighter('Gamma',100,76);

function check(source,inspect){
  const root=message(document,source),restore=snapshot(root,source);
  const health=[...root.querySelectorAll('.vitalité')].map(n=>n.textContent);
  assert.equal(hud.enhancePost(root),3,source);
  assert.deepEqual([...root.querySelectorAll('[data-fdc] .vitalité')].map(n=>n.textContent),health);
  const teams=[...root.querySelectorAll('[data-fdc-team]')];
  inspect(teams,root);
  const rendered=root.outerHTML;
  assert.equal(hud.enhancePost(root),3);
  assert.equal(root.outerHTML,rendered);
  hud.restore(root);
  restore();
}
function verifyTeam(team,published,total,names,out=[]){
  const res=hud.compare(team);
  assert.equal(res.published,published);
  assert.equal(res.total,total);
  assert.deepEqual(res.members.map(m=>m.name),names);
  assert.deepEqual(res.members.filter(m=>m.out).map(m=>m.name),out);
  assert.equal(team.querySelector('.vitesse').textContent,
    published==='auto'&&total!==null?String(total):published);
  assert.equal(team.dataset.calcul,published!=='auto'?undefined:total===null?'indisponible':'auto');
}
function duel(source,total,names=['Alpha','Beta'],out=[]){
  for(const value of ['auto','918']){
    check(source(value)+versus+enemy,teams=>{
      assert.equal(teams.length,2);
      verifyTeam(teams[0],value,total,names,out);
      verifyTeam(teams[1],'auto',76,['Gamma']);
    });
  }
}

const formula='Vitesse team @Astre : 100+50=150<br><br>';
const allies=fighter('Astre',150,100)+fighter('Soleil',100,70);
const lune=fighter('Lune',100,80);
const named=value=>'Vitesse Lune : '+value+'<br><br>';
const namedTurn=title+formula+allies+versus+named(90)+lune;
const gap=root=>root.querySelector('.fdc-warning-list')?.textContent||'';

test('Un bandeau individuel en tête de tour ne désigne pas le groupe adverse qui le suit',()=>{
  for(const v of [80,90])check(title+formula+named(v)+allies+versus+lune,([team],root)=>{
    assert.equal(team.textContent,'Vitesse Lune : '+v);
    assert.ok(root.textContent.includes('Vitesse team @Astre : 100+50=150'));
    assert.doesNotMatch(gap(root),/Écart à vérifier/);
  });
  check(title+'Vitesse de la team Astre : 150<br>'+allies+versus+named(80)+lune,([team],root)=>{
    verifyTeam(team,'150',170,['Astre','Soleil']);
    assert.match(gap(root),/Vitesse d’équipe · Écart à vérifier/);
  });
});

test('Après Contre, une seule fiche du bon nom permet de signaler son écart sans changer le bandeau',()=>{
  for(const caption of [named(90),'Vitesse de Lune : '+speed(90)+'<br>']){
    check(namedTurn.replace(named(90),caption),([team],root)=>{
      verifyTeam(team,'90',80,['Lune']);
      assert.match(gap(root),/Lune · Écart à vérifier.*vitesse publiée \(90\).*fiche \(80\)/);
      assert.doesNotMatch(gap(root),/Somme|170/);
      assert.ok(root.textContent.includes('Vitesse team @Astre : 100+50=150'));
    });
  }
});

test('Vitesse annoncée avant le titre • un pourcentage peut expliquer la différence sur la fiche',()=>{
  const turn=namedTurn.replace(named(90),named(80)).replace(lune,fighter('Lune',100,120));
  for(const intro of ['Lune augmente sa vitesse de 50%.','<em>Vitesse</em> augmentée de <b>50 %</b>.']){
    check(intro+'<br>'+turn,([team],root)=>{
      verifyTeam(team,'80',120,['Lune']);
      assert.doesNotMatch(gap(root),/Écart à vérifier/);
    });
  }
  check('Lune perd 50 % de ses PV.<br>'+turn,(_,root)=>assert.match(gap(root),/Lune · Écart à vérifier/));
});

test('Une valeur conforme ou une attribution incertaine ne justifie aucune alerte individuelle',()=>{
  for(const source of [
    namedTurn.replace(named(90),named(80)),namedTurn.replace(named(90),named('auto')),
    namedTurn.replace('Vitesse Lune','Vitesse de l’équipe'),namedTurn.replace('Vitesse Lune','Vitesse Nuit'),
    namedTurn.replace('>Soleil<','>Lune<'),namedTurn.replace(lune,fighter('Lune',100,80,'invocation')),
    namedTurn.replace(lune,fighter('Lune',100,'80 (+10%)')),namedTurn.replace(lune,fighter('Lune','K.O.',80)),
    namedTurn.replace(lune,fighter('Lune',100,80,'compagnon')),namedTurn.replace(versus,named(85)+versus),
    title+alpha+versus+named(90)+lune+beta
  ])check(source,(_,root)=>assert.doesNotMatch(gap(root),/Écart à vérifier/,source));
  replayArchive(999,1000,datedArchive(namedTurn,'Dim 31 Déc 2023 - 23:59'),
    root=>assert.doesNotMatch(gap(root),/Écart à vérifier/),{expected:3});
});

// t5861. Le bloc du titre se ferme après le premier acteur, avant son invocation.
const start=value=>'<div>Résumé du tour précédent.<br>'+title+'<em>Vitesse de l’équipe</em> : '+
  speed(value)+'<br>'+alpha+'</div><br>';
test('Une invocation hors du bloc de titre reste membre de son camp, même K.O.',()=>{
  duel(v=>start(v)+fighter('Beta',100,305,'invocation'),495);
  duel(v=>start(v)+fighter('Beta','KO',305,'invocation'),190,['Alpha','Beta'],['Beta']);
  duel(v=>start(v)+fighter('Beta',100,'305 (+20%)','invocation'),null);
  duel(v=>title+'<div>'+banner(v)+alpha+'</div>'+beta,190,['Alpha']);
});
test('Un séparateur ou un autre bandeau après la fermeture arrête le camp',()=>{
  for(const limit of [versus,'<hr>','<span>VS</span>','<div class="bestiaire-séparation"></div>']){
    duel(v=>start(v)+limit+beta,190,['Alpha']);
  }
  check(start('auto')+banner('auto')+beta+versus+enemy,teams=>{
    assert.equal(teams.length,3);
    verifyTeam(teams[0],'auto',190,['Alpha']);
    verifyTeam(teams[1],'auto',305,['Beta']);
    verifyTeam(teams[2],'auto',76,['Gamma']);
  });
});
test('Une limite masquée ou un raccord douteux ne valide pas de sous-total',()=>{
  for(const gap of ['<span hidden>Contre</span>','<hr aria-hidden="true">',
    '<span class="spoiler">VS</span>','Effet inconnu<br>','<span data-fdc-camp>Test</span>']){
    duel(v=>start(v)+gap+beta,null,['Alpha']);
  }
});

// t4734. La liste de malus peut se trouver entre deux fiches, puis après la seconde.
const penalty='<span class="bestiaire-champ important">Malus</span> : <div class="sans_br">'+
  '<ul><br><li class="malus"><em class="convergence-color">Brume</em> : Dégâts réduits de 10%.</li><br></ul></div><br>';
const mixed=(value,gap)=>'<div class="convergence"><h1>Ronde (T2)</h1>'+enemy+versus+
  '<span class="bestiaire-champ">Vitesse des joueurs</span> : '+speed(value)+'<br>'+alpha+'</div>'+gap+beta+
  '<span class="bestiaire-champ">Capacités spéciales</span> : <ul><li class="capacité_spéciale"><em>Feu</em> : Attaque.</li></ul>'+penalty;
test('Les deux joueurs de la Convergence comptent, sans interpréter le contenu des malus',()=>{
  for(const value of ['auto','495','999']){
    check(mixed(value,penalty),([other,players],root)=>{
      verifyTeam(other,'auto',76,['Gamma']);
      verifyTeam(players,value,495,['Alpha','Beta']);
      assert.equal(root.querySelectorAll('li.malus').length,2);
    });
  }
  for(const gap of [penalty.replace('<ul>','<ul hidden>'),penalty.replace('Brume','Contre'),
    penalty.replace('Brume',speed(19)),penalty.replace('class="malus"','class="spoiler"')]){
    check(mixed('auto',gap),([,players])=>verifyTeam(players,'auto',null,['Alpha']));
  }
});
for(const attr of ['hidden','inert','aria-hidden="TRUE"','style="display:none"','style="opacity:0"',
  'style="text-decoration:line-through"','class="spoiler"','class="quote"','data-fdc-ignore']){
  test('Libellé protégé seul ou dans une ligne • '+attr,()=>{
    for(const line of ['<em '+attr+'>'+label+'</em> : '+speed('auto'),
      '<em><span '+attr+'>'+label+'</span> : '+speed('auto')+'</em>']){
      check(title+line+'<br>'+alpha+beta+versus+enemy,(teams,root)=>{
        assert.equal(teams.length,1);
        verifyTeam(teams[0],'auto',76,['Gamma']);
        assert.equal(root.querySelector('.vitesse').textContent,'auto');
      });
    }
  });
}
for(const [state,cases,total] of [
  ['K.O. explicite',['K.O. !','<s>100</s> ➡ KO','<s>100 PV</s> ➡️ K.O.!','<s>100</s> => KO'],305],
  ['PV nuls',['0 points de vie','0/100','0 PV / 100','0 / 1 200 PV','0,0',
    '<s>100</s> → 0 points de vie','<s>100</s> ➔ 0 / 100 PV'],305],
  ['PV indéterminés',['?','0/0','0 / ?','<s>100</s> → ?','<s>100</s> → ...','<s>100</s> → —',
    '<s>100</s> ⇒ ✟','<s>100</s> ➜ (??)','<s>100</s> ➡️ …'],null],
  ['Conditions et variations',['0 (+20/t)','0 si échec','<s>100</s> ➡ KO si échec','15/100 PV'],495]
]){
  test(state+' en mode automatique ou avec total imposé',()=>{
    for(const hp of cases){
      duel(v=>title+banner(v)+fighter('Alpha',hp,190)+beta,total,['Alpha','Beta'],total===305?['Alpha']:[]);
    }
  });
}
test('L’invocation intouchable à zéro conserve son état actif',()=>{
  for(const hp of ['0','0 PV','0 points de vie','140-335=0','0(-404)']){
    duel(v=>title+banner(v)+fighter('Abigaël',hp,0,'invocation',0)+beta,305,['Abigaël','Beta']);
  }
});
