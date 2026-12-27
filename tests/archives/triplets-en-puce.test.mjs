import assert from 'node:assert/strict';
import {test} from 'node:test';
import {datedArchive,replayArchive} from '../archive.mjs';

// Données fictives. Les deux tours réservés n’ont pas d’adresse dans le registre.
const now='Lun 1 Jan 2024 - 00:01',old='Dim 31 Déc 2023 - 23:59';
const val=(kind,text)=>'<strong class="'+kind+'">'+text+'</strong>';
const label=name=>'<span class="bestiaire-champ">'+name+'</span> : ';
const powers=label('Capacités spéciales')+'<br>';
const actor=(name,damage=20,cls='humain',icon='',suffix='')=>val(cls,name)+icon+' : '+val('vitalité',80)+'<br>'+
  label('Vitesse')+val('vitesse',30)+suffix+'<br>'+label('Dégâts')+val('dégâts',damage)+'<br>';
const item=(name,tail='',state='')=>'<li class="capacité_spéciale'+state+'"><em>'+name+'</em> : Texte fictif.'+tail+'</li>';
const versus='<div class="combat-séparation">CONTRE</div><br><br>';
const team=n=>'<em>Vitesse de l’équipe: '+val('vitesse',n)+'</em><br><br>';
const mark=text=>'<span><strike>'+text+'</strike></span>';
const tiers='40% (800) / x2 (45%, 900) / x3 (50%, 1000)';
const title='<div class="titre">Combat fictif</div><br><br>';
const allies=['Aube','Encre','Fauve','Pouce'].map(n=>actor(n)+'<br>').join('');
const group=actor('Porteur',tiers)+item('Feu','<br><br>'+actor('Brume'))+'<br>'+item('Vent','',' utilisée')+
  '<br><br>'+actor('Ciel')+item('Eau');
const manual='<em>Vitesse de l’équipe</em> : '+val('vitesse',90)+'<br><br>';
const combined=title+allies+versus+manual;
const counts=cards=>cards.map(c=>c.querySelectorAll(':scope > ul > li').length);
const speeds=post=>[...post.querySelectorAll('[data-fdc-team] .vitesse')].map(e=>e.textContent);

test('Triplet en fin de puce • garder les dégâts à paliers et les effets sans rubrique',()=>{
  for(const [html,crossed] of [[combined+group,false],[combined+mark(group),true],
    [title+allies+group,false],[combined+group.replace(tiers,'40%'),false]]){
    replayArchive(71,701,datedArchive(html,now),(post,cards)=>{
      assert.deepEqual(counts(cards),[0,0,0,0,1,1,1]);
      const [a,b,c]=cards.slice(-3);
      assert.equal(a.querySelector('.dégâts').textContent,html.includes(tiers)?tiers:'40%');
      assert.deepEqual([a,b,c].map(el=>el.querySelector('li em').textContent),['Feu','Vent','Eau']);
      assert.equal(b.querySelector('li').dataset.fdcState,'used');
      assert.equal(post.querySelectorAll('[data-retired]').length,crossed?3:0);
      assert.equal(post.querySelector('[data-ko],[data-partial]'),null);
      if(html.includes(manual))assert.deepEqual(speeds(post),['90']);
    },{expected:7});
  }
});

const hunt='<font color="red">Malus de terrain fictif.</font><br><br>'+
  '<div class="titre">Aventuriers - Créatures</div><br><br>'+team(60)+actor('Aube')+'<br>'+actor('Encre')+
  '<br><div class="bestiaire-séparation"></div><br><br>'+team(60)+actor('Talos',18,'bestiaire-nom')+
  item('Embrochement','<br><br>'+actor('Stégosaure',12,'bestiaire-nom'))+item('Queue piquante');

test('Traque • exiger les deux groupes et attribuer chaque puce au bon dinosaure',()=>{
  replayArchive(6898,159221,datedArchive(hunt,now),(post,cards)=>{
    assert.deepEqual(counts(cards),[0,0,1,1]);
    assert.deepEqual(cards.slice(-2).map(c=>c.querySelector('li em').textContent),['Embrochement','Queue piquante']);
    assert.deepEqual(speeds(post),['60','60']);
    assert.ok(!post.querySelector('[data-fdc] font,.fdc-warning-title'));
    assert.equal(post.querySelector('font').textContent,'Malus de terrain fictif.');
  },{expected:4});
});

const injury='<i class="icon blessure" title="Blessure en cas de défaite"></i>';
const boost='(+24/tour)';
const mention='Compagnon : invoque un allié fictif.';
const double=title+team(90)+actor('Aube')+powers+item('Terrain')+'<em><br><br>'+actor('Styx',12,'vampire')+
  powers+item('Signe')+item('Machiavel','<br><br>'+mention+'<br><br>'+actor('Faust, majordome infernal',6,'vampire')+powers)+
  item('Arc')+item('Deus Irae','<br><br>'+versus+team(30)+actor('Spinosaure',15,'bestiaire-nom',injury,boost))+
  item('Aura')+'<br>'+item('Vitesse')+'</em>';

test('Compagnon • dégager ensemble les deux fiches, le séparateur et l’icône de blessure',()=>{
  const source=datedArchive(double,now);
  let icon;
  replayArchive(5758,158287,(doc,id)=>{
    const post=source(doc,id);
    icon=post.querySelector('.blessure');
    return post;
  },(post,cards)=>{
    assert.deepEqual(counts(cards),[1,2,2,2]);
    assert.ok(cards[1].querySelector('li:last-child').textContent.includes(mention));
    assert.deepEqual(cards.slice(1).map(c=>c.querySelector('li:last-child em').textContent),['Machiavel','Deus Irae','Vitesse']);
    assert.ok(cards[3].querySelector('.blessure')===icon);
    assert.equal(icon.outerHTML,injury);
    assert.ok(cards[3].querySelector('.fdc-head').textContent.includes(boost));
    assert.deepEqual(speeds(post),['90','30']);
    assert.ok(!post.querySelector('[data-ko],.fdc-warning-title'));
  },{expected:4});
});

test('Triplet en fin de puce • ne pas déplacer un exemple ni compléter une structure incertaine',()=>{
  for(const html of [
    hunt.replace('Texte fictif.','Par exemple.'),hunt.replace('Embrochement','Illustration'),
    hunt.replace(' : Texte fictif.',''),hunt.replace(item('Queue piquante'),''),
    hunt.replace(item('Queue piquante'),'<blockquote>'+item('Queue piquante')+'</blockquote>'),
    hunt.replace('>Stégosaure',' hidden>Stégosaure'),hunt.replace('>Stégosaure','>'),
    hunt.replace(actor('Stégosaure',12,'bestiaire-nom'),'<dl class="spoiler">'+actor('Stégosaure',12,'bestiaire-nom')+'</dl>'),
    hunt.replace(val('dégâts',12),''),hunt.replace(val('dégâts',18),''),
    hunt.replace('bestiaire-séparation','décor'),hunt.replace(team(60),''),
    '<blockquote>'+hunt+'</blockquote>','<div class="spoiler">'+hunt+'</div>',
    'Récit.<br>'+group
  ])replayArchive(71,702,datedArchive(html,now),post=>{
    assert.ok(!post.querySelector('[data-personnage="stégosaure"],[data-personnage="brume"]'),html);
  });
});

test('Compagnon • ne pas ouvrir une seule des deux puces ou déplacer une autre icône',()=>{
  for(const html of [
    double.replace(mention,'Phrase seule.'),double.replace(mention,'Par exemple, '+mention),
    double.replace(versus,''),double.replace(team(30),''),double.replace(item('Aura')+'<br>'+item('Vitesse'),''),
    double.replace('icon blessure','icon boss'),double.replace('cas de défaite','cas de victoire'),
    double.replace(injury,injury.replace('<i ','<i hidden ')),double.replace(val('dégâts',15),''),
    double.replace('>30</strong>'+boost,'>inconnu</strong>'+boost)
  ])replayArchive(5758,158287,datedArchive(html,now),post=>{
    assert.ok(!post.querySelector('[data-fdc] .blessure,[data-personnage="faust, majordome infernal"]'),html);
  });
});

test('Triplet en fin de puce • maintenir les tours antérieurs à 2024',()=>{
  for(const html of [hunt,double,combined+group,combined+mark(group)])
    replayArchive(71,703,datedArchive(html,old),null,{expected:0});
});
