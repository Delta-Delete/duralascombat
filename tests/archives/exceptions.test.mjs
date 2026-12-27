import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse } from 'acorn';
import { assemble } from '../../scripts/assembler.mjs';
import { message, preview, read } from '../helpers.mjs';

const initial = JSON.parse(read('tests/fixtures/exceptions-4.20.json'));
const ref = initial.flatMap(({ topic, posts }) => posts.map(post => topic + '/' + post));
const version522 = [
  { topic:2242, posts:[66562,66577], rule:'duelEnveloppe', reason:'Duel coloré avec une enveloppe par ligne' },
  { topic:2249, posts:[66734], rule:'tourellesArretees', reason:'Tourelles hors service sans valeur de PV' },
  { topic:5258, posts:[131146,132321], rule:'capacitesItaliques', reason:'Capacités en italique après le libellé' }
];
const version525 = [
  { topic:2819, posts:[82635], rule:'joueursRitournelle', reason:'Joueurs et Barde de la Ritournelle' },
  { topic:2819, posts:[84698,86154], rule:'duelRitournelle', reason:'Duel de la Ritournelle' },
  { topic:3032, posts:[89499,91349,96775,100330,115303,115306,115318], rule:'donjonTempete', reason:'Grotte, section joueurs sans niveaux' },
  { topic:3041, posts:[86808,86903], rules:['degatsAvantVitesse','duelVs'], reason:'Dégâts avant vitesse et VS centré' },
  { topic:3094, posts:[87991,92060,92391], rule:'degatsAvantVitesse', reason:'Dégâts avec bonus avant vitesse' },
  { topic:3210, posts:[90558,90563,90591,90671,90727], rule:'vaguesSkarniennes', reason:'Vagues en deux camps avec effets sans rubrique' },
  { topic:3253, posts:[92047,92385], rule:'degatsAvantVitesse', reason:'Dégâts avant vitesse' },
  { topic:3732, posts:[103854,104378], rule:'auraNeivin', reason:'Aura et sous-listes des disciples' },
  { topic:3734, posts:[115084,129477,140893], rule:'donjonTempete', reason:'Grotte, invocations et compagnons' },
  { topic:4141, posts:[113074,115631], rule:'contratKelpis', reason:'Contrat et famille Kelpi' },
  { topic:4169, posts:[115101,115261,116858,118562,119057,119881,129479,140894,166931], rule:'donjonTempete', reason:'Grotte, niveaux, rôles et Mirage' },
  { topic:4338, posts:[117612,117804,117945,118019], rule:'libellesIsonade', reason:'Rubriques des Isonades' },
  { topic:4344, posts:[115896,116072,116149,116846,117138,117438], rule:'partitionsHoly', reason:'Partitions et listes imbriquées' },
  { topic:4707, posts:[123537,124427,127096], rule:'specialisationsKashay', reason:'Spécialisations du temple' },
  { topic:4834, posts:[126795], rule:'listesIsonade', reason:'Listes des Isonades' },
  { topic:5127, posts:[158091], rule:'kelpis', reason:'Séparation des Kelpis' },
  { topic:5306, posts:[131023,131119,131407,131521,131559], rule:'duelLivre', reason:'Duel dont les adversaires sont pris dans une puce' },
  { topic:6291, posts:[149706,149776,149787], rule:'captureManta', reason:'Capture aux vies multiples' }
];
const version526 = [
  { topic:1658, posts:[52957,53510,54119], rule:'taillesAnciennes', reason:'Lignes dans des enveloppes typographiques' },
  { topic:1918, posts:[65995,68594], rule:'valeursAnciennes', reason:'Chiffres et libellés des premiers combats' },
  { topic:2422, posts:[76216], rule:'valeursAnciennes', reason:'Chiffres et libellés des premiers combats' },
  { topic:2798, posts:[80676,81213], rule:'duelRabclawSobek', reason:'Rabclaw face à Sobek' },
  { topic:2828, posts:[81321,83188,83991,84609,85250,86138,88638,89482], rule:'duelRabclawLonann', reason:'Rabclaw face à Lonann' },
  { topic:2895, posts:[93609,93645,93653,100410,100820], rule:'terrainMarin', reason:'Seconde liste des modificateurs de terrain' },
  { topic:2947, posts:[86247], rule:'valeursAnciennes', reason:'Chiffres et libellés des premiers combats' },
  { topic:3006, posts:[86255,87511,87837,88118], rule:'duelUrua', reason:'Classe du modèle et butin sans espace' },
  { topic:3054, posts:[87283], rule:'captureLibelles', reason:'Libellés colorés de capture' },
  { topic:3127, posts:[88764,89311,89483,92040], rule:'duelMelas', reason:'Invocations et noms de Mélaskholés' },
  { topic:3153, posts:[89492], rule:'duelLonann', reason:'Nom de Lonann' },
  { topic:3155, posts:[89729,92588,92683,92819,92842], rule:'duelHoly', reason:'Mention de Holy' },
  { topic:3161, posts:[92035], rule:'duelGarran', reason:'Deux camps du duel de Garràn' },
  { topic:3229, posts:[91473], rule:'captureTexte', reason:'Capture avec triplet en texte' },
  { topic:3336, posts:[94448,95152], rule:'coeursTarot', reason:'Deux cœurs au milieu des tirages' },
  { topic:3393, posts:[96687,96691,96830,97504], rule:'captureFamilier', reason:'Prise du familier' },
  { topic:3493, posts:[99081], rule:'separationNain', reason:'Séparateur mal orthographié' },
  { topic:3518, posts:[97902], rule:'champsSaigo', reason:'Champs portant la classe de Saigo' },
  { topic:3519, posts:[99164,99357], rule:'champsGreil', reason:'Champs portant la classe de Greil' },
  { topic:3548, posts:[103474], rule:'zeroBrut', reason:'Zéro écrit en texte brut' },
  { topic:3579, posts:[100046], rule:'captureVictoire', reason:'Condition de victoire après les dégâts' },
  { topic:3588, posts:[100045,100414], rule:'captureVenin', reason:'Tour de capture avec venin' },
  { topic:3649, posts:[101314], rule:'paralysie', reason:'Tour de capture avec paralysie' },
  { topic:3707, posts:[102540,103144], rule:'captureSphinx', reason:'Séparation du Sphinx et de ses effets' },
  { topic:3709, posts:[102544,103264,103510,103533], rule:'captureSphinx', reason:'Séparation du Sphinx et de ses effets' },
  { topic:3767, posts:[103576], rule:'lamesAnciennes', reason:'Lames et volets du deck' },
  { topic:4007, posts:[108892], rule:'duelsSansTour', reason:'Séparateur pris dans une puce au premier duel' },
  { topic:4068, posts:[114020,115021], rule:'imageRemanente', reason:'Effet de la copie à vitalité seule' },
  { topic:4255, posts:[113454,113761], rule:'imageRemanente', reason:'Effet de la copie à vitalité seule' },
  { topic:4266, posts:[113779,114051], rule:'imageRemanente', reason:'Effet de la copie à vitalité seule' },
  { topic:4269, posts:[114038,114394], rule:'explorateurs', reason:'Deux équipes des Explorateurs' },
  { topic:4291, posts:[114407], rule:'valeursAnciennes', reason:'Chiffres et libellés des premiers combats' },
  { topic:4317, posts:[118040,118199,119047,119391], rule:'gnomesFjords', reason:'Fiches barrées des gnomes' },
  { topic:4350, posts:[115985,116509,117725], rule:'rongeurs', reason:'Fiches et intitulés des Rongeurs' },
  { topic:4413, posts:[117192,117246], rule:'duelAeden', reason:'Duel d’Aeden' },
  { topic:4510, posts:[123531], rules:['discipleMirage', 'mirageEhawee'], reason:'Limite du premier tour du Disciple' },
  { topic:4510, posts:[127552,132643,133031,134061], rule:'mirageEhawee', reason:'Double d’Ehawee' },
  { topic:4584, posts:[119350], rule:'captureCompagnon', reason:'Capture du compagnon' },
  { topic:4612, posts:[119575], rule:'duelsSansTour', reason:'Séparateur pris dans une puce au premier duel' },
  { topic:4898, posts:[126614,128017], rules:['trollsGlaces','mirageEhawee'], reason:'Limites des pouvoirs des trolls et Mirage d’Ehawee' },
  { topic:5164, posts:[128912,128947,129087], rule:'mirageTexte', reason:'Annotation de Mirage entre les PV et la vitesse' },
  { topic:5165, posts:[128927,128985,129047], rule:'duelAlyenaToz', reason:'Libellés du duel d’Alyena' },
  { topic:5166, posts:[128928], rule:'duelJackToz', reason:'Libellés du duel de Jack' },
  { topic:5428, posts:[132994,132996,132998,133000,133002], rule:'defiHildegarda', reason:'Anciennes rubriques du défi' },
  { topic:5454, posts:[134036,134164], rule:'poupeesCarmina', reason:'Délimitation des poupées de Carmina' },
  { topic:5898, posts:[142181,142184,142186,142188], rule:'apprivoisement', reason:'Jauge d’apprivoisement' },
  { topic:6350, posts:[150438], rule:'libellesFiche', reason:'Triplets des fiches anciennes' },
  { topic:6502, posts:[152504,154472,155295], rule:'invocationBloquee', reason:'Invocation seule dans une puce bloquée' },
  { topic:6598, posts:[154216,154219,154222], rule:'captureCompteur', reason:'Compteur de capture' },
  { topic:7124, posts:[163183], rule:'guivresAir', reason:'Guivres à la fin des effets' },
  { topic:7288, posts:[165770,165773,165776,165781,165784], rule:'apprivoisement', reason:'Jauge d’apprivoisement' },
  { topic:7289, posts:[165788,165792,165795,165798,165802,165805,165817], rule:'apprivoisement', reason:'Jauge d’apprivoisement' }
];
const version527 = [
  { topic:447, posts:[11383], rule:'pvDragnizzo', reason:'PV de Dragnizzo' },
  { topic:832, posts:[26464,26822], rule:'cartesAlrun', reason:'Glyphes et Vitesse triple' },
  { topic:1325, posts:[50047,50436], rule:'compagnonFaustus', reason:'Compagnon de Styx' },
  { topic:1325, posts:[52946], rule:'duelStyx', reason:'Ancien duel de Styx' },
  { topic:1418, posts:[43556,43723], rule:'ancienDoOon', reason:'Intitulé du combat de Do Oon' },
  { topic:1420, posts:[43721], rule:'bonusStyx', reason:'Bloc de bonus de Styx' },
  { topic:1658, posts:[56213,56819], rule:'partitionsYuli', reason:'Partitions de Yuli' },
  { topic:1932, posts:[61514,62142,63534], rule:'daimsMorts', reason:'Groupe de daims barrés' },
  { topic:1974, posts:[61517,62150,62490], rule:'purificateurs', reason:'Tours des Purificateurs' },
  { topic:2247, posts:[66906,66946,67164], rule:'umaRepetee', reason:'Nom répété sur la ligne de vitalité' },
  { topic:2392, posts:[71359,72073], rule:'guivreColoree', reason:'Anciennes statistiques de la guivre' },
  { topic:2431, posts:[72180], rule:'sauvetageTheodred', reason:'Sauvetage de Théodred' },
  { topic:2458, posts:[71599,72109,73142], rule:'aquachalo', reason:'Annotations maritimes' },
  { topic:2819, posts:[88692,89308,90189], rule:'clanAccromentules', reason:'Clan des Accromentules' },
  { topic:3030, posts:[88009,88608,89820], rule:'posturesShaoni', reason:'Postures de Shaoni' },
  { topic:3080, posts:[87629,87989], rule:'duelEquinoxe', reason:'Duel avec VS isolé' },
  { topic:3155, posts:[89494], rule:'partitionHoly', reason:'Partition de Holy' },
  { topic:3211, posts:[155183], rule:'duoNord', reason:'Champs bruts et butins barrés' },
  { topic:3412, posts:[98193], rules:['bonusUrua', 'paquetsAnciens'], reason:'Bonus et groupes d’Urua' },
  { topic:3650, posts:[103856], rule:'brasCasses', reason:'Ancien titre des Bras cassés' },
  { topic:4105, posts:[111830,114037], rule:'paquetsAnciens', reason:'Groupes de capacités sans classe' },
  { topic:4309, posts:[114738], rule:'noteEhawee', reason:'Annotation de perte barrée' },
  { topic:4447, posts:[117740,117930], rules:['mirageAra', 'liberationKaina'], reason:'Double de Dame Ara' },
  { topic:4448, posts:[120495,123156], rule:'kelpisMarania', reason:'Kelpis de Marania' },
  { topic:4473, posts:[119569], rules:['mirageAra', 'mirageAvantContre'], reason:'Double de Dame Ara' },
  { topic:4493, posts:[118227,118311], rule:'duelDiv', reason:'Fiches imbriquées' },
  { topic:4496, posts:[118255,118783], rule:'duelDiv', reason:'Fiches imbriquées' },
  { topic:4545, posts:[123878,124096,125875,128649,129484], rule:'queteGlaciale', reason:'Quête de groupe dans le Nord' },
  { topic:4622, posts:[121148], rule:'mirageAvantContre', reason:'Double avant la séparation' },
  { topic:5092, posts:[130213,133108,135987,137116,139825], rule:'mirageAra', reason:'Double de Dame Ara' },
  { topic:5220, posts:[130073], rule:'doubleElijah', reason:'Double d’Elijah' },
  { topic:5486, posts:[134097,134129], rule:'invocationsHilda', reason:'Invocations de Hilda' },
  { topic:5797, posts:[140324,141526], rule:'doubleElijah', reason:'Double d’Elijah' },
  { topic:6088, posts:[145492,145518,145524], rule:'effetEdouard', reason:'Effet de groupe d’Edouard' },
  { topic:6373, posts:[158664,160798], rule:'baseEtBonus', reason:'Base et bonus accolés' },
  { topic:6464, posts:[151835,151839,151843,151847,151852,151856,151859], rule:'askafroa', reason:'Renforts de la grotte' },
  { topic:6483, posts:[152203], rule:'marqueVarnas', reason:'Marque de Varnas' },
  { topic:6606, posts:[154429,154440,154529,154532], rule:'chasseGnome', reason:'Description de chasse et triplet en texte' },
  { topic:6619, posts:[154920,154923], rule:'archers', reason:'Archers sous une rayure' },
  { topic:6870, posts:[160629,161896,162404], rule:'saltimbanques', reason:'Progression du nombre de saltimbanques' },
  { topic:7198, posts:[164363,164523], rule:'effetsApresBarre', reason:'Capacités après une barre oblique' },
  { topic:7212, posts:[164384,164730,164758,164938,165084,165098], rule:'effetsApresBarre', reason:'Capacités après une barre oblique' },
  { topic:7287, posts:[165846,165849], rule:'chichigas', reason:'Deux combattants vaincus sous une même rayure' }
];
const version530 = [
  { topic:4238, posts:[114010], rule:'captureCorbeau', reason:'Identité mixte de Corbeau et image rémanente en fin de capture' },
  { topic:4837, posts:[125841,126635,130770], rule:'pierreCarnivore', reason:'Rencontre à durée limitée sans vitesse ni dégâts' }
];
const version532 = [
  { topic:6822, posts:[160627], rule:'saltimbanquesLion', reason:'Butin et deux acteurs dans le dernier effet de Ma’ui' },
  { topic:7173, posts:[163862,163864], rule:'pitiponk', reason:'Deux bonus vides et double de Gealbhan en classe humain' }
];
const version534 = [
  { topic:6207, posts:[147823,150776,152526], rule:'mirageAra', reason:'Avatar de Dame Ara face au Naga de l’Est' }
];
const version537 = [
  { topic:6952, posts:[161223,161804,163569], rule:'mirageDesert', reason:'Double humain de Gealbhan avant le groupe de Zombies' }
];
const version538 = [
  { topic:5731, posts:[138863,139032,139076,139181,139299,140066,140100,140658,143483,143486], rule:'manoir', reason:'Ennemis et récompenses du Manoir' },
  { topic:5732, posts:[138864,139185,139767,141049,142002,142006,143344], rule:'manoir', reason:'Ennemis et récompenses du Manoir' },
  { topic:5733, posts:[138973,139105,139215,139854,140253,141440,143225], rule:'manoir', reason:'Ennemis et récompenses du Manoir' },
  { topic:5735, posts:[139758], rule:'manoir', reason:'Ennemis et récompenses du Manoir' },
  { topic:5736, posts:[138999,139521,141533,143195,143313], rule:'manoir', reason:'Ennemis et récompenses du Manoir' },
  { topic:5750, posts:[139425,139487], rule:'manoir', reason:'Ennemis et récompenses du Manoir' },
  { topic:5912, posts:[145951,152555,155698], rule:'mirageAra', reason:'Mirage de Dame Ara suivi d’Urua' },
  { topic:6142, posts:[161803], rule:'rucheMimics', reason:'Insigne de la Reine et Mimics imbriqués' },
  { topic:6295, posts:[149760,149844], rule:'taverne', reason:'Cauchemar en Taverne, listes imbriquées et vol' },
  { topic:6303, posts:[149841,149853,149887,149918], rule:'taverne', reason:'Cauchemar en Taverne, listes imbriquées et vol' },
  { topic:6726, posts:[156439,156442,156445,156448], rule:'requinBarre', reason:'Nom et triplet barrés avant le Renfort' },
  { topic:6960, posts:[166930,167591,168434], rule:'antreLiche', reason:'Rôles, retraits et balise de la Fée' }
];
const version544 = [
  { topic:7067, posts:[162276,162284,162287,162290,162293,162296,162299], rule:'mirageCrabes', reason:'Double humain de Gealbhan devant les crabes géants, retour sous la rayure du zéro' }
];
const additions = [...version522, ...version525, ...version526, ...version527, ...version530, ...version532, ...version534, ...version537, ...version538, ...version544];
const reference = [...initial, ...additions];

// La liste de départ est conservée, y compris les formes désormais reconnues
// par leur structure. Une clé de contexte ne doit jamais devenir une règle globale.
const byFormat = new Set([4451, 5861, 6891, 6972, 7374]);
const retained = initial.filter(entry => !byFormat.has(entry.topic));
const kept = retained.flatMap(({ topic, posts }) => posts.map(post => topic + '/' + post));
const { archiveTargets, archiveHas } = new Function(
  "'use strict';\n" + read('src/legacy/adresses.js') + '\nreturn {archiveTargets, archiveHas};'
)();

test('Inventaire • préserver la référence 4.20 et distinguer les ajouts des 5.22, 5.25, 5.26, 5.27, 5.30, 5.32, 5.34, 5.37, 5.38 et 5.44', () => {
  assert.equal(new Set(initial.map(g => g.topic)).size, 43);
  assert.equal(ref.length, 113);
  assert.equal(new Set(ref).size, ref.length);
  assert.equal(kept.length, 99);
  assert.equal(new Set(retained.map(g => g.topic)).size, 38);
  const seen = new Set();
  for (const [topic, posts, ...rules] of archiveTargets) {
    assert.ok(rules.length && posts.length && Number.isSafeInteger(topic));
    assert.equal(new Set(rules).size, rules.length);
    for (const post of posts) {
      assert.ok(Number.isSafeInteger(post) && post > 0);
      const key = topic + '/' + post;
      assert.ok(!seen.has(key), 'Couple en double ' + key);
      seen.add(key);
    }
  }
  const extra = additions.flatMap(({topic, posts}) => posts.map(id => topic + '/' + id));
  assert.equal(version522.flatMap(g => g.posts).length, 5);
  assert.equal(version525.flatMap(g => g.posts).length, 61);
  assert.equal(version526.flatMap(g => g.posts).length, 127);
  assert.equal(version527.flatMap(g => g.posts).length, 98);
  assert.equal(version530.flatMap(g => g.posts).length, 4);
  assert.equal(version532.flatMap(g => g.posts).length, 3);
  assert.equal(version534.flatMap(g => g.posts).length, 3);
  assert.equal(version537.flatMap(g => g.posts).length, 3);
  assert.equal(version538.flatMap(g => g.posts).length, 49);
  assert.equal(version544.flatMap(g => g.posts).length, 7);
  assert.equal(extra.length, 360);
  assert.equal(seen.size, kept.length + extra.length);
  assert.deepEqual(seen, new Set([...kept, ...extra]));
});

// La référence 4.20 regroupait certaines décisions différentes sous la même
// description. Vérifier aussi les variantes et les cumuls, pas seulement les totaux.
function expectedRules({topic, reason, rule, rules: explicit}) {
  if (explicit) return explicit;
  if (rule) return [rule];
  if (byFormat.has(topic)) return [];
  const rules = [];
  if (reason.includes('Lecteur final')) rules.push('lectureFinale');
  if (topic === 3708) rules.push('captureFilet');
  if (topic === 6244) rules.push('ficheCentree');
  if (topic === 4840) rules.push('guerreFaction');
  if (topic === 5578) rules.push('invocationPartielle');
  if (reason.includes('Atomisé')) rules.push('fosse', 'atomise');
  if (reason.includes('colorées')) rules.push(topic === 1804 ? 'bonusBataille' : topic === 2039 ? 'bonusDartiques' : 'bonusKhali');
  if (reason.includes('Vynotyx')) rules.push('vynotyx');
  if (reason.includes('Mirage')) rules.push([4473,4883,4888].includes(topic) ? 'mirageAra' : 'mirageEhawee');
  if (reason.includes('Groupes d’archives')) rules.push(({4212:'diablotins',4626:'rejetons',4771:'jeunesDiablotins'})[topic]);
  if (reason.includes('rejetons imbriqué')) rules.push('rejetonsImbriques');
  if (reason.includes('Fin de groupe')) rules.push(topic === 4626 ? 'finRejetons' : 'finGig');
  if (reason.includes('liste ouverte')) rules.push(({
    6454:'listeCrepuscule',6957:'listeAlyena',7024:'listeGuivres',7344:'listeDuel',7349:'listeClique'
  })[topic]);
  if (reason.includes('Arène')) rules.push('arene');
  if (reason.includes('En-tête')) rules.push('titreBloque');
  if (reason.includes('Vaisseaux')) rules.push('vaisseaux');
  assert.ok(rules.length && rules.every(Boolean), reason);
  return rules;
}

test('Ciblage • les 136 règles sélectionnent uniquement leurs adresses, y compris sur les pages suivantes', () => {
  const keys = new Set(archiveTargets.flatMap(g => g.slice(2)));
  assert.equal(keys.size, 136);
  assert.equal(archiveTargets.reduce((sum, [, posts, ...rules]) => sum + posts.length * rules.length, 0), 482);
  assert.ok(!keys.has('finAvantFiche'));
  for (const entry of reference) {
    const expected = new Set(expectedRules(entry));
    for (const post of entry.posts) {
      const match = (path, id) => {
        const root = {
          ownerDocument: {location: {pathname:path}},
          closest: selector => selector === '.post[id]' && id ? {id} : null
        };
        return new Set([...keys].filter(rule => archiveHas(root, rule)));
      };
      const path = '/t' + entry.topic;
      const id = 'p' + post;
      for (const suffix of ['', '-combat', 'p25-essai', 'p50/']) {
        assert.deepEqual(match(path + suffix, id), expected, path + suffix + ' ' + id);
      }
      for (const wrong of [path+'0', path+'pabc', path+'autre', '/f'+entry.topic, '/x'+path]) {
        assert.equal(match(wrong, id).size, 0, wrong);
      }
      for (const wrong of [null, String(post), 'p0'+post, id+'a', id+'0']) {
        assert.equal(match(path, wrong).size, 0, path + ' ' + wrong);
      }
    }
  }
});

test('Les adresses des tours restent dans le registre unique', () => {
  // Comparer le fragment tel qu’il est livré, indépendamment des notes
  // de développement laissées dans les sources.
  const { code: file } = assemble(new Map([
    ['core/pilote.js', '// @include legacy/adresses.js\n'],
    ['legacy/adresses.js', read('src/legacy/adresses.js')]
  ]));
  const js = read('moteur.js');
  assert.equal(js.split(file).length, 2);
  const rest = js.replace(file, '');
  const ids = new Set(reference.flatMap(g => g.posts));
  const names = new Set();
  const inspect = node => {
    if (!node?.type) return;
    if (node.type === 'Literal') {
      if (typeof node.value === 'number') assert.ok(!ids.has(node.value), 'Identifiant isolé ' + node.value);
      if (typeof node.value === 'string') names.add(node.value);
      if (node.regex) assert.doesNotMatch(node.regex.pattern, /\/t\d{4,}/);
    }
    for (const child of Object.values(node)) {
      if (Array.isArray(child)) child.forEach(inspect);
      else if (child?.type) inspect(child);
    }
  };
  inspect(parse(rest, {ecmaVersion:2023}));
  for (const rule of new Set(archiveTargets.flatMap(g => g.slice(2)))) {
    assert.ok(names.has(rule), 'Règle sans lecteur ' + rule);
  }
});

const person = name => '<strong class="humain">' + name + '</strong> : ' +
  '<strong class="vitalité">123</strong><br>' +
  '<span class="bestiaire-champ">Vitesse</span> : <strong class="vitesse">50</strong><br>' +
  '<span class="bestiaire-champ">Dégâts</span> : <strong class="dégâts">30</strong>';
const normal = '<div class="titre">Combat</div>' + person('Alpha') +
  '<div class="combat-séparation">Contre</div>' + person('Beta');

// Ces témoins garantissent qu'un identifiant seul ne force pas la conversion.
// Les messages historiques eux-mêmes ne sont pas répliqués dans le dépôt.
for (const { topic, posts, reason } of reference) {
  const { document, hud } = preview(undefined, '/t' + topic + 'p25-exemple');
  for (const id of posts) {
    test('t' + topic + ' #' + id + ' • ' + reason, () => {
      const text = message(document, 'Exemple de profil. ' + person('Alpha'), id);
      const native = text.outerHTML;
      assert.equal(hud.enhancePost(text), 0);
      assert.equal(text.outerHTML, native);
      const combat = message(document, normal, id);
      const before = combat.outerHTML;
      assert.equal(hud.enhancePost(combat), 2);
      assert.equal(combat.querySelectorAll('[data-fdc-legend]').length, 1);
      const rendered = combat.outerHTML;
      assert.equal(hud.enhancePost(combat), 2);
      assert.equal(combat.outerHTML, rendered);
      hud.restore(combat);
      assert.equal(combat.outerHTML, before);
    });
  }
}
