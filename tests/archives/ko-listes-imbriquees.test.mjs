import assert from 'node:assert/strict';
import {test} from 'node:test';
import {replayArchive} from '../archive.mjs';
import {message} from '../helpers.mjs';

// SOC-017. Les exemples sont fictifs. Distinguer une liste qui englobe le
// combattant suivant d'une simple sous-liste de capacités correctement fermée.
const heading=(name,health,kind='humain')=>'<strong class="'+kind+'">'+name+
  '</strong> : <strong class="vitalité">'+health+'</strong>';
const stats='<br><span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">45</strong>'+
  '<br><span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">12</strong>';
const title='<div class="titre">[DUEL] Équipe A contre B</div><br>';
const effect='<li class="capacité_spéciale"><i>Garde</i> : Absorbe 25 points sur 2 tours.</li>';
const detail='<dl class="codebox spoiler"><dt>Détails</dt><dd>Vitesse : 300. Dégâts : 900.</dd></dl>';
const crossed=content=>'<span><strike>'+content+'</strike></span>';
const end='<br><div class="combat-séparation">Contre</div><br>'+heading('Roi',90)+stats;

function turn(extra,lists,shell){
  const allies=Array.from({length:extra},(_,k)=>heading('Allié '+(k+1),65)+stats+'<br><br>');
  const items=lists==='sous-liste'?'<li class="capacité_spéciale">Garde : Griffe<ul>'+effect+'</ul></li>':effect;
  const knocked=name=>crossed(heading(name,'K.O'))+stats+'<br><span class="bestiaire-champ">Capacités spéciales</span> : '+
    '<ul>'+items+(lists==='ouvertes'?'':'</ul>')+'<br>'+detail+'<br><br>';
  const auxiliary=heading('Écho','Désinvoqué','invocation');
  return title+heading('Aube',100)+stats+'<br><br>'+allies.join('')+knocked('Lune')+knocked('Orme')+
    (shell?crossed(auxiliary):'<strike>'+auxiliary+'</strike>')+stats+end;
}

for(const [lists,shell] of [['fermées',true],['sous-liste',true],['fermées',false],['ouvertes',true],['ouvertes',false]]){
  test('Arène • capacités '+lists+', auxiliaire '+(shell?'avec':'sans')+' enveloppe',()=>{
    for(const n of [6,9]){
      let details;
      replayArchive(9771,150000+n,(doc,id)=>{
        const post=message(doc,turn(n,lists,shell),id);
        details=[...post.querySelectorAll('dl')].map(node=>[node,node.outerHTML]);
        return post;
      },(post,cards)=>{
        for(const [node,markup] of details){
          assert.ok(post.contains(node));
          assert.equal(node.outerHTML,markup);
        }
        // Une correction future peut compléter le rendu. En attendant,
        // conserver chaque valeur native et une alerte en cas de doute.
        assert.ok(cards.length>=n+2&&cards.length<=n+5);
        assert.equal(post.querySelectorAll('.vitalité').length,n+5);
        assert.equal(post.querySelectorAll('.vitesse').length,n+5);
        assert.equal(post.querySelectorAll('.dégâts').length,n+5);
        assert.equal([...post.querySelectorAll('.vitalité')].filter(v=>v.textContent==='K.O').length,2);
        assert.match(post.textContent,/Désinvoqué/);
        assert.ok(!post.querySelector('[data-fdc-team]'));
        for(const card of cards){
          assert.equal(card.hasAttribute('data-ko'),['lune','orme'].includes(card.dataset.personnage));
          assert.equal(card.querySelector('.vitesse').textContent,'45');
          assert.equal(card.querySelector('.dégâts').textContent,'12');
        }
        if(lists!=='ouvertes'&&shell)assert.equal(cards.length,n+5);
        if(cards.length<n+5)assert.match(post.querySelector('[data-fdc-legend]').textContent,/partiellement converti/i);
      });
    }
  });
}
