import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';

const title='<div align="center">Début du combat Mer et Forêt</div><br>';
const actor=(name,pv='80',notes='')=>name+' : <font color="green">'+pv+'</font><br>'+
  'Vitesse : <font color="orange">30</font><br>Dégâts : <font color="red">90</font>'+notes+'<br>';
const empty='Bonus :<br>Malus :<br>Capacités spéciales : /<br>';
const scene=skills=>title+actor('Marin')+skills+'<br><br>'+actor('Vigie');
const contents=card=>[...card.querySelectorAll(':scope > ul > li')].map(li=>li.textContent);
const partial=post=>[...post.querySelectorAll('.fdc-warning-title')].filter(n=>/partiel/i.test(n.textContent)).length;
const spoiler='<dl class="codebox spoiler"><dt class="spoiler_title"><b>Les partitions :</b></dt>'+
  '<dd><div class="spoiler_content hidden" hidden>Vol : 100 [Utilisée]<br>'+actor('Faux')+'</div></dd></dl>';

test('Dégâts anciens • calcul et durée restent distincts et ne changent aucune valeur',()=>{
  const notes=" (74+16) (230 jusqu'au T5)";
  const html=title+actor('Marin','80',notes)+'Bonus :<br>x2 serpents<br>+10% de dégâts dans le Sud<br>'+
    'Bague dorée : or x2<br>Malus : Frisson : la vitesse reste constante.<br><br>'+
    actor('Serpent A','MORT')+empty+'Butin : un saphir.<br><br>'+actor('Serpent B','MORT')+empty;
  for(const [topic,id] of [[3360,97084],[921,5973]]){
    replayArchive(topic,id,html,(post,cards)=>{
      assert.equal(cards[0].querySelector('.dégâts').textContent,'90'+notes);
      assert.equal(cards[0].querySelector('.dégâts .fdc-note').textContent,notes);
      assert.deepEqual(contents(cards[0]),['x2 serpents','+10% de dégâts dans le Sud',
        'Bague dorée : or x2','Malus : Frisson : la vitesse reste constante.']);
      assert.deepEqual(cards.map(c=>c.hasAttribute('data-ko')),[false,true,true]);
      assert.deepEqual(cards.slice(1).map(contents),[[],[]]);
      assert.match(post.textContent,/Butin : un saphir/);
      assert.equal(partial(post),0);
    },{expected:3});
  }
  for(const invalid of [' (74+16) (au tour suivant)',' (74+16) (230 jusqu’au T5) (autre)',
    ' (74+16) <span hidden>(230 jusqu’au T5)</span>'," (74+16) (230 jusqu'au T5) puis 300"]){
    replayArchive(3360,97084,html.replace(notes,invalid),(post,cards)=>{
      assert.ok(!cards.some(c=>c.dataset.personnage==='marin'));
      assert.ok(partial(post));
    },{expected:2});
  }
});

test('Rubriques vides • aucun effet fictif, Vol reste sans état et le butin hors de la carte',()=>{
  for(const none of ['',' /']){
    const html=title+actor('Guetteur')+'Bonus : x2 serpents<br>Malus :'+none+'<br><br>'+
      actor('Tire-laine')+'Bonus :'+none+'<br>Malus :'+none+'<br>Capacités spéciales : Vol : perd 30 pièces.<br>'+
      'Butin : une plume.<br><br>'+actor('Gardien')+empty;
    replayArchive(81,723,html,(post,cards)=>{
      assert.deepEqual(cards.map(contents),[['x2 serpents'],['Vol : perd 30 pièces.'],[]]);
      assert.equal(cards[1].querySelector('li').dataset.fdcLegacyState,'unknown');
      assert.ok(!post.querySelector('li[data-fdc-state]'));
      assert.equal(partial(post),0);
      assert.match(post.textContent,/Butin : une plume/);
    },{expected:3});
  }
});

test('Partitions • série numérotée avec ou sans ligne vide, état explicite conservé',()=>{
  for(const gap of ['<br>','<br><br>']){
    const html=scene('Bonus : 3/8 - Chant (Effet: vent)'+gap+
      '<font color="#2bde73">4/8 - Hymne : tempête</font> [Activé]<br>Malus : /');
    replayArchive(33,771,html,(post,[bard])=>{
      assert.deepEqual(contents(bard),['3/8 - Chant (Effet: vent)','4/8 - Hymne : tempête [Activé]']);
      assert.equal(bard.querySelector('li:last-child').dataset.fdcState,'normal');
      assert.equal(bard.querySelector('li:first-child').dataset.fdcLegacyState,'unknown');
      assert.equal(partial(post),0);
    },{expected:2});
  }
});

test('Partitions • le volet original précède la Rapidité sans céder son contenu à la lecture',()=>{
  let original;
  const html=scene('Bonus : '+spoiler+'<i>Rapidité</i> : lance deux dés.<br>Malus :');
  replayArchive(921,5974,(doc,id)=>{
    doc.body.innerHTML='<div class="post" id="p'+id+'"><div class="postbody"><div>'+html+'</div></div></div>';
    original=doc.querySelector('dl');
    return doc.querySelector('.postbody');
  },(post,[bard])=>{
    assert.ok(bard.querySelector('dl')===original);
    assert.deepEqual(contents(bard),['Rapidité : lance deux dés.']);
    assert.equal(bard.querySelector('li').dataset.fdcLegacyState,'unknown');
    assert.equal(bard.querySelector('dl [data-fdc]'),null);
    assert.equal(partial(post),0);
  },{expected:2});
});

test('Rubriques • une suite incertaine garde les lignes et les alertes sur le bon acteur',()=>{
  for(const draft of [
    'Bonus :<br>Malus :<br>Capacités spéciales : texte à vérifier',
    'Bonus :<br>Malus :<br>Capacités spéciales : Vol : perte.<br>texte à vérifier',
    'Bonus : 1/5 - Écho : vent.<br><br>3/5 - Élan : force.<br>Malus :',
    'Bonus : '+spoiler.replace('Les partitions','Exemple')+'<i>Rapidité</i> : lance deux dés.<br>Malus :',
    'Bonus : <i hidden>Rapidité</i> : lance deux dés.<br>Malus :',
    'Bonus :<br>Malus : effet incertain',
    'Bonus : x2 serpents<br>Malus : /<br>Capacités spéciales : /<br>Malus : autre',
  ]){
    replayArchive(81,728,scene(draft),(post,[first,second])=>{
      assert.equal(partial(post),2,draft);
      assert.deepEqual(contents(first),[]);
      assert.deepEqual(contents(second),[]);
      assert.match(post.textContent,/Malus/);
    },{expected:2});
  }
});
