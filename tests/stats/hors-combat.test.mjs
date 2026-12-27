import { test } from 'node:test';
import assert from 'node:assert/strict';
import { message, preview } from '../helpers.mjs';
import { emptyRegistry, snapshot } from '../archive.mjs';

const { document, hud } = preview(emptyRegistry, '/t98765-essai');
const speed = value => '<strong class="vitesse">'+value+'</strong>';
const header = (name, hp) => '<strong class="humain">'+name+'</strong> : <strong class="vitalité">'+hp+'</strong>';
const fields = value => '<br><span class="bestiaire-champ">Vitesse</span> : '+speed(value)+
  '<br><span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">27</strong><br>';

function check(hp, total, note='', crossed=false) {
  const head = header('Aube', hp)+(note?' '+note:'');
  const title = crossed ? '<span><strike>'+head+'</strike></span>' : head;
  for (const published of ['auto','918']) {
    const ref = [hp,note,published].join(' ');
    const post = message(document,'<div class="titre">[DUEL] Vent contre Terre</div><br>'+
      '<em>Vitesse totale de l’équipe : '+speed(published)+'</em><br>'+
      title+fields(190)+header('Midi','90')+fields(305)+
      '<div class="combat-séparation">Contre</div><br>'+header('Soir','210')+fields(70),818181);
    const restore = snapshot(post,ref);
    const original = post.querySelector('.vitalité');
    const text = original.textContent+(note?' '+note:'');
    assert.equal(hud.enhancePost(post),3,ref);
    const card = post.querySelector('[data-fdc]');
    const team = post.querySelector('[data-fdc-team]');
    const result = hud.compare(team);
    assert.equal(card.querySelector('.vitalité'),original,ref);
    assert.equal(original.textContent,text,ref);
    assert.equal(card.dataset.ko==='1',total===305,ref);
    assert.equal(card.dataset.retired,undefined,ref);
    assert.deepEqual(result.members.map(m=>m.out),[total===305,false],ref);
    assert.equal(result.total,total,ref);
    assert.equal(result.reason,total===null?'vitalité':'',ref);
    assert.equal(result.published,published,ref);
    assert.equal(team.querySelector('.vitesse').textContent,
      published==='auto'&&total!==null ? String(total) : published,ref);
    if (total===null) assert.doesNotMatch(post.textContent,/Écart à vérifier/,ref);
    const drawn = post.outerHTML;
    assert.equal(hud.enhancePost(post),3,ref);
    assert.equal(post.outerHTML,drawn,ref);
    hud.restore(post);
    restore();
  }
}

test('K.O. avec perte, zéro ou vitalité de base, avant ou après correction',()=>{
  for (const hp of ['K.O (-1104)','K.O. (−1 104 PV)','K.O (5104 de base)','KO (5 104 PV de base)',
    'KO (0 PV)','0 PV (KO)','KO (0 / 100)','Morte (0 point de vie)',
    '<i>KO</i> <span>(-1 104)</span>','<s>100 PV</s> ➜ KO (0 PV)']) check(hp,305);
});
test('Ancien nom et K.O. barrés ensemble, annotation après la balise PV',()=>{
  for (const note of ['(5104 de base)','(-1104)','(+50/t)','(0 PV)']) check('K.O',305,note,true);
});
test('La prévision d’un K.O., un gain ou une précision invalide ne déclarent pas une défaite',()=>{
  for (const hp of ['K.O (-1104) si échec','K.O (-1104 au tour suivant)','K.O (+50 PV)',
    'KO (1104 PV)','KO (1104)','KO (1 10 de base)','KO (-12 3)','KO (-9 007 199 254 740 992)',
    'KO (-100 de base)','KO (0/0)','0 si échec','0 (+20/t)','100 → KO','135 PV (?)',
    '<s>100</s> ➜ <b>KO si échec</b>']) check(hp,495);
});
test('Une unité, une variation ou un maximum ne révèlent pas les PV inconnus',()=>{
  for (const hp of ['0 %','0%','0 - 20','0 PV − 20','??? PV','???/100','? points de vie / 100','??? (+20/tour)','— / 100','… PV',
    '0 ➜ ?','125 PV → ???/300','inconnu','à calculer','a calculer','<s>100 PV</s> ➜ ??? PV',
    'K<sub>O</sub>','0<sup>1</sup>','K<span hidden>24</span>O (0 PV)','<span hidden>KO (-1104)</span>']) check(hp,null);
});

test('Une condition placée juste après le champ de vitalité garde le même sens',()=>{
  for (const note of ['(si attaqué)','(au prochain tour)','(20 % de chance)','(en cas de coup critique)']) {
    check('KO',495,note);
    check('KO '+note,495);
  }
  for (const note of ['(5104 de base)','(+50/t)','(-1104)','(T2)']) check('KO',305,note);
});

test('Défaite éventuelle • les accords et les délimiteurs ne changent pas la condition',()=>{
  for (const note of ['(à la prochaine attaque)','(20 % de chances)','(s’ils tombent)',
    '(sous conditions)','(10 % de risques)','{si échec}','[si touché]','[au prochain tour]',
    '[20 % de chances]','(potentiellement)','(prochainement)']){
    check('KO',495,note);
    check('KO '+note,495);
    check('Hors combat',495,note);
    check('<s>100</s> → KO',495,note);
  }
  check('KO',305,'[Paralysé]');
});

test('Vie et vies • un plafond explicite valide le zéro, une valeur incertaine suspend le calcul',()=>{
  for (const hp of ['0 vie','0 vie / 2','0 / 2 vies','0,0 vies / 2 vies','<s>2 vies</s> → 0 vie / 2'])check(hp,305);
  for (const hp of ['0 vie / 0','0 vie / ?','0 vies %','0 vie - 20','(inconnu)','[inconnue]',
    '(<i>à calculer</i>)','<s>2 vies</s> → [inconnu]'])check(hp,null);
  for (const hp of ['1 vie / 2','2 vies','100 PV (inconnu)'])check(hp,495);
});

test('Une image manquante ou un contrôle ne relie pas deux fragments des PV',()=>{
  for(const hp of ['K<img alt="♥" src="/image.png">O','K<span class="image-absente"></span>O',
    'K<i class="icon"></i>O','K<input value="x">O','K<button>O</button>',
    'K<select><option>O</option></select>','<s>1<img alt="♥" src="/image.png">00</s> → KO',
    '<s>1<span class="image-absente"></span>00</s> → KO'])check(hp,null);
  check('K<strong>O</strong>',305);
});

test('Deux camps désignés par le titre peuvent demander ensemble le calcul automatique',()=>{
  const title='<div class="titre">Les gardes de la Côte CONTRE les chasseurs du Nord</div>';
  const left='Vitesse des gardes : '+speed('auto');
  const right='Vitesse des chasseurs : '+speed('AUTO');
  const sep='<div class="combat-séparation">Contre</div>';
  for (const [hp,expected] of [['100',495],['KO (0 PV)',305],['???/100',null]]) {
    const source=[title,left,header('Aube',hp)+fields(190),header('Midi','125')+fields(305),
      sep,right,header('Soir','200')+fields(76)].join('<br>');
    for (const [html,valid] of [[source,true],[source.replace('des gardes','des vigiles'),false],
      [source.replace('>AUTO<','>432<'),false],[source.replace(title,''),false]]) {
      const post=message(document,html);
      const restore=snapshot(post);
      assert.equal(hud.enhancePost(post),3);
      const teams=[...post.querySelectorAll('[data-fdc-team]')];
      assert.deepEqual(teams.map(node=>hud.compare(node).total),valid?[expected,76]:[]);
      if (valid) {
        assert.deepEqual(teams.map(t=>t.querySelector('.vitesse').textContent),[String(expected??'auto'),'76']);
        assert.deepEqual(teams.map(t=>hud.compare(t).automatic),[true,true]);
      }
      hud.restore(post);
      restore();
    }
  }
});

test('PV hors combat • exclure la vitesse sans effacer les chiffres du juge',()=>{
  for (const hp of ['Hors combat','HORS COMBAT','Hors de combat','Hors du combat','Hors-combat','Hors‑combat',
    'Hors combat','Hors combat','<b>Hors</b> combat','(Hors combat)','[Hors combat]','Hors combat !',
    '0 PV (Hors combat)','Hors combat (T2)','Hors combat depuis le tour 2','<s>100 PV</s> → Hors combat'])
    check(hp,305);
  check('Hors combat',305,'',true);
  check('Hors combat',305,'(T2)');
});
test('PV hors combat • une hypothèse, un retour ou une question ne prouvent pas le K.O.',()=>{
  for(const hp of ['Hors combat si touché','Pas hors combat','Hors combat au prochain tour',
    'Hors combat (si échec)','Revient hors combat','Hors combat ?','120 PV (hors combat si échec)'])
    check(hp,495);
  for(const note of ['(si échec)','(au prochain tour)','(20 % de chance)'])check('Hors combat',495,note);
});
test('PV négatifs ou fragments séparés • laisser auto en attente, sans décider du K.O.',()=>{
  for(const hp of ['-5','−12 PV','– 5','100 → -50','<s>125</s> ➜ −10','Hors<span hidden>suppression</span> combat',
    'Hors<br>combat','<span hidden>Hors combat</span>','<s>Hors combat</s>'])check(hp,null);
  check('120 (-5/tour)',495);
});

test('Tourelle hors service • exclue sans inventer de K.O., prudence en cas de doute', () => {
  for (const [name, hp, total, stopped, note = ''] of [
    ['Tourelle Phalange', 'HORS-SERVICE', 305, true],
    ['Tourelle multi-fonctions', 'Hors service', 305, true],
    ['Gardienne (Tourelle curative)', 'Hors‑service', 305, true],
    ['Tourelle Nord', 'Hors  service', 305, true],
    ['Tourelle Nord', '1 200', 505, false],
    ['Tourelle Nord', 'Hors service si elle perd', null, false],
    ['Tourelle Nord', 'Hors service', null, false, ' (au prochain tour)'],
    ['Tourelle Nord', '<s>Hors service</s> 100', 505, false],
    ['Tourelle Nord', 'Hors<span hidden> encore</span> service', null, false],
    ['Archère', 'Hors service', null, false]
  ]) {
    for (const published of ['auto','741']) {
      const ref = [name,hp,note,published].join(' ');
      const post = message(document,'<div class="titre">Combat contre deux groupes</div><br>'+
        '<em>Vitesse totale de l’équipe : '+speed(published)+'</em><br>'+
        header(name,hp).replace('humain','invocation')+note+fields(200)+header('Midi','90')+fields(305)+
        '<div class="combat-séparation">Contre</div><br>'+header('Soir','210')+fields(70),818181);
      const restore = snapshot(post,ref);
      assert.equal(hud.enhancePost(post),3,ref);
      const card = post.querySelector('[data-fdc]');
      assert.equal(card.dataset.ko,undefined,ref);
      assert.equal(card.dataset.retired==='1',stopped,ref);
      if (stopped) assert.equal(card.querySelector('.vitalité').textContent,hp,ref);
      const team = post.querySelector('[data-fdc-team]');
      const result = hud.compare(team);
      assert.equal(result.total,total,ref);
      assert.equal(result.members[0].out,stopped,ref);
      assert.equal(!!result.members[0].offline,stopped,ref);
      assert.equal(result.published,published,ref);
      assert.equal(team.querySelector('.vitesse').textContent,
        published==='auto'&&total!==null ? String(total) : published,ref);
      const drawn = post.outerHTML;
      assert.equal(hud.enhancePost(post),3,ref);
      assert.equal(post.outerHTML,drawn,ref);
      hud.restore(post);
      restore();
    }
  }
});

test('PV calculés • seul le zéro écrit par le juge dans un calcul complet prouve la défaite',()=>{
  for(const hp of ['140-335=0','0 (140-335=0)','1 450 − 90 + 20 - 1 380 = 0 PV',
    '140-335=<strong>0</strong>','0-200=0','0(-404)','0 PV (−1 202 PV)'])check(hp,305);
  for(const hp of ['140-335=1','140-335=0 si échec','140-335','140-335=0 % si paralysé',
    '140-335=0 (ralliement réussi)','0 (+404)','0 (-404/t)','0 (-404%)','0 (140-335=1)',
    '1 23-335=0','140-335=0=1','340 PV - 400 = 0 au tour 2'])check(hp,495);
  for(const hp of ['140-335=?','140-335=','140-335=0 %','140-335=<s>0</s>',
    '140-335=<span hidden>0</span>','140-335=<span style="display:none">1</span>0'])check(hp,null);
  check('140-335=0',495,'(si échec)');
});

test('Défaite annotée • préserver le ralliement annoncé et les calculs repliés',()=>{
  const detail='<dl class="codebox spoiler"><dt class="spoiler_title"><span><b>calc:</b></span></dt>'+
    '<dd><div class="spoiler_content hidden" hidden="until-found">race : 100, équipement 50</div></dd></dl>';
  for(const hp of ['0 KO (-404 HIT) Jet de ralliement.','0(-404)','K.O; 0(-350 C.R)']){
    check(hp,305);
    check(hp+detail,305);
  }
  for(const hp of ['K.O; 0(-350 C.R) au prochain tour','0 KO (-404 HIT) Jet de ralliement réussi.',
    'KO (-404 HIT) si échec','K.O; 0(+350 C.R)','0 KO (-404 T) Jet de ralliement.','0 KO (-0 HIT)',
    '0(-404) si échec'])check(hp,495);
  check('0(-404)'+detail.replace('calc:','condition :'),null);
  check('0(-404)'+detail+' si échec',null);
  check('0(-404)<span hidden> si échec</span>',null);
});
