// SOC-006. Audit isolé de la version 5.0.0-dev.5, lancé avec node tests/soc006-diagnostic.mjs.
// Code de sortie 1 si un ou plusieurs écarts sont observés. Les groupes ne sont pas un échantillon statistique.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as flush } from 'node:timers/promises';
import { parseHTML, DOMParser } from './dom.mjs';
import { preview, message, registry, read } from './helpers.mjs';
import { snapshot, emptyRegistry } from './archive.mjs';

const bilan=[];
function note(groupe,nombre,ecarts) {
  bilan.push({groupe,nombre,ecarts});
  if(ecarts) process.exitCode=1;
}

async function activation() {
  // Même environnement sans réseau que tests/activation.test.mjs. Les entrées sont ici différentes.
  // Exécuter les deux scripts livrés au navigateur, sans réseau ni réécriture du moteur.
  const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
  const launch = new Function('window', 'document', 'fetch', 'location', read('forumactif.js'));
  const loadHUD = new Function('window', 'document', 'fetch', 'location', 'DOMParser', 'console', 'setTimeout', read('hud.js'));
  const css = read('hud.css');
  const config = JSON.parse(read('config.json'));
  const forum = 'https://www.lemondededuralas.org';
  const assets = 'https://delta-delete.github.io/duralascombat/';
  const directory = '/f332-fiche-de-statistiques';
  const topic = '/t6920-test';
  const preview = topic + '?hud=essai';

  function actor(name = 'Holith') {
    return `<strong class="géant">${name}</strong> : <strong class="vitalité">390</strong><br>` +
      '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">90</strong><br>' +
      '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">330</strong>';
  }

  const title = '<div class="titre">Combat contre deux mammouths</div>';
  const combat = title + actor() + '<div class="combat-séparation">Contre</div>' + actor('Mammouth');
  const sheet = '<div class="titre">Fiche de Test</div>' + actor();
  const post = (body, id = 1000) => `<div id="p${id}" class="post"><div class="postbody"><div>${body}</div></div></div>`;
  const nav = (...ids) => '<span class="nav">' +
    ids.map(id => `<a class="nav" href="/f${id}-test">Forum</a>`).join(' / ') + '</span>';
  const inDirectory = { nav: nav(10, 332), html: sheet };

  function entry(before = '', id = 6920, inside = '') {
    return `<div class="topictitle">${before}<h2 class="topic-title">${inside}` +
      `<a class="topictitle" href="/t${id}-test">Sujet</a></h2></div>`;
  }

  function paged(target) {
    return page => page === target ? entry() :
      entry('', page) + `<a href="/f332p${25 * page}-fiche-de-statistiques">Suivante</a>`;
  }

  // Les données de test restent identiques si le staff change de mode ou de portraits.
  const registry = {
    version: 1,
    portraits: ['Holith', 'Mammouth'].map(name => ({
      name, id: name.toLowerCase(), src: 'webp/' + name.toLowerCase() + '.webp',
      ratio: 1.5, x: 50, y: 28, zoom: 100, category: name === 'Holith' ? 'joueur' : 'bestiaire',
    })),
  };

  async function render(input) {
    const raw = input.raw ?? post(input.html ?? combat);
    const { document, window } = parseHTML('<html><head></head><body>' +
      (input.nav ?? '') + raw + '</body></html>');
    const location = new URL(input.path ?? topic, forum);
    Object.defineProperties(document, {
      location: { value: location },
      readyState: { value: input.pending ? 'loading' : 'complete', writable: true },
      currentScript: { value: null, writable: true },
    });
    const original = document.body.outerHTML;
    const nodes = [...document.querySelectorAll('body *')];
    const cfg = { ...config, mode: 'forum', sujets: [6920], ...input.cfg };
    const requests = [];
    const warnings = [];
    const log = { warn: (...args) => warnings.push(String(args.at(-1))) };
    let pages = 0;
    async function fetch(url, options) {
      requests.push(String(url));
      const file = String(url).replace(assets, '').split('?')[0];
      if (input.fail === file) throw new Error('interruption simulée');
      if (file.startsWith('/f332')) {
        pages++;
        if (input.interruptDirectory) {
          return new Promise((resolve, reject) => {
            options.signal.addEventListener('abort', () => reject(new Error('annuaire interrompu')), { once: true });
          });
        }
        const html = typeof input.list === 'function' ? input.list(pages) : input.list ?? entry();
        return { ok: !input.refused, text: async () => '<html><body>' + html + '</body></html>' };
      }
      if (file === 'config.json') return { ok: true, json: async () => cfg };
      if (file === 'hud.css') {
        if (input.navigate) location.pathname = input.navigate;
        if (input.offDuringLoad) location.search = '?hud=off';
        return { ok: true, text: async () => input.emptyCSS ? '' : css };
      }
      if (file === 'data/portraits.json') {
        const first = registry.portraits[0];
        return { ok: true, json: async () => input.duplicate ? { version: 1, portraits: [first, first] } : registry };
      }
      throw new Error('Ressource inattendue ' + file);
    }

    const scope = { AbortController, fetch };
    const append = document.head.appendChild.bind(document.head);
    document.head.appendChild = script => {
      append(script);
      if (script.localName === 'script') {
        requests.push(script.src);
        queueMicrotask(() => {
          if (input.fail === 'hud.js') return script.onerror();
          document.currentScript = script;
          // Déclencher le délai d’annuaire sans attendre 6,5 secondes ni modifier les horloges globales.
          loadHUD(scope, document, fetch, location, DOMParser, log, input.interruptDirectory ? queueMicrotask : setTimeout);
          document.currentScript = null;
          script.onload();
        });
      }
      return script;
    };

    let interrupted = false;
    if (input.interrupt) {
      // Une exception DOM au deuxième message survient après le rendu du premier.
      const second = document.querySelector('#p2000 .postbody');
      const query = second.querySelectorAll.bind(second);
      second.querySelectorAll = selector => {
        if (!interrupted && document.querySelector('#p1000 [data-fdc]')) {
          interrupted = true;
          throw new Error('incident dans la deuxième réponse');
        }
        return query(selector);
      };
    }

    const start = () => launch(scope, document, fetch, location);
    start();
    if (input.repeat) start();
    if (input.pending) {
      assert.deepEqual(requests, [], 'Le lancement doit attendre le DOM');
      document.readyState = 'interactive';
      document.dispatchEvent(new window.Event('DOMContentLoaded'));
    }
    // Toutes les réponses simulées se résolvent dans la file des microtâches.
    await flush();
    if (input.interrupt) assert.ok(interrupted, 'Le premier message devait déjà être rendu');
    if (input.repeat) {
      start();
      await flush();
    }
    return { document, scope, requests, warnings, original, nodes, cfg };
  }
  let cases=0,broken=0,restored=0,issues=[];
  const groups={};
  const run=async(group,id,input,expectedNames,expectedTitles=0)=>{
    const {document,scope,requests,warnings,original,nodes}=await render(input);
    const names=[...document.querySelectorAll('[data-fdc] .fdc-head > strong')].map(e=>e.textContent).join(',');
    const titles=document.querySelectorAll('[data-fdc-title]').length;
    if(scope.DuralasHUD)for(const p of document.querySelectorAll('.postbody'))scope.DuralasHUD.restore(p);
    const after=[...document.querySelectorAll('body *')];
    const clean=document.body.outerHTML===original&&after.length===nodes.length&&after.every((x,i)=>x===nodes[i]);
    if(clean)restored++;
    groups[group]??={cases:0,ok:0};groups[group].cases++;cases++;
    if(!clean||names!==expectedNames||titles!==expectedTitles||warnings.length){broken++;issues.push({group,id,names,titles,clean,warnings});}
    else groups[group].ok++;
  };
  const duo='Holith,Mammouth';
  const sw=(g,id,raw,evalDuo=true,extra={})=>run(g,id,{raw,...extra},evalDuo?duo:'',Number(evalDuo));
  const wrap=(attr,s)=>'<div '+attr+'>'+s+'</div>';
  for (const path of ['/t6920p60-suivi?foo=1#test','/t6920p100/','/t6920-suivi?hud=essai','/t5562p5-ouvert'])await sw('urls',path,post(combat),true,{path});
  for (const path of ['/t6920p60-suivi?foo=1&hud=off#test','/t556p450-test','/t556','/post?mode=reply&t=6920','/f332-p','/memberlist','/login?redirect=/t6920-test','/u556','/t6920p25test','/t6920p-'])await sw('urls',path,post(combat),false,{path});
  for(const f of [2,67,46,342])for(const extra of ['', 'p40'])await sw('exclusions',f+extra,post(combat),false,{nav:nav(999,f+extra,120).replace('/f'+f+extra+'-test','https://www.lemondededuralas.org/f'+f+extra+'-test?test=1#suite')});
  for(const badge of ['IMPORTANT','CRIÉE PUBLIQUE','Annonce'])for(const position of ['avant','apres','h2','apres-h2']){
   const b='<span class="repere">'+badge+'</span>';
   let html=entry(position==='avant'?b:'',6920,position==='h2'?b:'');
   if(position==='apres')html=html.replace('</div>',b+'</div>');
   if(position==='apres-h2')html=html.replace('</h2>',b+'</h2>');
   await sw('annonces',badge+position,post(combat),false,{nav:nav(332),list:html});
  }
  const a=['hidden','aria-hidden="true"','inert','style="display:none!important"','style="visibility:hidden"','class="quotecontent"','class="spoiler_content"','class="signature_div"','class="postprofile-info"','class="ny-carte-tcg"','data-fdc-ignore','class="codebox"'];
  for(const attr of a){
   const q=x=>wrap(attr,x), inline=x=>'<span '+attr+'>'+x+'</span>';
   await sw('voisin',attr,post(combat)+post(q(combat),2000));
   await sw('racine',attr,post(combat)+q(post(combat,2000)));
   await sw('titre entier',attr,post(q(title)+actor()),false);
   await sw('annuaire',attr,post(combat),false,{nav:nav(332),list:entry('',555)+q(entry())});
   await sw('pagination',attr,post(combat),false,{nav:nav(332),list:page=>page===1?entry('',555)+q('<a href="/f332p75-fiche-de-statistiques">suite</a>'):entry()});
   await sw('enfant du titre',attr,post('<div class="titre">Fiche RP '+inline('Combat')+'</div>'+actor()),false);
   await sw('enfant de vitesse',attr,post('<em>'+inline('Vitesse d’équipe : 90')+'</em>'+actor()),false);
   await sw('séparateur',attr,post('<div class="titre">Holith - Mammouth</div>'+actor()+q('<div class="combat-séparation">Contre</div>')+actor('Mammouth')),false);
   await sw('PV et vitesse',attr,post(q('Vitesse d’équipe : 90<br>'+actor('Mammouth'))+actor()),false);
   await sw('PV et titre2',attr,post('<div class="titre2">Contre</div>'+q(actor('Mammouth'))+actor()),false);
  }
  for (const attr of ['aria-hidden="TRUE"','aria-hidden="True"','aria-hidden="tRuE"']) {
   await sw('aria seul',attr,post(wrap(attr,combat)),false);
   await sw('aria voisin',attr,post(combat)+post(wrap(attr,combat),2000));
  }
  for(const op of ['./','https://www.lemondededuralas.org/','//www.lemondededuralas.org/','/'])await run('fiches',op,{...inDirectory,list:entry().replace('/t6920-test',op+'t6920p50-titre?test=1#vv')},'Holith',1);
  for(const s of ['Fiche RP','Fiche RP <span>Combat</span>','<span>Combat</span>','<span class="spoiler_content">Combat</span>','<span hidden>Combat</span>']){
   let valid=s.includes('Combat')&&!s.includes('hidden')&&!s.includes('spoiler');
   await run('titre en ligne',s,{html:'<div class="titre">'+s+'</div>'+actor()},valid?'Holith':'',Number(valid))
  }
  console.log(JSON.stringify({cases,broken,restored,groups,issues:issues.slice(0,5)}));
  note("Déclenchement",cases,broken);
}

async function archives() {
  const groups=JSON.parse(read('tests/fixtures/exceptions-4.20.json'));
  const fighter=(name,speed)=>
    '<strong class="humain">'+name+'</strong> : <strong class="vitalité">123</strong><br>'+
    '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse all">'+speed+'</strong><br>'+
    '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">27</strong>'+
    '<br><span class="bestiaire-champ">Capacités spéciales</span> : <ul>'+
    '<li class="capacité_spéciale utilisée"><em>Élan</em> : '+name+'.</li></ul>';
  const duel='<div class="titre">Combat</div><br><em>Vitesse totale de l’équipe : <strong class="vitesse">auto</strong></em><br>'+
    fighter('Alpha',23)+'<br>'+fighter('Beta',34)+'<br><u>Butin ?</u> <a href="/os">Os</a>'+
    '<div class="combat-séparation">Contre</div>'+fighter('Gamma',100);
  const result={addresses:0,tests:0,ok:0,restored:0,issues:[]};
  for(const {topic,posts} of groups) for(const post of posts) {
    result.addresses++;
    for(const [label,path,id,html] of [
      ['même adresse','/t'+topic+'-test',post,duel],
      ['pagination','/t'+topic+'p75-test',post,duel],
      ['autre sujet','/t999999-test',post,duel],
      ['autre message','/t'+topic+'p25-test',999999,duel],
      ['citation','/t'+topic+'-test',post,'<blockquote>'+duel+'</blockquote>'],
      ['récit','/t'+topic+'-test',post,'<div class="titre">Un remède contre la fièvre</div><br>'+fighter('Voyageur',20)]
    ]){
      const ref=topic+'/'+post+'/'+label, {hud,document}=preview(emptyRegistry,path);
      const root=message(document,html,id),restore=snapshot(root,ref);
      const before=root.outerHTML;
      const count=hud.enhancePost(root),drawn=root.outerHTML;
      const stable=hud.enhancePost(root)===count&&root.outerHTML===drawn;
      const cards=[...root.querySelectorAll('[data-fdc]')];
      const valid=html===duel?count===3&&cards.length===3&&
        cards.map(c=>c.dataset.personnage).join() === 'alpha,beta,gamma' &&
        cards.every(c=> c.querySelectorAll('li').length===1 &&
          c.querySelector('li[data-fdc-state="used"]')?.textContent.toLowerCase().includes(c.dataset.personnage)) &&
        root.querySelector('[data-fdc-team] .vitesse')?.textContent==='57' &&
        root.querySelectorAll('[data-fdc-legend]').length===1 &&
        root.querySelector('[data-fdc-loot] a')?.getAttribute('href')==='/os':count===0&&before===drawn;
      if(stable&&valid)result.ok++;else result.issues.push([ref,count,stable]);
      result.tests++;
      hud.restore(root);restore();result.restored++;
    }
  }
  console.log(JSON.stringify(result));
  note("Adresses et contenus témoins",result.tests,result.tests-result.ok);
}

async function calculs() {
  const {hud,document}=preview();
  const title='<div class="titre">Combat contre deux groupes</div><br>',vs='<div class="combat-séparation">Contre</div>', banner=(x='auto')=>'<em>Vitesse totale de l’équipe : <strong class="vitesse">'+x+'</strong></em><br>';
  const player=(name='Alpha',hp='135',speed='23',meta={})=>'<strong class="humain">'+name+'</strong> : <strong class="vitalité'+(meta.hclass||'')+'" '+(meta.h||'')+'>'+hp+'</strong>'+(meta.hpSuffix||'')+'<br><span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse'+(meta.sclass||'')+'" '+(meta.s||'')+'>'+speed+'</strong>'+(meta.speedSuffix||'')+'<br><span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">110</strong>';
  const alpha=player(),beta=player('Beta',135,34),gamma=player('Gamma',135,100);
  function run({a=alpha,b=beta,c=gamma,between='',join=vs,pre=banner(),post=banner(),report=false,fiche=false}={}) {
   const p=message(document,title+pre+a+'<br>'+between+b+'<br>'+join+'<br>'+post+c);
   const before=p.innerHTML;
   const count=hud.enhancePost(p,{fiche});
   const after=p.innerHTML;
   let data={cards:count,out:p.querySelector('[data-fdc]')?.dataset.ko||'-',ret:p.querySelector('[data-fdc]')?.dataset.retired||'-',teams:[...p.querySelectorAll('[data-fdc-team]')].map(e=>{let r=hud.compare(e);return [e.querySelector('.vitesse')?.textContent,r.total,r.reason,r.members.map(m=>m.name).join('/')];})};
   const again=hud.enhancePost(p,{fiche});
   if(again!==count||after!==p.innerHTML)data.unstable=true;
   hud.restore(p);
   if(p.innerHTML!==before)data.restore=false;
   if(report) data.html=after;
   return data;
  }
  let cases=[],failures=[],consistency=[];
  function expect(name,group,options,total,ko=false) {
   for (const published of ['auto','918']) {
    const d=run({...options,pre:banner(published)});
    const [ours,other]=d.teams;
    const expected=published==='auto'&&total!==null?String(total):published;
    const basics=d.cards===3&&d.teams.length===2&&other[0]==='100'&&d.restore!==false&&!d.unstable&&(published==='auto'||ours[0]===published);
    const c={name,group,published,total,ko,expected,actual:d};
    if(!basics)consistency.push(c);
    if(!basics || ours[0]!==expected || ours[1]!==total || ko!==(d.out==='1'))failures.push(c);
    cases.push(c);
   }
  }
  for (const tag of ['s','del','strike']) for(const old of ['157','157 PV','157 (+25%)']) for(const next of ['KO','0 (K.O.)','Morte au tour 3','135','KO au prochain tour','']) {
   const hp='<'+tag+'>'+old+'</'+tag+'> → '+next;
   const down=['KO','0 (K.O.)','Morte au tour 3'].includes(next);
   const group=next===''?'PV sans remplacement':old==='157'?'PV corrigés simples':down?'PV annotés puis KO':'PV annotés puis vivant';
   expect(hp,group,{a:player('Alpha',hp)},next===''?null:down?34:57,down);
  }
  for(const arrow of ['➽','➤','➜','⇒','»','⟶','>','->'])for(const next of ['KO','0 (K.O.)','Morte au tour 3','135','KO au prochain tour','']) {
   const hp='<s>157</s> '+arrow+' '+next;
   const down=['KO','0 (K.O.)','Morte au tour 3'].includes(next);
   const group=next===''?'Autre flèche sans remplacement':down?'Autre flèche puis KO':'Autre flèche puis vivant';
   expect(hp,group,{a:player('Alpha',hp)},next===''?null:down?34:57,down);
  }
  for (const attr of ['aria-hidden="true"','aria-hidden="True"','aria-hidden="TRUE"','aria-hidden="false"','hidden','inert','style="display:none"','style="opacity:0"','style="font-size:0px"','style="visibility:hidden"','style="opacity:0.75"']) {
   const shown=attr==='aria-hidden="false"' || attr==='style="opacity:0.75"';
   const uc=/[A-Z]/.test(attr);
   const group=uc?'ARIA à casse variable':'Visibilité témoin';
   for(const [name,opts,visibleTotal,visibleOut=false] of [
    ['limite',{between:'<span '+attr+'>Contre</span>'},23],
    ['règle',{between:'<hr '+attr+'>'},23],
    ['vitesse',{a:player('Alpha',135,'<i '+attr+'>23</i>')},57],
    ['KO',{a:player('Alpha','<span '+attr+'>KO</span>')},34,true],
   ])expect(name+' '+attr,group,opts,shown?visibleTotal:null,shown&&visibleOut);
  }
  for(const cls of ['', ' all',' anti-bonus',' anti-malus',' anti-bonus anti-malus']) for (const h of ['135','0 (+21/t)','KO']) for(const [speed,sum] of [['1 223',1257],['<i>23</i>',57],['<del>30</del>23',null],['<span>23</span> (+10%)',null],['9 007 199 254 740 990',null],['<b><i>23</i></b>',57]]) {
   const ko=h==='KO';
   expect(cls+' '+h+' '+speed,'Immunités, vitesses et KO',{a:player('Alpha',h,speed,{sclass:cls,hclass:cls})},ko?34:sum,ko);
  }
  for(const key of ['group'])for(const series of [cases,failures,consistency])console.log(series.length,JSON.stringify(Object.fromEntries([...new Set(series.map(c=>c[key]))].map(g=>[g,series.filter(c=>c[key]===g).length]))));

  for (const mode of ['auto','918']) {
    const erreurs=failures.filter(x=>x.published===mode);
    note('Vitesse '+mode,cases.filter(x=>x.published===mode).length,erreurs.length);
    for(const f of erreurs.slice(0,2))console.log(f.name,f.total,f.actual.teams[0][1]);
  }
  let incorrect=0;
  for(const hp of ['<s>157</s> → KO','<s>157 PV</s> → KO','<s>157</s> ➜ KO','<s>157</s> →','<s>157</s>']) {
    const root=message(document,title+banner('34')+player('Alpha',hp)+'<br>'+beta+'<br>'+vs+'<br>'+gamma);
    const check=snapshot(root);
    assert.equal(hud.enhancePost(root),3);
    assert.equal(root.querySelector('[data-fdc-team] .vitesse').textContent,'34');
    if(root.querySelector('.fdc-warning-list')?.textContent.includes('Écart à vérifier')){
      console.log('Fausse alerte sur un total de 34',hp);
      incorrect++;
    }
    hud.restore(root);check();
  }
  note('Alertes sur un total de 34',5,incorrect);
}

async function capacites() {
  const head=name=>`<strong class="humain">${name}</strong> : <strong class="vitalité">432</strong><br><span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">50</strong><br><span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">27</strong>`;
  const label='<br><span class="bestiaire-champ">Capacités spéciales</span> : ';
  const title='<div class="titre">Combat</div><br>';
  const sep='<br><div class="combat-séparation">Contre</div><br>';
  const li=(classes,body,attrs='')=>`<li class="capacité_spéciale ${classes}" ${attrs}>${body}</li>`;
  const ul=c=>'<ul>'+c+'</ul>';
  const battle=(a,b='',c='')=>title+head('Aube')+label+a+(c?'<br>'+head('Ciel')+label+c:'')+sep+head('Brume')+(b?label+b:'');
  function run(html, cb, before, cycles=1) {
   const {hud,document}=preview(emptyRegistry,'/t9302-test');
   const root=message(document,html,93555);
   const check=snapshot(root);
   const orig=before?.(root);
   const results=[];
   let same=true, post;
   for(let i=0;i<cycles;i++) {
     const n=hud.enhancePost(root);
     const cards=[...root.querySelectorAll('[data-fdc]')];
     if(post!==undefined&&post!==root.outerHTML)same=false;
     post=root.outerHTML;
     results.push(cb(root,cards,orig));
     const n2=hud.enhancePost(root);
     if(n2!==n||post!==root.outerHTML)same=false;
     hud.restore(root); check();
   }
   if(!same)throw new Error('Second passage différent');
   return results[0];
  }
  let tests=0;
  function matrix(name,cases,probe){
   const issues={};let passed=0,total=0;
   for (const [k,v] of cases){
    tests++;total++;
    try {
     const result=probe(v);
     if(result==='OK')passed++;
     else (issues[result]??=[]).push(k);
    }catch(e){(issues['ERR '+e.message.slice(0,120)]??=[]).push(k)}
   }
   note(name,total,total-passed);
   console.log(name,passed,total,JSON.stringify(Object.fromEntries(Object.entries(issues).map(([k,v])=>[k,[v.length,v.slice(0,4)]]))));
  }
  const stateBy={active:'normal',imblocable:'shield',inactive:'inactive','imblocable inactive':'shield-inactive',utilisée:'used','imblocable utilisée':'shield-used',bloquée:'blocked',volée:'stolen'};
  const all=Object.keys(stateBy);
  const item=(name,dir)=>li(dir,`<em>${name}</em> : <a href="/detail">Effet de ${name}</a>.`);
  const native=[];
  for(const [i,x] of all.entries())for(const [j,y] of all.entries())for(const type of ['ordered','loose','mixed']){
   const z=all[(i+j)%8];
   const make=(key,a,b)=> {
    const x=item(key+'1',a), y=item(key+'2',b);
    const items=type==='ordered'?'<ol>'+x+y+'</ol>':type==='loose'?x+'<br>'+y:ul(x)+'<br>'+y;
    return items+'<br><u>Butin ?</u> 2 <a href="/os'+key+'">os'+key+'</a> OU 3 plumes';
   };
   native.push([[x,y,type].join(','),[battle(make('A',x,y),make('B',z,x),make('C',y,z)),[x,y,y,z,z,x]]]);
  }
  matrix('Native',native, ([html,expected])=>run(html,(post,cards,orig)=>{
   if(cards.length!==3)return 'nombre de cartes';
   const names=cards.map(n=>n.dataset.personnage);
   if(names.join()!=='aube,ciel,brume')return 'ordre des cartes';
   const items=cards.flatMap(card=>[...card.querySelectorAll('li')]);
   if(items.length!==6)return 'nombre de capacités';
   if(items.some((q,i)=>orig[i]!==q))return 'nœud déplacé ou copié';
   if(items.some((q,i)=>q.dataset.fdcState!==stateBy[expected[i]]))return 'état erroné';
   for(const [i,key] of ['A','C','B'].entries()) {
     const card=cards[i];
     if([...card.querySelectorAll('li em')].map(e=>e.textContent).join()!==key+'1,'+key+'2')return 'transfert';
     const next=card.nextElementSibling;
     let loot=next;while(loot?.localName==='br')loot=loot.nextElementSibling;
     if(loot?.querySelector('a')?.getAttribute('href')!=='/os'+key)return 'lien de butin';
   }
   return 'OK';
  },post=>[...post.querySelectorAll('li')],2));
  const historical=[];
  for(const [words,state] of Object.entries({'[Bloquée]':'blocked','[Volée]':'stolen','[Inactif]':'inactive','[Utilisée]':'used','[Imblocable]':'shield','[Imblocable] [Utilisée]':'shield-used','[Imblocable] [Inactive]':'shield-inactive','[Annulée]':'blocked'})){
   for(const tag of ['<br>* <em>Garde</em> : Atténue les coups. ','<br><i>Riposte</i> : Atténue les coups. '])for(const punct of ['','.'])historical.push([tag+words+punct,[battle(tag+words+punct),state]]);
  }
  matrix('Anciennes',historical,([html,expected])=>run(html,(post,[a,b])=>{
   const rendered=a?.querySelector('li')?.dataset.fdcState;
   return rendered===expected?'OK':rendered||'non reconnu';
  },null,2));
  const masked=[];
  for(const mask of ['hidden','inert','aria-hidden="true"','style="display:none"','style="visibility:hidden"'])for(const kind of ['Butin : 2 os','Éclat : attaque.']){
   masked.push([[mask,kind].join(','),battle(ul(li('',kind,mask)+li('active','Garde')))]);
  }
  matrix('Masquées',masked,html=>run(html,(post,[a,b])=>{
   const q=a.querySelector('li');if(!q)return 'aucune fiche';
   if(q.hasAttribute('data-fdc-state'))return 'état attribué';
   if(q.querySelector('[data-fdc-loot]'))return 'butin décoré';
   return 'OK';
  },null,2));
  const clickable='<a href="/info">Effet</a>';
  const hidden=['<a href="/info" hidden>Effet</a>','<span style="display:none">'+clickable+'</span>','<a href="/info" tabindex="-1">Effet</a>','<input type="hidden">','<button disabled>Effet</button>'];
  const tabs=[];
  for(const elt of ['',clickable,...hidden])for(const c of ['utilisée','imblocable utilisée'])tabs.push([elt+'/'+c,[battle(ul(li(c,'Garde : effet. '+elt))),elt===clickable?null:'0']]);
  matrix('Tab',tabs,([html,expected])=>run(html,(post,[a,b])=>a?.querySelector('li')?.getAttribute('tabindex')===expected?'OK':'tabulation absente',null,2));
  const wrappers=[];
  for(const wrapper of ['', 'sans_br'])for(const cls of all) {
   const src=ul(item('Garde',cls));
   const s=wrapper?'<div class="sans_br">'+src+'</div>':src;
   wrappers.push([cls+' '+wrapper,battle(s)]);
  }
  matrix('Clic',wrappers,html=>run(html,(post,[a],orig)=>{
   const link=a?.querySelector('li a');
   if(!link)return 'aucun lien';
   orig.clicks=0;
   link.dispatchEvent(new link.ownerDocument.defaultView.Event('click'));
   return orig.clicks===1?'OK':link!==orig.link?'lien copié, écouteur inactif':'écouteur inactif';
  },post=>{
   const orig={clicks:0,link:post.querySelector('li a')};
   orig.link.addEventListener('click',()=>orig.clicks++);
   return orig;
  },2));
  const recurring=[];
  for (const x of all){
   const first=ul(item('Garde',x)), second=ul(item('Riposte',x));
   for(const heading of [label,'<br>']) recurring.push([x+'/'+heading,battle(first+heading+second)]);
  }
  matrix('Titre répété',recurring,html=>run(html,(post,[a,b])=>{
   if(a?.querySelectorAll('li').length===2)return 'OK';
   return (a?.dataset.partial||post.querySelector('.fdc-warning-title'))?'signalée':'puce hors carte sans alerte';
  },null,2));
  console.log('Total',tests);
  let n=0,fail=0;
  for(const cls of ['active','bloquée','utilisée','imblocable utilisée'])for(const kind of ['ul','ol'])for(const mode of ['classic','native','mixed']) {
   const a=li(cls,'<a href="/detail">Garde</a> : feu.');
   const extra=mode==='native'?li('active','Riposte : +5'):'<li>Riposte : +5</li>';
   const payload='<'+kind+'>'+a+extra+'</'+kind+'>';
   const s=mode==='classic'?payload:'<div class="sans_br">'+payload+'</div>';
   const r=run(battle(s),(post,[first,b],orig)=>{
    const l=first.querySelector('a');
    orig.count=0;
    l.dispatchEvent(new l.ownerDocument.defaultView.Event('click'));
    return [l===orig.l,orig.count,l?.getAttribute('href')];
   },p=>{
    const orig={count:0,l:p.querySelector('li a')};
    orig.l.addEventListener('click',()=>orig.count++);
    return orig;
   },2); n++;
   if(!r[0]||r[1]!==1)fail++;

  }
  console.log('Total',n,'event listener lost',fail);
  note("Écouteurs de clic",n,fail);
}

async function portraits() {
  const {hud,document}=preview();
  const catalog=registry.portraits.flatMap(p=>[p.name,...(p.aliases||[])].map(label=>({label,p})));
  const classes={joueur:'humain',pnj:'pnj',familier:'familier',compagnon:'compagnon',invocation:'invocation',bestiaire:'bestiaire-nom'};
  const encode=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const fighter=(name,cls)=>'<strong class="'+cls+'">'+encode(name)+'</strong> : <strong class="vitalité">123</strong><br>'+
    '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">50</strong><br>'+
    '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">27</strong>';
  const stats={cases:0,converted:0,names:0,portraits:0,empty:0,failures:[],restored:0};
  for (const {label,p} of catalog) {
    const post=message(document,'<div class="titre">Combat</div><br>'+fighter(label,classes[p.category])+
      '<br><div class="combat-séparation">Contre</div><br>'+fighter('Personnage jamais répertorié','humain'));
    const check=snapshot(post,label);
    const count=hud.enhancePost(post);
    stats.cases++;
    const [a,b]=post.querySelectorAll('[data-fdc]');
    const names=a?.querySelector('.fdc-head>strong')?.textContent===label;
    const got=a?.querySelector('.fdc-art img')?.getAttribute('src')||'';
    const expected=hud.getProfile(p.name)?.src||'';
    const alt=!!b?.querySelector('.fdc-art img');
    if (count===2) stats.converted++;
    if (names) stats.names++;
    if (got===expected && a && !alt) stats[expected?'portraits':'empty']++;
    if(count!==2||!names||got!==expected||alt) stats.failures.push({label,cls:classes[p.category],count,names,got:got.split('?')[0],expected:expected.split('?')[0],alt});
    hud.restore(post); check(); stats.restored++;
  }
  console.log(JSON.stringify(stats));
  note("Noms et alias",stats.cases,stats.failures.length);
}

for (const suite of [activation,archives,calculs,capacites,portraits]) await suite();
console.table(bilan);
