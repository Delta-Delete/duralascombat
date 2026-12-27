import { test } from 'node:test';
import assert from 'node:assert/strict';
import { preview, registry } from '../helpers.mjs';
import { replayArchive } from '../archive.mjs';

const acteur = (nom, classe = 'bestiaire-nom') =>
  '<strong class="' + classe + '">' + nom + '</strong> : <strong class="vitalité">40</strong><br>' +
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">12</strong><br>' +
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">9</strong><br>';
const titre = '<div class="titre">[DUEL] Équipe A contre B</div><br>';
const contre = '<div class="combat-séparation">Contre</div><br>';
const rival = acteur('Adversaire', 'humain');
const art = card => card.querySelector('.fdc-art img')?.src.split('/').pop().split('?')[0];
function verifier(html, attendu) {
  replayArchive(995, 741, titre + html, (_, cartes) => {
    assert.deepEqual(cartes.map(art), attendu);
  }, { data:registry, expected:attendu.length });
}

test('Portraits • les graphies historiques de Voyageur et Sobek respectent compte, classe et rôle', () => {
  for (const [nom,race,compte,image] of [
    ['Voyageur','humain',412,'le-voyageur.webp'],
    ['Sobek Elpoemer Grey','vampire',463,'sobek-e-grey.webp']
  ]) {
    const mention = id => '<a class="mentiontag" href="/u' + id + '">' + nom + '</a>';
    verifier(acteur(nom,race) + contre + acteur(nom,'invocation'), [image,undefined]);
    verifier(acteur(mention(compte),race) + contre + acteur(mention(123),race), [image,undefined]);
    verifier(acteur(nom,'elfe') + contre + acteur(nom), [undefined,undefined]);
    verifier(acteur(mention(compte),'elfe') + contre + acteur(nom,'pnj'), [undefined,undefined]);
  }
  verifier(acteur('Sobek Elpoemer','humain') + contre + rival, [undefined,undefined]);
});

test('Portraits • les Rongeurs A et B du bestiaire restent distincts des invocations', () => {
  const {hud} = preview();
  for (const nom of ["Rongeur d'os C","Rongeur d'os A (invocation)","Invocation : Rongeur d'os B",'Ronge Os','Warg'])
    assert.equal(hud.getProfile(nom),undefined,nom);
  const a = "Rongeur d'os A", b = "Rongeur d'os B";
  verifier(rival + contre + acteur(a) + acteur(b), [undefined,'rongeurs-d-os.webp','rongeurs-d-os.webp']);
  verifier(acteur(a,'invocation') + contre + acteur(b,'compagnon'), [undefined,undefined]);
  const groupe = acteur('Ronge Os','invocation').repeat(4) + acteur('Warg','invocation');
  replayArchive(6137,146468,titre + groupe + contre + acteur('Ronge Os'), (_,cartes) => {
    assert.deepEqual(cartes.map(c => c.dataset.fdcPortrait),
      [...Array(4).fill('ronge os (invocation)'),'warg (invocation)','']);
    assert.ok(cartes.every(c => !art(c)));
  }, {data:registry,expected:6});
});

test('Portraits • les fiches documentées sans image ne récupèrent pas de portrait voisin', () => {
  const {hud} = preview();
  for (const [nom,categorie] of [
    ['@Dragoholt Campbell','joueur'],['Olórin Calen','joueur'],
    ['Polochon 3','invocation'],['Skarnien des Mers K','bestiaire'],['Dartique {Invocation de Lune}','invocation'],
    ['Manticore','bestiaire'],['Gnome sorcier','bestiaire'],['Technophile raté','pnj'],
    ['Nalphégius {Invocation}','invocation'],['Chevalier des Lames B','invocation'],
    ['Cléo, compagnonne de Melhyndil','compagnon'],["Peste blanche C d'Azriel",'invocation'],
    ['Joker de Styx (PNJ)','pnj'],['Joker de Styx (Invocation)','invocation']
  ]) {
    const fiche = hud.getProfile(nom);
    assert.equal(fiche?.category,categorie,nom);
    assert.ok(!fiche.src,nom);
  }
  assert.notEqual(hud.identify('Nalphégius {Invocation}'),hud.identify('Nalphégius'));
  assert.notEqual(hud.identify('Joker de Styx (PNJ)'),hud.identify('Joker de Styx (Invocation)'));
  assert.equal(hud.identify("Manydh {Compagnon d'Arhiann}"),hud.identify('Manydh'));
  assert.equal(hud.identify("Diagoras {Compagnon d'Urua}"),hud.identify('Diagoras'));
  assert.equal(hud.identify("Lune {Compagnon d'Holy}"),hud.identify('Lune (compagnon)'));
  for (const nom of ['Styx','Alienor','Petit Lapin','Loup Invoqué','Faustus','Sobek Elpoemer'])
    assert.equal(hud.getProfile(nom),undefined,nom);
});
