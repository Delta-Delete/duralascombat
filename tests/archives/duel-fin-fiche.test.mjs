import {test} from 'node:test';
import assert from 'node:assert/strict';
import {message,preview} from '../helpers.mjs';
import {replayArchive,snapshot} from '../archive.mjs';

// Signalement HUD-RESERVE. Données inventées, y compris le contenu à copier.
const head='<div class="titre">[DUEL] Aube - Lune</div><br><br>';
const actor=(name,hp,ability)=>'<strong class="naga">'+name+'</strong> : <strong class="vitalité">'+hp+'</strong><br>'+
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">45</strong><br>'+
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">12</strong><br>'+
  '<span class="bestiaire-champ">Capacités spéciales</span> : '+ability+'<br><br>';
const left=actor('Aube',80,'<i>Voile : Effet fictif.</i>');
const sep='<div class="bestiaire-séparation"></div><br><br>';
const effect='<i>Anneau : Autre effet fictif.</i>';
const duel=head+left+sep+actor('Lune',95,effect);
const code='<dl class="codebox"><dt>Code: Sélectionner</dt><dd><code>copie fictive</code></dd></dl>';

for(const [kind,tail] of [
  ['code copiable',code],['copie simple','<code>Vitesse : 200</code>'],
  ['copie sans balise code','<dl class="codebox"><dt>Code</dt><dd class="code">Dégâts : 900</dd></dl>'],
  ['note séparée','<div>Le juge vérifie les effets.</div>'],
  ['plusieurs copies',code+code+code]
]){
  test('Duel • fin des effets en italique avant '+kind,()=>{
    let nodes,first,last;
    const html=duel+'<br>'+tail;
    replayArchive(9771,145600,(doc,id)=>{
      const post=message(doc,kind==='copie simple'?html.replaceAll('<br>','<br>\n'):html,id);
      [first,last]=post.querySelectorAll('i');
      nodes=[...post.firstElementChild.children].filter(n=>n.matches('code,dl,div:not([class])'))
        .map(n=>[n,n.outerHTML,n.parentElement]);
      return post;
    },(post,cards)=>{
      assert.ok(nodes.length);
      for(const [n,original,parent] of nodes){
        assert.ok(n.parentElement===parent&&parent===cards[1].parentElement);
        assert.equal(n.outerHTML,original);
        assert.ok(cards[1].compareDocumentPosition(n)&4);
      }
      for(const [i,card] of cards.entries()){
        assert.deepEqual(['.vitalité','.vitesse','.dégâts'].map(css=>card.querySelector(css).textContent),
          [i?'95':'80','45','12']);
        const [row]=card.querySelectorAll('li');
        assert.equal(card.querySelectorAll('li').length,1);
        assert.ok(row.firstChild===(i?last:first));
        assert.equal(row.dataset.fdcLegacyState,'unknown');
        assert.ok(!row.hasAttribute('data-fdc-state'));
      }
      assert.ok(!post.querySelector('[data-partial],[data-fdc-team]'));
      assert.deepEqual([...post.querySelectorAll('.fdc-warning-title')].map(n=>n.textContent),
        ['Aube · État non renseigné','Lune · État non renseigné']);
    },{expected:2});
  });
}

test('Duel • distinguer deux effets et conserver le marqueur explicite du second',()=>{
  const marked='<em>Perle : Effet en attente. [inactive]</em>';
  replayArchive(9872,145601,duel.replace(effect,effect+'<br>'+marked)+code,(_,[a,b])=>{
    assert.equal(a.querySelectorAll('li').length,1);
    const rows=[...b.querySelectorAll('li')];
    assert.equal(rows.length,2);
    assert.equal(rows[0].dataset.fdcLegacyState,'unknown');
    assert.equal(rows[1].dataset.fdcState,'inactive');
  },{expected:2});
});

for(const [name,html] of [
  ['sans opposition',duel.replace(sep,'')+code],
  ['statistique manquante',duel.replace('<strong class="vitesse">45</strong>','')+code],
  ['effet incomplet',duel.replace(effect,'<i>Anneau :</i>')+code],
  ['autre mesure',duel.replace(effect,'<i>Vitesse : 300</i>')+code],
  ['texte libre',duel+'Le combat continue.<br>'+code],
  ['citation',duel+'<blockquote>Texte</blockquote>'],
  ['effet masqué',duel.replace(effect,'<i hidden>Anneau : secret.</i>')+code],
  ['copie seule','<pre>'+duel+'</pre>'],
  ['modèle seul','<dl class="codebox"><dd>'+duel+'</dd></dl>'],
  ['extrait cité','<blockquote>'+duel+code+'</blockquote>']
]){
  test('Duel • refuser la reprise en fin de fiche, '+name,()=>{
    replayArchive(9872,145602,html,(post,cards)=>{
      assert.ok(cards.length<2);
      assert.ok(!post.querySelector('[data-fdc-team],code [data-fdc],.codebox [data-fdc],blockquote [data-fdc]'));
      assert.ok(!cards.some(c=>c.textContent.includes('copie fictive')||c.textContent.includes('Anneau')));
    });
  });
}

test('Duel • la preuve ne survit ni à la restauration ni au remplacement de la note',()=>{
  const {hud,document}=preview();
  const post=message(document,duel+code);
  const check=snapshot(post);
  assert.equal(hud.enhancePost(post),2);
  hud.restore(post);
  check();
  post.querySelector('dl').replaceWith('Le combat continue.');
  const changed=snapshot(post);
  assert.ok(hud.enhancePost(post)<2);
  hud.restore(post);
  changed();
});

test('Duel • un spoiler adjacent reste autonome, avec son contenu et ses nœuds',()=>{
  let original;
  replayArchive(9771,145605,(doc,id)=>{
    const post=message(doc,duel+code.replace('codebox','codebox spoiler'),id);
    original=post.querySelector('dl');
    return post;
  },(post,cards)=>{
    assert.ok(post.querySelector('dl')===original);
    assert.ok(!original.closest('[data-fdc]'));
    assert.equal(original.outerHTML,code.replace('codebox','codebox spoiler'));
    assert.equal(cards[1].querySelector('li').dataset.fdcLegacyState,'unknown');
  },{expected:2});
});

test('Duel • un tour incomplet antérieur à 2024 garde son texte d’origine',()=>{
  const {hud,document}=preview();
  document.body.innerHTML='<table><tbody><tr class="post" id="p145607"><td><table><tbody><tr><td>'+
    '<span class="postdetails"><img>Sujet <img>Dim 31 Déc 2023 - 23:59</span></td></tr>'+
    '<tr><td><div class="postbody"><div>'+duel+code+'</div></div></td></tr></tbody></table></td></tr></tbody></table>';
  const post=document.querySelector('.postbody'),check=snapshot(post);
  assert.equal(hud.enhancePost(post),0);
  check();
});
