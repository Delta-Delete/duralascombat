import {test} from 'node:test';
import assert from 'node:assert/strict';
import {read,registry} from '../helpers.mjs';
import {root,openStaff} from '../outils-staff.mjs';

const sample={category:'bestiaire',aliases:[],race:'',src:'',ratio:1,x:50,y:50,
  zoom:100,mirror:false,paper:false,overflow:false};
const portraits=['Lampion','Luciole'].map(name=>({...sample,name,id:name.toLowerCase()}));
const beast=(name,family)=>'<article class="creature-card" data-category="'+family+'">'+
  '<div class="creature-name">'+name+'</div><div class="data-stats">Vitalité : 100 Vitesse : 50 Dégâts : 2</div></article>';

const open=(t,path,options)=>openStaff(t,path,{site:{version:1,portraits},...options});

function neutral({doc,get}){
  assert.ok(get('editor').hidden);
  assert.equal(get('current').textContent,'');
  assert.equal(doc.querySelector('#list [aria-current="true"]'),null);
  assert.ok(!get('emptyRegistry').hidden);
  assert.equal(get('source').getAttribute('src'),null);
  assert.equal(get('preview').childElementCount,0);
}

test('Maintenance → atelier • limites de la fiche, accents et caractères réservés',async t=>{
  const nom='Élan & Plume + #?'.padEnd(150,'ô'),famille='F'.repeat(80);
  const oversized='N'.repeat(151);
  const {doc}=await open(t,'maintenance/',{
    beasts:beast(nom,famille)+beast(oversized,'Félins')+beast('Loup','F'.repeat(81))
  });
  const row=name=>[...doc.querySelectorAll('#list article')].find(el=>el.querySelector('h3').textContent===name);
  for(const [name,max] of [[oversized,'150'],['Loup','80']]){
    assert.ok(row(name));
    assert.equal(row(name).querySelector('a[href*="editeur/"]'),null);
    assert.ok(row(name).querySelector('.caution').textContent.includes(max));
    assert.ok(row(name).querySelector('details'));
  }
  const link=row(nom).querySelector('a[href*="editeur/"]');
  assert.ok(link.href.startsWith(root+'editeur/'));
  const app=await open(t,link.href.slice(root.length)),{get}=app;
  neutral(app);
  assert.ok(get('identityDialog').open);
  assert.equal(get('name').value,nom);
  assert.equal(get('name').maxLength,nom.length);
  assert.equal(get('category').value,'bestiaire');
  assert.equal(get('race').maxLength,famille.length);
  assert.equal(get('race').value,famille);
  assert.equal(get('playerId').value,'');
  assert.equal(get('list').childElementCount,portraits.length);
  get('identityForm').requestSubmit();
  assert.equal(get('identityError').textContent,'');
  assert.equal(get('current').textContent,nom);
  assert.equal(get('save').disabled,false);
  get('undo').click();
  neutral(app);
});

test('Atelier • un profil ouvre un formulaire sans présélection ni sauvegarde',async t=>{
  const app=await open(t,'editeur/?nom=E%CC%81toile%20%20du%20soir&nouveau=joueur&profil=123');
  const {get,doc}=app;
  assert.ok(get('identityDialog').open);
  assert.equal(get('category').value,'joueur');
  assert.equal(get('playerId').value,'123');
  assert.equal(get('name').value,'Étoile du soir');
  get('identityDialog').querySelector('[data-close]').click();
  neutral(app);
  doc.querySelector('#list [data-id="luciole"]').click();
  assert.equal(get('current').textContent,'Luciole');
  assert.ok(get('save').disabled);
});

test('Atelier • ouverture libre, sélection explicite et correspondance des identifiants du registre',async t=>{
  const {get,w}=await open(t,'editeur/?v=test');
  assert.equal(get('current').textContent,'Lampion');
  const other=await open(t,'editeur/?portrait=luciole&v=test');
  assert.equal(other.get('current').textContent,'Luciole');
  for(const {id} of registry.portraits){
    const href=new URL(w.LiensAtelier.url({portrait:id}),w.location.href);
    assert.equal(w.LiensAtelier.read(href.searchParams).portrait,id);
  }
});

for(const [query,message] of [
  ['portrait=introuvable',/absente/],['portrait=',/Identifiant/],
  ['portrait=lampion&portrait=luciole',/plusieurs/],
  ['portrait=lampion&nouveau=joueur&nom=Artus',/incompatibles/],
  ['nouveau=bestiaire&nom='+'Z'.repeat(151),/150/],
  ['nouveau=bestiaire&nom=B&famille='+'F'.repeat(81),/80/],
  ['nouveau=joueur&nom=Ali&profil=0',/profil/],
  ['nom=Perdu',/Type/],['nouveau=joueur&nom=Bad%0AName',/Nom/],
  ['nouveau=joueur&nom=Ali&famille=F',/incompatibles/]
]){
  test('Atelier • aucune fiche modifiable sur un lien invalide · '+query.slice(0,39),async t=>{
    const app=await open(t,'editeur/?'+query);
    neutral(app);
    assert.match(app.get('alert').textContent,message);
    assert.equal(app.get('identityDialog').open,false);
    assert.equal(app.get('list').childElementCount,portraits.length);
    assert.equal(app.get('changesCount').textContent,'0');
    app.doc.querySelector('#list [data-id="luciole"]').click();
    assert.equal(app.get('current').textContent,'Luciole');
    assert.ok(app.get('alert').hidden);
  });
}

test('Atelier • registre ou lecteur absent lors de la préparation',async t=>{
  for(const options of [{offline:true},{noModule:true}]){
    const app=await open(t,'editeur/?nouveau=joueur&nom=Ali',options);
    neutral(app);
    assert.equal(app.get('identityDialog').open,false);
    assert.ok(!app.get('alert').hidden);
  }
});

test('Atelier • rouvrir le bestiaire après une panne réessaie puis partage la page réussie',async t=>{
  const {doc,w,get}=await open(t,'editeur/?portrait=lampion');
  const idle=async()=>{
    for(let i=0;i<80&&get('refreshSheet').disabled;i++)await new Promise(r=>setImmediate(r));
    assert.equal(get('refreshSheet').disabled,false);
  };
  await idle();
  assert.match(get('sheetStatus').textContent,/indisponible/i);
  let requests=0;
  w.fetch=async input=>{
    assert.match(String(input),/t556-bestiaire-de-duralas$/);
    requests++;
    return new Response(beast('Lampion','Lumière')+beast('Luciole','Lumière'));
  };
  for(const id of ['luciole','lampion']){
    doc.querySelector('#list [data-id="'+id+'"]').click();
    await idle();
    assert.match(get('sheetOrigin').textContent,/Forum consulté/);
    assert.equal(get('sheetStatus').textContent,'');
  }
  assert.equal(requests,1);
});

test('Atelier • la fiche régionale permet de cadrer le Voleur avec les bonnes valeurs',async t=>{
  const book=JSON.parse(read('data/fiches.json'));
  const site={version:1,portraits:registry.portraits.filter(p=>p.id==='voleur')};
  const {w,get}=await open(t,'editeur/?portrait=voleur',{book,site,beasts:beast('Voleur','Humanoïdes')});
  assert.equal(get('sheetLink').href,book.fiches.voleur.url);
  assert.equal(get('refreshSheet').hidden,true);
  assert.match(get('sheetOrigin').textContent,/Relevé régional/);
  assert.match(get('sheetNote').textContent,/Kastalinn/);
  assert.equal(get('preview').querySelector('.vitalité').textContent,'400');
  assert.equal(get('preview').querySelector('.fdc-art img').src,site.portraits[0].src);
  const {isRegional}=w.DuralasSources;
  for(const s of ['15-description-des-lieux-et-monstres-presents#27','17-description-des-lieux-et-monstres-presents#35',
    '17-description-des-lieux-et-monstres-presents?copie#27','17-autre-page#27'])
    assert.equal(isRegional('https://www.lemondededuralas.org/t'+s),false);
  assert.equal(isRegional(book.fiches.voleur.url.replace('.org/','.org.example/')),false);
});
