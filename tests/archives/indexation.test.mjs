import {test} from 'node:test';
import assert from 'node:assert/strict';
import {read,preview,message} from '../helpers.mjs';
import {snapshot} from '../archive.mjs';

const {archiveHas,withArchiveRules}=new Function(
  "'use strict';\n"+read('src/legacy/adresses.js')+'\nreturn {archiveHas,withArchiveRules};'
)();

test('Archives • partager l’adresse pendant la lecture et la relire au passage suivant',()=>{
  let lookups=0;
  const post={id:'p114010'},location={pathname:'/t4238p25-essai'};
  const root={ownerDocument:{location},closest:()=>{lookups++;return post}};
  const other={ownerDocument:{location},closest:()=>({id:'p114011'})};
  withArchiveRules(root,()=>{
    assert.ok(archiveHas(root,'captureCorbeau'));
    assert.equal(archiveHas(other,'captureCorbeau'),false);
    assert.throws(()=>withArchiveRules(other,()=>{
      assert.equal(archiveHas(other,'captureCorbeau'),false);
      throw new Error('Interruption');
    }),/Interruption/);
    assert.ok(archiveHas(root,'captureCorbeau'));
    assert.equal(lookups,1);
  });
  post.id='p114011';
  withArchiveRules(root,()=>{
    assert.equal(archiveHas(root,'captureCorbeau'),false);
    assert.equal(archiveHas(root,'pierreCarnivore'),false);
  });
  assert.equal(lookups,2);
  post.id='p114010';
  location.pathname='/t4239-essai';
  assert.equal(archiveHas(root,'captureCorbeau'),false);
  location.pathname='/t4238-essai';
  assert.ok(archiveHas(root,'captureCorbeau'));
});

test('Archives • un récit réédité en combat sur le même nœud reste lisible et réversible',()=>{
  const {document,hud}=preview();
  const post=message(document,'<em>Une silhouette avance.</em><br>Un bruit de pas.');
  const restored=snapshot(post);
  assert.equal(hud.enhancePost(post,{fiche:false}),0);
  restored();
  const actor=name=>'<strong class="humain">'+name+'</strong> : <strong class="vitalité">40</strong><br>'+
    '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">12</strong><br>'+
    '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">9</strong><br>';
  post.firstElementChild.innerHTML='<div class="titre">[DUEL] Équipe A contre B</div><br>'+actor('Marin')+
    '<div class="combat-séparation">Contre</div><br>'+actor('Vigie');
  const replaced=snapshot(post);
  assert.equal(hud.enhancePost(post,{fiche:false}),2);
  assert.equal(hud.enhancePost(post,{fiche:false}),2);
  hud.restore(post);
  replaced();
});
