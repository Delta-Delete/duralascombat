import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole, requestInterceptor } from 'jsdom';
import { setImmediate as tick } from 'node:timers/promises';
import { config, registry, read } from './helpers.mjs';

const base='https://galerie.invalid/duralascombat/';
const resources=new Map(['config.json','data/portraits.json','data/fiches.json',
  'galeries.js','sources-fiches.js','hud.js','hud.css'].map(path=>[path,read(path)]));
const records=new Map(registry.portraits.map(p=>[p.id,p]));

// Charger la page distribuée, ses scripts et sa feuille réels. Seuls les fichiers
// du dépôt ci-dessus sont servis. Pas d'accès réseau, même pour les images.
async function open(t,page,{fail='',query='',fiches,portraits,forumPage}={}){
  const url=base+page+'/'+query;
  const calls=[],errors=[];
  function serve(input){
    const target=new URL(input,url);
    if(forumPage&&target.href===forumPage.url)return new Response(forumPage.html);
    if(!target.href.startsWith(base))return new Response('',{status:404});
    const path=target.pathname.slice(new URL(base).pathname.length);
    calls.push(path+target.search);
    if(path===fail||!resources.has(path))return new Response('',{status:404});
    const mime=path.endsWith('.js')?'application/javascript':path.endsWith('.css')?'text/css':'application/json';
    const fixture=path==='data/fiches.json'?fiches:path==='data/portraits.json'?portraits:null;
    return new Response(fixture?JSON.stringify(fixture):resources.get(path),
      {headers:{'Content-Type':mime+'; charset=utf-8'}});
  }
  const virtualConsole=new VirtualConsole();
  virtualConsole.on('jsdomError',error=>{
    if(!fail||error.type!=='resource-loading')errors.push(error.message);
  });
  const {window}=new JSDOM(read(page+'/index.html'),{
    url,virtualConsole,runScripts:'dangerously',
    resources:{interceptors:[requestInterceptor(request=>serve(request.url))]},
    beforeParse(w){w.fetch=async input=>serve(input)}
  });
  t.after(()=>window.close());
  const get=id=>window.document.getElementById(id);
  for(let i=0;i<100&&get('tools').disabled&&!get('notice').textContent.startsWith('Impossible');i++)await tick();
  assert.deepEqual(errors,[]);
  function search(text){
    get('search').value=text;
    get('search').dispatchEvent(new window.Event('input'));
  }
  return {window,get,calls,search};
}

for(const [page,size] of [['joueurs',12],['bestiaire',24],['renforts',12]]){
  test('Galerie '+page+' • démarrage, navigation et retour après recherche vide',async t=>{
    const {get,window,calls,search}=await open(t,page);
    assert.equal(get('tools').disabled,false,get('notice').textContent);
    assert.equal(window.DuralasHUD,undefined,'le pilote du forum ne doit pas démarrer');
    const cardList=()=>[...get('cards').querySelectorAll('article')];
    function check(expectedSize=size){
      const rows=cardList();
      assert.equal(get('cards').hidden,false);
      assert.equal(rows.length,expectedSize);
      for(const row of rows){
        assert.equal(row.querySelectorAll('[data-fdc]').length,1);
        assert.equal(row.querySelector('[data-fdc-legend]'),null);
        const link=row.querySelector('a[href*="editeur/"]');
        const record=records.get(new URL(link.href).searchParams.get('portrait'));
        assert.equal(row.getAttribute('aria-label'),record.name);
        const art=row.querySelector('.fdc-art img');
        assert.equal(art?.src,record.src?base+record.src+'?v='+config.revision:undefined,record.name);
      }
      return rows.map(r=>r.getAttribute('aria-label'));
    }
    const first=check();
    get('pages').querySelectorAll('button')[1].click();
    assert.notDeepEqual(check(),first);
    assert.equal(get('endPages').querySelector('select').value,'2');
    get('endPages').querySelector('button').click();
    assert.deepEqual(check(),first);
    search('absent-zzzzzzzzzz');
    assert.equal(get('cards').hidden,true);
    assert.equal(cardList().length,0);
    search('');
    assert.deepEqual(check(),first);
    get('amount').querySelector('[data-count="compare"]').click();
    assert.equal(get('cards').querySelectorAll('[data-fdc]').length,size*2);
    assert.equal(get('cards').querySelectorAll('[data-fdc-state]').length,size*4);
    assert.equal(get('cards').querySelectorAll('a[href*="editeur/"]').length,size);
    get('amount').querySelector('[data-count="fiche"]').click();
    assert.deepEqual(check(),first);
    // Aller au bout de chaque galerie, y compris la dernière page incomplète.
    // Deux cartes du même nom doivent rester distinguables par leur identifiant.
    const expected=registry.portraits.filter(p=>
      (p.category==='joueur'?'joueurs':p.category==='bestiaire'?'bestiaire':'renforts')===page);
    const ids=[];
    for(let start=0;start<expected.length;start+=size){
      if(start)get('pages').querySelectorAll('button')[1].click();
      check(Math.min(size,expected.length-start));
      for(const row of cardList()){
        const link=row.querySelector('a[href*="editeur/"]');
        ids.push(new URL(link.href).searchParams.get('portrait'));
      }
    }
    assert.deepEqual(ids.sort(),expected.map(p=>p.id).sort());
    assert.equal(get('pages').querySelectorAll('button')[1].disabled,true);
    for(const path of ['hud.js','hud.css','data/portraits.json','data/fiches.json']){
      assert.deepEqual(calls.filter(s=>s.split('?')[0]===path),[path+'?v='+config.revision]);
    }
  });
}

test('Galeries • une fiche de joueur conserve les états et les actions malgré un échec du forum',async t=>{
  const player=registry.portraits.find(p=>p.category==='joueur'&&p.forumId&&p.src);
  const url='https://www.lemondededuralas.org/u'+player.forumId+'rpgsheet';
  const traits=[
    ['Garde','Cas annulé','annulée'],['Attente','Cas en attente','inactif'],
    ['Sceau','Protection','imblocable inactive'],['Élan','Effet épuisé','imblocable utilisée'],
    ['Vent','Fin de ligne (Imblocable).'],['Soin','Entrave [bloquée]'],
    ['Brume','Vol de compétence','imblocable volée'],['Feu','Ancienne notation','capacité_spéciale_utilisée'],
    ['Lueur','Lien [Imblocable]','active',false,true]
  ];
  const fiches={version:1,fiches:{[player.id]:{name:player.name,url,stats:[240,225,230],traits}}};
  const {get,window}=await open(t,'joueurs',{query:'?portrait='+player.id,fiches});
  await tick();
  const box=get('cards');
  const current=()=>Array.from(box.querySelectorAll('li[data-fdc-state]'),li=>li.dataset.fdcState);
  const expected=['blocked','inactive','shield-inactive','shield-used','shield','blocked','stolen','used','normal'];
  assert.equal(box.querySelectorAll('article').length,1);
  assert.deepEqual(current(),expected);
  assert.equal(box.querySelector('a.forum').href,url);
  assert.equal(new URL(box.querySelector('a.edit').href).searchParams.get('portrait'),player.id);
  assert.match(box.querySelector('.source').textContent,/Lecture impossible/);
  const li=window.document.createElement('li');
  li.className='capacité_spéciale imblocable utilisée';
  li.textContent='Exemple : Essai';
  assert.equal(window.DuralasSources.readTrait(li)[2],'imblocable utilisée');
  get('width').querySelector('[data-width="mobile"]').click();
  assert.ok(box.classList.contains('mobile'));
  assert.deepEqual(current(),expected);
});

test('Galeries • le relevé reste facultatif et une entrée sans portrait garde son lien',async t=>{
  const entry={id:'invocation-test',category:'invocation',name:'Invocation de contrôle',src:''};
  const portraits={version:1,portraits:[entry]};
  const {get}=await open(t,'renforts',{portraits,fail:'data/fiches.json',query:'?portrait='+entry.id});
  const box=get('cards');
  assert.equal(box.querySelectorAll('[data-fdc]').length,1);
  assert.equal(box.querySelector('.fdc-art'),null);
  assert.equal(new URL(box.querySelector('a.edit').href).searchParams.get('portrait'),entry.id);
  assert.equal(get('tools').disabled,false);
});

for(const fail of ['galeries.js','config.json','data/portraits.json','hud.css','hud.js']){
  test('Galeries • échec de '+fail+' sans grille vide présentée comme prête',async t=>{
    const {get}=await open(t,'renforts',{fail});
    assert.equal(get('tools').disabled,true);
    assert.equal(get('cards').hidden,true);
    assert.equal(get('notice').hidden,false);
    assert.match(get('notice').textContent,/Impossible/);
  });
}

test('Joueurs • une nouvelle classe remplace l’ancienne dans la recherche sans perdre les alias',async t=>{
  const player=registry.portraits.find(p=>p.category==='joueur'&&p.forumId&&p.aliases?.length);
  const url='https://www.lemondededuralas.org/u'+player.forumId+'rpgsheet';
  const fiches={version:1,fiches:{[player.id]:{name:player.name,url,classe:'Arpenteur local',stats:[1,2,3],traits:[]}}};
  const forumPage={url,html:'<table><tr><th>Classe</th><td>Arpenteur actualisé</td></tr>'+
    '<tr><th>Vitalité</th><td>450</td></tr><tr><th>Vitesse</th><td>325</td></tr><tr><th>Dégâts</th><td>130</td></tr></table>'};
  const {get,search}=await open(t,'joueurs',{fiches,forumPage});
  search('Arpenteur local');
  const current=get('cards').querySelector('article');
  current.querySelector('button.refresh').click();
  await tick();
  assert.ok(current.isConnected);
  assert.match(current.querySelector('.race').textContent,/Arpenteur actualisé/);
  for(const term of ['Arpenteur actualise',player.name,player.aliases[0]]){
    search(term);
    assert.ok([...get('cards').querySelectorAll('article')].some(row=>row.getAttribute('aria-label')===player.name),term);
  }
  search('Arpenteur local');
  assert.ok(get('cards').hidden);
});
