import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { construireOutils } from '../../scripts/outils.mjs';

const depot = fileURLToPath(new URL('../../', import.meta.url));
const pages = ['editeur/index.html', 'maintenance/index.html'];

function copie(t) {
  const root = mkdtempSync(join(tmpdir(), 'duralas-outils-'));
  t.after(() => rmSync(root, {recursive:true, force:true}));
  cpSync(join(depot, 'outils'), join(root, 'outils'), {recursive:true});
  cpSync(join(depot, 'config.json'), join(root, 'config.json'));
  for (const nom of ['editeur', 'maintenance']) mkdirSync(join(root, nom));
  const lire = fichier => readFileSync(join(root, fichier), 'utf8');
  const ecrire = (fichier, texte) => writeFileSync(join(root, fichier), texte);
  const construire = () => construireOutils(root);
  const verifier = () => construireOutils(root, true);
  construire();
  return {lire, ecrire, construire, verifier};
}

test('Outils • les sources seules reconstituent les deux pages distribuées à l’octet près', t => {
  const f = copie(t);
  for (const page of pages) assert.equal(f.lire(page), readFileSync(join(depot, page), 'utf8'));
  f.verifier();
  f.ecrire(pages[0], 'brouillon');
  assert.throws(f.verifier, /Reconstruction nécessaire/);
  assert.equal(f.lire(pages[0]), 'brouillon');
  f.construire();
  f.verifier();
});

test('Outils • une nouvelle révision actualise les URL, une retouche de portrait les conserve', t => {
  const f = copie(t);
  const avant = pages.map(f.lire);
  f.ecrire('config.json', JSON.stringify({revision:'test.outils.2'}));
  assert.throws(f.verifier, /Reconstruction nécessaire/);
  f.construire();
  for (const [i, page] of pages.entries()) {
    const attendu = avant[i].replace(/\?v=[\w.-]+"/g, '?v=test.outils.2"');
    assert.notEqual(attendu, avant[i]);
    assert.equal(f.lire(page), attendu);
  }
  f.ecrire('config.json', JSON.stringify({revision:'test.outils.2-p0123456789abcdef'}));
  f.verifier();
  f.ecrire('config.json', JSON.stringify({revision:'version invalide'}));
  assert.throws(f.construire, /Révision invalide/);
});

test('Outils • un tableau de repli modifié est réintégré sans altérer ses chaînes', t => {
  const f = copie(t);
  const fichier = 'outils/maintenance/donnees/releve.json';
  const releve = JSON.parse(f.lire(fichier));
  releve.joueurs[0].name = 'Nom, "test" : </script> et <image>';
  f.ecrire(fichier, JSON.stringify(releve, null, 2) + '\n');
  assert.throws(f.verifier, /Reconstruction nécessaire/);
  f.construire();
  const ligne = f.lire(pages[1]).match(/^window\.ReleveHUD=(.+);$/m)[1];
  assert.ok(!ligne.includes('<'));
  assert.deepEqual(JSON.parse(ligne), releve);
});

test('Outils • une inclusion inconnue, répétée ou oubliée bloque la construction', t => {
  const f = copie(t);
  const fichier = 'outils/editeur/index.html.in';
  const modele = f.lire(fichier);
  for (const variante of ['{{../registre.js}}', '{{absent.js}}', '{{registre.js}}{{registre.js}}', '']) {
    f.ecrire(fichier, modele.replace('{{registre.js}}', variante));
    assert.throws(f.construire, /Inclusion invalide|Source absente ou répétée|Sources non incluses/);
  }
});

test('Outils • une erreur de maintenance évite aussi de remplacer l’éditeur', t => {
  const f = copie(t);
  const avant = pages.map(f.lire);
  const styles = 'outils/editeur/style.css';
  f.ecrire(styles, f.lire(styles) + '.exemple{color:red}\n');
  const script = 'outils/maintenance/annuaire.js';
  const source = f.lire(script);
  f.ecrire(script, 'const invalide = ;\n');
  assert.throws(f.construire, SyntaxError);
  f.ecrire(script, source + '// </script>\n');
  assert.throws(f.construire, /Balise de fermeture/);
  f.ecrire(script, source);
  f.ecrire('outils/maintenance/donnees/releve.json', '{\n');
  assert.throws(f.construire, SyntaxError);
  assert.deepEqual(pages.map(f.lire), avant);
});
