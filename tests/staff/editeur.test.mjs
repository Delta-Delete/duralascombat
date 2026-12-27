import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {read} from '../helpers.mjs';

// Charger les dépendances de l’atelier dans leur ordre réel, sans accès réseau
// ni connexion au dépôt public. Seuls les scripts du dépôt sont évalués.
const {window}=new JSDOM(read('editeur/index.html'),{
  url:'https://test.invalid/duralascombat/editeur/',runScripts:'outside-only'
});
after(()=>window.close());
const {document}=window;
const scripts=[...document.querySelectorAll('script[src]')];
const fichiers=['moteur.js','sources-fiches.js','simulateur/lecture.js','editeur/apercu.js','liens-atelier.js'];
assert.equal(scripts.length,fichiers.length);
for(const [i,s] of scripts.entries()){
  assert.equal(new URL(s.src).pathname,'/duralascombat/'+fichiers[i]);
  Object.defineProperty(document,'currentScript',{value:s,configurable:true});
  window.eval(read(fichiers[i]));
}
delete document.currentScript;
const apercu=window.ApercuPortrait.ouvrir(document);
const box=document.getElementById('preview');
const model={name:'Lampion',id:'lampion',category:'joueur',race:'Humain',src:'',ratio:1,
  x:23,y:47,zoom:92,mirror:false,paper:false,overflow:false,aliases:['Pierre'],
  traits:[['Lanterne','Éclaire','active']]};
const base='<strong class="humain">Lampion</strong> : <strong class="vitalité">123</strong><br>'+
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">222</strong><br>'+
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">333</strong><br>';
const label='<span class="bestiaire-champ">Capacités spéciales</span> : ';
const item=(cls,detail)=>'<li class="capacité_spéciale '+cls+'"><em>Garde</em> : '+detail+'</li>';
function afficher(texte,portrait=model){
  const fiche=apercu.coller(texte,model);
  const hud=apercu.afficher(box,{portrait,nom:portrait.name,teinte:'humain',opacity:38,fiche,traits:fiche.traits});
  assert.equal(box.querySelectorAll('[data-fdc]').length,1);
  return hud;
}
const etats=()=>[...box.querySelectorAll('li[data-fdc-state]')].map(n=>n.dataset.fdcState);

test('Atelier • la vitesse du bandeau et la liste des règles restent hors de la fiche',()=>{
  const debut='<ol><li>Règle test : équipe bleue.</li></ol><em>Vitesse totale de l’équipe : <strong class="vitesse">777</strong></em><br>';
  const aura='<span class="bestiaire-champ">Aura</span> : <strong class="aura">999</strong><br>';
  afficher(debut+base.replace('class="vitesse"','class="vitesse all"')+aura+label+'<ul>'+item('imblocable','Test.')+'</ul>');
  const value=key=>box.querySelector('.fdc-stats .'+key).textContent;
  assert.deepEqual(['vitalité','vitesse.all','dégâts','aura'].map(value),['123','222','333','999']);
  assert.deepEqual(etats(),['shield']);
  assert.ok(!box.textContent.includes('équipe bleue'));
});

test('Atelier • les classes cumulées, synonymes et marqueurs textuels passent par le lecteur du forum',()=>{
  const liste=[['','Test.'],['imblocable','Test.'],['inactif','Test.'],['imblocable inactif','Test.'],
    ['utilisé','Test.'],['imblocable utilisée','Test.'],['imblocable annulée','Test.'],['imblocable volée','Test.'],
    ['','Test. [Imblocable] [utilisée]'],['active','Test. [bloquée]'],['','Test. [bloquée] au prochain tour']];
  afficher(base+label+'<ul>'+liste.map(args=>item(...args)).join('')+'</ul>');
  assert.deepEqual(etats(),['normal','shield','inactive','shield-inactive','used','shield-used','blocked','stolen','shield-used','normal','normal']);
  assert.equal(box.querySelectorAll('li em').length,liste.length);
  assert.match(box.textContent,/Test\. \[Imblocable\] \[utilisée\]/);
});

test('Atelier • une capacité barrée garde son sens et les contenus étrangers restent hors de l’aperçu',()=>{
  const contenu='<li class="capacité_spéciale imblocable"><s><em>Armure</em> : <b>Parade</b></s></li>';
  afficher('<img src="https://test.invalid/image.png">'+base+label+'<ul>'+contenu+'</ul>');
  assert.equal(box.querySelector('li s em').textContent,'Armure');
  assert.deepEqual(etats(),['shield']);
  assert.equal(box.querySelector('img,a,iframe,script'),null);
});

test('Atelier • conserver les capacités pour trois statistiques seules, les retirer sur demande en texte ou HTML',()=>{
  const brut='Vitalité : 123\nVitesse : 222\nDégâts : 333';
  for(const fiche of [base.replace('Lampion','Pierre'),brut]){
    afficher(fiche);
    assert.equal(box.querySelector('li em').textContent,'Lanterne');
  }
  for(const fiche of [base+label+'aucune',brut+'\nCapacités spéciales : aucune']){
    afficher(fiche);
    assert.deepEqual(etats(),[]);
  }
  assert.equal(model.traits.length,1);
});

test('Atelier • ne pas mélanger deux fiches, reprendre une citation, ni substituer un portrait',()=>{
  for(const texte of [base+base,base.replace('Lampion','Bertrand'),base.replace('vitesse','absente'),
      '<blockquote>'+base+'</blockquote>','<div hidden>'+base+'</div>','', 'x'.repeat(250001)]){
    assert.throws(()=>apercu.coller(texte,model),undefined,texte.slice(0,100));
  }
});

test('Atelier • contrôler le titre du tableau et les corrections avant de reprendre une fiche de joueur',()=>{
  const fiche=(nom,pv)=>'<table><tr><td>Portrait</td><th>Stats &amp; équipements de '+nom+'</th></tr>'+
    '<tr><td>Vitalité</td><td>'+pv+'</td></tr><tr><td>Vitesse</td><td>1 020</td></tr>'+
    '<tr><td>Dégâts</td><td>110 (+100/t)</td></tr></table>';
  assert.throws(()=>apercu.coller(fiche('Bertrand','410'),model),/nom de la fiche/i);
  for(const pv of ['<s>410</s> 350','410<br>350','410\n350']){
    assert.throws(()=>apercu.coller(fiche('Pierre',pv),model),/statistique/i);
    assert.throws(()=>apercu.coller('Vitalité : '+pv+'\nVitesse : 32\nDégâts : 90',model),/statistique/i);
  }
  assert.deepEqual(Array.from(apercu.coller(fiche('Pierre','1 230'),model).stats),[1230,1020,'110 (+100/t)']);
});

test('Atelier • conserver le cadre, le miroir et l’opacité individuelle d’une image locale puis les régler en direct',()=>{
  const src='data:image/png;base64,iVBORw0KGgo=';
  const hud=afficher(base,{...model,src,portraitOpacity:0,mirror:true});
  const art=box.querySelector('[data-fdc] > .fdc-art');
  const css=key=>art.style.getPropertyValue('--crop-'+key);
  assert.equal(art.querySelector('img').src,src);
  assert.deepEqual(['x','y','dir','zoom','opacity'].map(css),['-77%','-47%','-1','92%','0']);
  hud.tune(box,model.name,{mirror:false,x:67,zoom:130,portraitOpacity:null});
  assert.deepEqual(['x','dir','zoom','opacity'].map(css),['-67%','1','130%','0.38']);
  afficher(base);
  assert.equal(box.querySelector('.fdc-art'),null);
});

test('Atelier • arrêter explicitement le chargement en cas de dépendance manquante',()=>{
  assert.throws(()=>window.ApercuPortrait.ouvrir(document.implementation.createHTMLDocument()),/indisponible/);
});

test('Atelier • un marqueur issu d’un lien ne devient pas un état pendant le passage au texte',()=>{
  const lien='<a href="https://test.invalid/regle">[Imblocable]</a>';
  afficher(base+label+'<ul>'+item('','Test. '+lien)+item('','Test. '+lien+' [Bloquée]')+'</ul>');
  assert.equal(box.querySelector('a[href]'),null);
  assert.match(box.textContent,/Test\. \[Imblocable\]/);
  assert.deepEqual(etats(),['normal','blocked']);
});

test('Atelier • laisser au thème ses marqueurs réservés sans inventer d’état ni copier de classe inconnue',()=>{
  afficher(base+label+'<ul>'+item('non_applicable inconnue','Test.')+item('utilisée','Autre.')+'</ul>');
  assert.ok(box.querySelector('li.non_applicable'));
  assert.equal(box.querySelector('.inconnue'),null);
  assert.deepEqual(etats(),['used']);
});

test('Atelier • la saisie des statistiques seules conserve les états déjà lus avant aplatissement',()=>{
  const lien='<a href="https://test.invalid/regle">[Imblocable]</a>';
  const source=apercu.coller(base+label+'<ul>'+item('utilisée','Test. '+lien)+'</ul>',model);
  const fiche=apercu.coller('Vitalité : 80\nVitesse : 20\nDégâts : 10',{...model,traits:source.traits});
  apercu.afficher(box,{portrait:model,nom:model.name,teinte:'humain',opacity:38,fiche,traits:fiche.traits});
  assert.equal(box.querySelector('.fdc-stats .vitalité').textContent,'80');
  assert.deepEqual(etats(),['used']);
});

const trio='Vitalité : 410\nVitesse : 32\nDégâts : 90';
const complet=trio+'\nCapacités spéciales : Garde : Évite le coup.';

test('Atelier • un deuxième combattant ne devient jamais une capacité du premier',()=>{
  for(const fiche of [complet+'\n'+complet,complet+'\nPV = 222\nVitesse = 2\nDégâts = 3',
    trio+'\nÉquipement : Couronne\n'+trio,trio+'\nNuit : 120\nVitesse = 45\nDégâts = 23',
    complet+'\nCapacités spéciales : autre',complet+'\nNom : Lampion\n'+complet,
    complet+'\nNuit : 45 Vitesse : 32 Dégâts : 10'])
    assert.throws(()=>apercu.coller(fiche,model),/plusieurs fiches/i,fiche);
  const valid=apercu.coller(trio+'\nGarde : réduit les dégâts : 2 par coup.\nSoin : rend 5 PV.',model);
  assert.deepEqual(Array.from(valid.traits,t=>t[0]),['Garde','Soin']);
  const skills=apercu.coller(trio+'\nÉquipement : Bottes (Vitesse : 6 - Dégâts : 8)'+
    '\nCapacités spéciales : Vitesse : gagne +10 par tour\nVitalité : +15 %',model);
  assert.deepEqual(Array.from(skills.traits,t=>t[0]),['Vitesse','Vitalité']);
});

test('Atelier • le texte collé vérifie aussi le nom du personnage avant les valeurs',()=>{
  for(const nom of ['Nuit : ','Nuit :\n','Personnage : Nuit\n','Nom = Nuit\nRace : Elfe\n','Nom du personnage\tNuit\nClasse : Archer\n'])
    assert.throws(()=>apercu.coller(nom+trio,model),/nom de la fiche/i,nom);
  for(const nom of ['Lampion : ','Personnage : Pierre\n','Nom = Pierre\n','Nom du personnage\tPierre\n'])
    assert.deepEqual(Array.from(apercu.coller(nom+trio,model).stats),[410,32,90]);
});

test('Atelier • les tabulations séparent les colonnes, les milliers restent lisibles',()=>{
  for(const v of ['410\t350','410 \t 350','<b>410</b>\t350'])
    assert.throws(()=>apercu.coller(trio.replace('410',v),model),/statistique/i);
  const input='Vitalité :\t(1 230 / 2 000)\r\nVitesse :\t−32\r\nDégâts :\t90 %';
  assert.deepEqual(Array.from(apercu.coller(input,model).stats),['1230/2000',-32,'90%']);
});

test('Atelier • une initiale suivie d’un point ne masque pas une capacité après un pourcentage',()=>{
  const text=trio+'\nCapacités spéciales : x Vitalité III : augmente de 15% x S.N.C.F : agit à 2 x la vitesse adverse. x Garde : 5% × item.';
  const result=apercu.coller(text,model);
  assert.deepEqual(Array.from(result.traits,t=>t[0]),['Vitalité III','S.N.C.F','Garde']);
  assert.equal(result.traits[1][1],'agit à 2 x la vitesse adverse.');
  assert.equal(result.traits[2][1],'5% × item.');
});

test('Atelier • les citations et les statistiques concurrentes ne fournissent pas de fiche',()=>{
  const card=(pv,suite='')=>'<article class="creature-card"><span class="creature-name">Lampion</span>'+
    '<div class="data-stats">'+trio.replace('410',pv)+'</div>'+suite+'</article>';
  for(const fiche of [card('410<br>350'),card('<s>410</s> 350'),card('<del>410</del>'),
    card('410','<div class="data-stats">'+trio+'</div>'),'<blockquote>'+trio+'</blockquote>',
    '<div hidden>'+trio+'</div>',trio.replace('410','<s>410</s>')])
    assert.throws(()=>apercu.coller(fiche,model),undefined,fiche);
  const valid=card('1 230','<div class="data-abilities">Garde : <s>effet</s> '+
    '<div class="spoiler_content hidden" hidden="until-found">Posture de parade</div></div>');
  assert.match(apercu.coller(valid,model).traits[0][1],/Posture de parade/);
  assert.deepEqual(Array.from(apercu.coller(valid,model).stats),[1230,32,90]);
  assert.deepEqual(Array.from(apercu.coller('<blockquote>'+trio+'</blockquote>'+valid,model).stats),[1230,32,90]);
});
