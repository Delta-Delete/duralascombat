import { test } from 'node:test';
import assert from 'node:assert/strict';
import { replayArchive } from '../archive.mjs';

// Structures minimales, indépendantes du corpus privé.
const actor = (name, cls = 'humain', note = '') =>
  '<strong class="' + cls + '">' + name + '</strong>' + note + ' : <strong class="vitalité">1100</strong><br>' +
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">150</strong><br>' +
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">200</strong><br>';
const title = '<div class="titre">Fiche de Zev</div><br>';
const center = '<div align="center"><div class="titre2"> Contre </div></div><br>';
const zev = title + actor('ZEV','nain',' (équipe A)') + center + actor('Thalwë','elfe') + actor('Esprit','invocation');
const capture = '<div class="titre">[CAPTURE] Arkos - Sphinx</div><br>' +
  actor('Doppel','bestiaire-nom djöllfulin') + '<hr><br>' + actor('Sphinx','bestiaire-nom');
const banner = '<div class="titrerace">Garde Zéphyr CONTRE Clan Yhnfest</div><br>';
const divide = '<div class="bestiaire-séparation"></div><br>';
const broken = actor('Terre').split('<span class="bestiaire-champ">Dégâts')[0];
const faction = banner + actor('Aube') + actor('Matin') + broken + divide + actor('Nuit') + actor('Soir');
const check = (topic, id, html, expected, inspect) => replayArchive(topic,id,html,inspect,{expected});

for (const [topic,ids,html,names] of [
  [6244,[148581,148935,149035,149990,149995,150005],zev,['zev','thalwë','esprit']],
  [3708,[102542,103269],capture,['doppel','sphinx']],
  [4840,[124496],faction,['aube','matin','nuit','soir']]
]) {
  for (const id of ids) test('Ancien format et contre-exemples • t' + topic + ' #' + id, () => {
    check(topic,id,html,names.length,(_,cards) => assert.deepEqual(cards.map(c => c.dataset.personnage),names));
    check(topic,id,'<blockquote>' + html + '</blockquote>',0);
    check(topic,id,'<div class="titre">Une tisane contre le rhume</div><br>' + actor('Aube'),0);
    check(topic,999999,html,0);
    check(999999,id,html,0);
  });
}

test('Séparer les formats de deux archives pourtant inscrites au même lecteur', () => {
  check(3708,102542,zev,0);
  check(6244,148581,capture,0);
  check(3708,102542,capture.replace('Arkos - Sphinx','Arkos - Autre'),0);
  check(6244,148581,zev.replace('Fiche de Zev','Fiche de Lune'),0);
  check(4840,124496,faction.replace('Garde Zéphyr CONTRE Clan Yhnfest','Le vent contre la pluie'),0);
  check(4840,124496,faction.replace(divide,''),0);
});

for (const attr of ['hidden','inert','aria-hidden="TRUE"','style="opacity:0"','style="font-size:0px"']) {
  test('Un indice protégé ne valide jamais le lecteur final • ' + attr, () => {
    const hide = (s, n) => s.replace('<' + n, '<' + n.split(' ')[0] + ' ' + attr + n.slice(n.split(' ')[0].length));
    check(6244,148581,hide(zev,'div class="titre2"'),0);
    check(6244,148581,zev.replace('class="elfe"', attr + ' class="elfe"'),0);
    check(6244,148581,zev.replace('Thalwë</strong> : <strong','Thalwë</strong> : <strong ' + attr),0);
    check(6244,148581,zev.replace(actor('Thalwë','elfe'),actor('Thalwë','elfe').replace('class="vitesse"',attr + ' class="vitesse"')),0);
    check(3708,102542,hide(capture,'hr'),0);
    check(3708,102542,hide(capture,'div class="titre"'),0);
    const fake = '<ul ' + attr + '><em>Vitesse totale de l’équipe :</em><strong class="vitesse">12</strong>' +
      '<li class="capacité_spéciale"><div class="combat-séparation">Contre</div></li></ul>';
    check(3708,102542,fake + capture.slice(capture.indexOf('<br>')),0);
    check(6244,148581,(doc,id) => {
      doc.body.innerHTML = '<div class="post" id="p' + id + '"><div class="postbody" ' + attr + '>' + zev + '</div></div>';
      return doc.querySelector('.postbody');
    },0);
  });
}

for (const name of ['Engin de siège offensif','Trébuchet','Baliste','Catapultes']) {
  test('Un engin reste natif, y compris au contact d’un allié • ' + name, () => {
    const hp = '<strong>' + name + '</strong> : <strong class="vitalité">3000</strong><br>';
    for (const extra of [hp,'<div>' + hp + '</div>',actor(name,'bestiaire-nom')]) {
      const html = banner + actor('Aube') + actor('Matin') + extra + divide + actor('Nuit') + actor('Soir');
      check(4840,124496,html,4,(post,cards) => {
        assert.ok(post.textContent.includes(name));
        assert.ok(!cards.some(card => card.textContent.includes(name)));
      });
    }
  });
}

test('La puce sans classe respecte le suffixe visible et laisse les classes du forum prioritaires', () => {
  const special = '<span class="bestiaire-champ">Capacités spéciales</span> : <ul>' +
    '<li><em>Garde</em> : protection [Imblocable].</li>' +
    '<li><em>Sort</em> : effet <span hidden>[Bloquée]</span></li>' +
    '<li class="capacité_spéciale volée"><em>Chant</em> : texte [Imblocable]</li></ul><br>';
  check(999,123,'<div class="titre">Combat</div><br>' + actor('Aube') + special + actor('Nuit'),2,
    (_,cards) => assert.deepEqual([...cards[0].querySelectorAll('li')].map(li=>li.dataset.fdcState),['shield','normal','stolen']));
});
