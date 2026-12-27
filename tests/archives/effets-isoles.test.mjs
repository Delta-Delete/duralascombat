import { test } from 'node:test';
import assert from 'node:assert/strict';
import { datedArchive, replayArchive } from '../archive.mjs';

const title='<div class="titre">Combat dans les plaines</div><br><br>';
const value=(kind,text)=>'<strong class="'+kind+'">'+text+'</strong>';
const label=name=>'<span class="bestiaire-champ">'+name+'</span> : ';
const actor=(name,hp,kind='bestiaire-nom')=>value(kind,name)+' : '+value('vitalité',hp)+'<br>'+
  label('Vitesse')+value('vitesse',41)+'<br>'+label('Dégâts')+value('dégâts',42);
const powers='<br>'+label('Capacités spéciales');
const divider='<br><br><div class="bestiaire-séparation"></div><br><br>';
const note='<span><strike>Pendentif hivernal : effet.</strike></span>';
const first=actor('Nord',71,'nain')+powers+'<br>'+
  '<li class="capacité_spéciale"><em>Élan</em> : effet.</li>'+note;
const leader=actor('Seigneur de guerre Swen’jah',73,'humain');
const rally='- Ralliement Swen’gah : appelle un allié (vie: 52 ; dégâts: 42 ; vitesse: 41) par opposant ';
const shield='<font color="#6ca9ec">[Imblocable]</font>';
const arrows='- Pluie de flèches : lance une salve.';
const list='<i>'+rally+shield+'.<br>'+arrows+'</i>';
const order='<br>Cible Nord<br><br>';
const unit=actor('Pillard Swen’jah 4 (Ralliement)',52,'humain');
const camp='<br><br><div align="center">CONTRE<br>______________<br>TEAM SWEN’JAH</div><br><br>';
const army=title+first+camp+leader+powers+'<br>'+list+order+unit;
const state=li=>li.dataset.fdcState||li.dataset.fdcLegacyState;
const rows=card=>[...card.querySelectorAll(':scope > ul > li')];

test('Swen’jah • deux effets distincts, ordre de ciblage et pendentif barré hors carte',()=>{
  for(const [topic,id] of [[6931,159804],[9438,99994]]){
    replayArchive(topic,id,army,(post,[north,boss,ally])=>{
      assert.deepEqual(rows(north).map(state),['normal']);
      assert.deepEqual(rows(boss).map(state),['shield','unknown']);
      assert.deepEqual(rows(boss).map(li=>li.textContent),[rally+'[Imblocable].',arrows]);
      assert.equal(rows(ally).length,0);
      assert.equal(post.querySelector('strike').outerHTML,'<strike>Pendentif hivernal : effet.</strike>');
      assert.equal(post.querySelector('strike').closest('[data-fdc]'),null);
      assert.equal(boss.nextSibling.nextSibling.data,'Cible Nord');
      assert.equal(post.querySelector('[data-partial]'),null);
    },{expected:3});
  }
});

test('Swen’jah • le texte seul ne vaut aucun état et le marqueur invisible ne vaut aucun bouclier',()=>{
  replayArchive(6931,159804,army.replace(shield,''),(post,[,boss])=>{
    assert.deepEqual(rows(boss).map(state),['unknown','unknown']);
  },{expected:3});
  replayArchive(6931,159804,army.replace('<font ','<font hidden '),post=>{
    assert.equal(post.querySelector('[data-fdc-state="shield"]'),null);
  });
});

test('Swen’jah • sans ordre, porteur ou renfort vérifiables, ne pas rattacher les lignes',()=>{
  for(const body of [
    army.replace('Cible Nord','Cible Ouest'),army.replace('Cible Nord','Cible Nord et autre chose'),
    army.replace('Cible Nord','<span hidden>Cible Nord</span>'),army.replace(order,order+'Butin : os.<br>'),
    army.replace(unit,unit.split('<br>')[0]),army.replace(unit,'<blockquote>'+unit+'</blockquote>'),
    army.replace('Pillard Swen’jah','Autre créature'),army.replace('Seigneur de guerre','Joueur'),
    army.replace(arrows,'- Récit : une histoire.'),army.replace('Pluie de flèches','Butin'),
    army.replace(arrows,arrows+'<br>- Attaque : effet.'),army.replace(list,'<i hidden>'+list.slice(3)),
    '<blockquote>'+army+'</blockquote>'
  ])replayArchive(6931,159804,body,post=>{
    assert.ok(![...post.querySelectorAll('[data-fdc] li')].some(li=>li.textContent.includes('Ralliement Swen’gah')));
    assert.match(post.textContent,/Ralliement Swen’gah/);
  });
});

test('Swen’jah • un deuxième titre sur la même ligne ne donne pas son état au premier',()=>{
  for(const body of [
    army.replace(arrows,arrows+' - Pendentif hivernal : protège le porteur. [Imblocable]'),
    army.replace(arrows,arrows+' Butin : os. [Imblocable]'),
    army.replace(arrows,arrows+' <i>Butin</i> : os. '+shield),
    army.replace(rally,rally+' - Butin : os. '),
    army.replace(rally,rally+' (Butin : os.) ')
  ])replayArchive(6931,159804,body,post=>{
    assert.ok(![...post.querySelectorAll('[data-fdc] li')].some(li=>/Pluie de flèches|Ralliement Swen’gah|Butin/.test(li.textContent)));
    assert.match(post.textContent,/Pluie de flèches/);
    assert.match(post.textContent,/protège le porteur|Butin/);
  });
});

const charge='<i>Charge</i> La première attaque inflige 34 de dégâts.';
const other=actor('Fauve',81);
const group=(hp,crossed=false)=>{
  const pair=actor('Buffle',crossed?0:77)+'<br><br>'+actor('Phacochère',hp)+powers+charge;
  return title+actor('Est',71,'humain')+divider+actor('Zèbre',62)+'<br><br>'+
    (crossed?'<span><strike>'+pair+'</strike></span>':pair)+'<br><br>'+other;
};

test('Charge • délimiter le titre sans deux-points et conserver la description et son état inconnu',()=>{
  for(const [topic,id,hp,crossed] of [[6607,154491,84,false],[6607,154494,0,true],[9732,76518,84,true]]){
    replayArchive(topic,id,group(hp,crossed),(post,cards)=>{
      const [, ,buffalo,boar,last]=cards;
      assert.deepEqual(rows(boar).map(state),['unknown']);
      assert.equal(rows(boar)[0].innerHTML,charge);
      assert.equal(boar.querySelector('.vitalité').textContent,String(hp));
      assert.equal(last.dataset.personnage,'fauve');
      assert.equal(rows(last).length,0);
      assert.equal(Boolean(buffalo.dataset.ko),crossed);
      assert.equal(Boolean(boar.dataset.ko),hp===0);
      assert.equal(Boolean(boar.dataset.retired),crossed&&hp>0);
      assert.equal(post.querySelector('[data-partial]'),null);
    },{expected:5});
  }
});

test('Charge • refuser le récit, le butin et les limites incomplètes ou masquées',()=>{
  const text=group(84);
  for(const body of [
    text.replace('Phacochère','Fauve'),text.replace('>Charge<','>Butin<'),text.replace('>Charge<','>Note<'),
    text.replace('La première','La dernière'),text.replace(charge,charge+' Butin : os.'),
    text.replace(charge,charge+' <i>Butin</i> : os.'),
    group(0,true).replace(charge,charge+' <i>Butin</i> : os.'),
    text.replace(charge,charge+'<br>Récit du groupe.'),text.replace(charge,charge+'<br>'+charge),
    text.replace(charge,'<i hidden>'+charge.slice(3)),text.replace(charge,'<blockquote>'+charge+'</blockquote>'),
    text.replace(other,''),text.replace(other,other.split('<br>')[0]),
    text.replace(other,other.replace('>41<',' hidden>41<')),text.replace(powers,'<br>'),
    '<div class="spoiler">'+text+'</div>'
  ])replayArchive(6607,154491,body,post=>{
    assert.ok(![...post.querySelectorAll('[data-fdc] li')].some(li=>li.textContent.includes('attaque inflige')));
    assert.match(post.textContent,/attaque inflige/);
    if(body.includes('os.')){
      assert.match(post.textContent,/Butin : os\./);
      assert.ok(![...post.querySelectorAll('[data-fdc] li')].some(li=>li.textContent.includes('Butin')));
    }
  });
});

test('Effets isolés • la date limite est celle du message, même sur un sujet ancien',()=>{
  for(const [body,expected] of [[army,3],[group(84),5],[group(0,true),5]]){
    replayArchive(222,9123,datedArchive(body,'Dim 31 Déc 2023 - 23:59'),null,{expected:0});
    replayArchive(222,9124,datedArchive(body,'Lun 1 Jan 2024 - 0:00'),null,{expected});
  }
});
