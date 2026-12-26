import {test} from 'node:test';
import assert from 'node:assert/strict';
import {message,preview,read} from '../helpers.mjs';
import {emptyRegistry,snapshot} from '../archive.mjs';

const {hud,document}=preview(emptyRegistry);
const host={};
new Function('window','document',read('simulateur/lecture.js'))(host,document);
const fighter=name=>'<strong class="humain">'+name+'</strong> : <strong class="vitalité">410</strong><br>'+
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">30</strong><br>'+
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">28</strong>';
const detail='<dl class="codebox spoiler"><dt>Détail</dt><dd>Annexe secrète [Volée]</dd></dl>';
const cases=[
  ['<span><a href="#x">aide</a> [Bloquée]</span>','blocked'],
  ['<b><a href="#x">aide</a> (Imblocable)</b>','shield'],
  ['<span hidden>avant</span> [Bloquée]','blocked'],
  ['<span class="spoiler">avant</span> [Bloquée]','blocked'],
  ['<b><span aria-hidden="true">[Volée]</span> [Utilisée]</b>','used'],
  ['[Bloque\u0301e]','blocked'],
  ['[Utilise\u0301e] [Imblocable]','shield-used'],
  ['[Bloquée]<br>'+detail,'blocked'],
  ['[Bloquée]<br>'+detail+' suite','normal'],
  ['[Bloquée]'+detail,'normal'],
  ['[Blo<span hidden>xxx</span>quée]','normal'],
  ['<span>[Blo<a href="#x"></a>quée]</span>','normal'],
  ['<b>[Blo<br>quée]</b>','normal'],
  ['[Blo<img src="https://i.servimg.com/test.png" alt="♥">quée]','normal'],
  ['<span>[Vol<i class="icon"></i>ée]</span>','normal'],
  ['[Imblo<hr>cable]','normal'],
  ['[Util<input value="texte">isée]','normal'],
  ['<select><option>[Bloquée]</option></select>','normal'],
  ['[Vol<img src="https://i.servimg.com/test.png" alt="♥">ée] [Utilisée]','used'],
  ['[Blo<strong>quée</strong>]','blocked'],
  ['<span><a href="#x">[Bloquée]</a></span>','normal'],
  ['<b><span hidden>[Bloquée]</span></b>','normal'],
  ['[Imblocable]<span hidden>note</span> [Utilisée]','used'],
  ['<span><a href="#x">aide</a> [Bloquée]</span>','inactive','inactive'],
];
const list=cases.map(([text,,cls=''],i)=>'<li class="capacité_spéciale '+cls+'"><em>Écho '+i+'</em> : Test '+text+'</li>').join('');
const example='<div class="titre">Combat</div><br>'+fighter('Aube')+
  '<br><span class="bestiaire-champ">Capacités spéciales</span> : <ul>'+list+'</ul><br>'+
  '<div class="combat-séparation">Contre</div>'+fighter('Soir');

for(const mode of ['forum','collage avec images','collage sans images']){
  test('Marqueurs finaux après une zone protégée • '+mode,()=>{
    const post=mode==='forum'?message(document,example):
      host.LectureCombat.lire(document,example,{hud,images:mode==='collage avec images'}).post;
    if(mode!=='forum'){
      assert.doesNotMatch(post.textContent,/Annexe secrète/);
      assert.equal(post.querySelector('a[href]'),null);
    }
    const restore=snapshot(post);
    const items=[...post.querySelectorAll('li')];
    const texts=items.map(n=>n.textContent);
    assert.equal(hud.enhancePost(post),2);
    const cards=post.querySelectorAll('[data-fdc]');
    assert.equal(cards[0].querySelectorAll('li').length,cases.length);
    assert.equal(cards[1].querySelectorAll('li').length,0);
    for(const [i,[text,state]] of cases.entries()){
      assert.equal(items[i].dataset.fdcState,state,text);
      assert.equal(items[i].textContent,texts[i]);
    }
    const rendered=post.outerHTML;
    assert.equal(hud.enhancePost(post),2);
    assert.equal(post.outerHTML,rendered);
    hud.restore(post);
    restore();
  });
}

test('Marqueurs en caractères décomposés dans les aperçus en texte simple',()=>{
  assert.equal(hud.abilityClasses('', 'Écho : effet [Bloque\u0301e]'),'bloquée');
  assert.equal(hud.abilityClasses('', 'Écho : effet [Utilise\u0301e] [Imblocable]'),'imblocable utilisée');
});
