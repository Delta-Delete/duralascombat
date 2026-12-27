import assert from 'node:assert/strict';
import {test} from 'node:test';
import {datedArchive,replayArchive} from '../archive.mjs';

// Le texte avalé dans la classe n’existe pas comme capacité dans le DOM.
const hidden='<li class="capacité_spéciale imblocable>&lt;em&gt;Effet absent&lt;/em&gt;&lt;/li&gt;&lt;br /&gt;&lt;span class=">';
const info='<div class="titre2">Butins</div><br>Une récompense.';
const prize='Butin : un objet';
const power=(name,state='')=>'<li class="capacité_spéciale'+state+'"><em>'+name+'</em> : Exemple.</li>';
const start='<div class="titre">L’Antre de la Liche</div><br>';
const br='<br><br>',dash=br+'---'+br;
const mark='<font color="purple">[Invisible]</font>';
const posted=n=>"<em>Vitesse de l'équipe: "+value('vitesse',n)+'</em>'+br;
const value=(kind,n)=>'<strong class="'+kind+'">'+n+'</strong>';
const label=name=>'<span class="bestiaire-champ">'+name+'</span> :';
const body=(hp,speed,damage,invisible=true)=>value('vitalité',hp)+(invisible?' '+mark:'')+'<br>'+
  label('Vitesse')+' '+value('vitesse',speed)+'<br>'+label('Dégâts')+' '+value('dégâts',damage)+' <br>'+
  label('Capacités spéciales');
const ruled=html=>'<span><strike>'+html+'</strike></span>';
const other='<div class="combat-séparation">CONTRE</div>';
const mortal=(name,hp)=>value('thérianthrope',name)+' : '+body(hp,'20 (+10/t)','30 (+10/t)',false)+'<br>'+power('Soutien');
const spoiler=name=>'<dl class="codebox spoiler"><dt class="spoiler_title">'+name+'</dt><dd><div class="spoiler_content hidden" hidden>Exemple.</div></dd></dl>';
const allies=['Aube','Nuit','Jour','Lune'].map(name=>mortal(name,70)).join(br)+br;
const boss=state=>value('bestiaire-nom','La Liche')+' {BOSS} : '+body(260,50,45)+'<br><ul>'+
  power("Cape d'invisibilité",state)+power('Licherie')+'</ul><br>'+label('Butin')+' une rune'+br+spoiler('Apparence');
const zombie=(id,hp)=>value('invocation','Zombie '+id)+' {Invocation de Liche} : '+body(hp,40,30)+'<br>'+power('Retour',' imblocable');
const grave=hp=>value('bestiaire-nom','UnderGrave de la Crypte')+' : '+body(hp,41,20)+' /';
const fairy=hp=>value('bestiaire-nom','Fée zombifiée de la Crypte')+' : '+body(hp,25,0)+'<br>';
const pair=zombie('B',0)+dash+zombie('C',0);
const end=prefix=>'<span><strike>'+prefix+fairy(0)+'</strike>'+hidden+'<strike>'+prize+'</strike>'+br+info+'</li></span>';
function turn(index){
  const down=index===2,rosy=down?ruled(mortal('Rosy','0 (+15/t)')):mortal('Rosy',50);
  const living=(!index?['A']:down?['D','E','F']:['B','C']).map(id=>zombie(id,15)).join(dash);
  const tail=down?end(grave(0)+dash):grave(60)+dash+(index?end(''):fairy(50)+hidden+prize+br+info+'</li>');
  return start+posted(61)+allies+rosy+br+spoiler('Malus')+br+other+br+posted(95)+
    boss(down?' inactive':' active')+dash+(down?ruled(pair)+dash:'')+living+dash+tail;
}
const stamp='Lun 1 Jan 2024 - 0:00';
for(const [i,id] of [166930,167591,168434].entries()){
  test('Liche • conserver les identités, les furtivités et le butin du tour '+(i+1),()=>{
    let marks,locked,prizes,original;
    replayArchive(6960,id,(doc,id)=>{
      const post=datedArchive(turn(i),stamp)(doc,id);
      marks=[...post.querySelectorAll('font')];
      locked=[...post.querySelectorAll('dl')].map(e=>[e,e.outerHTML]);
      prizes=post.querySelector('div.titre2').closest('li');
      original=prizes.outerHTML;
      return post;
    },(post,cards)=>{
      const [lich,...others]=cards.slice(5);
      assert.equal(lich.dataset.personnage,'la liche');
      assert.equal(lich.querySelector('.fdc-role').textContent,'{BOSS}');
      assert.equal(lich.querySelector('li').dataset.fdcState,i===2?'inactive':'normal');
      for(const zombie of others.slice(0,-2)){
        assert.match(zombie.dataset.personnage,/^zombie [a-f]$/);
        assert.equal(zombie.querySelector('.fdc-role').textContent,'{Invocation de Liche}');
        assert.equal(zombie.querySelector('li').dataset.fdcState,'shield');
      }
      assert.equal(marks.length,cards.length-5);
      marks.forEach((n,j)=>{
        assert.ok(cards[j+5].querySelector('.vitalité .fdc-note font')===n);
        assert.equal(n.outerHTML,mark);
      });
      const fairyCard=cards.at(-1);
      assert.equal(fairyCard.dataset.personnage,'fée zombifiée de la crypte');
      assert.equal(fairyCard.querySelector('.vitesse').textContent,'25');
      assert.equal(fairyCard.querySelector('.dégâts').textContent,'0');
      assert.equal(fairyCard.querySelector('li'),null);
      assert.ok(fairyCard.dataset.partial);
      assert.deepEqual([...post.querySelectorAll('.fdc-warning-title')].map(e=>e.textContent),
        ['Fée zombifiée de la Crypte · Balise invalide']);
      assert.deepEqual(cards.filter(c=>c.dataset.ko).map(c=>c.dataset.personnage),[
        ...i===2?['rosy','zombie b','zombie c','undergrave de la crypte']:[],
        ...i?['fée zombifiée de la crypte']:[]
      ]);
      if(i===2)assert.equal(cards[4].querySelector('.vitalité').textContent,'0 (+15/t)');
      assert.deepEqual([...post.querySelectorAll('[data-fdc-team] .vitesse')].map(e=>e.textContent),['61','95']);
      assert.ok(post.contains(prizes)&&!prizes.closest('[data-fdc]'));
      assert.equal(prizes.outerHTML,original);
      assert.ok(!post.textContent.includes('Effet absent'));
      for(const [el,html] of locked)assert.ok(post.contains(el)&&el.outerHTML===html);
    },{expected:[9,10,13][i]});
  });
}

test('Liche • borner la lecture à la bonne adresse et à la date du message',()=>{
  for(const [topic,id,date] of [[6961,166930,stamp],[6960,166931,stamp],[6960,166930,'Dim 31 Déc 2023 - 23:59']]){
    replayArchive(topic,id,datedArchive(turn(0),date),(post,cards)=>{
      assert.ok(!post.querySelector('[data-fdc] font'));
      assert.ok(!post.textContent.includes('Balise invalide'));
      if(date!==stamp)assert.equal(cards.length,0);
    });
  }
});
test('Liche • une ambiguïté conserve les données adverses au format natif',()=>{
  const base=turn(0);
  for(const sample of [
    base.replace(start,'<div class="titre">Un autre combat</div>'),
    base.replace('CONTRE','Récit'),base.replace(other,''),
    base.replace('{BOSS}','{Autre}'),base.replace('La Liche','La Licorne'),
    base.replace(posted(95),''),base.replace(mark,'<font color="purple" hidden>[Invisible]</font>'),
    base.replace(mark,'<font color="purple">[Invisible T2]</font>'),
    base.replace(mark,'<font color="red">[Invisible]</font>'),
    base.replace('>45<','>45 ou 15<'),base.replace('>45<',' hidden>45<'),
    base.replace('Butins','Résumé'),base.replace('Butin : un objet','Attaque : un objet'),
    base.replace('imblocable>&lt;em','autre>&lt;em'),base.replace(prize,'<span hidden>'+prize+'</span>'),
    base.replace(prize,prize+value('vitalité',5)),
    base.replace(hidden,'<li class="capacité_spéciale &lt;em&gt;Autre erreur">'),
    base+hidden+prize+br+info+'</li>'
  ])replayArchive(6960,166930,datedArchive(sample,stamp),post=>{
    assert.ok(!post.querySelector('[data-fdc] font'),sample.slice(-90));
    assert.ok(!post.textContent.includes('Balise invalide'));
    assert.ok(!post.textContent.includes('Effet absent'));
  });
});
test('Liche • ne pas scinder une rayure positive, masquée ou mal délimitée',()=>{
  const base=turn(2);
  for(const damaged of [
    ruled(pair.replace(zombie('C',0),zombie('C',9))),
    ruled(pair.replace('---','Puis il attaque')),
    ruled(pair.replace('Zombie C','Zombie A')),
    ruled(pair.replace('>30<',' hidden>30<')),
    ruled(pair+' Allié à retirer.'),
    ruled(pair).replace('<span>','<span hidden>'),
    '<blockquote>'+ruled(pair)+'</blockquote>'
  ])replayArchive(6960,168434,datedArchive(base.replace(ruled(pair),damaged),stamp),post=>{
    assert.ok(!post.querySelector('[data-personnage="zombie b"],[data-personnage="zombie c"]'),damaged.slice(-80));
    assert.ok(post.querySelector('strike strong.invocation'));
  });
});

test('Liche • conserver intact un butin cité ou sous spoiler',()=>{
  for(const [open,close] of [['<blockquote>','</blockquote>'],['<div class="spoiler">','</div>']]){
    let native,original;
    replayArchive(6960,166930,(doc,id)=>{
      const post=datedArchive(turn(0).replace(hidden,open+hidden)+close,stamp)(doc,id);
      native=post.querySelector('div.titre2').closest('li').parentElement;
      original=native.outerHTML;
      return post;
    },post=>{
      assert.ok(post.contains(native)&&native.outerHTML===original&&!native.closest('[data-fdc]'));
      assert.ok(!post.textContent.includes('Balise invalide'));
      assert.ok(!post.textContent.includes('Effet absent'));
    });
  }
});
