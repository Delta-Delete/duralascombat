// SOC-006. Mesure ponctuelle, indépendante du moteur. À lancer dans un clone de la branche d'audit.
// Le succès indique que toutes les mesures ont été prises. Chaque écart est rapporté dans SOC006.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

function measure() {
  const script = document.querySelector('script[data-simulateur]');
  const hud = script.duralasPreview({version:1, portraits:[]}, 'https://hud.invalid/', 'audit');
  const title = '<div class="titre">Combat</div><br>';
  const vs = '<br><div class="combat-séparation">Contre</div><br>';
  const cap = '<br><span class="bestiaire-champ">Capacités spéciales</span> : ';
  const team = '<em>Vitesse totale de l’équipe : <strong class="vitesse">auto</strong></em><br>';
  const fighter = (name = 'Aube', hp = '157', speed = '23') =>
    '<strong class="humain">' + name + '</strong> : <strong class="vitalité">' + hp + '</strong><br>' +
    '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">' + speed + '</strong><br>' +
    '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">1344</strong>';
  const stats = {posts:0, failedRestore:[], unstable:[], counts:[], hidden:[], focus:[], speed:[], labels:[], widths:0, overflow:[], colors:0};
  const duel = body => title + fighter() + cap + body + vs + fighter('Nuit');
  function probe(label, html, inspect) {
    const post = document.createElement('div');
    post.className = 'postbody';
    post.innerHTML = '<div>' + html + '</div>';
    document.body.replaceChildren(post);
    const tree = [post, ...post.querySelectorAll('*')].map(n => [n, Array.from(n.childNodes)]);
    const before = post.outerHTML;
    const target = post.querySelector('#marker');
    const visible = el => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility === 'visible';
    const original = visible(target);
    const count = hud.enhancePost(post);
    const drawn = post.outerHTML;
    if (count !== (html.includes('Gamma') ? 3 : 2)) stats.counts.push([label,count]);
    if (hud.enhancePost(post) !== count || post.outerHTML !== drawn) stats.unstable.push(label);
    inspect(post, target, original, visible);
    hud.restore(post);
    if (before !== post.outerHTML || !tree.every(([n,c]) => n.childNodes.length === c.length &&
        c.every((kid,i) => n.childNodes[i] === kid))) stats.failedRestore.push(label);
    stats.posts++;
  }
  for (const attr of ['hidden', 'style="display:none"', 'style="display:none!important"', 'style="visibility:hidden"', 'class-css']) {
    const style = attr === 'class-css' ? '' : attr;
    const cls = attr === 'class-css' ? ' masque' : '';
    for (const kind of ['ligne','butin','liste']) {
      const row = '<li class="capacité_spéciale' + cls + '" id="marker" ' + (kind === 'liste' ? '' : style) + '>' +
        (kind === 'butin' ? 'Butin : 2 os' : '<em>Veille</em> : Test.') + '</li>';
      const ul = kind === 'liste' ? '<ul ' + style + ' class="' + cls.trim() + '">' : '<ul>';
      probe(attr+kind, duel(ul + row + '</ul>'), (post, li, before, visible) => {
        stats.hidden.push([attr,kind,before,visible(li), !!li.closest('[data-fdc]')]);
      });
    }
  }
  for (const attr of ['aucun','href="#lien"','hidden href="#lien"','href="#lien" tabindex="-1"','href="#lien" style="display:none"','href="#lien" inert']) {
    const link = attr === 'aucun' ? '' : '<a ' + attr + '>lien</a>';
    probe('clavier'+attr,duel('<ul><li class="capacité_spéciale utilisée" id="marker"><em>Feinte</em> : Effet. '+link+'</li></ul>'),
      (post, li, before, visible) => {
        const usable = [li,...li.querySelectorAll('a')].filter(n => n.tabIndex >= 0 && visible(n) && !n.closest('[inert]'));
        usable[0]?.focus();
        stats.focus.push([attr,li.dataset.fdcState,usable.length,li.matches(':focus-within')]);
      });
  }
  for (const hp of ['157','KO','<s>157</s> → KO','<s>157 PV</s> → KO','<s>157 (+25%)</s> → KO','<s>157</s> →','<s>157</s>','<span aria-hidden="TRUE">KO</span>']) {
    probe(hp,title+team+fighter('Aube',hp)+'<br>'+fighter('Nuit','200','34')+vs+fighter('Gamma'),post=>{
      const t = post.querySelector('[data-fdc-team]');
      stats.speed.push([hp, t?.querySelector('.vitesse')?.textContent,t?.dataset.calcul,!!post.querySelector('[data-fdc][data-ko]')]);
    });
  }
  for (const label of ['[Bloquée]','[Bloquée].','[Volée]','[Volée].','[Utilisée]','[Utilisée].']) {
    probe(label, duel('<br>* <em>Garde</em> : Une fois. '+label),post=>{
      stats.labels.push([label, post.querySelector('[data-fdc] li')?.dataset.fdcState]);
    });
  }
  const sizes=[280,300,319,320,321,360,374,375,376,419,420,421,479,480,481,519,520,521,549,550,551,594,595,596,640,730,810,900];
  const states=['','imblocable','inactive','imblocable inactive','utilisée','imblocable utilisée','bloquée','volée'];
  const list = '<ul>'+states.map(k=>'<li class="capacité_spéciale '+k+'"><em>Garde</em> : Effet.</li>').join('')+'</ul>';
  const loot = '<br><u>Butin ?</u> <a href="#objet">'+'Fragment'.repeat(14)+'</a>';
  const cases = [
    ['simple',fighter()],
    ['long', fighter('Orage'.repeat(15))+cap+list+loot],
    ['météo',fighter('Dame Ara','<s>2875</s> → 2300 (météo glaciale)','<s>229</s> → 183 (météo glaciale)')+cap+list],
    ['aura',fighter('Avatar de la guerrière de Magnésie').replace('class="vitesse"','class="vitesse all"')+'<br><span class="bestiaire-champ">Aura</span> : <strong class="aura">2000</strong>'+cap+list+loot]
  ];
  for (const [label,html] of cases) probe(label,title+html+vs+fighter('Nuit'),post=>{
    const first = post.querySelector('[data-fdc]');
    if (!first) return;
    const legend = post.querySelector('details');
    for (const width of sizes) {
      document.body.style.width=width+'px';
      for (const open of [false,true]) {
        legend.open=open;
        const nodes = [post, first, ...first.querySelectorAll('.fdc-head,.fdc-stats'),post.querySelector('summary'),post.querySelector('[data-fdc-loot]')];
        if (open) nodes.push(...legend.querySelectorAll('.fdc-states,.fdc-values'));
        for (const n of nodes.filter(Boolean)) {
          if (n.clientWidth && n.scrollWidth > n.clientWidth+1) stats.overflow.push([label,width,open,n.className,n.scrollWidth,n.clientWidth]);
        }
        if (getComputedStyle(first.querySelector('.humain')).color==='rgb(135, 101, 43)') stats.colors++;
        stats.widths++;
      }
    }
    document.body.removeAttribute('style');
  });
  stats.overflowCount=stats.overflow.length;
  stats.overflow=stats.overflow.slice(0,10);
  return stats;
}
test('SOC-006 • collecter les observations dans Chrome', () => {
  const folder=mkdtempSync(join(tmpdir(),'duralas-soc006-'));
  try {
    for(const file of ['hud.js','hud.css']) copyFileSync(new URL('../'+file,import.meta.url),join(folder,file));
    const page=join(folder,'audit.html');
    writeFileSync(page,`<!doctype html><meta charset="utf-8">
      <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src file:; style-src file: 'unsafe-inline'; font-src data:; img-src data:">
      <style>.postbody .humain{color:rgb(135,101,43)}.postbody .masque{display:none}</style>
      <link rel="stylesheet" href="hud.css"><script data-simulateur src="hud.js"></script>
      <body><script src="mesure.js"></script></body>`);
    writeFileSync(join(folder,'mesure.js'),measure.toString()+
      '\ntry{document.body.textContent="SOC006/"+encodeURIComponent(JSON.stringify(measure()))}catch(e){document.body.textContent=e.stack}');
    const html=execFileSync(process.env.CHROME_BIN||'google-chrome',[
      '--headless','--disable-background-networking','--no-first-run','--user-data-dir='+join(folder,'profil'),'--dump-dom',pathToFileURL(page).href
    ],{encoding:'utf8',timeout:45000,stdio:['ignore','pipe','pipe']});
    const result=html.match(/>SOC006\/([^<]+)</);
    if(!result) throw Error(html.slice(-500));
    const stats=JSON.parse(decodeURIComponent(result[1]));
    for (const [key,value] of Object.entries(stats)) console.log('SOC006',key,JSON.stringify(value));
    assert.equal(stats.posts,39);
    assert.equal(stats.widths,224);
  } finally { rmSync(folder,{recursive:true,force:true,maxRetries:3}); }
});
