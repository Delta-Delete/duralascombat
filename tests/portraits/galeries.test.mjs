import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole, requestInterceptor } from 'jsdom';
import { setImmediate as tick } from 'node:timers/promises';
import { config, registry, read } from '../helpers.mjs';
import { versionMoteur, versionnerPage } from '../../scripts/versions.mjs';

const base='https://galerie.invalid/duralascombat/';
const resources=new Map(['config.json','data/portraits.json','data/fiches.json',
  'galeries.js','navigation-galeries.js','sources-fiches.js','moteur.js','hud.css'].map(path=>[path,read(path)]));
const records=new Map(registry.portraits.map(p=>[p.id,p]));

// Charger la page distribuée, ses scripts et sa feuille réels. Seuls les fichiers
// du dépôt ci-dessus sont servis. Pas d'accès réseau, même pour les images.
async function open(t,page,{fail='',query='',fiches,portraits,forumPage,html=read(page+'/index.html')}={}){
  const url=base+page+'/'+query;
  const calls=[],errors=[];
  function serve(input){
    const target=new URL(input,url);
    if(forumPage&&target.href===forumPage.url)return Promise.resolve(forumPage.html).then(html=>new Response(html));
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
    // Les images ne sont pas servies à JSDOM. Leur décodage est testé dans Chrome.
    if(error.type==='resource-loading'&&error.url?.startsWith(base)){
      const path=error.url.slice(base.length).split('?')[0];
      if(path===fail||/^(art|webp|uploads)\//.test(path))return;
    }
    errors.push(error.message);
  });
  const {window}=new JSDOM(html,{
    url,virtualConsole,runScripts:'dangerously',
    resources:{interceptors:[requestInterceptor(request=>serve(request.url))]},
    beforeParse(w){w.fetch=async input=>serve(input)}
  });
  t.after(()=>{window.close();assert.deepEqual(errors,[])});
  const get=id=>window.document.getElementById(id);
  for(let i=0;i<100&&get('tools').disabled&&!get('notice').textContent.startsWith('Impossible');i++)await tick();
  assert.deepEqual(errors,[]);
  function search(text){
    get('search').value=text;
    get('search').dispatchEvent(new window.Event('input'));
  }
  return {window,get,calls,search};
}

test('Galeries • une page 5.17 en cache peut encore paginer et comparer sans module de navigation',async t=>{
  const html='<fieldset id="tools" disabled></fieldset><output id="count"></output><p id="notice"></p>'+
    '<div id="pages"><nav><button></button><select></select><button></button></nav></div>'+
    '<section id="cards"></section><div id="endPages"></div>'+
    '<script src="../galeries.js?v=5.0.0-dev.5.17"></script>'+
    '<script>document.getElementById("tools").disabled=false</script>';
  const {get,window}=await open(t,'joueurs',{html});
  assert.equal(window.DuralasNavigationGalerie,undefined);
  const {load,pager,add}=window.DuralasGalerie;
  const gallery=await load();
  const show=pager({pageSize:1,noun:'joueur',empty:'Aucun joueur',render(rows){
    for(const row of rows){
      gallery.render(row,'compare');
      add(row.box,'p','references',row.name);
    }
  }});
  show([{name:'Aube',tone:'joueur'},{name:'Nuit',tone:'joueur'}],false);
  assert.equal(get('cards').querySelector('.references').textContent,'Aube');
  get('pages').querySelectorAll('button')[1].click();
  assert.equal(get('cards').querySelector('.references').textContent,'Nuit');
  assert.equal(get('cards').querySelectorAll('[data-fdc]').length,2);
  assert.equal(get('endPages').querySelector('select').value,'2');
});

test('Galeries • les deux scripts suivent la révision du moteur sur les trois pages',()=>{
  for(const name of ['joueurs','bestiaire','renforts']){
    const page=read(name+'/index.html');
    const next=versionnerPage(name,page,'revision-test');
    for(const script of ['galeries.js','navigation-galeries.js']){
      const src='src="../'+script+'?v=';
      assert.ok(page.includes(src+versionMoteur(config.revision)+'"'),name+' / '+script);
      assert.ok(next.includes(src+'revision-test"'),name+' / '+script);
    }
  }
});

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
        const external=record.src.startsWith('https://');
        const url=external?record.src:record.src?base+record.src+'?v='+config.revision:undefined;
        assert.equal(art?.src,url,record.name);
        if(external)assert.equal(art.getAttribute('referrerpolicy'),'no-referrer');
      }
      return rows.map(r=>r.getAttribute('aria-label'));
    }
    const first=check();
    get('pages').querySelectorAll('button')[1].click();
    assert.notDeepEqual(check(),first);
    assert.equal(get('endPages').querySelector('select').value,'2');
    const upper=get('pages').querySelector('select');
    const lower=get('endPages').querySelector('select');
    // Les deux menus partagent la page courante, même après un saut direct.
    lower.value='3';
    lower.dispatchEvent(new window.Event('change'));
    assert.equal(upper.value,'3');
    assert.match(get('count').textContent,new RegExp('^'+(2*size+1)+'–'));
    upper.value='2';
    upper.dispatchEvent(new window.Event('change'));
    assert.equal(lower.value,'2');
    get('endPages').querySelector('button').click();
    assert.deepEqual(check(),first);
    search('absent-zzzzzzzzzz');
    assert.equal(get('cards').hidden,true);
    assert.equal(cardList().length,0);
    assert.ok(get('pages').querySelector('nav').hidden);
    assert.ok(get('endPages').hidden);
    assert.equal(upper.options.length,0);
    assert.equal(lower.options.length,0);
    search('');
    assert.deepEqual(check(),first);
    assert.equal(upper.value,'1');
    assert.equal(lower.value,'1');
    assert.ok(!get('endPages').hidden);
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
    for(const path of ['moteur.js','hud.css','data/portraits.json','data/fiches.json']){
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

for(const fail of ['galeries.js','navigation-galeries.js','config.json','data/portraits.json','hud.css','moteur.js']){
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
  current.querySelector('button.refresh').focus();
  current.querySelector('button.refresh').click();
  await tick();
  assert.ok(current.isConnected);
  assert.equal(current.ownerDocument.activeElement,current.querySelector('button.refresh'));
  assert.match(current.querySelector('.race').textContent,/Arpenteur actualisé/);
  for(const term of ['Arpenteur actualise',player.name,player.aliases[0]]){
    search(term);
    assert.ok([...get('cards').querySelectorAll('article')].some(row=>row.getAttribute('aria-label')===player.name),term);
  }
  search('Arpenteur local');
  assert.ok(get('cards').hidden);
});

// Les coordonnées sont simulées, JSDOM ne calculant pas la mise en page.
// La barre change elle aussi de hauteur au passage en vue étroite.
for(const [page,category] of [['joueurs','joueur'],['bestiaire','bestiaire'],['renforts','pnj']]){
  test('Galerie '+page+' • réglages partagés, ancre sous la barre et filtre à vide',async t=>{
    const portraits={version:1,portraits:['Aube','Nuit','Soir'].map(name=>({
      name,id:name.toLowerCase(),category,src:'',aliases:['Cœur d’'+name]
    }))};
    const {window,get,search}=await open(t,page,{portraits});
    const cards=get('cards'),tools=get('tools');
    const [above,visible,below]=cards.children;
    const mobile=()=>cards.classList.contains('mobile');
    const press=(id,value)=>{
      const group=get(id);
      const button=group.querySelector('[data-'+(id==='amount'?'count':'width')+'="'+value+'"]');
      button.click();
      assert.deepEqual([...group.querySelectorAll('[aria-pressed=true]')],[button]);
    };
    const scroll=[];
    window.scrollY=160;
    window.scrollBy=(x,y)=>scroll.push([x,y]);
    tools.getBoundingClientRect=()=>({top:0,bottom:mobile()?120:80});
    // Une carte réalignée à 8 px laisse dépasser le bas de la précédente.
    // Même un arrondi d’un demi-pixel ne doit pas faire remonter d’une fiche.
    above.getBoundingClientRect=()=>({top:-90,bottom:tools.getBoundingClientRect().bottom+8.5});
    visible.getBoundingClientRect=()=>({top:mobile()?260:160,bottom:450});
    below.getBoundingClientRect=()=>({top:460,bottom:730});
    const before=visible.firstElementChild;
    press('width','mobile');
    assert.ok(mobile());
    assert.equal(visible.firstElementChild,before,'la largeur seule ne reconstruit pas les cartes');
    assert.deepEqual(scroll,[[0,132]]);
    press('width','mobile');
    assert.equal(scroll.length,1,'le bouton actif ne déplace pas la page');
    press('width','large');
    assert.deepEqual(scroll.at(-1),[0,72]);
    press('amount','compare');
    assert.equal(cards.children[1],visible);
    assert.equal(visible.querySelectorAll('[data-fdc]').length,2);
    assert.equal(visible.querySelectorAll('[data-fdc-state]').length,4);
    assert.deepEqual(scroll,[[0,132],[0,72],[0,72]]);
    window.scrollY=0;
    search('absent');
    press('amount','12');
    press('width','mobile');
    assert.ok(cards.hidden);
    search('coeur d\'aube');
    assert.ok(!cards.hidden&&mobile());
    assert.equal(cards.children.length,1);
    assert.equal(cards.querySelectorAll('[data-fdc-state]').length,12);
    press('amount','0');
    assert.equal(cards.querySelectorAll('[data-fdc-state]').length,0);
    assert.equal(scroll.length,3);
  });
}

test('Joueurs • une lecture tardive ne remplace ni la sélection ni la commande active',async t=>{
  const result=Promise.withResolvers();
  const forumPage={url:'https://www.lemondededuralas.org/u125rpgsheet',html:result.promise};
  const portraits={version:1,portraits:[
    {id:'aube',name:'Aube',category:'joueur',forumId:'125',race:'Elfe',src:''},
    {id:'soir',name:'Soir',category:'joueur',race:'Humain',src:''}
  ]};
  const {window,get,search}=await open(t,'joueurs',{portraits,forumPage,query:'?portrait=aube&autre=1#haut'});
  assert.equal(get('search').value,'Aube');
  assert.equal(get('cards').querySelector('.refresh').getAttribute('aria-disabled'),'true');
  search('soir');
  assert.equal(window.location.search,'?autre=1');
  assert.equal(window.location.hash,'#haut');
  const current=get('cards').querySelector('a.edit');
  current.focus();
  result.resolve('<table><tr><th>Classe</th><td>Arpenteur</td></tr>'+
    '<tr><th>Vitalité</th><td>450</td></tr><tr><th>Vitesse</th><td>325</td></tr><tr><th>Dégâts</th><td>130</td></tr></table>');
  await tick();
  assert.equal(window.document.activeElement,current);
  assert.equal(get('cards').firstElementChild.getAttribute('aria-label'),'Soir');
  get('race').value='elfe';
  get('race').dispatchEvent(new window.Event('change'));
  assert.ok(get('cards').hidden);
  get('notice').querySelector('button').click();
  assert.equal(get('race').value,'');
  search('arpenteur');
  assert.equal(get('cards').firstElementChild.getAttribute('aria-label'),'Aube');
  assert.match(get('cards').querySelector('.race').textContent,/Arpenteur/);
});

test('Bestiaire • lot, lien actif et position sont conservés pendant la lecture du forum',async t=>{
  const result=Promise.withResolvers();
  const forumPage={url:'https://www.lemondededuralas.org/t556-bestiaire-de-duralas',html:result.promise};
  const portraits={version:1,portraits:[
    {id:'loup',name:'Loup',category:'bestiaire',lot:1,src:''},
    {id:'ours',name:'Ours',category:'bestiaire',lot:2,src:''}
  ]};
  const {get,window,search}=await open(t,'bestiaire',{portraits,forumPage,query:'?lot=1&autre=1#haut'});
  assert.equal(get('lot').value,'1');
  const cards=get('cards'),row=cards.firstElementChild;
  const edit=row.querySelector('a');
  edit.focus();
  const scroll=[];
  window.scrollY=280;
  window.scrollBy=(x,y)=>scroll.push([x,y]);
  get('tools').getBoundingClientRect=()=>({top:0,bottom:80});
  row.getBoundingClientRect=()=>({top:edit.isConnected?50:84,bottom:480});
  result.resolve('<article class="creature-card"><span class="creature-name">Loup</span>'+
    '<div class="data-stats">Vitalité : 10 Vitesse : 50 Dégâts : 90</div>'+
    '<div class="data-abilities">Garde : effet (Imblocable).</div></article>');
  await tick();
  assert.match(get('freshness').textContent,/Forum consulté/);
  assert.equal(cards.firstElementChild,row);
  assert.equal(row.querySelector('[data-fdc-state]').dataset.fdcState,'shield');
  assert.ok(!edit.isConnected);
  assert.equal(window.document.activeElement,row.querySelector('a[href*="editeur/"]'));
  assert.deepEqual(scroll,[[0,34]]);
  window.scrollY=0;
  search('ours');
  assert.ok(cards.hidden);
  get('notice').querySelector('button').click();
  assert.equal(window.location.search,'?autre=1');
  assert.equal(window.location.hash,'#haut');
  assert.equal(cards.firstElementChild.getAttribute('aria-label'),'Ours');
  get('lot').value='2';
  get('lot').dispatchEvent(new window.Event('change'));
  assert.equal(new URL(window.location.href).searchParams.get('lot'),'2');
});

test('Renforts • identifiants distincts, filtres croisés et réinitialisation',async t=>{
  const portraits={version:1,portraits:[
    {id:'chat-a',name:'Chaton',category:'compagnon',race:'Félin',src:'webp/chat-a.webp',ratio:1.5,x:50,y:28,zoom:100},
    {id:'chat-b',name:'Chat',category:'familier',race:'Félin',src:''},
    {id:'loup',name:'Loup',category:'familier',race:'Canidé',src:''}
  ]};
  const {get,window}=await open(t,'renforts',{portraits,query:'?portrait=chat-b&autre=1#haut'});
  const ids=()=>Array.from(get('cards').querySelectorAll('a.edit'),a=>new URL(a.href).searchParams.get('portrait'));
  assert.deepEqual(ids(),['chat-b']);
  get('portrait').value='with';
  get('portrait').dispatchEvent(new window.Event('change'));
  assert.equal(window.location.search,'?autre=1');
  assert.equal(window.location.hash,'#haut');
  assert.deepEqual(ids(),['chat-a']);
  get('category').value='familier';
  get('category').dispatchEvent(new window.Event('change'));
  assert.ok(get('cards').hidden);
  assert.match(get('portrait').querySelector('[value="without"]').textContent,/\(1\)$/);
  get('reset').click();
  assert.deepEqual(ids(),['chat-b','chat-a','loup']);
  assert.ok(get('reset').disabled);
});

test('Bestiaire • le Voleur garde la fiche régionale malgré un homonyme central', async t=>{
  const topic='https://www.lemondededuralas.org/t556-bestiaire-de-duralas';
  const region='https://www.lemondededuralas.org/t17-description-des-lieux-et-monstres-presents#27';
  const forumPage={url:topic,html:['Voleur','Sanglier'].map(name=>
    '<article class="creature-card"><span class="creature-name">'+name+'</span>'+
    '<div class="data-stats">Vitalité : 10 Vitesse : 50 Dégâts : 90</div>'+
    '<div class="data-abilities">Garde : effet (Imblocable).</div></article>').join('')};
  const portraits={version:1,portraits:[records.get('voleur'),records.get('sanglier')]};
  const {get}=await open(t,'bestiaire',{portraits,forumPage});
  for(let i=0;i<80&&!get('freshness').textContent.includes('Forum consulté');i++)await tick();
  assert.match(get('freshness').textContent,/1 fiche régionale/);
  const article=get('cards').querySelector('article[aria-label="Voleur"]');
  assert.equal(article.querySelector('a').href,region);
  assert.equal(article.querySelector('.vitalité').textContent,'400');
  assert.match(article.querySelector('li').textContent,/Vol.+30 pièces/);
  assert.equal(article.querySelector('.fdc-art img').src,records.get('voleur').src);
});
