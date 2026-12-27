import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as tick } from 'node:timers/promises';
import { JSDOM, VirtualConsole, requestInterceptor } from 'jsdom';
import { config, read } from '../helpers.mjs';
import { versionMoteur } from '../../scripts/versions.mjs';

const site='https://suivi.invalid/duralascombat/', forum='https://www.lemondededuralas.org/';
const version=versionMoteur(config.revision);
const revision=version+'-p0123456789abcdef';
const files=new Map(['suivi-joueurs/suivi.js','moteur.js','sources-fiches.js'].map(name=>[name,read(name)]));
const member=(id,name,group=1)=>'<tr><td class="avatar"><a href="/u'+id+'"></a></td>'+
  '<td><a class="gen" href="/u'+id+'"><span class="usr_grp_clr group-'+group+'">'+name+'</span></a></td></tr>';
const sheet=effect=>'<table>'+['Race','Classe','Vitalité','Vitesse','Dégâts','Capacités spéciales'].map((field,i)=>
  '<tr><td>'+field+' :</td><td>'+['Elfe','Archer',410,30,28,effect][i]+'</td></tr>').join('')+'</table>';
const textSheet=effect=>sheet('<textarea>'+effect+'</textarea>');
const basic=textSheet('Garde : effet');
const pair='<table>'+member(1,'Aube')+member(2,'Nuit')+'</table>';
const title=name=>'<h2>Stats &amp; équipements de '+name+'</h2>';
const forumline=body=>'<table class="forumline"><tr><td>'+body+'</td></tr></table>';
const portraits={version:1,portraits:[{id:'aube',category:'joueur',name:'Étoile',aliases:['Aube']},
  {id:'autre',category:'joueur',name:'Ancien personnage',forumId:'2'}]};
const book={version:1,fiches:{aube:{name:'Aube',url:forum+'u1rpgsheet'}}};

async function until(done){
  for(let n=0;n<200&&!done();n++)await tick();
  assert.ok(done(),'Transition du suivi non terminée');
}

// Charger la page réellement publiée. Le registre connaît Aube par son alias.
// Le deuxième numéro de compte a changé de personnage. Aucune sortie réseau.
async function open(t,{directory=pair,answers={},failures=new Set()}={}){
  const url=site+'suivi-joueurs/', requests=[], errors=[];
  const data={'config.json':{...config,revision},'data/portraits.json':portraits,'data/fiches.json':book};
  let blob,download;
  function serve(input,options){
    const target=new URL(input,url);
    const name=target.href.startsWith(site)?target.href.slice(site.length).split('?')[0]:target.pathname.slice(1);
    requests.push({name,href:target.href,options});
    if(failures.has(name))return new Response('',{status:404});
    if(Object.hasOwn(answers,name)){
      const answer=answers[name];
      return typeof answer==='function'?answer(options):new Response(answer);
    }
    if(target.href.startsWith(site)){
      if(files.has(name))return new Response(files.get(name),{headers:{'content-type':'application/javascript; charset=utf-8'}});
      if(Object.hasOwn(data,name))return Response.json(data[name]);
    }
    if(target.href===forum+'memberlist')return new Response(directory);
    if(target.href.startsWith(forum+'memberlist?'))return new Response('<table>'+member(3,'Lune')+'</table>');
    if(target.href.startsWith(forum)&&/^u[1-3]rpgsheet$/.test(name))return new Response(basic);
    errors.push(target.href);
    return new Response('',{status:404});
  }
  const virtualConsole=new VirtualConsole();
  virtualConsole.on('jsdomError',error=>{
    if(error.type!=='resource-loading'||!failures.size)errors.push(error.message);
  });
  const {window}=new JSDOM(read('suivi-joueurs/index.html'),{
    url,virtualConsole,runScripts:'dangerously',
    resources:{interceptors:[requestInterceptor(request=>serve(request.url))]},
    beforeParse(w){
      w.fetch=async (input,options)=>serve(input,options);
      w.scrollTo=()=>{};
      w.TextDecoder=TextDecoder;
      w.URL.createObjectURL=file=>{blob=file;return 'blob:test'};
      w.HTMLAnchorElement.prototype.click=function(){download=this.download};
    }
  });
  t.after(()=>{window.close();assert.deepEqual(errors,[])});
  const get=id=>window.document.getElementById(id);
  await until(()=>!get('tools').disabled||!get('retry').hidden);
  const hits=name=>requests.filter(r=>r.name===name);
  async function scan(){
    get('scan').click();
    await until(()=>get('scan').textContent==='Vérifier les fiches');
  }
  async function exported(page=1){
    blob=download=undefined;
    get('download').click();
    assert.equal(download,'Duralas-Joueurs-page-'+page+'.json');
    assert.equal(blob.type,'application/json');
    const json=await new Promise((resolve,reject)=>{
      const reader=new window.FileReader();
      reader.onload=()=>resolve(reader.result);
      reader.onerror=reject;
      reader.readAsText(blob);
    });
    return JSON.parse(json).entries;
  }
  function filter(id,text){
    get(id).value=text;
    get(id).dispatchEvent(new window.Event(id==='filter'?'change':'input'));
  }
  return {window,get,hits,requests,scan,exported,filter};
}

test('Suivi • le relevé JSON et le lecteur des fiches conservent les mêmes états et descriptions',async t=>{
  const answers={
    u1rpgsheet:textSheet('[s]Garde : effet [Imblocable][/s]'),
    u2rpgsheet:textSheet('Garde : effet [Bloquée] au tour suivant')
  };
  const {window,get,hits,requests,scan,exported}=await open(t,{answers});
  assert.equal(hits('suivi-joueurs/suivi.js')[0].href,site+'suivi-joueurs/suivi.js?v='+version);
  for(const name of ['moteur.js','sources-fiches.js'])assert.equal(hits(name).length,0);
  assert.equal(get('list').querySelectorAll('article').length,2);
  assert.equal(get('list').querySelectorAll('article[data-done]').length,1);
  assert.match(get('list').querySelector('a[href*="editeur/"]').href,/portrait=aube$/);
  await scan();
  assert.match(get('status').textContent,/2 \/ 2 fiches lues/);
  const entries=await exported();
  assert.deepEqual(entries.map(row=>row.sheet.traits),[
    [['Garde','effet [Imblocable]','imblocable utilisée']],
    [['Garde','effet [Bloquée] au tour suivant','active']]
  ]);
  for(const row of entries){
    const html=answers['u'+row.forumId+'rpgsheet'];
    assert.deepEqual(row.sheet,JSON.parse(JSON.stringify(window.DuralasSources.parse(html,{name:row.name}))));
    assert.deepEqual(row.sheet.stats,[410,30,28]);
    assert.equal(row.race,'Elfe');
    assert.equal(row.classe,'Archer');
    assert.equal(row.fields,undefined);
    assert.equal(row.error,undefined);
  }
  await scan();
  for(const name of ['moteur.js','sources-fiches.js','data/portraits.json','data/fiches.json']){
    assert.deepEqual(hits(name).map(r=>r.href),[site+name+'?v='+revision]);
  }
  for(const name of ['u1rpgsheet','u2rpgsheet']){
    assert.equal(hits(name).length,1);
    assert.equal(hits(name)[0].options.credentials,'omit');
    assert.equal(hits(name)[0].options.redirect,'error');
  }
  assert.equal(requests.length,9);
  assert.equal(window.DuralasHUD,undefined);
  assert.equal(window.document.querySelector('[data-fdc],link[rel="stylesheet"],script[data-simulateur]'),null);
});

test('Suivi • un marqueur dans un lien garde son sens et les éléments du forum restent inertes',async t=>{
  const answers={
    u1rpgsheet:sheet('<ul><li class="capacité_spéciale imblocable utilisée"><em>Garde</em> : effet</li>'+
      '<li class="capacité_spéciale">Riposte : effet <a href="https://autre.invalid">[Imblocable]</a></li></ul>'),
    u2rpgsheet:basic+'<script>window.injected=true</script><img src="https://autre.invalid/a.png">'
  };
  const {window,scan,exported}=await open(t,{answers});
  await scan();
  const [a,b]=await exported();
  assert.deepEqual(a.sheet.traits,[['Garde','effet','imblocable utilisée'],['Riposte','effet [Imblocable]','active',false,true]]);
  assert.deepEqual(b.sheet.traits,[['Garde','effet','active']]);
  assert.equal(window.injected,undefined);
  assert.equal(window.document.querySelector('img,li'),null);
});

test('Suivi • fiches incomplètes ou ambiguës puis nouvelle lecture sans résidu',async t=>{
  const answers={u1rpgsheet:basic.replace('<td>30</td>','<td></td>'),u2rpgsheet:basic+basic};
  const {scan,exported,get}=await open(t,{answers});
  await scan();
  const [a,b]=await exported();
  assert.match(a.error,/incomplète/);
  assert.equal(a.fields.vitalite,'410');
  assert.equal(a.sheet,undefined);
  assert.match(b.error,/Plusieurs fiches/);
  assert.equal(b.fields,undefined);
  assert.equal(b.sheet,undefined);
  assert.match(get('status').textContent,/0 \/ 2/);
  answers.u1rpgsheet=answers.u2rpgsheet=basic;
  await scan();
  for(const row of await exported()){
    assert.deepEqual(row.sheet.stats,[410,30,28]);
    assert.equal(row.fields,undefined);
    assert.equal(row.error,undefined);
  }
});

function rejected(row,reason){
  assert.match(row.error,reason);
  assert.equal(row.sheet,undefined);
  assert.equal(row.fields,undefined);
  assert.equal(row.race,'');
  assert.equal(row.classe,'');
}

test('Suivi • deux tableaux incomplets ne forment jamais une fiche, même sans champ en double',async t=>{
  const first='<table><tr><th>Vitalité</th><td>410</td></tr></table>';
  const last='<table><tr><th>Vitesse</th><td>93</td></tr><tr><th>Dégâts</th><td>216</td></tr></table>';
  const answers={u1rpgsheet:title('Aube')+first+title('Pierre')+last,u2rpgsheet:forumline(first+last)};
  const {window,scan,get,exported}=await open(t,{answers});
  await scan();
  assert.match(get('status').textContent,/0 \/ 2/);
  for(const row of await exported()){
    rejected(row,/Plusieurs fiches/);
    const html=answers['u'+row.forumId+'rpgsheet'];
    assert.throws(()=>window.DuralasSources.parse(html,{name:row.name}),/Plusieurs fiches/);
  }
});

test('Suivi • le tableau race et classe appartient à la même fiche Forumactif que les statistiques',async t=>{
  const [meta,stats]=basic.split('<tr><td>Vitalité');
  const who=meta+'</table>',combat='<table><tr><td>Vitalité'+stats;
  const answers={u1rpgsheet:forumline(title('Aube')+who+combat),u2rpgsheet:forumline(who)+forumline(combat)};
  const {window,scan,exported}=await open(t,{answers});
  await scan();
  const [a,b]=await exported();
  assert.equal(a.race,'Elfe');
  assert.equal(a.classe,'Archer');
  assert.deepEqual(a.sheet.stats,[410,30,28]);
  rejected(b,/Plusieurs fiches/);
  const page=window.DuralasSources.parsePage(answers.u1rpgsheet);
  assert.deepEqual(Array.from(page.parse(portraits.portraits[0]).stats),a.sheet.stats);
  assert.throws(()=>page.parse({name:'Nuit'}),/nom de la fiche/i);
});

test('Suivi • un autre nom, même déclaré en second, ne laisse aucun champ dans la liste ou le JSON',async t=>{
  const answers={u1rpgsheet:title('Nuit')+basic,u2rpgsheet:title('Nuit')+'<p>Nom du personnage : Aube</p>'+basic};
  const {window,scan,get,exported}=await open(t,{answers});
  await scan();
  assert.doesNotMatch(get('list').textContent,/Elfe|Archer/);
  for(const row of await exported()){
    rejected(row,/nom de la fiche/i);
    const html=answers['u'+row.forumId+'rpgsheet'];
    assert.throws(()=>window.DuralasSources.parse(html,{name:row.name}),/nom de la fiche/i);
  }
});

test('Suivi • un titre de profil décalé dans une autre colonne identifie toujours son propriétaire',async t=>{
  const heading=name=>'<table class="forumline"><tr><td>Portrait</td><th class="thHead">'+
    'Stats &amp; équipements de <strong>'+name+'</strong></th></tr><tr><td colspan="2">'+basic+'</td></tr></table>';
  const side=name=>basic.replace('<table>','<table><tr><td></td><td>'+title(name)+'</td></tr>');
  const answers={u1rpgsheet:heading('Nuit'),u2rpgsheet:side('Aube').replace('<td>30</td>','<td></td>')};
  const {window,scan,get,exported}=await open(t,{answers});
  await scan();
  for(const entry of await exported())rejected(entry,/nom de la fiche/i);
  assert.doesNotMatch(get('list').textContent,/Elfe|Archer|410/);
  const model=portraits.portraits[0];
  for(const make of [heading,side]){
    const page=window.DuralasSources.parsePage(make('Aube'));
    assert.deepEqual(Array.from(page.parse(model).stats),[410,30,28]);
    assert.throws(()=>page.parse({name:'Nuit'}),/nom de la fiche/i);
  }
});

test('Suivi • les statistiques corrigées ou multiples ne sont jamais fusionnées dans le relevé',async t=>{
  const hp=value=>basic.replace('<td>410</td>','<td>'+value+'</td>');
  const answers={u1rpgsheet:hp('<s>410</s> 350'),u2rpgsheet:hp('410<br>350')};
  const {window,scan,get,exported}=await open(t,{answers});
  await scan();
  for(const entry of await exported())rejected(entry,/statistique/i);
  assert.doesNotMatch(get('list').textContent,/410350/);
  const api=window.DuralasSources, model=portraits.portraits[0];
  for(const html of [hp('<strong>410</strong><strong>350</strong>'),hp('<p>410</p><p>350</p>'),
    hp('1 23'),hp('410').replace('<td>30</td>','<td><del>30</del>40</td>'),
    hp('410').replace('<td>28</td>','<td>28</td><td>49</td>')]){
    assert.throws(()=>api.parse(html,model),/statistique/i);
    rejected(api.playerReport(html,model),/statistique/i);
  }
  answers.u1rpgsheet=hp('<div><img alt="410/900"></div>&nbsp;<span>(410 / 900)</span>').replace('>30<','>−1 230<');
  answers.u2rpgsheet=hp('1&nbsp;230').replace('>28<','>30%<');
  await scan();
  const [first,second]=await exported();
  assert.deepEqual(first.sheet.stats,['410/900',-1230,28]);
  assert.deepEqual(second.sheet.stats,[1230,30,'30%']);
});

test('Suivi • le nom d’un familier dans les informations libres ne change pas le propriétaire de la fiche',async t=>{
  const withPet=content=>basic.replace('<table>','<table><tr><td>Familier</td><td>'+content+'</td></tr>');
  const answers={
    u1rpgsheet:title('Aube')+withPet('<textarea>Familier\nNom : Nuit</textarea>'),
    u2rpgsheet:title('Nuit')+withPet('<p>Nom : Aube</p>')
  };
  const {window,scan,exported}=await open(t,{answers});
  await scan();
  for(const row of await exported()){
    assert.deepEqual(row.sheet.stats,[410,30,28]);
    const page=window.DuralasSources.parsePage(answers['u'+row.forumId+'rpgsheet']);
    assert.deepEqual(Array.from(page.parse({name:row.name}).stats),row.sheet.stats);
    assert.throws(()=>page.parse({name:'Autre'}),/nom de la fiche/i);
  }
});

test('Suivi • après relecture le filtre et le JSON portent sur les mêmes joueurs',async t=>{
  const partial=basic.replace('<td>30</td>','<td></td>');
  const answers={u1rpgsheet:partial,u2rpgsheet:partial};
  const {get,scan,filter,exported,hits}=await open(t,{answers});
  await scan();
  filter('search','elfe');
  assert.equal((await exported()).length,2);
  answers.u1rpgsheet=basic.replace('Elfe','Géant');
  await scan();
  assert.equal(get('list').querySelectorAll('article').length,1);
  assert.equal(get('list').querySelector('h2').textContent,'Nuit');
  assert.deepEqual((await exported()).map(p=>p.name),['Nuit']);
  answers.u2rpgsheet=()=>new Response('',{status:503});
  await scan();
  assert.equal(get('search').value,'elfe');
  assert.equal(get('list').childElementCount,0);
  assert.match(get('summary').textContent,/^0 personnages/);
  assert.ok(get('download').disabled&&get('scan').disabled);
  filter('search','geant');
  assert.deepEqual((await exported()).map(p=>p.name),['Aube']);
  assert.equal(hits('u1rpgsheet').length,2);
});

test('Suivi • une ligne Nom en deux cellules contredisant le titre interdit aussi un relevé partiel',async t=>{
  const named=(label,name)=>basic.replace('<table>','<table><tr><th>'+label+'</th><td>'+name+'</td></tr>');
  const answers={
    u1rpgsheet:title('Aube')+named('Nom du personnage','Nuit'),
    u2rpgsheet:title('Nuit')+named('Nom','Aube').replace('<td>30</td>','<td></td>')
  };
  const {window,scan,exported}=await open(t,{answers});
  await scan();
  for(const row of await exported()){
    rejected(row,/nom de la fiche/i);
    const html=answers['u'+row.forumId+'rpgsheet'];
    assert.throws(()=>window.DuralasSources.parse(html,{name:row.name}),/nom de la fiche/i);
  }
  const valid=title('Étoile')+named('Nom du personnage :','Aube');
  const result=window.DuralasSources.parse(valid,portraits.portraits[0]);
  assert.deepEqual(Array.from(result.stats),[410,30,28]);
});

test('Suivi • une panne ou un profil désactivé remplace le relevé partiel de la tentative précédente',async t=>{
  const partial=basic.replace('<td>30</td>','<td></td>');
  const answers={u1rpgsheet:partial,u2rpgsheet:partial};
  const {scan,get,exported}=await open(t,{answers});
  await scan();
  for(const row of await exported()){
    assert.equal(row.fields.vitalite,'410');
    assert.equal(row.classe,'Archer');
    assert.equal(row.race,'Elfe');
  }
  answers.u1rpgsheet=()=>new Response('',{status:503});
  answers.u2rpgsheet='<p>Ce membre n’a pas activé sa feuille de personnage.</p>'+basic;
  await scan();
  const [a,b]=await exported();
  rejected(a,/indisponible/);
  rejected(b,/non activée/);
  assert.doesNotMatch(get('list').textContent,/Elfe|Archer/);
  answers.u1rpgsheet=answers.u2rpgsheet=basic;
  await scan();
  assert.match(get('status').textContent,/2 \/ 2/);
});

for(const name of ['moteur.js','sources-fiches.js'])test('Suivi • indisponibilité de '+name+' et relance',async t=>{
  const failures=new Set([name]);
  const {get,hits,scan,exported}=await open(t,{failures});
  await scan();
  assert.match(get('status').textContent,/Lecteur de fiches indisponible/);
  assert.equal(get('search').disabled,false);
  assert.equal(hits('u1rpgsheet').length,0);
  assert.ok((await exported()).every(row=>!row.sheet&&!row.error));
  failures.clear();
  await scan();
  assert.equal(hits(name).length,2);
  assert.equal(hits('memberlist').length,1);
  assert.ok((await exported()).every(row=>row.sheet));
});

test('Suivi • arrêt pendant une lecture et reprise des seules fiches restantes',async t=>{
  const answers={u2rpgsheet:({signal})=>new Promise((resolve,reject)=>{
    signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
  })};
  const {get,hits,scan,exported}=await open(t,{answers});
  get('scan').click();
  await until(()=>hits('u2rpgsheet').length&&get('status').textContent.includes('1 / 2'));
  assert.equal(get('search').disabled,true);
  assert.equal(get('download').disabled,true);
  get('scan').click();
  await until(()=>!get('download').disabled);
  assert.equal(hits('u2rpgsheet')[0].options.signal.aborted,true);
  assert.match(get('status').textContent,/arrêtée/);
  const [a,b]=await exported();
  assert.ok(a.sheet);
  assert.equal(b.sheet,undefined);
  assert.equal(b.error,undefined);
  delete answers.u2rpgsheet;
  await scan();
  assert.equal(hits('u1rpgsheet').length,1);
  assert.equal(hits('u2rpgsheet').length,2);
  assert.equal(hits('moteur.js').length,1);
  assert.match(get('status').textContent,/2 \/ 2/);
});

test('Suivi • révision invalide puis restauration de l’annuaire et de ses commandes',async t=>{
  const answers={'config.json':'{"schema":1,"revision":"../indésirable"}'};
  const {get,hits,scan,filter,exported}=await open(t,{answers});
  assert.match(get('status').textContent,/Registre indisponible/);
  assert.equal(hits('data/portraits.json').length,0);
  assert.equal(hits('memberlist').length,0);
  assert.equal(get('tools').disabled,true);
  delete answers['config.json'];
  get('retry').click();
  await until(()=>!get('tools').disabled);
  filter('filter','missing');
  assert.deepEqual((await exported()).map(p=>p.name),['Nuit']);
  filter('filter','done');
  await scan();
  assert.equal(hits('u2rpgsheet').length,0);
  assert.equal(hits('u1rpgsheet').length,1);
  filter('search','archer');
  assert.equal((await exported())[0].record,'aube');
  filter('search','aucun');
  assert.equal(get('scan').disabled,true);
  assert.equal(get('download').disabled,true);
});

test('Suivi • navigation en cache et annuaire indisponible puis relancé',async t=>{
  const directory=pair+'<a href="/memberlist?start=50">Suite</a><table>'+
    member(1,'Doublon')+member(952,'PNJ')+member(4,'Gestion',15)+'</table>';
  const failures=new Set(['memberlist']);
  const {get,hits,exported}=await open(t,{directory,failures});
  assert.match(get('status').textContent,/Annuaire indisponible/);
  failures.clear();
  get('retry').click();
  await until(()=>!get('tools').disabled);
  assert.deepEqual((await exported()).map(p=>p.name),['Aube','Nuit']);
  get('next').click();
  await until(()=>get('page').textContent==='Page 2');
  assert.deepEqual((await exported(2)).map(p=>p.name),['Lune']);
  assert.equal(get('next').disabled,true);
  get('prev').click();
  assert.equal(get('list').querySelectorAll('article').length,2);
  assert.equal(hits('memberlist').length,3);
  assert.equal(hits('config.json').length,1);
});

test('Suivi • arrêt au démarrage du moteur, sans lecture tardive ni état local de secours',async t=>{
  const {window,get,hits,scan,exported}=await open(t);
  get('scan').click();
  get('scan').click();
  await until(()=>!get('download').disabled);
  assert.match(get('status').textContent,/arrêtée/);
  assert.equal(window.document.querySelector('script[data-simulateur]'),null);
  assert.equal(hits('u1rpgsheet').length,0);
  assert.equal(hits('u2rpgsheet').length,0);
  assert.ok((await exported()).every(row=>!row.sheet&&!row.error));
  await scan();
  assert.equal(hits('u1rpgsheet').length,1);
  assert.equal(hits('u2rpgsheet').length,1);
  assert.match(get('status').textContent,/2 \/ 2/);
});

test('Suivi • identités en retrait et colonnes surnuméraires ne fournissent aucun champ',async t=>{
  const who=(label,name)=>basic.replace('<table>','<table><tr><td></td><th>'+label+'</th><td>'+name+'</td></tr>');
  const answers={u1rpgsheet:who('Nom du personnage','Nuit'),u2rpgsheet:basic.replace('<table>','<table><tr><td>Personnage :</td><td>Aube</td></tr>')};
  const {window,scan,exported}=await open(t,{answers});
  await scan();
  for(const p of await exported())rejected(p,/nom de la fiche/i);
  const api=window.DuralasSources, model=portraits.portraits[0];
  assert.deepEqual(Array.from(api.parse(who('Nom','Aube'),model).stats),[410,30,28]);
  const shifted=basic.replace('<table>','<table><tr><td>Portrait</td><td>Nom du personnage : Nuit</td></tr>');
  rejected(api.playerReport(shifted,model),/nom de la fiche/i);
  for(const html of [basic.replace('>410<','>410\t350<'),'<blockquote>'+basic+'</blockquote>','<div hidden>'+basic+'</div>']){
    const report=api.playerReport(html,model);
    assert.ok(report.error);
    assert.equal(report.fields,undefined);
    assert.equal(report.sheet,undefined);
    assert.equal(report.race,'');
  }
});

test('Suivi • une liste illisible ne bloque pas la reprise sur la même page',async t=>{
  const answers={memberlist:'<table><tr><td class="avatar"><a href="/u1"></a></td></tr></table>'};
  const {get,hits,exported,filter}=await open(t,{answers});
  assert.match(get('status').textContent,/Annuaire indisponible/);
  assert.equal(get('retry').hidden,false);
  answers.memberlist='<table>'+member(1,'Étoile\u00a0  du soir')+member(2,'Nuit')+'</table>';
  get('retry').click();
  await until(()=>!get('tools').disabled);
  filter('search','etoile du soir');
  assert.equal((await exported())[0].forumId,'1');
  assert.equal(hits('memberlist').length,2);
});

test('Suivi • le relevé ne tronque pas une rubrique de capacités multiple ou trop longue',async t=>{
  const answers={u1rpgsheet:sheet('<textarea>Garde : effet</textarea><textarea>Riposte : autre</textarea>'),
    u2rpgsheet:sheet('<ul>'+'<li>Parade : effet</li>'.repeat(121)+'</ul>')};
  const {scan,exported}=await open(t,{answers});
  await scan();
  for(const entry of await exported()){
    assert.match(entry.error,/capacités/i);
    assert.equal(entry.sheet,undefined);
    assert.ok(entry.fields['capacites speciales'].length);
  }
});
