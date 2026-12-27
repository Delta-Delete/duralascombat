import {test} from 'node:test';
import assert from 'node:assert/strict';
import {message,preview} from '../helpers.mjs';
import {emptyRegistry,snapshot} from '../archive.mjs';

// Structure de t4098, message 114023. La reconnaissance ne dépend ni du
// numéro du sujet, ni des noms, ni d'une valeur particulière de vitesse.
const title='<div class="titre">Les gardes de la Zéphyr CONTRE les prédateurs de Dasikon Teràs</div>';
const opposition='<div class="combat-séparation">Contre</div>';
const left='Vitesse des gardes : <strong class="vitesse">1842</strong>';
const right='Vitesse des prédateurs : <strong class="vitesse">3350</strong>';
function card(name,speed,modifier=''){
  return '<strong class="bestiaire-nom">'+name+'</strong> : <strong class="vitalité">2000</strong><br>'+
    '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">'+speed+'</strong>'+modifier+'<br>'+
    '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">200</strong>'+modifier;
}
const duel=[title,left,card('Alpha',12),opposition,right,card('Beta',34)].join('<br><br>');
function verify(html,expected=[],size=2,path='/t999-test'){
  const {document,hud}=preview(emptyRegistry,path);
  const post=message(document,html,114023),restore=snapshot(post);
  const speeds=[...post.querySelectorAll('.vitesse')];
  const count=hud.enhancePost(post);
  assert.equal(count,size);
  const teams=[...post.querySelectorAll('[data-fdc-team]')];
  assert.deepEqual(teams.map(el=>el.querySelector('.vitesse').textContent),expected);
  for(const team of teams){
    const value=team.querySelector('.vitesse');
    assert.ok(speeds.includes(value));
    assert.equal(hud.compare(team).published,value.textContent);
    assert.equal(hud.compare(team).automatic,false);
    assert.equal(team.hasAttribute('data-calcul'),false);
  }
  const rendered=post.outerHTML;
  assert.equal(hud.enhancePost(post),count);
  assert.equal(post.outerHTML,rendered);
  const cards=[...post.querySelectorAll('[data-fdc]')].map(n=>n.outerHTML);
  const totals=teams.map(el=>hud.compare(el).total);
  if(teams.length)assert.doesNotMatch(post.querySelector('.fdc-warning-list')?.textContent||'',/Écart à vérifier/);
  hud.restore(post);
  restore();
  return {cards,totals};
}
test('Deux totaux publiés, sept cartes inchangées et aucune somme partielle',()=>{
  const text=[title,'Malus de terrain','<em>Les prédateurs commencent le combat.</em>',left,
    card('Urua',372),card('Diagoras',251),card('Ehawee',1219),
    '<dl class="codebox spoiler"><dd>Effet</dd></dl>* <em>Mirage</em> : Un double apparaît.<br>'+
    '* <em>Rapidité</em> : Deux attaques.',
    '<strong class="bestiaire-nom">Image rémanente</strong> : <strong class="vitalité">1000</strong>'+
    '<br>* <em>Mirage</em> : Subit les dégâts à la place d’Ehawee.',
    opposition,right,card('Vynotyx primaire',350,' (-317/tour)'),
    card('Vynotyx',1500,' (-317/tour)'),card('Vynotyx',1500,' (-317/tour)')].join('<br><br>');
  const original=verify(text.replace(title,''),[],7,'/t4098-archive');
  const result=verify(text,['1842','3350'],7,'/t4098-archive');
  assert.deepEqual(result.cards,original.cards);
  assert.deepEqual(result.totals,[null,null]);
});
test('Les nombres de l’arbitre sont conservés pour une autre paire de camps',()=>{
  const other=duel.replaceAll('gardes','marins').replaceAll('prédateurs','requins')
    .replace('1842','1 777').replace('3350','382');
  assert.deepEqual(verify(other,['1 777','382']).totals,[12,34]);
});
for(const [name,html] of [
  ['Sans titre',duel.replace(title,'')],
  ['Titre caché',duel.replace('class="titre"','class="titre" aria-hidden="TRUE"')],
  ['Titre cité',duel.replace(title,'<blockquote>'+title+'</blockquote>')],
  ['Deux titres',duel.replace(title,title+'<br>'+title)],
  ['Titre avec un attribut du HUD',duel.replace('class="titre"','class="titre" data-fdc-title="1"')],
  ['Titre raconté',duel.replace('Les gardes','Au sujet des gardes')],
  ['Titre approchant',duel.replace('Les gardes','Les gardes-frontières')],
  ['Camps inversés',duel.replace('Les gardes','Les prédateurs').replace('les prédateurs de','les gardes de')],
  ['Même nom',duel.replaceAll('prédateurs','gardes')],
  ['Total manquant',duel.replace(right,'')],
  ['Valeur absente',duel.replace('3350','')],
  ['Valeur automatique',duel.replace('1842','auto')],
  ['Valeur corrigée',duel.replace('3350','<s>12</s>3350')],
  ['Valeur risquée',duel.replace('3350','9007199254740993')],
  ['Valeur masquée',duel.replace('>3350',' style="opacity:0">3350')],
  ['Faux marqueur',duel.replace('class="combat-séparation"','class="combat-séparation" data-fdc-versus="1"')],
  ['Texte intercalaire',duel.replace(left,left+'<br>Une anecdote')],
  ['Texte après le séparateur',duel.replace(right,'À titre indicatif<br>'+right)],
  ['Valeur dans la phrase',duel.replace(left,left+' par tour')],
  ['Troisième total',duel.replace(left,left+'<br>'+left)]
]) test('Conserver les lignes natives • '+name,()=>verify(html));
test('Le titre seul n’active pas le HUD',()=>verify(duel.replace(opposition,''),[],0));

test('Totaux historiques • les deux camps conservent leurs libellés, les chiffres et les noms répétés',()=>{
  const scene=(label,value='164')=>[title,label+' : <strong class="vitesse">'+value+'</strong> ',
    card('Alpha',12),card('Robot',76),card('Robot',76),opposition,
    'Vitesse de ÉQUIPE_B : <strong class="vitesse">95</strong>.',card('Beta',34)].join('<br><br>');
  for(const label of ["Vitesse de l'équipe technologique","Vitesse d’Alpha &amp; Co",
    "Vitesse cumulée de l’équipe Horeil","Vitesse de ÉQUIPE_A"]){
    const html=scene(label);
    const result=verify(html,['164','95'],4);
    assert.deepEqual(result.totals,[164,34]);
    assert.deepEqual(result.cards,verify(html.replace(label,'Annonce'),['95'],4).cards);
  }
  for(const v of ['?','-64','400 (+2)','<s>120</s> 95','0,3','90 12'])
    verify(scene("Vitesse d’Alpha &amp; Co",v),['95'],4);
  for(const l of ["Vitesse d’Autre &amp; Co","Vitesse d’Alpha","Vitesse de l’équipe trop rapide","Sa vitesse de ÉQUIPE_A"])
    verify(scene(l),['95'],4);
  const {document,hud}=preview(emptyRegistry,'/t999-test');
  const post=message(document,scene("Vitesse d’Alpha &amp; Co",'auto'),114023),restore=snapshot(post);
  assert.equal(hud.enhancePost(post),4);
  const banners=[...post.querySelectorAll('[data-fdc-team]')];
  assert.deepEqual(banners.map(b=>b.querySelector('.vitesse').textContent),['164','95']);
  assert.deepEqual(banners.map(b=>hud.compare(b).published),['auto','95']);
  assert.ok(banners[1].textContent.endsWith('95.'));
  hud.restore(post);
  restore();
  const old=scene("Vitesse d’Alpha &amp; Co");
  verify(old.replace('164</strong> ','164</strong> par tour'),['95'],4);
  verify(old.replace('164</strong> ','164</strong> <br>Texte.'),['95'],4);
  verify(old.replace(': <strong class="vitesse">164',': <strong hidden class="vitesse">164'),['95'],4);
});
