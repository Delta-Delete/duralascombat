import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';

const title = text => '<div class="titre">' + text + '</div>';
const label = text => '<span class="bestiaire-champ">' + text + '</span> : ';
const value = (type,n) => '<strong class="' + type + '">' + n + '</strong>';
const actor = (name,hp=100) => value('humain',name) + ' : ' + value('vitalité',hp);
const speed = '<br>' + label('Vitesse') + value('vitesse',120);
const damage = '<br>' + label('Dégâts') + value('dégâts',40);
const caption = '<br>' + label('Capacités spéciales');
const divider = '<div class="combat-séparation">Contre</div>';
const item = text => '<li class="capacité_spéciale">' + text + '</li>';
const start = title('Combat') + actor('Aube') + speed + damage;
const end = '<br>' + divider + '<br>' + actor('Brume') + speed + damage;
const book = '<dl class="codebox spoiler"><dt class="spoiler_title">Stats de l’Arbre Vert :</dt>' +
  '<dd><div class="spoiler_content" hidden>Un détail</div></dd></dl>';

test('Naga • ne pas inventer l’état, même quand les attributs ressemblent à une classe', () => {
  for (const [attrs,status] of [['','unknown'],[' capacité_spéciale="" utilisée=""','used'],[' utilisée=""',''],[' capacité_spéciale="" utilisée="non"','']]) {
    const html = start + caption + 'Utilise le dé Naga<br><li' + attrs + '> Vitesse: Joue en premier</li>' + end;
    replayArchive(6016,144170,html,(p,[a])=>{
      const li=a.querySelector('li:last-child');
      if(!status){assert.ok(a.dataset.partial);assert.ok(!li);return;}
      assert.equal(li.dataset.fdcLegacyState||li.dataset.fdcState,status);
      assert.match(a.querySelector('li:first-child').textContent,/dé Naga/);
    },{expected:2});
  }
});

test('Butin • la rubrique vide reste intacte quand le thème supprime les retours', () => {
  for(const br of ['','<br>']){
    const box='<div class="sans_br">'+label('Capacités spéciales')+'/'+br+'<li><u>Butin ?</u> x2 défenses</li></div>';
    replayArchive(4790,125630,start+'<br>'+box+end,(p,[a])=>{
      assert.ok(!a.dataset.partial);
      assert.doesNotMatch(a.textContent,/défenses/);
      assert.equal(p.querySelector('.sans_br li').textContent,'Butin ? x2 défenses');
    },{expected:2});
    replayArchive(4790,125630,start+'<br>'+box.replace('Butin ?','Talent')+end,
      (p,[a])=>assert.ok(a.dataset.partial),{expected:2});
  }
});

test('Oracle • garder l’état incertain, les deux capacités, le malus et la fiche à zéro', () => {
  const oracle = '<li class"capacité_spéciale"=""><em>Oracle Naturel</em> : Invoque automatiquement un Arbre Vert au début du combat.<br>' +
    book + '<br>' + label('Malus') + '<br></li><li class="capacité_spéciale active"><em>Morsure</em> : Perd 10%.</li>';
  const tree='<span><strike>'+value('invocation','Arbre Vert')+' : '+value('vitalité',0)+speed+damage+'</strike></span>';
  const html=title('Combat')+'<span><strike>'+actor('Aube',0)+speed+damage+caption+'<br>'+
    item('<em>Don</em> : Bonus.')+'<br>'+oracle+'</strike></span><br>'+tree+end;
  replayArchive(5995,145055,html,(p,[a])=>{
    assert.equal(a.dataset.ko,'1');
    assert.equal(a.querySelectorAll('li').length,3);
    const unknown=a.querySelector('li[data-fdc-legacy-state="unknown"]');
    assert.match(unknown.textContent,/Oracle Naturel/);
    assert.ok(unknown.querySelector('dl.spoiler'));
    assert.match(a.textContent,/Malus/);
  },{expected:3});
  replayArchive(5995,145055,html.replace('Stats de l’Arbre Vert','Stats du Géant'),p=>{
    assert.ok(!p.querySelector('[data-fdc] li[data-fdc-legacy-state="unknown"]'));
    assert.match(p.textContent,/Stats du Géant/);
  });
});

test('Aura • garder le signe, la valeur indépendante, les formules et les lignes du mage', () => {
  const aura=' + '+label('aura')+value('aura',200);
  const powers='<div class="sans_br">'+label('Capacités spéciales')+'<ul>'+item('<em>Mage</em> : Lance un dé.')+item('<em>Livre magique</em>'+book)+'</ul></div>';
  const html=title('Combat')+actor('Neivin')+aura+speed+damage+'<br>'+powers+divider+
    actor('Disciple')+' (2000+100*(30+25))'+speed+' (1+moyenne(653,543), *2 avec la posture du serpent)'+damage;
  replayArchive(3732,103854,html,(p,[mage,foe])=>{
    assert.equal(mage.querySelector('.fdc-head .aura').textContent,'200');
    assert.equal(mage.querySelectorAll('li').length,2);
    assert.match(foe.querySelector('.vitalité').textContent,/2000\+100/);
    assert.match(foe.querySelector('.vitesse').textContent,/moyenne\(653,543\)/);
    assert.equal(p.querySelectorAll('dl.spoiler').length,1);
  },{expected:2});
});

test('Partitions • extraire les triplets au bon endroit, sans toucher aux partitions ni au récit', () => {
  const tiger=actor('Bébé tigre des cavernes (invocation de Lune)')+speed+'<br>'+label('Dégâts')+
    value('vitesse',443)+' ('+value('dégâts',880)+" jusqu'au T9)"+caption;
  const html=title('Doppel et Holy contre Le Disciple T6')+actor('Holy')+speed+damage+caption+'<br>'+
    item('<em>Partition</em> : Une note.'+book+'<br>'+tiger)+item('/<br>'+actor('Doppel')+speed+damage+caption)+
    item('<em>Dissuasion</em> : Évite la prison<br>'+divider+'<br>'+actor('Le Disciple')+speed+damage+caption)+
    item('<em>Force</em> : Un point.');
  replayArchive(4344,117438,html,(p,[holy,t,d,foe])=>{
    assert.ok(holy.querySelector('dl.spoiler'));
    assert.equal(t.querySelector('.dégâts').textContent,"443 (880 jusqu'au T9)");
    assert.match(d.textContent,/Dissuasion/);
    assert.match(foe.textContent,/Force/);
    assert.equal(p.querySelectorAll('li [data-fdc]').length,0);
  },{expected:4});
  for(const [id,body] of [[117439,html],[117438,html.replace('class="titre"','class="titre" hidden')],[117438,'<blockquote>'+html+'</blockquote>']]){
    replayArchive(4344,id,body,p=>assert.ok(!p.querySelector('[data-personnage="doppel"]')));
  }
});
