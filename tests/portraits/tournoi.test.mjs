import {test} from 'node:test';
import assert from 'node:assert/strict';
import {message,preview} from '../helpers.mjs';
import {emptyRegistry,snapshot} from '../archive.mjs';

const url='https://forum.invalid/u123';
const backup='https://hud.invalid/nord.webp';
const grey='https://2img.net/u/2816/72/75/34/avatars/400-27.jpg?v=2';
const event=(node,type)=>node.dispatchEvent(new node.ownerDocument.defaultView.Event(type));

function tournament({tag='a',profile=true,src='https://images.invalid/nord.jpg',width}={}){
  const {hud,document}=preview(emptyRegistry);
  if(profile)hud.portrait('Nord',backup);
  const img='<img src="'+src+'" alt="Nord">';
  const media=tag==='a'?'<a href="'+url+'" target="_blank" rel="noopener">'+img+'</a>':
    tag==='span'?'<span>'+img+'</span>':img;
  const stats='<strong class="vitalité">120</strong><br><span class="bestiaire-champ">Vitesse</span> : '+
    '<strong class="vitesse">81</strong><br><span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">59</strong>';
  const post=message(document,'<div class="titre">[Duel] Nord CONTRE Sud</div><br>'+
    '<center><strong class="humain">Nord</strong><br>'+media+'</center><br><span class="bestiaire-champ">Vitalité</span> : '+
    stats+'<br><div class="combat-séparation">Contre</div><br><strong class="humain">Sud</strong> : '+stats);
  const image=post.querySelector('img'),link=post.querySelector('a');
  const name=post.querySelector('center strong'),label=name.firstChild;
  const original=snapshot(post);
  if(width!==undefined)Object.assign(image,{complete:true,naturalWidth:width,naturalHeight:width});
  const apply=()=>assert.equal(hud.enhancePost(post),2);
  const restore=()=>{hud.restore(post);original()};
  function check(){
    const html=post.outerHTML;
    apply();
    assert.equal(post.outerHTML,html);
    assert.ok(name.contains(image));
    assert.equal(image.getAttribute('src'),src);
    assert.equal(name.textContent,'Nord');
    if(link){
      assert.ok(name.contains(link)&&link.contains(image));
      assert.equal(link.getAttribute('href'),url);
    }else assert.ok(!name.querySelector('a'));
    restore();
  }
  apply();
  return {image,link,name,label,apply,restore,check,copy:()=>name.querySelector('img[src="'+backup+'"]')};
}

test('Tournoi • après deux échecs le nom porte le lien et ses événements d’origine',()=>{
  const {image,link,name,label,copy,check}=tournament();
  let clicks=0;
  link.addEventListener('click',()=>clicks++);
  event(image,'error');
  const replacement=copy();
  assert.ok(replacement&&link.contains(replacement));
  event(replacement,'error');
  assert.ok(name.contains(link)&&link.contains(label));
  assert.ok(image.closest('[hidden]'));
  assert.ok(!copy()&&!name.querySelector('.fdc-original'));
  event(link,'click');
  assert.equal(clicks,1);
  check();
});

test('Tournoi • portrait déjà cassé, sans entrée dans le registre',()=>{
  const {link,label,check}=tournament({profile:false,width:0});
  assert.ok(link.contains(label));
  check();
});

for(const tag of ['img','span']){
  test('Tournoi • sans lien, deux échecs laissent le nom seul ('+tag+')',()=>{
    const {image,name,label,copy,check}=tournament({tag});
    event(image,'error');
    event(copy(),'error');
    assert.ok(name.contains(label)&&image.closest('[hidden]'));
    assert.ok(!copy()&&!name.querySelector('.fdc-original'));
    check();
  });
}

test('Tournoi • une vignette grise connue accepte le secours sans perdre la source',()=>{
  const {image,link,copy,check}=tournament({src:grey,width:128});
  const replacement=copy();
  assert.ok(link.contains(replacement)&&image.closest('[hidden]'));
  assert.equal(replacement.getAttribute('alt'),'Nord');
  event(replacement,'load');
  event(replacement,'error');
  assert.ok(copy()===replacement);
  check();
});

test('Tournoi • une autre image de 128 px reste le portrait du juge',()=>{
  const {image,copy,check}=tournament({width:128});
  event(image,'error');
  assert.ok(!copy()&&!image.closest('[hidden]'));
  check();
});

test('Tournoi • une erreur tardive de l’ancien secours ne touche ni le message ni la nouvelle lecture',()=>{
  const {image,name,copy,apply,restore,check}=tournament();
  event(image,'error');
  const previous=copy();
  restore();
  event(image,'error');
  apply();
  event(image,'error');
  const current=copy(),html=name.outerHTML;
  assert.ok(current&&current!==previous);
  event(previous,'error');
  assert.equal(name.outerHTML,html);
  event(current,'error');
  check();
});
