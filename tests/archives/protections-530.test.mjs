import {test} from 'node:test';
import assert from 'node:assert/strict';
import {datedArchive,replayArchive} from '../archive.mjs';
import {registry} from '../helpers.mjs';

const value=(kind,text)=>'<strong class="'+kind+'">'+text+'</strong>';
const label=name=>'<span class="bestiaire-champ">'+name+'</span> : ';
const head=(kind,name,hp)=>value(kind,name)+' : '+value('vitalité',hp);
const player=(kind,name)=>head(kind,name,250)+'<br>'+label('Vitesse')+value('vitesse',80)+'<br>'+
  label('Dégâts')+value('dégâts',30)+'<br>';
const spell=(name,text,extra='')=>'<li class="capacité_spéciale'+extra+'"><em>'+name+'</em> : '+text+'</li>';
const created=spell('Mirage','Crée une image rémanente du personnage.');
const cardList=c=>[...c.querySelectorAll(':scope > ul > li')];
const image=c=>c.querySelector('.fdc-art img')?.src;
const checkDouble=(copy,hp)=>{
  assert.equal(copy.dataset.healthOnly,'1');
  assert.equal(copy.querySelector('.vitalité').textContent,hp);
  assert.equal(copy.querySelector('.vitesse,.dégâts,.fdc-art,img'),null);
};
const capture='<h1 class="titre">Capture de Bulette (T1)</h1><br>'+player('bestiaire-nom','Bulette')+
  '<br><div class="combat-séparation">Contre</div><br><br>'+player('bestiaire-nom humain','Corbeau')+
  '<div class="sans_br">'+label('Capacités spéciales')+'<ul><br>'+created+'<br></ul></div><br><br>'+
  head('invocation','Image rémanente de <span class="humain">Corbeau</span>',1000);
test('Capture • distinguer le joueur Corbeau, son image et la Bulette',()=>{
  replayArchive(4238,114010,capture,(post,[beast,owner,copy])=>{
    assert.ok(image(beast));
    assert.match(image(owner),/corbeau-joueur\.webp/);
    assert.ok(owner.querySelector('.fdc-head > strong.bestiaire-nom.humain'));
    assert.equal(cardList(owner).length,1);
    checkDouble(copy,'1000');
    assert.equal(cardList(copy).length,0);
    assert.equal(copy.querySelector('strong.invocation > span.humain').textContent,'Corbeau');
    assert.equal(post.querySelector('[data-ko],.fdc-warning-title'),null);
  },{data:registry,expected:3});
});
test('Capture • un rôle contradictoire ne suffit pas à reconnaître Corbeau',()=>{
  const changed={...registry,portraits:registry.portraits.map(p=>p.forumId==='689'?{...p,forumId:'999'}:p)};
  for(const [topic,id,html,data] of [[4239,114010,capture,registry],[4238,114011,capture,registry],
    [4238,114010,capture.replace('>Bulette<','>Ours<'),registry],[4238,114010,capture,changed]]){
    replayArchive(topic,id,html,(_,[,owner])=>{
      assert.equal(owner.dataset.personnage,'corbeau');
      assert.equal(image(owner),undefined);
    },{data});
  }
  replayArchive(4238,114010,capture.replace('bestiaire-nom humain','bestiaire-nom'),(_,[,owner])=>{
    assert.match(image(owner),/corbeau\.webp/);
  },{data:registry,expected:2});
});
test('Capture • la mention colorée seule ne crée pas une invocation',()=>{
  for(const html of [capture.replace('>Mirage<','>Vol<'),capture.replace('Crée','Observe'),
    capture.replace('span class="humain"','span class="humain" hidden'),capture.replace('Corbeau</span>','Inconnu</span>'),
    capture+'<br>Vitesse : 200',capture+'<br>Suite du récit.']){
    replayArchive(4238,114010,html,(post,cards)=>{
      assert.ok(!cards.some(c=>c.dataset.healthOnly));
      assert.ok(post.textContent.includes('Image rémanente de'));
    });
  }
});
const rule='<div align="center">__________________</div>';
const enemy=player('bestiole','Kirin 1');
const apparition=(hp,dead=false)=>'<div class="titre">Combat (T2)</div><br>'+player('géant','Holith')+
  label('Capacités spéciales')+'<br>'+created+'<br><br>'+
  head('invocation',dead?"<span><strike>Image d'Holith</strike></span>":"Image d'Holith",hp)+(dead?' KO':'')+
  '<br>'+spell('Mirage',"Subit toutes les attaques à l'encontre de son porteur.",' active')+'<br><br>'+rule+'<br>'+
  enemy+player('bestiole','Kirin 2');
test('Mirage • préserver le séparateur centré et les pertes publiées, y compris le zéro barré',()=>{
  for(const [id,pv,dead] of [[163693,'565',false],[164470,'570',false],[164472,'170 (570-400)',false],[164475,'0 (170-200)',true]]){
    replayArchive(7156,id,apparition(pv,dead),(post,[owner,copy,first,second])=>{
      assert.equal(copy.dataset.personnage,"image d'holith");
      assert.deepEqual([owner,copy,first,second].map(c=>cardList(c).length),[1,1,0,0]);
      assert.equal(cardList(copy)[0].dataset.fdcState,'normal');
      checkDouble(copy,pv+(dead?' KO':''));
      assert.equal(copy.hasAttribute('data-ko'),dead);
      assert.equal(!!copy.querySelector('strong.invocation strike'),dead);
      assert.equal(post.querySelector('div[align="center"]').outerHTML,rule);
      assert.equal(post.querySelector('.fdc-warning-title'),null);
      assert.ok(image(owner)&&image(first)&&image(second));
    },{data:registry,expected:4});
  }
});
test('Mirage • refuser calcul douteux, propriétaire absent et séparateur sans adversaire',()=>{
  const source=apparition('170 (570-400)');
  for(const html of [source.replace('170 (570-400)','170 (gain de 20)'),source.replace('170 (570-400)','0 (570-400)'),
    source.replace(created,''),source.replace("d'Holith","d'Aube"),source.replace('Subit','Imagine'),
    source.replace('class="invocation"','class="invocation compagnon"'),
    source.replace('class="vitalité">170','class="vitalité vitesse">170'),
    source.replace(rule,rule.replace('align','hidden align')),source.replace(rule,'<div align="center"><b>____________</b></div>'),
    source.replace(rule,'<div align="center">_______________ puis</div>'),source.slice(0,source.indexOf(rule)+rule.length),
    apparition('23 (170-200)',true),apparition('170 (570-400)').replace('400)</strong>','400)</strong> KO')]){
    replayArchive(7156,164472,html,(post,cards)=>{
      assert.ok(!cards.some(c=>c.dataset.healthOnly));
      assert.ok(post.textContent.includes('Image d'));
      if(cards.length)assert.match(post.textContent,/partiel/i);
    });
  }
});

const divider='________________________';
const manual='Vitesse des Kirins : '+value('vitesse',600);
const announced=(hp,breaks)=>apparition(hp).replace(rule,divider+'<br>'.repeat(breaks)+manual+'<br>');
test('Mirage • le bandeau adverse garde sa valeur publiée et son séparateur texte',()=>{
  for(const [id,hp,breaks,total] of [[166838,'869',3,160],[167170,'863',2,600]]){
    replayArchive(7333,id,announced(hp,breaks).replace('600',String(total)),(post,[owner,copy,first,second])=>{
      checkDouble(copy,hp);
      assert.deepEqual([owner,copy,first,second].map(c=>cardList(c).length),[1,1,0,0]);
      const banner=post.querySelector('[data-fdc-team]');
      assert.equal(banner.textContent,'Vitesse des Kirins : '+total);
      assert.equal(banner.hasAttribute('data-calcul'),false);
      const nodes=[...copy.parentNode.childNodes];
      assert.deepEqual(nodes.slice(nodes.indexOf(copy)+1,nodes.indexOf(banner)).map(n=>n.data||n.localName),
        ['br','br',divider,...Array(breaks).fill('br')]);
      assert.ok(banner.compareDocumentPosition(first)&4);
      const warnings=[...post.querySelectorAll('.fdc-warning-title')].map(n=>n.textContent);
      assert.deepEqual(warnings,total===160?[]:['Vitesse d’équipe · Écart à vérifier']);
    },{data:registry,expected:4});
  }
});
test('Mirage • une annonce isolée, dissimulée ou ambiguë ne valide pas le camp adverse',()=>{
  const source=announced('869',2);
  for(const html of [source.replace(divider,'_______'),source.replace(divider,divider+' suite'),
    source.replace('des Kirins','du voyage'),source.replace('600','auto'),source.replace('600','600 (+5)'),
    source.replace('600','<s>600</s>'),source.replace('class="vitesse">600','hidden class="vitesse">600'),
    source.replace(manual,'<blockquote>'+manual+'</blockquote>'),source.replace(manual,manual+'<br>Note'),
    source.slice(0,source.indexOf(enemy)),source.replace(created,''),source.replace("d'Holith","d'Aube"),
    source.replace('Subit','Imagine')]){
    replayArchive(7333,166838,html,(post,cards)=>{
      assert.ok(!cards.some(c=>c.dataset.healthOnly));
      assert.ok(post.textContent.includes('Image d'));
    });
  }
});

test('Mirage • la nouvelle borne tient compte de la date du tour',()=>{
  for(const [date,expected] of [['Dim 31 Déc 2023 - 23:59',0],['Lun 1 Jan 2024 - 0:00',4]])
    replayArchive(7333,166838,datedArchive(announced('869',2),date),null,{expected});
});
