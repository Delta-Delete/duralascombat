import assert from 'node:assert/strict';
import {test} from 'node:test';
import {datedArchive, replayArchive} from '../archive.mjs';

// Données fictives pour les deux frontières de fin de tour en zone réservée.
const title='<div class="titre">[DUEL] Équipe A contre B</div><br><br>';
const label=name=>'<span class="bestiaire-champ">'+name+'</span> : ';
const value=(kind,n)=>'<strong class="'+kind+'">'+n+'</strong>';
const team=n=>'<em>Vitesse de l’équipe</em> : '+value('vitesse',n)+'<br><br>';
const vs='<div class="bestiaire-séparation">Contre</div><br><br>';
const spoiler='<dl class="codebox spoiler"><dt>Détails</dt><dd><div class="spoiler_content hidden" hidden>Texte fictif.</div></dd></dl>';
const powers=(n,details=false)=>Array.from({length:n},(_,i)=>
  '<li class="capacité_spéciale"><em>Effet '+i+'</em> : Exemple.'+(details&&!i?spoiler:'')+'</li>').join('');
const actor=(name,abilities,hp=80,aura=false)=>value('humain',name)+' : '+value('vitalité',hp)+'<br>'+
  (aura?label('Aura')+value('aura','20 Exaltée')+'<br>':'')+label('Vitesse')+value('vitesse',45)+'<br>'+
  label('Dégâts')+value('dégâts',12)+'<br>'+label('Capacités spéciales')+abilities+'<br><br>';
const code='<dl class="codebox"><dt>Code</dt><dd class="code"><code>Copie fictive.</code></dd></dl>';
const closing='[/i][/i]';
const note='<i>Garde</i> n’utilise pas de dé';
const duel=title+actor('Aube',powers(6))+vs+actor('Lune',note)+'<br>'+closing+'<br>'+code.repeat(10);
const stamp='Lun 1 Jan 2024 - 00:01',old='Dim 31 Déc 2023 - 23:59';

const preparation=title+actor('Aube',powers(1))+vs+actor('Lune','.');
const selectable='<dl class="codebox">\n<dt><span class="genmed"><b>Code:</b></span> '+
  '<a href="#">Sélectionner</a></dt>\n<dd class="code"><div class="cont_code">'+
  '&lt;strong&gt;Copie fictive&lt;/strong&gt;<br>Deuxième ligne.</div></dd></dl>';
for(const [kind,box] of [['simple',code],['avec sélection',selectable]]){
  test('Duel • garder le point isolé devant un code '+kind+' sans inventer d’effet',()=>{
    let heading,point,copy,parent,html,control,text,selected;
    replayArchive(71,531,(doc,id)=>{
      const post=datedArchive(preparation+box,stamp)(doc,id);
      heading=[...post.querySelectorAll('.bestiaire-champ')].at(-1);
      point=heading.nextSibling;
      copy=post.querySelector('dl');
      parent=copy.parentNode;
      html=copy.outerHTML;
      control=copy.querySelector('a');
      text=copy.querySelector('dd').textContent;
      control?.addEventListener('click',e=>{
        e.preventDefault();
        selected=e.currentTarget.closest('dl').querySelector('.cont_code').textContent;
      });
      return post;
    },(post,[first,last])=>{
      assert.equal(first.querySelectorAll('li').length,1);
      assert.ok(!last.querySelector('li,[data-fdc-state],[data-fdc-legacy-state]'));
      assert.deepEqual([...post.querySelectorAll('[data-fdc] .vitalité,[data-fdc] .vitesse,[data-fdc] .dégâts')]
        .map(n=>n.textContent),['80','45','12','80','45','12']);
      assert.ok(!post.querySelector('[data-partial],.fdc-warning-title'));
      assert.ok(heading.parentNode===parent&&heading.nextSibling===point&&point.data===' : .');
      assert.ok(post.contains(copy)&&copy.parentNode===parent&&!copy.closest('[data-fdc]'));
      assert.equal(copy.outerHTML,html);
      if(control){
        assert.ok(copy.querySelector('a')===control);
        control.click();
        assert.equal(selected,text);
      }
    },{expected:2});
  });
}

test('Duel • le point devant une copie exige un code distinct, visible et attesté',()=>{
  for(const tail of [
    spoiler,'<blockquote>'+code+'</blockquote>',code.replace('codebox','codebox quote'),
    code.replace('>Code<','>Citation<'),code.replace('<dt>','<dt hidden>'),selectable.replace('<b>','<b hidden>'),
    code.replace('<dd class="code">','<dd class="code" hidden>'),code.replace('<code>','<code hidden>'),
    code.replace('Copie fictive.',' '),code.replace('Copie fictive.','<b hidden>Exemple</b>'),
    code.replace('<code>Copie fictive.</code>','Texte libre'),
    selectable.replace('class="cont_code"','class="cont_code" hidden'),
    '<br hidden>'+code,'Indication.<br>'+code
  ])replayArchive(71,531,datedArchive(preparation+tail,stamp),(post,[,last])=>{
    assert.ok(last.dataset.partial&&post.textContent.includes('Lecture partielle'),tail);
    assert.ok(!post.querySelector('dl [data-fdc],blockquote [data-fdc]'));
  },{expected:2});
  for(const value of ['. À vérifier','Aucune (à confirmer)','Effet en attente.'])
    replayArchive(71,531,datedArchive(preparation.replace(' : .<br>',' : '+value+'<br>')+code,stamp),(post,[,last])=>{
      assert.ok(last.dataset.partial&&post.textContent.includes(value));
    },{expected:2});
  replayArchive(71,531,datedArchive(preparation+selectable,old),null,{expected:0});
});

test('Duel • garder les limites et marqueurs déjà reconnus sans étendre la règle du point',()=>{
  for(const sample of [preparation,preparation+'<div class="clear"></div>',
    preparation.replace(' : .<br>',' : /<br>')+code,preparation.replace(' : .<br>',' : ...<br>')+code])
    replayArchive(71,531,datedArchive(sample,stamp),(post,[,last])=>{
      assert.ok(!post.querySelector('.fdc-warning-title,[data-partial]'));
      assert.ok(!last.querySelector('li')&&!post.textContent.includes(' : .'));
    },{expected:2});
});

test('Duel • garder le type en italique dans une note et la fermeture littérale avant le code',()=>{
  let original,boxes;
  replayArchive(71,530,(doc,id)=>{
    const post=datedArchive(duel,stamp)(doc,id);
    original=post.querySelector('i');
    boxes=[...post.querySelectorAll('dl')].map(e=>[e,e.outerHTML,e.parentNode]);
    return post;
  },(post,[first,last])=>{
    assert.equal(first.querySelectorAll('li').length,6);
    const line=last.querySelector('li[data-fdc-legacy-note]');
    assert.equal(line?.innerHTML,note);
    assert.ok(line.firstChild===original);
    assert.equal(line.hasAttribute('data-fdc-state'),false);
    assert.equal(last.querySelectorAll('li').length,1);
    assert.ok(!last.textContent.includes(closing)&&post.textContent.includes(closing));
    assert.equal(boxes.length,10);
    for(const [e,html,parent] of boxes){
      assert.ok(e.parentNode===parent&&!e.closest('[data-fdc]'));
      assert.equal(e.outerHTML,html);
    }
    assert.ok(post.querySelector('.fdc-warning-title').textContent.includes('Lecture partielle'));
  },{expected:2});
});

test('Duel • ne pas réunir des fragments cachés, ambigus ou sans code copiable',()=>{
  for(const sample of [
    duel.replaceAll(code,''),duel.replace(closing,''),duel.replace(closing,'[/i]'),
    duel.replace('<i>','<i hidden>'),duel.replace('Garde','<b>Garde</b>'),
    duel.replace('de dé','de dé après un échec'),duel.replace('de dé','de sort'),
    duel.replaceAll(code,spoiler),duel.replace(note,'<i>Garde :</i> n’utilise pas de dé'),
    duel.replaceAll('<dd class="code">','<dd class="code" hidden>'),
    duel.replaceAll('<code>','<code hidden>'),duel.replaceAll('>Code<','>Exemple<'),
    team(40)+duel.split(vs)[1],datedArchive(duel,old),'<blockquote>'+duel+'</blockquote>'
  ])replayArchive(71,530,sample,p=>assert.equal(p.querySelector('li[data-fdc-legacy-note] i'),null));
});

const divider='<div class="bestiaire-séparation"></div>';
const ending='<br><br><font color="#987654">Récit fictif.</font><br><br><hr>Note fictive.';
const fontEnding=ending.replace('color="#987654"','face="Georgia"');
function arena(turn,tail=ending){
  const card=i=>actor('Unité '+i,powers(i<3?3:2,i<3),turn&&i===5?0:80,turn===2&&i===7);
  const group=(start,n)=>Array.from({length:n},(_,j)=>card(j+start)).join('');
  return title+team(270)+group(0,6)+vs+team(315)+group(6,7)+divider+tail;
}
for(const [attr,tail] of [['color',ending],['face',fontEnding]])for(const styled of [false,true])
for(const turn of [0,1,2])test('Arène • tour '+(turn+1)+' avec récit FONT '+attr+(styled?' mis en forme':' simple'),()=>{
  const end=styled?tail.replace('fictif.','<strong><em>fictif</em></strong>.'):tail;
  let rule,story,html,boxes,stats;
  replayArchive(72,711,(doc,id)=>{
    const post=datedArchive(arena(turn,end),stamp)(doc,id);
    post.insertAdjacentHTML('beforeend','<div class="clear"></div><div class="signature_div"><br><center><img></center></div>');
    rule=post.querySelectorAll('div.bestiaire-séparation')[1];
    story=post.querySelector('font');
    html=story.outerHTML;
    boxes=[...post.querySelectorAll('dl')].map(e=>[e,e.outerHTML]);
    stats=[...post.querySelectorAll('.vitalité,.vitesse,.dégâts,.aura')].map(e=>[e,e.textContent]);
    return post;
  },(post,cards)=>{
    assert.deepEqual([...post.querySelectorAll('[data-fdc-team] .vitesse')].map(e=>e.textContent),['270','315']);
    assert.equal(stats.length,turn===2?42:41);
    for(const [el,text] of stats)assert.ok(post.contains(el)&&el.textContent===text);
    if(turn===2)assert.equal(cards[7].querySelector('.aura .fdc-note')?.textContent.trim(),'Exaltée');
    assert.equal(post.querySelectorAll('[data-fdc]>ul>li').length,29);
    assert.equal(cards.filter(e=>e.dataset.ko).length,turn?1:0);
    assert.equal(boxes.length,3);
    for(const [el,html] of boxes)assert.ok(post.contains(el)&&el.outerHTML===html);
    assert.ok(post.contains(rule)&&post.contains(story)&&!story.closest('[data-fdc]'));
    assert.equal(rule.outerHTML,divider);
    assert.equal(story.outerHTML,html);
    assert.equal(story.textContent,'Récit fictif.');
    assert.ok(!post.textContent.includes('Tour partiellement converti'));
    assert.equal(post.querySelectorAll('.fdc-warning-title').length,0);
  },{expected:13});
});

test('Arène • conserver les alertes quand la limite est ambiguë ou des données restent hors carte',()=>{
  const mini=title+team(45)+actor('Aube',powers(1))+vs+team(45)+actor('Lune',powers(1));
  for(const [fragment,tail] of [
    [divider.replace('></div>','>Contre</div>'),ending],
    [divider,ending+value('vitesse',80)],
    [divider,ending+'<br>Vitesse de l’équipe : 700'],
    [divider,ending+'<br>'+label('Vitesse')+value('vitesse',65)],
    [divider,ending+'<br>'+actor('Orme',powers(1)).replace(label('Dégâts')+value('dégâts',12),'')],
    [divider,ending.replace('Récit fictif.',value('vitalité',30))],
    [divider,ending.replace('font color','font hidden color')],
    [divider,ending.replace('<hr>','<br>')],
    [divider,ending.replace('<hr>','<hr hidden>')],
    [divider,ending+'<br><em>Vitesse de l’équipe</em> : 700'],
    [divider,ending+'<br><i>Capacités spéciales</i> : Danse'],
    [divider,ending+'<strong>Alex</strong> : 80<br>Vitesse : 200<br>Dégâts : 90'],
    [divider,ending+'<li>Frappe : Coup</li>'],
    [divider,ending+'</div><div>'+value('vitesse',900)],
    [divider,fontEnding.replace(' face="Georgia"','')],
    [divider,fontEnding.replace('face="Georgia"','size="3"')],
    [divider,fontEnding.replace('Georgia','  ')],
    [divider,fontEnding.replace('font face','font size="3" face')],
    [divider,fontEnding.replace('Récit fictif.',' ')],
    [divider,fontEnding.replace('fictif','<em hidden>fictif</em>')],
    [divider,fontEnding.replace('fictif',value('vitalité',30))],
    [divider,fontEnding.replace('<hr>','<br>')],
    [divider,fontEnding+'<br><em>Vitesse de l’équipe</em> : 700'],
    [divider,fontEnding+'<li>Frappe : Coup</li>'],
    [divider,fontEnding+'<br>'+actor('Orme',powers(1)).replace(label('Dégâts')+value('dégâts',12),'')],
  ])replayArchive(72,711,datedArchive(mini+fragment+tail,stamp),post=>{
    assert.ok(post.textContent.includes('Tour partiellement converti'),tail);
    assert.equal(post.querySelectorAll('[data-fdc-team]').length,2);
  },{expected:2});
});

test('Arène • ne pas changer le traitement des séparateurs avant 2024',()=>{
  for(const tail of [ending,fontEnding])replayArchive(72,711,datedArchive(arena(1,tail),old),null,{expected:0});
});
