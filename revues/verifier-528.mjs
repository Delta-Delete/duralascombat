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
const {aud039:witnesses,modifications527}=JSON.parse(read(new URL('./temoins-528.json',import.meta.url)));
assert.equal(Object.keys(witnesses).length,470);
if(process.argv.includes('--historique')){
  const previous=JSON.parse(read(new URL('./temoins-527.json',import.meta.url)));
  for(const [id,[topic,,baseline]] of Object.entries(previous)){
    assert.ok(!Object.hasOwn(witnesses,id));
    witnesses[id]=[topic,baseline,modifications527[id]??baseline];
  }
  assert.equal(Object.keys(witnesses).length,1361);
}
const load=f=>read(resolve(repo,f));
const revision=JSON.parse(load('config.json')).revision;
const index=['5.0.0-dev.5.27','5.0.0-dev.5.28'].indexOf(revision);
assert.ok(index>=0,'Révision attendue 5.27 ou 5.28');

const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
try{
  const page=await browser.newPage({serviceWorkers:'block',bypassCSP:false});
  await page.route('**/*',r=>r.request().isNavigationRequest()&&r.request().url()==='https://forum.invalid/'?
    r.fulfill({contentType:'text/html',body:'<!doctype html><html><head></head><body></body></html>'}):r.abort());
  await page.goto('https://forum.invalid/');
  await page.evaluate(({js,css,portraits,revision})=>{
    const sc=document.createElement("script");sc.dataset.simulateur="";sc.textContent=js;document.head.append(sc);
    window.hud=sc.duralasPreview(portraits,'https://hud.invalid/',revision);
    const st=document.createElement('style');st.textContent=css;document.head.append(st);
  },{js:load('hud.js'),css:load('hud.css'),portraits:JSON.parse(load('data/portraits.json')),revision});
  for(const [id,[key,...samples]] of Object.entries(witnesses)){
    assert.match(id,/^\d+$/);assert.match(key,/^\d+(p\d+)?$/);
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
      const blocked='code,pre,blockquote,form,.signature,.sig,.quote,.spoiler,.FdCBase,.FdCVahresh,[data-fdc-ignore],[hidden]';
      if(cards.length!==n||all(p,'[data-fdc-legend]').length!==Number(n>0)||
         cards.some(c=>c.parentElement.closest(blocked)))throw Error('Cartes ou légende incohérentes #'+id);
      const players=cards.map(c=>({name:c.dataset.personnage,li:all(c,':scope>ul>li').length,
        ko:c.hasAttribute('data-ko'),img:c.querySelector('img')?.getAttribute('src')?.split('/').at(-1)?.split('?')[0]||'',
        st:all(c,':scope>ul>li').map(n=>n.dataset.fdcState||n.dataset.fdcLegacyState||'').join(',')}));
      // Le nombre de cartes seul ne distingue pas un cœur d’un taux.
      const rates={168329:80,168331:70,168333:60,168335:50,168337:40,168339:50,168341:40,168343:50,168345:60};
      if(Object.hasOwn(rates,id)){
        const labels=all(p,'[data-fdc-gauge="apprivoisement"]'),label=labels[0];
        if(labels.length!==1||label.closest('[data-fdc]')!==cards[2]||cards[2].querySelector('.fdc-stats .vitalité')||
           label.textContent!=='Taux d’apprivoisement : '+rates[id]+'%'||cards[2].hasAttribute('data-ko'))throw Error('Jauge #'+id);
      }
      if(revision==='5.0.0-dev.5.28'){
        if(id==='96969'||id==='97084'){
          const thief=cards.find(c=>c.dataset.personnage==='voleur');
          const entry=thief?.querySelector(':scope > ul > li');
          if(!entry?.textContent.includes('30 pièces')||entry.dataset.fdcLegacyState!=='unknown'||
             !thief.querySelector('.fdc-art img')?.src.endsWith('1534432781-voleur.jpg')||
             cards.some(c=>/Butin *:|Malus *: *\/$/i.test(c.textContent)))throw Error('Attribution #'+id);
          const damage=cards.find(c=>c.dataset.personnage==='doppel')?.querySelector('.dégâts');
          if(id==='97084'&&!/790\s*\(718\+72\)\s*\(1040 jusqu['’]au T5\)/.test(damage?.textContent))throw Error('Dégâts de Doppel');
        }
        if(id==='83430'&&!/Valeur publiée : 300\. Somme des vitesses affichées : 1000\./.test(p.textContent))
          throw Error('Écart de vitesse');
      }
      const r={n,players,li:players.reduce((s,c)=>s+c.li,0),ko:players.filter(c=>c.ko).length,
        teams:all(p,'[data-fdc-team]').map(t=>{const {published,total,automatic,reason}=hud.compare(t);return {published,total,automatic,reason}}),
        warnings:all(p,'.fdc-warning-title').map(x=>x.textContent.trim()),partial:all(p,'[data-fdc][data-partial]').length,
        loose:all(p,'.vitalité,font[color="green"]').filter(v=>!v.closest(blocked+',[data-fdc],[data-fdc-team]')).length};
      if(hud.enhancePost(p,{fiche:false})!==n||p.outerHTML!==rendered)throw Error('Relecture #'+id);
      hud.restore(p);
      if(original!==p.outerHTML||tree.some(([e,c])=>c.length!==e.childNodes.length||c.some((v,i)=>v!==e.childNodes[i])))
        throw Error('Restauration #'+id);
      return r;
    },{id,key,revision,body:read(resolve(source,id+'.htm'))});
    const {n,li,ko,partial,warnings,teams,players,loose}=result;
    const observed=[n,li,ko,partial,warnings.length,teams.length,players.filter(p=>p.img).length,loose];
    const signature=createHash('sha256').update(JSON.stringify(result)).digest('hex');
    assert.deepEqual([observed,signature],samples[index]??samples[0],'Message #'+id);
  }
  console.log(revision,Object.keys(witnesses).length,'messages vérifiés');
}finally{await browser.close()}
