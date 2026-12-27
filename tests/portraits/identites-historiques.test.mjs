import { test } from 'node:test';
import assert from 'node:assert/strict';
import { preview, registry } from '../helpers.mjs';
import { replayArchive } from '../archive.mjs';

const acteur = (nom, classe = 'bestiaire-nom', pv = 40, vitesse = 12, degats = 9) =>
  '<strong class="' + classe + '">' + nom + '</strong> : <strong class="vitalité">' + pv + '</strong><br>' +
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">' + vitesse + '</strong><br>' +
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">' + degats + '</strong><br>';
const titre = '<div class="titre">[DUEL] Équipe A contre B</div><br>';
const contre = '<div class="combat-séparation">Contre</div><br>';
const rival = acteur('Adversaire', 'humain');
const art = card => card.querySelector('.fdc-art img')?.src.split('/').pop().split('?')[0];
function verifier(html, attendu, sujet = 995) {
  replayArchive(sujet, 741, titre + html, (_, cartes) => {
    assert.deepEqual(cartes.map(art), attendu);
  }, { data:registry, expected:attendu.length });
}

test('Portraits • les graphies attestées retrouvent les bonnes fiches, même sans dessin', () => {
  const {hud} = preview();
  for (const [nom, id] of [
    ['Mohana','mohana-dharitri'], ['Garzvorgh dit "Kalevala"','garzvorgh-dit-kalevala'],
    ['Azarël','azariel'], ['Azriel','azriel'], ['Lonnan Alhazred','lonann-alhazred'],
    ['Chtonyak','cthonyak-chathoth'], ['Cthonyak','cthonyak-chathoth'], ['Kaina','kaina-garnet'],
    ['@Axe','axe'], ['@Uma','uma-despina'], ['Jack','jack-moinow'], ['Lana','svetlana'],
    ['Roseline','charlotte-roseline-iii'], ['Blerghz 2','blergh'], ['Arlequine maudit','arlequine-maudite'],
    ['Renard (Lune)','renard-invocation-de-lune'], ['Arkos Minhem','arkos'],
    ['Magalie','valet-des-lames-magalie'], ['G.L.A.D.I.A.T.O.R.','g-l-a-d-i-a-t-o-r'],
    ['Noctula','noctula-kalaal'], ['Rabclaw - Mercenaire','mercenaire-rabclaw']
  ]) {
    const fiche = registry.portraits.find(p => p.id === id);
    const profil = hud.getProfile(nom);
    assert.equal(profil?.name, fiche.name, nom);
    assert.equal(Boolean(profil.src), Boolean(fiche.src), nom);
  }
  for (const nom of ['Styx','Alienor','Petit Lapin','Loup Invoqué','Ronge Os','7.Kelpi des mers','1.Mohana'])
    assert.equal(hud.getProfile(nom), undefined, nom);
  assert.notEqual(hud.identify('Charlotte'), hud.identify('Roseline'));
  assert.notEqual(hud.identify('Jack'), hud.identify("Jack aux mains d'argent"));
});

test('Naga Primitif • le sujet distingue cinq portraits sous un nom identique, y compris à zéro PV', () => {
  const {hud} = preview();
  const nom = 'Naga Primitif', allie = acteur('Kli-Cti', 'naga');
  assert.equal(hud.getProfile(nom),undefined);
  for (const [sujet,region,image,tours] of [
    [6203,'du Nord','naga110.jpg',[[147819,'7900','952'],[150781,'5969','952'],[152523,'2277','952']]],
    [6204,'de l’Ouest','naga510.jpg',[[147820,'10 000','1056'],[150780,'1588','950'],[152524,'0','950']]],
    [6205,'du Centre','naga210.jpg',[[147821,'7500','526'],[150777,'4887','526'],[152525,'0','526']]],
    [6206,'du Sud','naga410.jpg',[[147822,'12 500','851'],[150775,'16 092','851'],[152527,'15 570','851']]],
    [6207,'de l’Est','naga310.jpg',[[147823,'12 600','561'],[150776,'3034','561'],[152526,'0','561']]]
  ]) {
    const fiche = hud.getProfile(nom+' '+region);
    assert.equal(fiche.category,'pnj');
    assert.equal(fiche.src,'https://i.servimg.com/u/f14/20/37/11/25/'+image);
    for (const [id,pv,vitesse] of tours) {
      const naga = acteur(nom, 'naga', pv, vitesse, '-');
      const bloc = pv === '0' ? '<span><strike>'+naga+'</strike></span>' : naga;
      replayArchive(sujet, id, titre + allie + contre + bloc, (_, [joueur,pnj]) => {
        assert.equal(art(joueur),'kli-cti.webp');
        assert.equal(art(pnj),image);
        assert.equal(pnj.dataset.fdcPortrait,hud.key(fiche.name));
        assert.equal(pnj.querySelector('.fdc-head > strong').textContent,nom);
        assert.equal(pnj.querySelector('.vitalité').textContent,pv);
        assert.equal(pnj.querySelector('.vitesse').textContent,vitesse);
        assert.equal(pnj.querySelector('.dégâts').textContent,'-');
      }, {data:registry,expected:2});
    }
  }
});

test('Naga Primitif • aucun choix hors sujet, sur une variante ou pour un renfort homonyme', () => {
  const {hud} = preview();
  const refus = [undefined,undefined];
  for (const sujet of [6202,6208,62040])
    verifier(rival + contre + acteur('Naga Primitif','naga','10 000','1056','-'), refus, sujet);
  for (const classe of ['pnj','invocation','naga invocation','compagnon','familier','bestiaire-nom','humain'])
    verifier(rival + contre + acteur('Naga Primitif',classe), refus, 6204);
  for (const nom of ['Naga','Naga Primitif A','Naga Primitif 2','Naga Primitif (invocation)',
    'Naga Primitif du Nord 1','<a class="mentiontag" href="/u12">Naga Primitif</a>']) {
    assert.equal(hud.getProfile(nom),undefined,nom);
    verifier(rival + contre + acteur(nom,'naga'), refus, 6205);
  }
  verifier(rival + contre + acteur('Naga Primitif de l’Est','naga'), refus, 6205);
  verifier(rival + contre + acteur('Naga Primitif du Centre','pnj'), refus);
});

test('Portraits • les six Kelpis gardent des noms et des fiches distincts', () => {
  const noms = Array.from({length:6}, (_, i) => (i + 1) + '.Kelpi des mers');
  replayArchive(6234, 151983, titre + rival + contre + noms.map(n => acteur(n)).join(''), (_, cartes) => {
    assert.deepEqual(cartes.slice(1).map(c => c.querySelector('.fdc-head > strong').textContent), noms);
    assert.deepEqual(cartes.slice(1).map(art), noms.map(() => 'kelpi-des-mers.webp'));
  }, { data:registry, expected:7 });
});

test('Portraits • le rôle explicite ne reprend pas une illustration sauvage ambiguë', () => {
  const {hud} = preview();
  for (const bête of ['Renard', 'Démon de glace']) {
    for (const forme of ['Invocation : ' + bête, bête + ' 1 (invocation)', bête + ' (familier)', bête + ' [compagnon]'])
      assert.ok(!hud.getProfile(forme)?.src, forme);
    for (const classe of ['invocation','bestiaire-nom invocation','familier','compagnon'])
      verifier(rival + contre + acteur(bête, classe), [undefined, undefined]);
  }
  verifier(rival + contre + acteur('<span class="invocation">Renard</span>', ''), [undefined, undefined]);
  verifier(rival + contre + acteur('Renard (invocation)'), [undefined, undefined]);
  verifier(acteur('Renard') + contre + acteur('Renard à 9 queues'), ['renard.webp','renard-neuf-queues.webp']);
  verifier(acteur('Renard (Lune)') + contre + acteur('Renard sournois 2'), [undefined, undefined]);
  assert.equal(hud.getProfile('Renard (Lune)').category, 'invocation');
  assert.equal(hud.getProfile('Renard sournois 2').category, 'invocation');
});

test('Portraits • le démon annoncé par Eldariàn et le démon adverse restent distincts', () => {
  const annonce = action => '<span class="bestiaire-champ">Capacités spéciales</span> : ' +
    '<ul><li class="capacité_spéciale"><em>Télépathie</em> : ' + action + '</li></ul><br>';
  const owner = acteur('Eldariàn', 'abyssal');
  const démon = acteur('Démon de glace');
  const appel = annonce('Invoque un démon de glace. Disparaît si l’abyssal est K.O.');
  verifier(owner + appel.replace('Télépathie', 'Abyssal').replace('Invoque', 'lance le dé "Attaque - Abyssal" et invoque')
    .replace('démon de glace', 'démon des glaces') + démon + contre + rival, [undefined, undefined, undefined]);
  verifier(owner + appel + démon + contre + démon, [undefined, undefined, 'demon-de-glace.webp']);
  verifier(owner + appel + contre + démon, [undefined, 'demon-de-glace.webp']);
  verifier(owner + annonce('<span hidden>Invoque un démon de glace.</span>') + démon + contre + rival,
    [undefined, 'demon-de-glace.webp', undefined]);
  verifier(owner + annonce('Ne peut pas invoquer de démon de glace.') + démon + contre + rival,
    [undefined, 'demon-de-glace.webp', undefined]);
  verifier(owner + annonce('Invoque un démon de glace.') + rival + démon + contre + rival,
    [undefined, undefined, 'demon-de-glace.webp', undefined]);
});

test('Portraits • une mention contradictoire ou un homonyme invoqué ne choisit pas le joueur', () => {
  const axe = id => acteur('<a class="mentiontag" href="/u' + id + '">@Axe</a>', 'humain');
  verifier(axe(291) + contre + axe(291).replace('href', 'data-id="292" href'), ['axe.webp', undefined]);
  verifier(axe(291) + contre + axe(292), ['axe.webp', undefined]);
  verifier(acteur('Jack', 'humain') + contre + acteur('Jack', 'invocation'), ['jack-moinow.webp', undefined]);
  verifier(acteur('Jack', 'humain') + contre + acteur('Jack', 'bestiaire-nom'), ['jack-moinow.webp', undefined]);
});

test('Portraits • seul le Renard explicitement invoqué par Lune rejoint sa fiche', () => {
  const lune = acteur('Lune (compagnon)', 'abyssal');
  const annonce = '<span class="bestiaire-champ">Capacités spéciales</span> : <ul><li class="capacité_spéciale">' +
    'Abyssal : Invoque une créature aléatoire du bestiaire de BaldorHeim pour laquelle la vitesse est inférieure à la moitié de celle de Lune.</li></ul><br>';
  const renard = acteur('Renard (invocation)');
  for (const [source, id] of [
    [lune + annonce + renard, 'renard {invocation de lune}'],
    [lune + renard, undefined],
    [rival + annonce + renard, undefined]
  ]) replayArchive(4182, 112007, titre + source + contre + rival, (_, cartes) => {
    assert.equal(cartes[1].dataset.fdcPortrait, id);
    assert.equal(art(cartes[1]), undefined);
    assert.equal(cartes[1].dataset.personnage,'renard (invocation)');
  }, { data:registry, expected:3 });
});
