import { test } from 'node:test';
import assert from 'node:assert/strict';
import { replayArchive } from '../archive.mjs';

const player = (id,name,aliases=[]) => ({id,name,aliases,category:'joueur',src:'webp/'+id+'.webp',ratio:1.5,x:50,y:28,zoom:100});
const data = {version:1,portraits:[player('aube','Aube du Nord',['Aube']),player('crepuscule','Crépuscule'),
  player('corbeau','Corbeau (joueur)'),{id:'pisteur',name:'Pisteur',category:'pnj',src:''}]};
function duel(a,b,second='Equipe B') {
  const camp = (label,name) => '<u>'+label+' : '+name+'</u><br><br><font color="green">120</font><br>'+
    'Vitesse : <font color="orange">81</font><br>Dégâts : <font color="red">59</font>';
  return '<div align="center">Début du combat '+a+' VS '+b+'<br>T2</div><br>'+
    camp('Équipe A',a)+'<br><br>'+camp(second,b);
}
function verify(a,b,expected,second='Equipe B') {
  replayArchive(95950,80001,duel(a,b,second),(_,cards)=>{
    assert.deepEqual(cards.map(c=>c.querySelector('.fdc-head > strong').textContent),[a,b]);
    assert.deepEqual(cards.map(c=>c.querySelector('.fdc-role').textContent),['{Équipe A}','{'+second+'}']);
    assert.deepEqual(cards.map(c=>c.querySelector('.fdc-art img')?.src.split('/').pop().split('?')[0]||''),expected);
  },{data,expected:2});
}
test('Anciens duels • le camp des deux joueurs accompagne leur portrait exact',()=>{
  verify('Aube du Nord','Crépuscule',['aube.webp','crepuscule.webp']);
  verify('CRÉPUSCULE','Aube du Nord',['crepuscule.webp','aube.webp'],'Équipe B');
});
test('Anciens duels • ni alias, ni variante sans accent, ni homonyme, ni image inventée',()=>{
  verify('Aube','Crepuscule',['','']);
  verify('Corbeau','Pisteur',['','']);
  verify('Aube du Nord','Crépuscule',['aube.webp',''],'Ennemi');
});
test('Anciens duels • un titre inversé ou une équipe répétée ne prouve aucune identité',()=>{
  const text=duel('Aube du Nord','Crépuscule');
  for(const html of [text.replace('Aube du Nord VS Crépuscule','Crépuscule VS Aube du Nord'),
    text.replace('Equipe B','Equipe A'),'<blockquote>'+text+'</blockquote>'])
    replayArchive(95951,80002,html,null,{data,expected:0});
});
