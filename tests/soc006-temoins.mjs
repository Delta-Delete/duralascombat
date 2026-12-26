// Exemples inventés à partir des structures du rapport AUD-003.
// Les nombres d'origine sont vérifiés séparément sur les vrais tours par I.D.A.
import assert from 'node:assert/strict';
import {preview,message} from './helpers.mjs';
import {emptyRegistry,snapshot} from './archive.mjs';

const actor=(name,cls='humain',note='')=>
  '<strong class="'+cls+'">'+name+'</strong>'+note+' : <strong class="vitalité">1100</strong><br>'+
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">150</strong><br>'+
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">200</strong><br>';
const faction='<div class="titrerace">Garde Zéphyr CONTRE Clan Yhnfest</div><br>';
const sep='<div class="bestiaire-séparation"></div><br>';
const camp=name=>actor(name+' A')+actor(name+' B');
const engine='<strong>Engin de siège offensif</strong> : <strong class="vitalité">3000</strong><br>';
const incomplete='<strong class="humain">Terre</strong> : <strong class="vitalité">1100</strong><br>'+
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">120</strong><br>';
const z='<div class="titre">Fiche de Zev</div><br>';
const rest='<div class="titre2" align="center">Contre</div><br>'+actor('Thalwë')+actor('Esprit Elfique','invocation');
const capture='<div class="titre">[CAPTURE] Arkos - Sphinx</div><br>'+
  actor('Arkos','bestiaire-nom')+'<hr><br>'+actor('Sphinx','bestiaire-nom');
const pairs = [
  [6244,148581,'Fiche simple', z+actor('Zev')+rest,3],
  [6244,148581,'Fiche annotée',z+actor('Zev','humain',' (équipe A)')+rest,3],
  [3708,102542,'Capture et HR',capture,2],
  [4840,124496,'Faction simple',faction+camp('Alpha')+sep+camp('Beta'),4],
  [4840,124496,'Faction et ligne incomplète',faction+camp('Alpha')+incomplete+sep+camp('Beta'),4],
  [4840,124496,'Engin directement après un allié',faction+camp('Alpha')+engine+sep+camp('Beta'),4],
  [4840,124496,'Engin dans son propre bloc',faction+camp('Alpha')+'<div>'+engine+'</div>'+sep+camp('Beta'),4]
];
const rows=[];
for(const [topic,id,label,source,expected] of pairs) {
  const {hud,document}=preview(emptyRegistry,'/t'+topic+'-exemple');
  for(const [kind,html,target] of [['visible',source,expected],['citation','<blockquote>'+source+'</blockquote>',0],
      ['remplacement','<div class="titre">Une tisane contre le rhume</div><br>'+actor('Aube'),0]]) {
    const post=message(document,html,id),verify=snapshot(post,label);
    const count=hud.enhancePost(post),first=post.outerHTML;
    const names=[...post.querySelectorAll('[data-fdc]')].map(n=>n.dataset.personnage);
    const engineAsCard=names.includes('engin de siège offensif');
    assert.equal(hud.enhancePost(post),count);
    assert.equal(first,post.outerHTML);
    hud.restore(post);
    verify();
    rows.push({label,kind,target,count,engineAsCard,ok:count===target&&!engineAsCard});
  }
}
console.table(rows.filter(row=>row.kind==='visible'||!row.ok));
console.log('Cas',rows.length,'dont écarts',rows.filter(r=>!r.ok).length);
if(rows.some(r=>!r.ok))process.exitCode=1;
