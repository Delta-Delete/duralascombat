// Exécution hors réseau sur des copies locales des corps de messages publics.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const [repo,source] = process.argv.slice(2);
if(!repo||!source)throw Error('Indiquer le dépôt HUD et le répertoire des corps de message.');
const read=f=>readFileSync(f,'utf8');

const {chromium}=createRequire(resolve(repo,'package.json'))('playwright-core');
const pages=JSON.parse(read(new URL('./temoins-530.json',import.meta.url)));
assert.equal(pages.length,82);
assert.equal(new Set(pages.map(([key])=>key)).size,82);
const load=f=>read(resolve(repo,f));
const revision=JSON.parse(load('config.json')).revision;
const index=['5.0.0-dev.5.29','5.0.0-dev.5.30'].indexOf(revision);
assert.ok(index>=0,'Révision attendue 5.29 ou 5.30');
const witnesses=pages.flatMap(([key,ids])=>ids.map(id=>[key,String(id)]));
assert.equal(witnesses.length,974);
assert.equal(new Set(witnesses.map(([,id])=>id)).size,963);
const hash=data=>createHash('sha256').update(JSON.stringify(data)).digest('hex');
const fingerprint=()=>['hud.js','hud.css','config.json','data/portraits.json'].map(f=>hash(load(f)));
const initial=fingerprint(),errors=[],archive=createHash('sha256'),data=new Map();
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined, args:['--disable-background-networking']});
try{
  const page=await browser.newPage({serviceWorkers:'block',bypassCSP:false});
  await page.route('**/*',r=>r.request().isNavigationRequest()&&r.request().url()==='https://forum.invalid/'?
    r.fulfill({contentType:'text/html',body:'<!doctype html><html><head></head><body></body></html>'}):r.abort());
  page.on('pageerror',e=>errors.push('PageError: '+e.message));
  await page.goto('https://forum.invalid/');
  await page.evaluate(({js,css,portraits,revision})=>{
    const sc=document.createElement("script");sc.dataset.simulateur="";sc.textContent=js;document.head.append(sc);
    window.hud=sc.duralasPreview(portraits,'https://hud.invalid/',revision);
    const st=document.createElement('style');st.textContent=css;document.head.append(st);
  },{js:load('hud.js'),css:load('hud.css'),portraits:JSON.parse(load('data/portraits.json')),revision});

  for(const [key,id] of witnesses){
    const occ=key+'-'+id;
    assert.match(id,/^\d+$/);assert.match(key,/^\d+(p\d+)?$/);
    const body=read(resolve(source,occ+'.htm'));
    archive.update(occ).update('\0').update(body).update('\0');
    const result=await page.evaluate(({id,key,body,revision})=>{
      history.replaceState(null,'','/t'+key+'-test');
      const frame=document.createElement('div');frame.id='p'+id;frame.className='post';
      const p=document.createElement('div');p.className='postbody';
      const content=new DOMParser().parseFromString('<body>'+body,'text/html');
      for(const node of content.querySelectorAll('script,iframe,object,embed'))node.remove();
      for(const node of content.querySelectorAll('*'))for(const a of [...node.attributes]){
        if(/^on/i.test(a.name))node.removeAttribute(a.name);
      }
      p.append(...content.body.childNodes);frame.append(p);document.body.replaceChildren(frame);
      const all=(e,s)=>[...e.querySelectorAll(s)];
      const original=p.outerHTML,tree=[p,...all(p,'*')].map(e=>[e,[...e.childNodes]]);
      const n=hud.enhancePost(p,{fiche:false}),rendered=p.outerHTML;
      const cards=all(p,'[data-fdc]');
      const blocked='code,pre,blockquote,form,.signature,.post-signature,.signature_div,.sig,.codebox,.quote,.spoiler,.spoiler_content,.FdCBase,.FdCVahresh,[data-fdc-ignore],[hidden]';
      if(cards.length!==n||all(p,'[data-fdc-legend]').length!==Number(n>0)||
         cards.some(c=>c.parentElement.closest(blocked)))throw Error('Cartes ou légende incohérentes #'+id);
      const players=cards.map(c=>({name:c.dataset.personnage,
        values:all(c,'.fdc-head .fdc-stats>*').map(e=>e.textContent),
        lines:all(c,':scope>ul>li').map(e=>e.textContent),
        gauges: all(c,'[data-fdc-gauge]').map(e=>e.textContent),li:all(c,':scope>ul>li').length,
        ko:c.hasAttribute('data-ko'),img:c.querySelector('.fdc-art img')?.getAttribute('src')?.split('?')[0]||'',
        st:all(c,':scope>ul>li').map(n=>n.dataset.fdcState||n.dataset.fdcLegacyState||'').join(',')}));
      const r={n,players,li:players.reduce((s,c)=>s+c.li,0),ko:players.filter(c=>c.ko).length,
        teams:all(p,'[data-fdc-team]').map(t=>{const {published,total,automatic,reason}=hud.compare(t);return {published,total,automatic,reason}}),
        warnings:all(p,'.fdc-warning-title').map(x=>x.textContent.trim()),partial:all(p,'[data-fdc][data-partial]').length,
        loose:all(p,'.vitalité,font[color="green"]').filter(v=>!v.closest(blocked+',[data-fdc],[data-fdc-team]')).length};
      if(hud.enhancePost(p,{fiche:false})!==n||p.outerHTML!==rendered)throw Error('Relecture #'+id);
      hud.restore(p);
      if(original!==p.outerHTML||tree.some(([e,c])=>c.length!==e.childNodes.length||c.some((v,i)=>v!==e.childNodes[i])))
        throw Error('Restauration #'+id);
      return r;
    },{id,key,revision,body});
    const {n,li,ko,partial,warnings,teams,players,loose}=result;
    const observed=[n,li,ko,partial,warnings.length,teams.length,players.filter(p=>p.img).length,loose];
    data.set(occ,{key,id,observed,...result});
  }
  assert.deepEqual(fingerprint(),initial);
  assert.deepEqual(errors,[]);
  assert.equal(data.size,974);
  assert.equal(archive.digest('hex'),'77cf7591c8f8793cac26689333ac9ada39603e8af3f67a5f621c9a23dfabbf33','Copies différentes');
  for(const [key,ids,...refs] of pages){
    const actual=hash(ids.map(id=>data.get(key+'-'+id)));
    assert.equal(actual,refs[index],'Contenu du HUD différent sur la page '+key);
  }
  const unique=new Map([...data.values()].map(item=>[item.id,item]));
  const rows=[...unique.values()],sum=f=>rows.reduce((n,row)=>n+f(row),0);
  console.log(revision,{pages:pages.length,occurrences:data.size,messages:rows.length,
    cartes:sum(r=>r.n),lignes:sum(r=>r.li),ko:sum(r=>r.ko),
    portraits:sum(r=>r.players.filter(p=>p.img).length),bandeaux:sum(r=>r.teams.length),
    partiels:sum(r=>r.warnings.some(w=>/partiel/i.test(w))?1:0)});
}finally{await browser.close()}
