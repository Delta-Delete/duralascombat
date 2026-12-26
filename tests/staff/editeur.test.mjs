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
const fichiers=['hud.js','sources-fiches.js','simulateur/lecture.js','editeur/apercu.js','liens-atelier.js'];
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
