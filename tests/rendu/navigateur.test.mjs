import { test } from 'node:test';
import assert from 'node:assert/strict';
import { preview } from '../helpers.mjs';
import { controlesDOM, scenariosAttendus } from '../controles-dom.mjs';

test('Contrat commun au navigateur et au lecteur de tests • ' + scenariosAttendus + ' scénarios réversibles', () => {
  const { document, hud } = preview({ version: 1, portraits: [] });
  assert.equal(controlesDOM(document, hud).scenarios, scenariosAttendus);
});
