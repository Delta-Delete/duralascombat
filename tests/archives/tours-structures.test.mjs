import {test} from 'node:test';
import assert from 'node:assert/strict';
import {datedArchive,replayArchive} from '../archive.mjs';
import {message} from '../helpers.mjs';

const title = text => '<div class="titre">'+text+'</div><br><br>';
const actor = (who,race='elfe') => '<strong class="'+race+'">'+who+'</strong> : ';
const label = text => '<span class="bestiaire-champ">'+text+'</span>';
const stats = (hp,speed,damage) => '<strong class="vitalité">'+hp+'</strong><br>'+
  label('Vitesse')+' : <strong class="vitesse">'+speed+'</strong><br>'+
  label('Dégâts')+' : <strong class="dégâts">'+damage+'</strong>';
const cap = '<br>'+label('Capacités spéciales')+' : ';
const skill = (name,body='Une description.',state='') =>
  '<li class="capacité_spéciale'+state+'"><em>'+name+'</em> : '+body+'</li>';
const versus = text => '<br><br><div class="combat-séparation">'+text+'</div><br><br>';
const rule = '<br><br><div class="bestiaire-séparation"></div><br>&nbsp;<br>';
const at = (html,inspect,expected=2) => replayArchive(999,1000,html,inspect,{expected});
const refuse = (...cases) => cases.forEach(html=>at(html,null,0));

const fairy = title('[DUEL] Lin CONTRE La fée Iris')+actor('Lin')+stats(451,35,12)+cap+rule+
  'La fée Iris : '+stats(315,34,6)+cap;
const dice = '<br><br>Le 1er dé est pour Lin et le 2eme pour la fée';

test('Duel • le nom nu est confirmé par le titre, les dés restent après la dernière fiche',()=>{
  at(fairy+dice,(p,[left,right])=>{
    assert.equal(left.dataset.personnage,'lin');
    assert.equal(right.dataset.personnage,'la fée iris');
    assert.equal(right.querySelector('.vitalité').textContent,'315');
    assert.equal(p.querySelectorAll('[data-fdc] li,[data-ko],[data-partial]').length,0);
    assert.ok(!right.textContent.includes('dé est pour'));
    assert.ok(p.firstElementChild.textContent.endsWith('le 2eme pour la fée'));
  });
  at(fairy.replace('315','0. K.O.').replace(cap,cap+'- '),(p,[left,right])=>{
    assert.ok(!left.dataset.ko);
    assert.equal(right.dataset.ko,'1');
    assert.equal(right.querySelector('.vitalité').textContent,'0. K.O.');
  });
  refuse(fairy.replace('La fée Iris','Autre adversaire'),fairy.replace('315','0. K.O. si échec'),
    fairy.replace(rule,rule+rule),fairy+dice.replace('Lin','Eva'),fairy+'Une capacité.');
});

const duel = 'Le récit.<hr>'+title('Lin contre Éva [T2]')+'<em>Lin commence le combat</em><br>'+
  'Vitesse de Lin : 35<br>'+actor('Lin')+stats(152,35,12)+cap+'<br><ul>'+skill('Vitesse')+'</ul>'+
  versus('Contre')+'Vitesse de Éva : 25<br>'+actor('Éva','humaine')+
  stats('110 (+10%)',25,'63 (+25%)').replace('bestiaire-champ','bestiaire-chamap')+
  cap+'<br><ul>'+skill('Origine')+skill('Aura')+'</ul>';

test('Duel • ne corriger la coquille du libellé de vitesse qu’entre deux camps vérifiés',()=>{
  at(duel,(p,[left,right])=>{
    assert.ok(p.firstElementChild.textContent.startsWith('Le récit.'));
    assert.equal(p.querySelectorAll('[data-fdc-team]').length,2);
    assert.equal(right.querySelector('.fdc-stats .bestiaire-champ').textContent,'Vitesse');
    assert.equal(right.querySelector('.dégâts').textContent,'63 (+25%)');
    assert.equal(right.querySelector('.vitalité').textContent,'110 (+10%)');
    assert.equal(left.querySelector('li em').textContent,'Vitesse');
    assert.deepEqual([...right.querySelectorAll('li em')].map(n=>n.textContent),['Origine','Aura']);
    assert.equal(p.querySelectorAll('li[data-fdc-state="normal"]').length,3);
  });
  refuse(duel.replace('Éva : 25','Éva : 26'),duel.replace('Vitesse de Lin','Vitesse de Max'),
    duel.replace('bestiaire-chamap','bestiaire-xx'),duel.replace(skill('Aura'),''),duel.replace('<hr>',''));
});

const profile = s => s.replaceAll('span class="bestiaire-champ"','strong class="fiche-champ"').replaceAll('</span>','</strong>');
const panther = title('[AUTO-DUEL] Lin VS Panthère T1')+actor('Lin')+stats(800,60,'188(8%)')+
  rule+actor('Panthère','droïde')+profile(stats('{2 vies}',90,40)+'<br>'+label('Capacités spéciales'))+
  ' Approche furtive : Invisible au premier tour (capture ou apprivoisement).';
const story = rule+'<div class="BDY"><p>Le récit est à part.</p></div>';
const end = panther.replace('T1','T4 - FIN DU COMBAT').replace(rule,'<br>x1 Lasso utilisé'+rule).replace('{2 vies}','{0 vie}');

test('Capture • distinguer le compteur entre accolades, les dégâts et le récit qui suit le second trait',()=>{
  at(panther+story,(p,[left,right])=>{
    assert.equal(left.querySelector('.dégâts').textContent,'188(8%)');
    assert.equal(right.querySelector('[data-fdc-gauge="capture"]').textContent,'{2 vies}');
    assert.equal(right.querySelector('.vitalité'),null);
    assert.equal(right.querySelector('li').dataset.fdcLegacyState,'unknown');
    assert.equal(p.querySelectorAll('[data-fdc-versus]').length,1);
    assert.equal(p.querySelector('.BDY').outerHTML,'<div class="BDY"><p>Le récit est à part.</p></div>');
    assert.ok(!right.contains(p.querySelector('.BDY')));
  });
  at(end,(p,[,right])=>{
    assert.equal(right.querySelector('[data-fdc-gauge]').textContent,'{0 vie}');
    assert.equal(p.querySelectorAll('[data-ko],[data-retired]').length,0);
    assert.ok(p.textContent.includes('x1 Lasso utilisé'));
  });
  refuse(end.replace('x1 Lasso utilisé',''),end.replace(' - FIN DU COMBAT',''),end.replace('{0 vie}','{2 vies}'),
    panther.replace('capture ou apprivoisement','combat')+story,panther.replace('{2 vies}','{0 vie}')+story);
});

const duo = title('[Auto-DOMPTAGE] Lin CONTRE Dragon')+'<em>Le duo commence le tour</em><br>'+
  actor('Dragon','bestiaire-nom')+stats("4 vies Taux d'apprivoisement : 45%",75,29)+cap+'/<br>'+
  '<em>Vitesse de l’équipe : 80</em><br>'+actor('Lin')+stats(900,42,19)+cap+
  '<ul>'+skill('Sceau','Protection.',' inactive')+'/ul&gt;<br>Compagnon:<br>'+
  actor('Aile','abyssal')+stats(345,4513,11)+'<br><hr><br>Dragon attaque Lin et lui fait 29 dégâts.</ul>';

test('Domptage • libérer le compagnon et le bilan de la liste sans recalculer la vitesse publiée',()=>{
  at(duo,(p,[beast,human,ally])=>{
    assert.equal(beast.querySelector('[data-fdc-gauge="apprivoisement"]').textContent,"4 vies Taux d'apprivoisement : 45%");
    assert.equal(beast.querySelector('.vitalité'),null);
    assert.equal(human.querySelector('li').dataset.fdcState,'inactive');
    assert.equal(p.querySelectorAll('[data-fdc] li').length,1);
    assert.equal(ally.dataset.personnage,'aile');
    assert.equal(ally.querySelector('.vitesse').textContent,'4513');
    assert.equal(ally.querySelector('.fdc-role').textContent,'Compagnon:');
    assert.equal(p.querySelector('[data-fdc-team] .vitesse').textContent,'80');
    assert.equal(p.querySelectorAll('ul [data-fdc],[data-fdc] hr').length,0);
    assert.ok(p.firstElementChild.textContent.endsWith('Dragon attaque Lin et lui fait 29 dégâts.'));
    assert.ok(!human.textContent.includes('/ul>'));
  },3);
  refuse(duo.replace('45%','145%'),duo.replace('Compagnon:','Personnage:'),duo.replace('/ul&gt;','/li&gt;'),
    duo.replace('29 dégâts.','12 dégâts.'),duo.replace('Vitesse de l’équipe','Vitesse de Lin'));
});

const rate = title('[Apprivoisement - Auto géré] Drake face à Lin T1')+
  '<em>Drake commence l’affrontement.</em><br>'+actor('Drake','bestiaire-nom')+
  label('Taux de vitalité')+' : '+stats('65%',84,33)+cap+'<br>'+
  skill('Apprivoisement',"Augmente le taux d'apprivoisement.")+versus('Face à')+
  actor('Lin')+stats(452,32,28)+cap+'<ul>'+skill('Soin')+'<br>'+skill('Vitesse')+skill('Aura')+'</ul>';

test('Apprivoisement • conserver le pourcentage et le nœud du juge, avec une capacité puis trois',()=>{
  let original;
  at((doc,id)=>{
    const p=message(doc,rate,id);
    original=p.querySelector('.vitalité');
    return p;
  },(p,[beast,human])=>{
    const gauge=beast.querySelector('[data-fdc-gauge="apprivoisement"]');
    assert.equal(gauge.textContent,'Taux de vitalité : 65%');
    assert.ok(gauge.contains(original));
    assert.equal(beast.querySelector('.vitalité'),null);
    assert.equal(human.querySelector('.vitalité').textContent,'452');
    assert.equal(beast.querySelectorAll('li[data-fdc-state="normal"]').length,1);
    assert.equal(human.querySelectorAll('li[data-fdc-state="normal"]').length,3);
    assert.equal(p.querySelectorAll('[data-ko],[data-partial],[data-retired]').length,0);
  });
  refuse(rate.replace('65%','101%'),rate.replace('65%','65'),rate.replace('Taux de vitalité','Vitalité'),
    rate.replace('Face à','Après'),rate.replace('Apprivoisement</em>','Autre</em>'),rate.replace('face à Lin','face à Aile'));
});

test('Formats • respecter les zones protégées, les statistiques masquées et la limite des archives',()=>{
  for(const sample of [fairy+dice,duel,panther+story,duo,rate]){
    refuse('<blockquote>'+sample+'</blockquote>','[code]'+sample+'[/code]',
      sample.replace('class="vitesse"','hidden class="vitesse"'),
      sample.replace('class="titre"','aria-hidden="true" class="titre"'),
      datedArchive(sample,'Dim 31 Déc 2023 - 23:59'));
  }
});
