import {test} from 'node:test';
import assert from 'node:assert/strict';
import {datedArchive,replayArchive} from '../archive.mjs';

const value=(kind,text)=>'<strong class="'+kind+'">'+text+'</strong>';
const actor=(kind,name,hp,speed,damage,field='bestiaire-champ')=>
  value(kind,name)+' : '+value('vitalité',hp)+'<br>'+value(field,'Vitesse')+' : '+value('vitesse',speed)+
  '<br>'+value(field,'Dégâts')+' : '+value('dégâts',damage)+'<br>'+value(field,'Capacités spéciales')+' : /';
const start='<div class="titre">[Combat] Nord contre Sud</div><br>'+actor('humain','Nord',125,50,12)+'<br>';
const divider='<div class="combat-séparation">VERSUS</div><br>';
const team='<em>Vitesse de l’équipe: '+value('vitesse',1)+'</em><br><br>';
const foe=actor('entomothrope','Spectre perdu de la Convergence',330,1,66,'fiche-champ');
const full=start+divider+team+foe;

test('Spectre • trois libellés de profil derrière un camp attesté, sans modifier les classes originales',()=>{
  for(const [topic,id,date] of [[6687,156231,'Mer 3 Déc 2025 - 17:00'],[6687,156235,'Lun 1 Jan 2024 - 0:00'],[9184,90042,'']]){
    let labels;
    replayArchive(topic,id,(doc,id)=>{
      const post=datedArchive(full,date)(doc,id);
      labels=[...post.querySelectorAll('.fiche-champ')];
      return post;
    },(post,[ally,enemy])=>{
      assert.equal(ally.dataset.personnage,'nord');
      assert.equal(enemy.dataset.personnage,'spectre perdu de la convergence');
      assert.deepEqual(['vitalité','vitesse','dégâts'].map(k=>enemy.querySelector('.'+k).textContent),['330','1','66']);
      assert.equal(post.querySelector('[data-fdc-team] .vitesse').textContent,'1');
      assert.equal(enemy.querySelectorAll('.fdc-stats .bestiaire-champ').length,2);
      assert.ok(labels.every(n=>n.className==='fiche-champ'));
      assert.ok(!post.querySelector('[data-ko],[data-partial],[data-fdc] img'));
      assert.doesNotMatch(post.textContent,/partiellement converti/);
    },{expected:2});
  }
});

test('Spectre • laisser intact un tour incomplet du 31 décembre 2023',()=>{
  replayArchive(6687,156231,datedArchive(full,'Dim 31 Déc 2023 - 23:59'),null,{expected:0});
});

for(const [reason,html,fiche=false] of [
  ['fiche du répertoire',full,true],
  ['profil cité',start+divider+team+'<div class="profil">'+foe+'</div>'],
  ['copie dans une citation','<blockquote>'+full+'</blockquote>'],
  ['spoiler','<div class="spoiler">'+full+'</div>'],
  ['autre camp absent',divider+team+foe],
  ['autre camp incomplet',full.replace(value('dégâts',12),'12')],
  ['séparateur absent',start+team+foe],
  ['vitesse non attestée',start+divider+foe],
  ['rubrique de profil',full.replace('entomothrope','fiche-champ')],
  ['intitulé libre',full.replace('fiche-champ">Dégâts','fiche-champ">Métier')],
  ['valeur cachée',full.replace('class="dégâts">66','hidden class="dégâts">66')],
  ['dégâts non typés',full.replace(value('dégâts',66),'66')],
  ['suite ambiguë',full+'<br>Notes manuscrites.']
]){
  test('Libellés de profil non repris • '+reason,()=>{
    replayArchive(9184,90041,html,(post,cards)=>{
      assert.ok(cards.every(c=>c.dataset.personnage==='nord'));
      assert.equal(post.querySelectorAll('.fiche-champ').length,reason==='rubrique de profil'?4:3);
    },{fiche});
  });
}
