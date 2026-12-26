import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {openStaff} from '../outils-staff.mjs';

// Le scanner et l’écran de maintenance utilisent les mêmes pages simulées.
const {w:window,doc:document}=await openStaff({after},'maintenance/');
const forum='https://www.lemondededuralas.org/',directory=forum+'memberlist';
const url=i=>directory+(i?'?mode=lastvisit&order=DESC&start='+50*i+'&username':'');
const players=Array.from({length:124},(_,i)=>({
  category:'joueur',forumId:String(i+2001),id:'j-'+i,name:'Test '+i,src:'https://example.org/'+i+'.png'
}));
const rows=players.map(p=>{
  const href='href="/u'+p.forumId+'"';
  return '<tr><td class="avatar"><a '+href+'><img src="'+p.src+'"></a></td>'+
    '<td><a '+href+' class="gen"><span class="usr_grp_clr group-7">'+p.name+'</span></a></td>'+
    '<td></td><td></td><td>2025</td><td>2026</td></tr>';
});
const page=(list,last=100,tail='</table></body></html>')=>'<html><body>'+
  (last?'<a href="/memberlist?start='+last+'">Suite</a>':'')+'<table>'+list.join('')+tail;
const pages=()=>[page(rows.slice(0,50)),page(rows.slice(50,100)),page(rows.slice(100))];
const scan=(html,portraits=players,options={})=>window.DuralasAnnuaire.scan({
  portraits,get:async path=>html[[url(0),url(1),url(2)].indexOf(path)],...options
});
function partial(report){
  assert.equal(report.complete,false);
  assert.match(report.note,/partielle.*absences/i);
  assert.ok(!report.rows.some(r=>r.kind==='missing'));
}

test('Annuaire • 124 comptes, vraie absence, annuaire sur une page et dernière page pleine',async()=>{
  for(const [html,n] of [[pages(),124],[[page(rows.slice(0,4),0)],4],
    [[page(rows.slice(0,50),50),page(rows.slice(50,100),0)],100]]){
    const found=await scan(html,players.slice(0,n));
    assert.equal(found.complete,true);
    assert.equal(found.scanned,n);
    assert.equal(found.rows.length,0);
  }
  const html=pages();
  html[2]=page(rows.slice(100,-1),0);
  const result=await scan(html);
  assert.equal(result.complete,true);
  assert.equal(result.rows.length,1);
  assert.equal(result.rows[0].kind,'missing');
  assert.equal(result.rows[0].forumId,players.at(-1).forumId);
});

for(const [title,slot,replacement] of [
  ['première page trop courte malgré une fermeture normale',0,page(rows.slice(0,49))],
  ['page intermédiaire interrompue à 42 sur 50',1,page(rows.slice(50,92),100,'')],
  ['page intermédiaire courte et correctement refermée',1,page(rows.slice(50,99),0)],
  ['dernière page interrompue à 12 sur 24',2,page(rows.slice(100,112),100,'')],
  ['dernière page courte refermée, sans compteur, avec 12 absences simultanées',2,page(rows.slice(100,112))],
  ['dernière page coupée après la fermeture du tableau',2,page(rows.slice(100,-1),0,'</table>')],
  ['dernière page sans tableau fermé',2,page(rows.slice(100,-1),0,'</body></html>')],
  ['profil illisible en dernière page',2,page(rows.slice(100)).replaceAll('/u2124','/u???')],
  ['avatar manquant en dernière page',2,page(rows.slice(100)).replace('class="avatar"','')],
  ['page interrompue après les 50 profils',1,page(rows.slice(50,100),100,'')],
  ['un compte apparaît deux fois',2,page([...rows.slice(100,-1),rows[90]])],
  ['réponse absente',2,null]
]){
  test('Annuaire • aucune absence si '+title,async()=>{
    const html=pages();
    html[slot]=replacement;
    html[0]=html[0].replace('Test 0','Nouveau nom');
    const result=await scan(html);
    partial(result);
    assert.ok(result.rows.some(r=>r.kind==='identity'&&r.forumId==='2001'));
  });
}

test('Annuaire • le compteur annoncé peut être sur une autre page et ne crée jamais de requête',async()=>{
  const html=pages();
  html[0]=html[0].replace('<body>','<body><p>Nous avons <b>124</b> membres enregistrés</p>');
  assert.equal((await scan(html)).complete,true);
  html[2]=page(rows.slice(100,112),0);
  partial(await scan(html));
  html[2]=page(rows.slice(100),0).replace('<body>','<body><p>123 membres</p>');
  partial(await scan(html));
  const requests=[];
  partial(await scan([],players.slice(0,50),{get:async path=>{
    requests.push(path);
    return page(rows.slice(0,50),0).replace('<body>','<body><div>Nombre de membres : 124</div>');
  }}));
  assert.deepEqual(requests,[directory]);
});

test('Annuaire • une dernière page réemballée mais trop courte contredit son effectif',async()=>{
  const html=pages();
  html[2]=page(rows.slice(100,112),0).replace('<body>','<body><p>Affichage de 101 à 124 sur 124 membres</p>');
  partial(await scan(html));
});

test('Annuaire • le raccourci des profils anciens exige des pages complètes',async()=>{
  const html=page(rows.slice(0,50),50).replaceAll('>2026<','>2025<');
  const account=players[50];
  const profile='<title>Profil - '+account.name+'</title><a href="/u'+account.forumId+'wall">Mur</a>'+
    '<table class="forumline"><tr><td class="row1 gensmall" align="center"><img alt="'+account.name+'" src="'+account.src+'"></td></tr></table>';
  const requests=[];
  const verified=await scan([],players.slice(0,51),{get:async path=>{
    requests.push(path);
    return path===directory?html:profile;
  }});
  assert.equal(verified.complete,true);
  assert.equal(verified.scanned,51);
  assert.deepEqual(requests,[directory,forum+'u'+account.forumId]);
  partial(await scan([html.replace(rows[0].replace('2026','2025'),''),page([rows[50]],0)],players.slice(0,51)));
});

test('Annuaire • une interruption et une première page illisible restent distinctes',async()=>{
  const controller=new window.AbortController();
  await assert.rejects(scan([],players,{signal:controller.signal,get:async()=>{
    controller.abort();return pages()[0];
  }}),{name:'AbortError'});
  await assert.rejects(scan(['<html><title>Connexion</title></html>']),/indisponible/);
});

for(const slot of [0,1])for(const cause of ['expiration','erreur réseau','arrêt volontaire']){
  test('Annuaire • '+cause+' en page '+(slot+1),async()=>{
    const controller=new window.AbortController();
    const result=scan([],players,{signal:controller.signal,get:async path=>{
      if(path!==url(slot))return pages()[0].replace('Test 0','Nouveau nom');
      if(cause==='erreur réseau')throw new TypeError('Hors ligne');
      if(cause==='arrêt volontaire')controller.abort();
      // Le délai propre à une requête produit aussi AbortError, sans arrêter la lecture entière.
      throw new window.DOMException('Requête interrompue','AbortError');
    }});
    if(cause==='arrêt volontaire')return assert.rejects(result,{name:'AbortError'});
    if(slot===0)return assert.rejects(result,/indisponible/);
    const report=await result;
    partial(report);
    assert.equal(report.scanned,50);
    assert.ok(report.rows.some(r=>r.kind==='identity'&&r.forumId==='2001'));
  });
}

test('Maintenance • une relecture partielle retire le statut Vérifié et les anciennes absences',async()=>{
  const html=pages();
  html[2]=page(rows.slice(100,-1));
  window.fetch=async path=>{
    if(path==='../config.json')return Response.json({schema:1,revision:'test'});
    if(path.startsWith('../data/portraits.json'))return Response.json({version:1,portraits:players});
    if(path.startsWith('../data/fiches.json'))return Response.json({version:1,fiches:{}});
    const reply=html[[url(0),url(1),url(2)].indexOf(path)];
    return reply?new Response(reply):new Response(null,{status:503});
  };
  const button=document.getElementById('run');
  await button.onclick();
  assert.equal(document.getElementById('stateP').textContent,'Vérifié');
  assert.equal(document.querySelectorAll('.badge.missing').length,1);
  html[2]=page(rows.slice(100,112),100,'');
  await button.onclick();
  assert.equal(document.getElementById('stateP').textContent,'Lecture partielle');
  assert.match(document.getElementById('notice').textContent,/absences ne sont pas évaluées/);
  assert.equal(document.querySelectorAll('.badge.missing').length,0);
});
