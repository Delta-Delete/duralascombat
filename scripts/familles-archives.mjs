import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'acorn';
import { validateAll } from './lots-corpus.mjs';

// Une seule cause principale par règle. Une adresse peut relever de plusieurs
// familles. Les numéros de sujets et de messages restent dans le moteur.
const causes = {
  'Statistiques et libellés': `
    auraNeivin baseEtBonus cartesAlrun champsGreil champsSaigo chasseGnome degatsAvantVitesse
    duelAlyenaToz duelJackToz duelUrua duoNord guivreColoree libellesFiche libellesIsonade
    pvDragnizzo taillesAnciennes valeursAnciennes zeroBrut`,
  'Capacités, bonus et états': `
    bonusBataille bonusDartiques bonusKhali bonusStyx bonusUrua capacitesItaliques coeursTarot
    defiHildegarda effetEdouard effetsApresBarre finGig finRejetons invocationPartielle lamesAnciennes
    paquetsAnciens partitionHoly partitionsHoly partitionsYuli posturesShaoni terrainMarin titreBloque
    trollsGlaces vynotyx`,
  'Fiches prises dans des listes': `
    arene diablotins duelDiv duelLivre duelsSansTour guivresAir invocationBloquee jeunesDiablotins
    listeAlyena listeClique listeCrepuscule listeDuel listeGuivres listesIsonade poupeesCarmina
    rejetons rejetonsImbriques saltimbanquesLion`,
  'Rayures et retraits': `
    archers atomise chichigas daimsMorts gnomesFjords invocationsHilda requinBarre rucheMimics
    tourellesArretees`,
  'Doubles et protections': `
    captureCorbeau discipleMirage doubleElijah imageRemanente liberationKaina marqueVarnas
    mirageAra mirageAvantContre mirageCrabes mirageDesert mirageEhawee mirageTexte noteEhawee pitiponk`,
  'Captures et apprivoisement': `
    apprivoisement captureCompagnon captureCompteur captureFamilier captureFilet captureLibelles
    captureManta captureSphinx captureTexte captureVenin captureVictoire paralysie`,
  'Noms, rôles et compagnons': `
    compagnonFaustus contratKelpis duelAeden duelGarran duelHoly duelLonann duelMelas
    duelRabclawLonann duelRabclawSobek joueursRitournelle kelpisMarania specialisationsKashay
    umaRepetee`,
  'Titres, camps et séparations': `
    ancienDoOon brasCasses duelEnveloppe duelEquinoxe duelRitournelle duelStyx duelVs explorateurs
    ficheCentree fosse guerreFaction kelpis rongeurs separationNain`,
  'Rencontres à plusieurs particularités': `
    antreLiche aquachalo askafroa clanAccromentules donjonTempete manoir pierreCarnivore
    purificateurs queteGlaciale saltimbanques sauvetageTheodred taverne vaguesSkarniennes vaisseaux`,
  'Lecteur de dernier recours': 'lectureFinale'
};

// Ne lire que les données du registre, sans exécuter le moteur.
export function registre() {
  const file = new URL('../src/legacy/adresses.js', import.meta.url);
  const tree = parse(readFileSync(file, 'utf8'), { ecmaVersion: 2023 });
  const targets = tree.body.flatMap(n => n.declarations ?? []).filter(n => n.id.name === 'archiveTargets');
  if (targets.length !== 1) throw Error('Déclaration archiveTargets absente ou ambiguë');
  function value(node) {
    if (node?.type === 'ArrayExpression') return node.elements.map(value);
    if (node?.type === 'Literal') return node.value;
    throw Error('Le registre doit rester une liste de valeurs littérales');
  }
  return value(targets[0].init);
}

// validateAll vérifie les empreintes des trois manifestes avant le premier
// appel. Le recoupement utilise seulement les adresses, sans ouvrir de message.
function indexCorpus(parent) {
  const index = new Set();
  validateAll([parent], folder => {
    const data = JSON.parse(readFileSync(join(folder, 'manifest.json'), 'utf8'));
    for (const {topic, post} of data.messages) index.add(topic + '/' + post);
    return 0;
  });
  return index;
}

export function inventaire(groupes, classement = causes, corpus) {
  const familles = new Map(), adresses = new Map(), regles = new Map();
  for (const [famille, liste] of Object.entries(classement)) {
    for (const nom of liste.trim().split(/\s+/)) {
      if (familles.has(nom)) throw Error('Règle classée deux fois • ' + nom);
      familles.set(nom, famille);
    }
  }
  const valide = n => Number.isSafeInteger(n) && n > 0;
  for (const [sujet, messages, ...noms] of groupes) {
    if (!valide(sujet) || !Array.isArray(messages) || !messages.length || !messages.every(valide) ||
        !noms.length || new Set(noms).size !== noms.length) throw Error('Groupe invalide • ' + sujet);
    for (const id of messages) {
      const cle = sujet + '/' + id;
      if (adresses.has(cle)) throw Error('Adresse répétée • ' + cle);
      adresses.set(cle, {sujet, noms, trouve: corpus?.has(cle)});
      for (const nom of noms) {
        if (!familles.has(nom)) throw Error('Règle à classer • ' + nom);
        if (!regles.has(nom)) regles.set(nom, []);
        regles.get(nom).push(adresses.get(cle));
      }
    }
  }
  for (const nom of familles.keys()) {
    if (!regles.has(nom)) throw Error('Classement sans règle • ' + nom);
  }

  const lignes = [...adresses.values()];
  function mesure(selection) {
    const mesures = { sujets: new Set(selection.map(a => a.sujet)).size, adresses: selection.length };
    if (corpus) mesures.dansCorpus = selection.filter(a => a.trouve).length;
    return mesures;
  }
  const parRegle = [...regles].map(([nom, cas]) => ({
    nom, famille: familles.get(nom), ...mesure(cas), cumuls: cas.filter(a => a.noms.length > 1).length
  })).sort((a,b) => b.sujets - a.sujets || b.adresses - a.adresses || a.nom.localeCompare(b.nom, 'fr'));
  const parFamille = Object.keys(classement).map(famille => {
    const membres = parRegle.filter(r => r.famille === famille);
    const selection = lignes.filter(a => a.noms.some(nom => familles.get(nom) === famille));
    return {
      famille, regles: membres.length, ...mesure(selection),
      associations: membres.reduce((n,r) => n + r.adresses, 0)
    };
  }).sort((a,b) => b.adresses - a.adresses);
  // Compter les combinaisons exactes. Un triplet ne représente pas trois doublons.
  const ensembles = new Map();
  for (const {noms} of lignes) {
    if (noms.length < 2) continue;
    const cle = [...noms].sort().join(' + ');
    ensembles.set(cle, (ensembles.get(cle) ?? 0) + 1);
  }
  const total = {
    ...mesure(lignes), regles: regles.size,
    associations: lignes.reduce((n,a) => n + a.noms.length, 0),
    plusieursRegles: lignes.filter(a => a.noms.length > 1).length,
    plusieursFamilles: lignes.filter(a => new Set(a.noms.map(nom => familles.get(nom))).size > 1).length,
    reglesSurPlusieursSujets: parRegle.filter(r => r.sujets > 1).length
  };
  if (corpus) total.reglesDansCorpus = parRegle.filter(r => r.dansCorpus > 0).length;
  return {total, parFamille, parRegle, cumuls: Object.fromEntries(ensembles)};
}

function main(args) {
  const json = args.includes('--json');
  const options = args.filter(a => a !== '--json');
  if (options.length && (options.length !== 2 || options[0] !== '--corpus' || options[1].startsWith('--')))
    throw Error('Usage • node scripts/familles-archives.mjs [--json] [--corpus dossier-parent]');
  const corpus = options.length ? indexCorpus(options[1]) : undefined;
  const resultat = inventaire(registre(), causes, corpus);
  if (json) return console.log(JSON.stringify(resultat, null, 2));
  console.log('Registre des archives • adresses distinctes, toutes dates confondues');
  console.table([resultat.total]);
  console.table(resultat.parFamille);
  console.log('Règles présentes dans plusieurs sujets');
  console.table(resultat.parRegle.filter(r => r.sujets > 1));
  console.log('Combinaisons exactes par adresse');
  console.table(resultat.cumuls);
}

if (import.meta.main) {
  try { main(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
