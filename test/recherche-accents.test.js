'use strict';
// Issue 2 : la recherche de la liste ignore les accents et la casse.
process.env.DB_PATH = ':memory:'; // base en mémoire, avant de charger database.js
const test = require('node:test');
const assert = require('node:assert/strict');
const db = require('../database');

db.createSpot({ nom: 'Méry Pizza', type: 'Pizza', adresse: '3 rue du Test, 95540 Méry-sur-Oise', ouverture: '19:00', fermeture: '02:00', badge: 'Pâte à l\'œuf', roast: 'Roast test.' });
db.createSpot({ nom: 'Chez Hélène', type: 'Bistrot', adresse: '8 rue des Écoles, 75005 Paris', ouverture: '18:00', fermeture: '03:00', badge: 'Crème brûlée', roast: 'Roast test.' });

test('quatre écritures de « Méry » trouvent le même spot', () => {
  for (const q of ['méry', 'mery', 'Mery', 'MÉRY', 'MERY']) {
    const r = db.listSpots({ q });
    assert.equal(r.total, 1, q);
    assert.equal(r.spots[0].nom, 'Méry Pizza', q);
  }
});

test('l\'accent peut être saisi alors que la base n\'en a pas, et inversement', () => {
  assert.equal(db.listSpots({ q: 'helene' }).total, 1);   // « Hélène » sans accent
  assert.equal(db.listSpots({ q: 'écoles' }).total, 1);   // adresse
  assert.equal(db.listSpots({ q: 'ecoles' }).total, 1);
  assert.equal(db.listSpots({ q: 'brulee' }).total, 1);   // badge
});

test('la recherche reste littérale : % et _ ne sont pas des jokers', () => {
  assert.equal(db.listSpots({ q: '%' }).total, 0);
  assert.equal(db.listSpots({ q: '_' }).total, 0);
  assert.equal(db.listSpots({ q: 'zzzz' }).total, 0);
});

test('la recherche se combine avec le filtre de type', () => {
  assert.equal(db.listSpots({ q: 'mery', type: 'Pizza' }).total, 1);
  assert.equal(db.listSpots({ q: 'mery', type: 'Kebab' }).total, 0);
});
