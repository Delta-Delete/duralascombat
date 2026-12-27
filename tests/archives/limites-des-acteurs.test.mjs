import assert from 'node:assert/strict';
import {test} from 'node:test';
import {replayArchive} from '../archive.mjs';
import {message} from '../helpers.mjs';

const title='<div class="titre">Combat</div><br>';
const divider='<div class="combat-séparation">Contre</div>';
const vs='<br>'+divider+'<br>';
const label=value=>'<span class="bestiaire-champ">'+value+'</span> : ';
const value=(type,text)=>'<strong class="'+type+'">'+text+'</strong>';
const name=(who,hp=405,kind='humain')=>value(kind,who)+' : '+value('vitalité',hp);
const stats=label('Vitesse')+value('vitesse',98)+'<br>'+label('Dégâts')+value('dégâts',40);
const actor=(...args)=>name(...args)+'<br>'+stats;
const bar=html=>'<span><strike>'+html+'</strike></span>';
const skills='<br>'+label('Capacités spéciales');
const item=(more='',description='Garde')=>'<li class="capacité_spéciale"><em>'+description+'</em> : Bloque un coup.'+more+'</li>';
const start=title+actor('Vent')+vs;
const check=(src,names,extra)=>replayArchive(9731,970701,src,(post,cards)=>{
  assert.deepEqual(cards.map(c=>c.querySelector('.fdc-head > strong').textContent.trim()),names);
  assert.ok(!post.querySelector('li [data-fdc],.spoiler [data-fdc]'));
  assert.ok(![...post.querySelectorAll('.fdc-warning-title')].some(n=>/Tour partiellement|Fiche non convertie/.test(n.textContent)));
  extra?.(post,cards);
},{expected:names.length});

test('Animal après la description d’un effet, séparé du texte du propriétaire',()=>{
  const src=start+actor('Lune')+skills+item('<br><br>'+actor('Griffe',54,'familier'));
  check(src,['Vent','Lune','Griffe'],(post,[,owner,pet])=>{
    assert.equal(owner.querySelector('li').textContent,'Garde : Bloque un coup.');
    assert.equal(pet.querySelector('.vitalité').textContent,'54');
    assert.equal(post.querySelectorAll('li').length,1);
  });
});

test('Une opposition clôt une liste de capacités restée ouverte',()=>{
  const src=title+actor('Vent')+skills+'<ul>'+item()+'<br>'+divider+'<br>'+actor('Lune')+'</ul>';
  check(src,['Vent','Lune'],(post,[first])=>{
    assert.equal(first.querySelectorAll('li').length,1);
    assert.ok(!post.querySelector('ul .combat-séparation'));
  });
});

test('Capacité mal orthographiée entre une initiative et une opposition, état inconnu',()=>{
  const src=title+item('<br><em><a class="mentiontag" href="/u12">@Vent</a> commence le combat.</em><br>'+actor('Vent')+'<br>')+
    '<li class="capacité_spéciale_"><em>Esquive</em> : Ignore le coup.'+vs+actor('Lune')+'</li>';
  let link;
  check((doc,id)=>{
    const post=message(doc,src,id);link=post.querySelector('a');return post;
  },['Vent','Lune'],(post,[first])=>{
    assert.equal(post.querySelector('a'),link);
    assert.ok(!link.closest('[data-fdc]'));
    assert.equal(first.querySelector('li').textContent,'Esquive : Ignore le coup.');
    assert.equal(first.querySelector('li').dataset.fdcLegacyState,'unknown');
    assert.match(post.querySelector('.fdc-warning-title').textContent,/État non renseigné/);
  });
});

test('Une barre collective conserve sa séparation, ses vitesses et les états de retrait',()=>{
  const inside=actor('Aube',0)+'<br>'+bar(actor('Ombre',65,'invocation'))+vs+
    '<em>Vitesse de l’équipe : 98</em><br>'+actor('Lune');
  check(title+actor('Vent')+'<br>'+bar(inside),['Vent','Aube','Ombre','Lune'],(post,[,ko,retired,last])=>{
    assert.equal(ko.dataset.ko,'1');
    assert.equal(retired.dataset.retired,'1');
    assert.equal(retired.dataset.ko,undefined);
    assert.equal(last.dataset.retired,'1');
    assert.match(post.querySelector('strike em').textContent,/98/);
    assert.equal(post.querySelectorAll('.combat-séparation').length,1);
  });
});

test('Le dernier état barré de la liste reste chez son propriétaire',()=>{
  const src=start+'<span><strike>'+actor('Lune',0)+skills+item()+'</strike>'+
    '<li class="capacité_spéciale active"><strike><em>Riposte</em> : Attaque.</strike><br><br>'+actor('Éclat')+skills+'</li>'+item()+'</span>';
  check(src,['Vent','Lune','Éclat'],(post,[,first,last])=>{
    assert.equal(first.dataset.ko,'1');
    assert.match(first.textContent,/Riposte/);
    assert.doesNotMatch(last.textContent,/Riposte/);
    assert.equal(last.querySelectorAll('li').length,1);
  });
});

test('Décès explicite entre deux barres, sans effacer les anciens PV ni les italiques',()=>{
  const abilities=skills+'<i>Riposte : attaque.</i><br><i>Calme : attend.</i>';
  const src=start+actor('Lune')+abilities+'<br>'+bar(name('Éclat',195))+' <i>décédé</i><br>'+bar(stats+abilities);
  check(src,['Vent','Lune','Éclat'],(post,[,,last])=>{
    assert.match(last.querySelector('.vitalité').textContent,/195 décédé/);
    assert.equal(last.dataset.ko,'1');
    assert.equal(last.dataset.retired,undefined);
    assert.equal(last.querySelectorAll('li i').length,2);
  });
});

test('Le texte à la place des PV reste littéral, deux statistiques barrées ne prouvent aucun décès',()=>{
  const pair=label('Vitesse')+value('vitesse',99)+'(+5/tour)<br>'+label('Dégâts')+value('dégâts',45)+'(+3/tour)';
  const spoiler='<dl class="codebox spoiler"><dt>Spoiler:</dt><dd><div class="spoiler_content" hidden>'+actor('Exemple')+'</div></dd></dl>';
  const src=title+actor('Vent')+vs+actor('Lune')+'<br>'+name('Éclat','En sommeil')+'<br>'+bar(pair+skills)+'<br>'+spoiler;
  check(src,['Vent','Lune','Éclat'],(post,[,,last])=>{
    assert.equal(last.dataset.ko,undefined);
    assert.equal(last.querySelector('.vitalité').textContent,'En sommeil');
    assert.equal(last.querySelector('.vitesse strike').textContent,'99(+5/tour)');
    assert.equal(last.querySelector('.dégâts strike').textContent,'45(+3/tour)');
    assert.equal(post.querySelector('.spoiler_content').innerHTML,actor('Exemple'));
  });
});

test('Annotations fragmentées en début et en fin de groupe sans confondre valeurs et effets',()=>{
  const who=name('Vent')+' (-'+value('dégâts',41)+'/tour (non concerné T2 grâce au livre))<br>'+stats;
  const last=actor('Lune')+' (+'+value('vitalité',3)+'/tour)';
  check(title+who+vs+bar(last),['Vent','Lune'],(post,[first,second])=>{
    assert.equal(first.querySelector('.vitalité .fdc-note').textContent,' (-41/tour (non concerné T2 grâce au livre))');
    assert.equal(second.querySelector('.dégâts .fdc-note').textContent,' (+3/tour)');
  });
});

test('Valeurs cachées par le juge sur une fiche complète, sans chiffre inventé',()=>{
  const target=actor('Inconnue','??','bestiaire-nom').replace('98','??').replace('40','??');
  check(start+actor('Lune')+skills+item('<br>'+target),['Vent','Lune','Inconnue'],(post,[,,last])=>{
    for(const s of ['.vitalité','.vitesse','.dégâts'])assert.equal(last.querySelector(s).textContent,'??');
    assert.equal(last.dataset.ko,undefined);
  });
});

test('PV inconnus seuls après une séparation, les mentions minuscules restent hors fiche',()=>{
  const mention='<span style="font-size: 1px; line-height: normal"><a href="/u1" class="mentiontag">@Ciel</a></span>';
  check(start+name('Inconnue','???','bestiaire-nom')+'<br>'+mention,['Vent','Inconnue'],(post,[,last])=>{
    assert.equal(last.dataset.healthOnly,'1');
    assert.equal(last.querySelector('.vitalité').textContent,'???');
    assert.equal(last.querySelector('.vitesse,.dégâts'),null);
    assert.equal(last.dataset.ko,undefined);
    assert.equal(post.querySelector('a').closest('[data-fdc]'),null);
  });
});

test('Les deux rubriques de stockage et la liste gardent leur ordre',()=>{
  const detail='<br>'+label('Stockage Danselame')+'<i>Offensive</i> : 0% (100% Max) / <i>Défensive</i> : -0% (-100 Max).';
  check(start+actor('Lune')+detail+skills+'<ul>'+item()+'</ul>',['Vent','Lune'],(post,[,last])=>{
    assert.match(last.textContent,/Stockage Danselame.*Offensive.*Défensive.*Garde/);
  });
});

test('Le dé annoncé dans une liste ne devient pas une capacité active',()=>{
  check(title+actor('Vent')+skills+'<ul> Utilise le dé Naga.</ul>'+vs+actor('Lune'),['Vent','Lune'],(post,[first])=>{
    assert.match(first.querySelector('[data-fdc-legacy-note]').textContent,/Utilise le dé Naga/);
  });
});

for(const [kind,tail] of [
  ['exemple annoncé',item('<br>'+actor('Suggestion',10,'familier'),'Exemple')],
  ['citation',item('<br><blockquote>'+actor('Suggestion',10,'familier')+'</blockquote>')],
  ['citation BBCode',item('<br>[quote]<br>'+actor('Suggestion',10,'familier')+'<br>[/quote]')],
  ['dégâts masqués',item('<br>'+actor('Suggestion',10,'familier').replace('class="dégâts"','hidden class="dégâts"'))],
  ['texte libre après les valeurs',item('<br>'+actor('Suggestion',10,'familier')+'<br>Ce n’est qu’une idée.')],
  ['nom dans une zone invisible',item('<br>'+actor('Suggestion',10,'familier').replace('class="familier"','hidden class="familier"'))],
  ['statistiques au sein d’une liste', '<ul>'+item('<br>'+actor('Suggestion',10,'familier'))+'</ul>']
])test('Aucune extraction dans une capacité, '+kind,()=>{
  replayArchive(9792,979201,start+actor('Lune')+skills+tail,(post,cards)=>{
    assert.ok(!cards.some(c=>c.dataset.personnage==='suggestion'));
    assert.match(post.textContent,/Suggestion/);
  });
});

const seal=item().replace('capacité_spéciale','capacité_spéciale inactive');
const split='<div class="bestiaire-séparation"></div>';
const team='<em>Vitesse de l’équipe : 73</em>';
const opponent=actor('Givre',85,'bestiaire-nom');
const retired=bar(actor('Épine',110,'bestiaire-nom'));
const openList=title+actor('Vent')+skills+'<ul>'+seal+'<br><br>'+split+'<br>'+team+'<br>'+
  opponent+skills+'/<br><br>'+retired+skills+'/</ul>';

test('Une liste restée ouverte conserve ses puces et libère tout le camp après le séparateur vide',()=>{
  let original;
  check((doc,id)=>{
    const post=message(doc,openList.replace(seal,item('','Veille')+'<br>'+seal),id);
    original=post.querySelector('li.inactive');
    return post;
  },['Vent','Givre','Épine'],(post,[owner,,out])=>{
    assert.equal(owner.querySelectorAll('li').length,2);
    assert.equal(owner.querySelector('li.inactive'),original);
    assert.equal(original.dataset.fdcState,'inactive');
    assert.equal(post.querySelector('ul [data-fdc],ul [data-fdc-team],ul .bestiaire-séparation'),null);
    const banner=post.querySelector('[data-fdc-team]');
    assert.equal(banner.querySelector('.vitesse').textContent,'73');
    assert.equal(banner.dataset.calcul,undefined);
    assert.equal(out.dataset.retired,'1');
    assert.equal(out.dataset.ko,undefined);
    assert.equal(out.querySelector('.vitalité').textContent,'110');
  });
});

for(const [kind,source] of [
  ['liste ordinaire',openList.replace(seal,'<li>Note</li>')],
  ['sous-liste',openList.replace(seal,item('<ul><li>Rappel</li></ul>'))],
  ['citation',openList.replace(opponent,'<blockquote>'+opponent+'</blockquote>')],
  ['citation BBCode',openList.replace(opponent,'[quote]'+opponent+'[/quote]')],
  ['spoiler',openList.replace(seal,item('<span class="spoiler">Indice</span>'))],
  ['zone réservée',openList.replace(retired,'<div data-fdc-ignore>'+retired+'</div>')],
  ['exemple annoncé',openList.replace('Garde','Exemple')],
  ['bandeau incertain',openList.replace(team,'<em>Vitesse possible : 73</em>')],
  ['acteur incomplet',openList.replace(retired,bar(name('Épine',110,'bestiaire-nom')))],
  ['propriétaire incertain',openList.replace('405','405 ou 10')],
  ['PV ambigus',openList.replace('110','110 ou 65')],
  ['valeur masquée',openList.replace(opponent,opponent.replace('class="dégâts"','hidden class="dégâts"'))],
  ['note non attribuée',openList.replace('</ul>','<br>Hors combat ?</ul>')]
])test('Séparateur vide dans une liste, ne rien extraire avec '+kind,()=>{
  replayArchive(9792,979201,source,post=>{
    assert.ok(post.querySelector('ul > .bestiaire-séparation'));
    assert.equal(post.querySelector('[data-personnage="vent"]'),null);
  });
});

test('Liste mal fermée, respecter le retrait du HUD partiel avant 2024',()=>{
  for(const [date,expected] of [['Dim 31 Déc 2023 - 23:59',0],['Lun 1 Jan 2024 - 0:00',3]]){
    replayArchive(9792,979202,(doc,id)=>{
      doc.body.innerHTML='<table><tbody><tr class="post" id="p'+id+'"><td><table><tbody><tr><td>'+
        '<span class="postdetails"><img>Sujet <img>'+date+'</span></td></tr><tr><td>'+
        '<div class="postbody"><div>'+openList+'</div></div></td></tr></tbody></table></td></tr></tbody></table>';
      return doc.querySelector('.postbody');
    },null,{expected});
  }
});
