import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayArchive} from '../archive.mjs';

const title='<div class="titre">Combat</div><br>';
const blank='<div class="bestiaire-séparation"></div>';
const split='<div class="combat-séparation">Contre</div>';
const field=(text,cls='bestiaire-champ')=>'<strong'+(cls?' class="'+cls+'"':'')+'>'+text+'</strong>';
const actor=(name,hp=80,cls='humain',style='bestiaire-champ')=>field(name,cls)+' : '+field(hp,'vitalité')+'<br>'+
  field('Vitesse',style)+' : '+field(50,'vitesse')+'<br>'+field('Dégâts',style)+' : '+field(25,'dégâts');
const label='<br>'+field('Capacités spéciales')+' :<br>';
const power=(name,more='')=>'<li class="capacité_spéciale"><em>'+name+'</em> : Action.'+more+'</li>';

test('Défi • conserver le récit et les tirets, sans en faire un titre ni une capacité',()=>{
  const text='Avant le défi.<br>'+blank+'<br>Récit.<br>'+actor('Ragnör Lüpusànghrën',85,'thérianthrope','')+
    '<br><br>---<br><br>'+actor('Hildegardä',70,'hybride','');
  replayArchive(5428,132994,text,(post,cards)=>{
    assert.deepEqual(cards.map(c=>c.dataset.personnage),['ragnör lüpusànghrën','hildegardä']);
    assert.ok(post.querySelector('.bestiaire-séparation'));
    assert.ok(post.textContent.includes('---'));
    assert.ok(!post.querySelector('.titre,[data-fdc] li'));
    assert.equal(cards[0].querySelectorAll('.fdc-stats .bestiaire-champ').length,2);
  },{expected:2});
  for(const [id,html] of [[132993,text],[132994,text.replace('---','--- suite')],[132994,text.replace('Dégâts','Notes')],
    [132994,text.replace('Hildegardä','Inconnue')],[132994,'<blockquote>'+text+'</blockquote>']])
    replayArchive(5428,id,html,null,{expected:0});
});

test('Triplets en fiche-champ • ne changer que les trois champs, le temps du rendu',()=>{
  const typed=(name,cls)=>actor(name,80,cls,'fiche-champ')+'<br>'+field('Capacités spéciales','fiche-champ')+' :<br>'+power('Soin')+'<br>';
  const html=field('Vitesse','fiche-champ')+'<br>'+title+typed('Sylhsilscesth','naga')+typed('Izzirszaaz','naga')+
    '<div class="bestiaire-séparation">Contre</div><br>'+typed("Élémentaire d'air",'bestiaire-nom');
  replayArchive(6350,150438,html,(post,cards)=>{
    assert.equal(post.querySelectorAll('.fiche-champ').length,1);
    assert.deepEqual(cards.map(c=>c.querySelectorAll('li').length),[1,1,1]);
  },{expected:3});
  replayArchive(6350,150439,html,null,{expected:0});
});

test('Gnomes • garder les zéros publiés, les deux derniers triplets barrés à 50 PV et le crochet',()=>{
  const monster=(name,hp)=>actor(name,hp,'bestiaire-nom');
  const bar=text=>'<span><strike>'+text+'</strike></span>';
  const start=title+actor('Dame Ara')+label+'* <em>Garde</em> : Protège.<br>'+
    bar('* <em>Mirage</em> : Copie.')+'<br>* <em>Soin</em> : Guérit.<br><br>'+
    actor('Yọr')+'<br>'+split+'<br>'+monster('Brelok, roi du clan Bibelot',500)+'<br>'+
    bar(monster('Gnome sorcier',0))+'<br>'+
    [...'ABCD'].map(id=>bar((id==='A'?'<br>':'')+monster('Gnome des Fjords '+id,0))).join('<br>')+'<br>';
  const tail=bar(monster('Gnome des Fjords E',50)+'<br><br>'+monster('Gnome des Fjords F',50)+'[');
  replayArchive(4317,119391,start+tail,(post,cards)=>{
    assert.equal(cards.filter(c=>c.dataset.ko).length,5);
    assert.ok(cards.slice(-2).every(c=>!c.dataset.ko&&c.dataset.retired&&c.querySelector('.vitalité').textContent==='50'));
    assert.equal(cards[0].querySelectorAll('li[data-fdc-legacy-state="unknown"]').length,3);
    assert.ok(post.textContent.includes('['));
  },{expected:10});
  replayArchive(4317,119391,start+tail.replace('[','Récit.'),(post,cards)=>{
    assert.ok(!cards.some(c=>c.dataset.personnage==='gnome des fjords f'&&c.dataset.ko));
    assert.ok(post.textContent.includes('Récit.'));
  });
});

test('Rongeurs • garder les acteurs sans inventer une classe à un nom libre voisin',()=>{
  const foes=(id,hp)=>actor("Rongeur d'os "+id,hp,'')+label;
  const left=actor('Unda Selach',210,'abyssal')+'<br>'+blank+'<br><u>Vitesse cumulée</u> : '+field(1200,'vitesse')+'<br>';
  const text=title+actor('Kaïna Garnet')+label+power('Calebasse Piñata','<br><br>'+left+foes('A',385))+
    power('Rapidité','<br><br>'+foes('B',400))+power('Rapidité');
  replayArchive(4350,115985,text,(post,cards)=>{
    assert.deepEqual(cards.map(c=>c.querySelector('.vitalité').textContent),['80','210','385','400']);
    assert.ok(post.textContent.includes('1200'));
  },{expected:4});
  for(const html of [text.replace("d'os B","d'os C"),text.replace(left,'<blockquote>'+left+'</blockquote>')])
    replayArchive(4350,115985,html,(_,cards)=>assert.ok(!cards.some(c=>c.dataset.personnage==="rongeur d'os b")));
});

test('Guivres • sortir deux homonymes et le camp adverse des puces de leur prédécesseur',()=>{
  const ready=(name,cls,hp)=>actor(name,hp,cls)+label;
  const foe=ready("Élémentaire d'air",'bestiaire-nom',130)+'<ul>'+power('Soin')+'</ul>';
  const guivre=hp=>ready('Guivre','bestiaire-nom',hp);
  const html=title+actor('Kahunaruku')+'<br>'+actor('Esprit de Kähan')+'<br>'+guivre(80)+
    power('Enfouissement','<br><br>'+guivre(90))+power('Enfouissement','<br><br>'+blank+'<br>'+foe);
  replayArchive(7124,163183,html,(post,cards)=>{
    assert.deepEqual(cards.map(c=>c.querySelector('.vitalité').textContent),['80','80','80','90','130']);
    assert.deepEqual(cards.map(c=>c.querySelectorAll('li').length),[0,0,1,1,1]);
    assert.ok(!post.querySelector('li .bestiaire-séparation'));
  },{expected:5});
  for(const sample of [html.replace(foe,'<blockquote>'+foe+'</blockquote>'),
    html.replace(foe,foe.replace('class="vitalité"','hidden class="vitalité"'))])
    replayArchive(7124,163183,sample,(_,cards)=>assert.ok(!cards.some(c=>c.dataset.personnage==="élémentaire d'air")));
});

test('Explorateurs • préserver le simulacre, les lignes en couleur et leur avertissement',()=>{
  const html='<div align="center">Trio d\'explorateurs - Créatures aquatiques</div><br><u>Équipe d\'explorateurs:</u><br>'+
    actor('Corbeau')+'<br>'+field('Image rémanente de <span class="humain">Corbeau</span>','invocation')+' : '+field(50,'vitalité')+'<br>'+
    actor("Mowgl\'ia")+'<br>'+actor('Lana')+'<br><u>Équipe aquatique :</u><br>'+
    'Isonade : <font color="green">159</font>';
  replayArchive(4269,114038,html,(post,cards)=>{
    assert.deepEqual(cards.map(c=>c.dataset.personnage),['corbeau',"mowgl'ia",'lana']);
    assert.match(post.textContent,/Tour partiellement converti/);
    assert.ok(!post.querySelector('[data-fdc] font'));
    assert.equal(post.querySelector('font').textContent,'159');
  },{expected:3});
  replayArchive(4269,114038,html.replace('aquatique :','ennemie :'),null,{expected:0});
});
