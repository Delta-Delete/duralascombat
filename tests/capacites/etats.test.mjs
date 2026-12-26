import {test} from 'node:test';
import assert from 'node:assert/strict';
import {preview,read} from '../helpers.mjs';
import {emptyRegistry,replayArchive} from '../archive.mjs';

const fighter=name=>'<strong class="humain">'+name+'</strong> : <strong class="vitalité">410</strong><br>'+
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">30</strong><br>'+
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">28</strong>';
const label='<br><span class="bestiaire-champ">Capacités spéciales</span> : ';
const duel=skills=>'<div class="titre">Combat</div><br>'+fighter('Aube')+label+skills+
  '<br><div class="combat-séparation">Contre</div><br>'+fighter('Nuit');
const replay=(html,check)=>replayArchive(9000,71999,duel(html),check,{expected:2});
const names={normal:'Actif',inactive:'Inactif',used:'Utilisé',blocked:'Bloqué',stolen:'Volé',
  shield:'Imblocable','shield-used':'Imblocable utilisé','shield-inactive':'Imblocable inactif'};
const asClass={normal:'active',inactive:'inactive',used:'utilisée',blocked:'bloquée',stolen:'volée',
  shield:'imblocable','shield-used':'imblocable utilisée','shield-inactive':'imblocable inactive'};
const cases=[
  ['', '', 'normal'],['actif','','normal'],['annulée','','blocked'],['annulé','','blocked'],
  ['inactif','','inactive'],['utilisé','','used'],['bloqué','','blocked'],['volé','','stolen'],
  ['imblocable inactif','','shield-inactive'],['inactif imblocable','','shield-inactive'],
  ['utilisée imblocable','','shield-used'],['imblocable annulée','','blocked'],
  ['imblocable volée','','stolen'],['active utilisée','','used'],
  ['inactive',' [utilisée]','inactive'],['active',' [bloquée]','normal'],
  ['utilisée',' [volée]','used'],['active',' (Imblocable).','shield'],
  ['utilisée',' (Imblocable)','shield-used'],['inactif',' [Imblocable]','shield-inactive'],
  ['imblocable',' [utilisée]','shield-used'],['',' [Imblocable] [utilisée]','shield-used'],
  ['',' [Inactif] [Imblocable]','shield-inactive'],['',' [annulée]','blocked'],
  ['',' [volée]','stolen'],['',' [bloquée]','blocked'],['','[bloquée]','blocked'],
  ['',' [bloquée] au tour suivant','normal'],['',' (Imblocable) une fois','normal'],
  ['',' [Imblocable].','shield']
];
test('État des capacités • le lecteur, les classes de la fiche et le texte accessible concordent',()=>{
  const {hud}=preview(emptyRegistry);
  const items=cases.map(([cls,suffix])=>'<li class="capacité_spéciale '+cls+'"><em>Garde</em> : effet'+suffix+'</li>');
  replay('<ul>'+items.join('')+'</ul>',(post,[card])=>{
    const nodes=card.querySelectorAll('li');
    assert.equal(nodes.length,cases.length);
    for(const [i,[cls,suffix,state]] of cases.entries()){
      const n=nodes[i];
      assert.equal(n.dataset.fdcState,state,items[i]);
      assert.equal(n.getAttribute('aria-description'),names[state]);
      assert.equal(n.getAttribute('class').trim(),('capacité_spéciale '+cls).trim());
      assert.equal(hud.abilityClasses(cls,n.textContent),asClass[state]);
      assert.equal(hud.abilityClassesFor(n),asClass[state]);
      assert.equal(n.textContent,'Garde : effet'+suffix);
      if(['blocked','stolen','inactive','shield-inactive'].includes(state))assert.ok(!n.hasAttribute('tabindex'));
    }
    assert.ok(post.querySelector('[data-fdc-legend] .fdc-states').textContent.includes('Bloqué'));
  });
});

test('Le dernier marqueur appartient à la ligne visible, même après un retour et un texte barré',()=>{
  const body=[
    ['<strike><em>Ruse</em> : effet</strike>[bloquée]','blocked'],
    ['<s><em>Ruse</em> : effet</s>','normal'],
    ['<em>Garde</em> : effet<br>[Imblocable]<br>','shield'],
    ['<em>Garde</em> : effet <b>(Imblocable)</b>.','shield'],
    ['<em>Garde</em> : effet <a href="#x">[Bloquée]</a>','normal'],
    ['<em>Garde</em> : effet <a href="#x">notice</a> [Bloquée]','blocked'],
    ['<em>Garde</em> : effet [<a href="#x">Bloquée</a>]','normal'],
    ['<em>Garde</em> : <a href="#x">notice (aide)</a> [Bloquée]','blocked'],
    ['<em>Garde</em> : effet <span hidden>[Bloquée]</span>','normal'],
    ['<em>Garde</em> : effet <b><span aria-hidden="true">(Imblocable)</span></b>','normal'],
    ['<em>Garde</em> : effet <span class="spoiler">[Annulée]</span>','normal'],
    ['<em>Garde</em> : effet <span style="display:none">[volée]</span>','normal']
  ];
  replay('<ul>'+body.map(([s])=>'<li class="capacité_spéciale">'+s+'</li>').join('')+'</ul>',(_,[card])=>{
    assert.deepEqual([...card.querySelectorAll('li')].map(n=>n.dataset.fdcState),body.map(([,state])=>state));
  });
});

test('Une ancienne ligne étoilée garde son nom et son bouclier final',()=>{
  replay('<br>* <em>Onde</em> : touche le groupe. (Imblocable).',(_,[card])=>{
    const n=card.querySelector('li');
    assert.equal(n.dataset.fdcState,'shield');
    assert.equal(n.textContent,'Onde : touche le groupe. (Imblocable).');
  });
});

test('Feuille et bestiaire • le module partagé préserve une combinaison et ignore les mentions intermédiaires',()=>{
  const {hud,document}=preview(emptyRegistry);
  const scope={document};
  new Function('window',read('sources-fiches.js'))(scope);
  const api=scope.DuralasSources;
  api.useHUD(hud);
  const li=document.createElement('li');
  li.className='capacité_spéciale imblocable utilisée';
  li.innerHTML='<em>Garde</em> : effet';
  assert.deepEqual(api.readTrait(li),['Garde','effet','imblocable utilisée']);
  li.className='capacité_spéciale';
  li.innerHTML='<em>Garde</em> : effet <a>[Imblocable]</a>';
  const linked=api.readTrait(li);
  assert.deepEqual(linked,['Garde','effet [Imblocable]','active',false,true]);
  const copy=document.createElement('li');
  copy.textContent=linked[0]+' : '+linked[1];
  assert.equal(hud.abilityClassesFor(copy),'imblocable');
  hud.setAbilityClasses(copy,linked[2]);
  assert.equal(hud.abilityClassesFor(copy),'active');
  assert.throws(()=>hud.setAbilityClasses(copy,'fantaisie'));
  li.innerHTML='<em>Garde</em> : effet [Bloquée] au tour suivant';
  assert.deepEqual(api.readTrait(li),['Garde','effet [Bloquée] au tour suivant','active']);
  const data=api.parse('<article class="creature-card"><span class="creature-name">Loup</span>'+
    '<div class="data-stats">Vitalité : 10 Vitesse : 50 Dégâts : 90</div>'+
    '<div class="data-abilities">Garde : effet (Imblocable).</div></article>',{name:'Loup'});
  assert.deepEqual(data.traits,[['Garde','effet (Imblocable).','imblocable']]);
  assert.throws(()=>api.parse(fighter('Aube'),{name:'Aube'}),/fiche de combat/);
});
