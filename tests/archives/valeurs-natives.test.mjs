import assert from 'node:assert/strict';
import {test} from 'node:test';
import {replayArchive} from '../archive.mjs';

// Chaque scénario est relu deux fois puis restauré avec contrôle d'identité
// sur les nœuds, y compris les nœuds texte et les valeurs reclassées.
const play=(html,expected,inspect)=>replayArchive(9234,55000,html,inspect,{expected});
const title='<div class="titre">[Duel] Nord CONTRE Sud - T2</div><br>';
const vs='<br><br><div class="combat-séparation">Contre</div><br><br>';
const team='<em>Vitesse totale de l’équipe : <strong class="vitesse">auto</strong></em><br>';
const hp=(n,p=120)=>'<strong class="humain">'+n+'</strong> : <strong class="vitalité">'+p+'</strong>';
const field=(label,cls,n)=>'<br><span class="bestiaire-champ">'+label+'</span> : <strong class="'+cls+'">'+n+'</strong>';
const speed=field('Vitesse','vitesse',81),damage=field('Dégâts','dégâts',59);
const actor=n=>hp(n)+speed+damage;
const cap='<br><span class="bestiaire-champ">Capacités spéciales</span> :<br>';
const duplicate=(n,v,d)=>hp(n)+field('Vitesse','vitesse',v)+field('Dégâts','vitesse',d);
const mistaken=title+team+duplicate('Nord',81,59)+vs+team+duplicate('Sud',41,77);
const projected=c=>[...c.querySelectorAll('.fdc-stats>.vitesse,.fdc-stats>.dégâts')].map(n=>[n.className,n.textContent]);

test('Deux classes vitesse sur les deux fiches, les intitulés prouvent les dégâts et le calcul exclut ces valeurs',()=>{
  play(mistaken,2,(post,cards)=>{
    assert.deepEqual(cards.map(projected),[[['vitesse','81'],['dégâts','59']],[['vitesse','41'],['dégâts','77']]]);
    assert.deepEqual([...post.querySelectorAll('[data-fdc-team]')].map(t=>[t.dataset.calcul,t.querySelector('.vitesse').textContent]),
      [['auto','81'],['auto','41']]);
  });
});
test('Une note libre après un duel reste affichée et ne peut pas valider une somme incertaine',()=>{
  play(mistaken+'<br><br>(note du juge)',2,post=>{
    assert.match(post.textContent,/note du juge/);
    assert.deepEqual([...post.querySelectorAll('[data-fdc-team]')].map(t=>t.dataset.calcul),['auto','indisponible']);
  });
});
for(const [kind,body] of Object.entries({
  'titre contradictoire':mistaken.replace('Nord CONTRE','Ouest CONTRE'),
  'libellé absent':mistaken.replace('Dégâts',''),
  'deux intitulés vitesse':mistaken.replaceAll('Dégâts','Vitesse'),
  'valeur non chiffrée':mistaken.replace('59','?'),
  'libellé masqué':mistaken.replace('>Dégâts',' hidden>Dégâts'),
  'copie en citation':'<blockquote>'+mistaken+'</blockquote>',
  'copie protégée':'[spoiler]'+mistaken+'[/spoiler]'
})){
  test('Aucune déduction à partir des deux classes vitesse avec '+kind,()=>play(body,0));
}
test('Dégâts avant vitesse sur les deux fiches, les chiffres et les notes suivent les bons champs',()=>{
  const reversed=n=>hp(n)+damage+' (+<span class="stat-bonus">3</span>/tour)'+speed;
  play(title+team+reversed('Nord')+vs+team+reversed('Sud'),2,(post,cards)=>{
    for(const c of cards)assert.deepEqual(projected(c),[['vitesse','81'],['dégâts','59 (+3/tour)']]);
    assert.equal(post.querySelectorAll('[data-calcul="auto"]').length,2);
  });
});
test('Ancienne classe bonus-stat à côté des PV, la variation est conservée à sa place',()=>{
  play(title+hp('Nord')+' (+<span class="bonus-stat">3</span>/tour)'+speed+damage+vs+actor('Sud'),2,(_,cards)=>{
    assert.equal(cards[0].querySelector('.fdc-stats>.vitalité').textContent,'120 (+3/tour)');
    assert.equal(cards[0].querySelectorAll('.vitalité .bonus-stat').length,1);
  });
});
test('Intitulés et nom partagent une classe de race avec une casse différente',()=>{
  const old=actor('Nord').replaceAll('bestiaire-champ','Humain');
  play(title+old+vs+actor('Sud'),2,(_,cards)=>assert.deepEqual(projected(cards[0]),[['vitesse','81'],['dégâts','59']]));
});
test('Double liste sans titre mais avec des couples nom et description explicites',()=>{
  const list='<br><ul><li><em>Résistance</em> : Bloque le froid.</li></ul>';
  play(title+actor('Nord')+list+vs+actor('Sud')+list,2,(_,cards)=>{
    for(const c of cards)assert.equal(c.querySelectorAll('li').length,1);
  });
});
test('Une frontière HTML après les PV ne coupe pas un duel et la capacité barrée reste barrée',()=>{
  const bar='<span><strike>Bonus de 10%</strike></span>';
  play('<div>'+title+hp('Nord','120/240')+'</div>'+speed.slice(4)+damage+'<br><span class="bestiaire-champ">Capacités spéciales : </span> '+bar+vs+actor('Sud'),2,(_,cards)=>{
    assert.equal(cards[0].querySelector('strike').textContent,'Bonus de 10%');
  });
});
test('Le guillemet parasite de la liste de capacités est réversible et le mirage reste un effet',()=>{
  const li=s=>'<li class="capacité_spéciale&quot;"><em>'+s+'</em> : Bonus de 20.</li>';
  const effect='<br><br><span class="bestiaire-name">Mirage</span> : <strong class="vitalité">40</strong>';
  play(title+actor('Nord')+cap+li('Mirage').replace('Bonus de 20','Crée une image rémanente')+effect+vs+actor('Sud')+cap+li('Rage'),3,(post,cards)=>{
    assert.equal(post.querySelectorAll('[data-fdc][data-fdc-effect]').length,1);
    assert.equal(cards[1].dataset.personnage,'mirage');
    assert.equal(cards[1].querySelectorAll('.vitesse').length,0);
  });
});

const linked=(name,url)=>actor('<a href="'+url+'">'+name+'</a>');
const linkedDuel=linked('Nord','/u18')+'<br><br><strong>VS</strong><br><br>'+linked('Sud','https://www.lemondededuralas.org/t10-duels#sud');
test('VS en gras entre deux combattants dont les liens confirment les identités',()=>{
  play(linkedDuel,2,(post,cards)=>{
    assert.equal(post.querySelectorAll('[data-fdc-versus]').length,1);
    assert.equal(cards[0].querySelector('a').getAttribute('href'),'/u18');
  });
});
test('Un VS en gras et un lien extérieur ne confirment pas un duel',()=>play(linkedDuel.replace('/u18','https://exemple.invalid/u18'),0));

const font=(value,color)=>'<font color="'+color+'">'+value+'</font>';
const colored=name=>name+' : '+font(120,'#003300')+'<br>Vitesse : '+font(81,'#ff9900')+'<br>Dégâts : '+font(59,'red');
const plain='Début du combat Nord vs Sud<br><br>'+colored('Nord')+'<br><br>VERSUS<br><br>'+colored('Sud');
const big=value=>'<span style="font-size: 22px; line-height: normal">'+value+'</span>';
test('Titre en texte brut et ancienne palette avec deux noms confirmés dans l’ordre',()=>play(plain,2));
test('Le titre court accepte un prénom confirmé par la fiche et les tailles BBCode des valeurs',()=>{
  const turn='<div align="center">'+big('Nord vs Sud – Tour 3')+'</div><br><br>';
  const body=(colored('Nord de la Mer')+'<br>'+big('----VERSUS----')+'<br>'+colored('Sud')).replace(/>(\d+)<\/font>/g,(_,n)=>'>'+big(n)+'</font>');
  play(turn+body,2,(_,cards)=>assert.equal(cards[0].dataset.personnage,'nord de la mer'));
  play(turn+body.replace('font-size: 22px','display: none'),0);
});
for(const [kind,body] of Object.entries({
  'noms inversés':plain.replace('Nord vs Sud','Sud vs Nord'),
  'sans séparation':plain.replace('VERSUS',''),
  'séparation protégée':plain.replace('VERSUS','[quote]VERSUS[/quote]'),
  'simple texte':plain.replace('Début du combat','Je propose'),
  'citation': '<div class="quote">'+plain+'</div>'
})){
  test('Titre sans balise ignoré avec '+kind,()=>play(body,0));
}
test('Un nom d’équipe souligné suivi de PV sur une autre ligne exige un titre concordant',()=>{
  const side=(letter,name)=>'<u>Equipe '+letter+' : '+name+'</u><br><br>'+colored(name).split(' : ').slice(1).join(' : ')+
    '<br><u>Capacités spéciales</u> : <i>Flamme</i> : Embrase la cible.';
  const group='<div align="center">Début du combat Nord VS Sud<br>T2</div><br>'+side('A','Nord')+'<br><br>'+side('B','Sud');
  play(group,2,(_,cards)=>{
    assert.deepEqual(cards.map(c=>c.dataset.personnage),['nord','sud']);
    for(const c of cards)assert.match(c.textContent,/Embrase la cible/);
  });
  play(group.replace('Nord VS Sud','Sud VS Nord'),0);
  play(group.replace('Equipe B','Equipe A'),0);
  play(group.replace('Equipe B','Equipe C'),0);
});
