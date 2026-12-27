import {after,test} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {read} from '../helpers.mjs';

const {window}=new JSDOM('',{runScripts:'outside-only'});
after(()=>window.close());
window.eval(read('outils/maintenance/bestiaire.js'));

const topic='https://www.lemondededuralas.org/t556-bestiaire-de-duralas';
const portrait=id=>({id,name:'Créature '+id,category:'bestiaire',race:'Fauves',src:'webp/'+id+'.webp'});
const reference=id=>({id,name:portrait(id).name,family:'Fauves',url:topic+'#1',
  stats:'Vitalité : 90 Vitesse : 18 Dégâts : 4',image:'https://example.org/'+id+'.png'});
const card=id=>'<article class="creature-card" data-category="Fauves">'+
  '<span class="creature-name">'+portrait(id).name+'</span>'+
  '<img class="creature-img" src="'+reference(id).image+'">'+
  '<div class="data-stats">'+reference(id).stats+'</div></article>';
const local=['lynx','chat'].map(portrait);
const regional=Array.from({length:30},(_,i)=>portrait('r'+i));
const scan=(html,portraits=[...local,...regional],base=local.map(p=>reference(p.id)))=>
  window.DuralasCreatures.scan({portraits,base,get:async url=>{
    assert.equal(url,topic);
    return html;
  }});
function partial(report){
  assert.equal(report.complete,false);
  assert.match(report.note,/partielle.*absences/i);
  assert.ok(!report.rows.some(r=>r.kind==='missing'));
}

test('Bestiaire • le registre élargi ne masque plus une absence du relevé central',async()=>{
  const all=await scan(card('lynx')+card('chat'));
  assert.equal(all.complete,true);
  assert.equal(all.note,'');
  assert.equal(all.total,local.length+regional.length);
  assert.equal(all.scanned,2);
  assert.equal(all.rows.length,0);
  const report=await scan(card('lynx'));
  assert.equal(report.complete,true);
  assert.equal(report.rows.length,1);
  assert.equal(report.rows[0].kind,'missing');
  assert.equal(report.rows[0].id,'chat');
});

test('Bestiaire • une créature régionale publiée sur la page centrale reste à vérifier',async()=>{
  const report=await scan(card('lynx')+card('chat')+card('r0')+card('inconnue'));
  assert.equal(report.complete,true);
  assert.equal(report.rows.length,2);
  assert.equal(report.rows.find(r=>r.kind==='new').name,'Créature inconnue');
  const review=report.rows.find(r=>r.kind==='review');
  assert.equal(review.id,'r0');
  assert.equal(review.details[0].label,'Référence');
});

test('Bestiaire • sans référence commune, le rapprochement par nom reste actif',async()=>{
  for(const base of [[],[reference('autre')]]){
    const report=await scan(card('lynx'),local,base);
    assert.equal(report.complete,true);
    assert.equal(report.rows.length,2);
    assert.equal(report.rows.find(r=>r.kind==='review').id,'lynx');
    assert.equal(report.rows.find(r=>r.kind==='missing').id,'chat');
  }
});

test('Bestiaire • les références absentes du registre ne créent pas de fiches introuvables',async()=>{
  const report=await scan(card('lynx')+card('autre'),local,[reference('lynx'),reference('autre')]);
  assert.equal(report.complete,true);
  assert.equal(report.rows.length,1);
  assert.equal(report.rows[0].kind,'new');
  assert.equal(report.rows[0].name,'Créature autre');
});

test('Bestiaire • les ajouts régionaux ne diluent pas le seuil de perte du relevé',async()=>{
  const report=await scan(card('r0'));
  partial(report);
  assert.equal(report.rows[0].kind,'review');
});

test('Bestiaire • la disparition d’un chapitre suspend les absences même sous le seuil',async()=>{
  const ids=Array.from({length:20},(_,i)=>'c'+i);
  const base=ids.map((id,i)=>({...reference(id),url:topic+(i<2?'#2':'#1')}));
  const html=ids.slice(2).map(card).join('');
  const portraits=[...ids.map(portrait),...regional];
  partial(await scan('<a name="1"></a>'+html,portraits,base));
  const report=await scan('<a name="2"></a>'+html,portraits,base);
  assert.equal(report.complete,true);
  assert.equal(report.rows.filter(r=>r.kind==='missing').length,2);
});

test('Bestiaire • page coupée ou fiche incomplète, aucune absence et nouveautés conservées',async()=>{
  const html=card('lynx')+card('inconnue');
  for(const text of ['<html><body>'+html,html+card('r1').replace('</article>',''),html+'<article class="creature-card"></article>']){
    const report=await scan(text);
    partial(report);
    assert.ok(report.rows.some(r=>r.kind==='new'&&r.name==='Créature inconnue'));
  }
});
