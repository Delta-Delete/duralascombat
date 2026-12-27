import { test } from 'node:test';
import assert from 'node:assert/strict';
import { message, preview } from '../helpers.mjs';
import { emptyRegistry, snapshot } from '../archive.mjs';

const {document,hud}=preview(emptyRegistry,'/t995-archive');
const label=name=>'<span class="bestiaire-champ">'+name+'</span> : ';
const field=(name,n,loss)=>'<strong class="'+name+'">'+n+'</strong>'+
  (loss?' (-<strong class="'+name+'">400</strong> par tour)':'');
const actor=(name,hp,speed,loss=false)=>'<strong class="bestiaire-nom">'+name+'</strong> : '+
  field('vitalité',hp,loss)+'<br>'+label('Vitesse')+field('vitesse',speed,loss)+'<br>'+
  label('Dégâts')+field('dégâts',240,loss);
const strike=content=>'<strike>'+content+'</strike>';
const span=content=>'<span>'+content+'</span>';
const fox=span(strike('<div class="combat-vaincu">'+actor('Renard',0,150)+'</div>'));
const red=span(strike('<font color="#ff0000">'+actor('Fauve',0,75)+'<br>'+
  label('Capacités spéciales')+'<br>* <em>Butin</em> : Une dent</font>'));
const eye='<dl class="codebox spoiler"><dt class="spoiler_title">Phase</dt><dd>Effet</dd></dl>';
const separate=(boss=false)=>strike((boss?'<i class="icon boss" title="{BOSS}"></i> ':'')+
  (boss?actor('Aube',0,1,true):actor('Aube',0,1).replace('bestiaire-nom','elfe')
    .replaceAll(/class="(vitalité|vitesse|dégâts)"/g,'class="$1" data-base="150"'))+'<br>')+
  '<div class="sans_br">'+strike(label('Capacités spéciales'))+'<ul>'+
  strike('<br><li class="capacité_spéciale"><em>Vitesse</em> : Deux attaques.'+(boss?eye:'')+'</li>')+
  '<br>'+(boss?'<li><u>Butin ?</u> Une dent</li>':'')+'</ul></div>';

function verify(inside,check){
  const html='<div class="titre">[DUEL] Vent contre Terre</div>'+
    '<em>Vitesse de l’équipe : <strong class="vitesse">auto</strong></em><br>'+
    inside+'<br>'+actor('Actif',910,103)+'<div class="combat-séparation">Contre</div>'+actor('Sable',120,15);
  const post=message(document,html,31800),restore=snapshot(post);
  const originals=[...post.querySelectorAll('li,dl,i.icon')];
  const count=hud.enhancePost(post);
  const cards=[...post.querySelectorAll('[data-fdc]')];
  check(cards,post,originals);
  const rendered=post.outerHTML;
  assert.equal(hud.enhancePost(post),count);
  assert.equal(post.outerHTML,rendered);
  hud.restore(post);
  restore();
}
test('Vaincus • deux enveloppes et une rubrique barrée séparément gardent la vitesse du voisin',()=>{
  verify(fox+'<br>'+span(separate()),(cards,post,originals)=>{
    assert.deepEqual(cards.map(c=>c.dataset.personnage),['renard','aube','actif','sable']);
    assert.deepEqual(cards.map(c=>!!c.dataset.ko),[true,true,false,false]);
    assert.ok(cards[1].querySelector('ul > strike > li')===originals[0]);
    assert.equal(hud.compare(post.querySelector('[data-fdc-team]')).total,103);
  });
});
test('Vaincu coloré • conserver la couleur et le butin',()=>{
  verify(red,(cards)=>{
    assert.equal(cards.length,3);
    assert.ok(cards[0].dataset.ko);
    assert.equal(cards[0].querySelector('.fdc-head > strong').getAttribute('style'),'color: #ff0000');
    assert.match(cards[0].querySelector('li').textContent,/Une dent/);
  });
});
test('Vaincu avec malus • le voisin dans le même span, la phase et le butin restent distincts',()=>{
  verify(span(separate(true)+'<br>'+actor('Éléphant',2780,1,true)+'<br>'),(cards,post,originals)=>{
    assert.deepEqual(cards.map(c=>c.dataset.personnage),['aube','éléphant','actif','sable']);
    assert.deepEqual(cards.map(c=>!!c.dataset.ko),[true,false,false,false]);
    assert.equal(cards[0].querySelectorAll('.fdc-note').length,3);
    assert.equal(cards[1].querySelectorAll('.fdc-note').length,3);
    assert.ok(originals.every(n=>cards[0].contains(n)));
    assert.equal(cards[0].querySelectorAll('ul > strike > li').length,1);
    assert.equal(cards[0].querySelectorAll('ul > li').length,1);
  });
});
test('Vaincus • aucune extension à une autre valeur, un bloc incomplet, caché ou ambigu',()=>{
  for(const sample of [fox.replace('>0</','>15</'),fox.replace('>0</','>0 si échec</'),
    fox.replace('class="combat-vaincu"','hidden class="combat-vaincu"'),
    fox.replace('</div>','<br>'+actor('Intrus',20,617)+'</div>'),
    red.replace('#ff0000','#00ff00'),span(separate().replace('</strong><br><span','</strong> (si échec)<br><span')),
    span(separate().replace('<ul>','Texte <ul>')),span(separate().replace('</ul>','<li>autre</li></ul>')),
    span(separate()+'<br>Récit.')]){
    verify(sample,cards=>assert.deepEqual(cards.filter(c=>c.dataset.ko).map(c=>c.dataset.personnage),[],sample));
  }
});
test('Fiche entièrement barrée • la condition signale un retrait, sans KO confirmé',()=>{
  for(const hp of ['0','0 KO (-404 HIT)','140-335=0']){
    const retired=actor('Retiré',hp,150).replace('</strong><br><span','</strong> (si échec)<br><span');
    verify(span(strike(retired)),([first],post)=>{
      assert.equal(first.dataset.personnage,'retiré');
      assert.equal(first.dataset.ko,undefined,hp);
      assert.equal(first.dataset.retired,'1',hp);
      assert.match(first.querySelector('.vitalité').textContent,/si échec/);
      assert.equal(hud.compare(post.querySelector('[data-fdc-team]')).total,null);
    });
  }
});
