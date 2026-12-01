'use strict';
// Issue 4 : plus de formulations de faim reconnues.
const test = require('node:test');
const assert = require('node:assert/strict');
const v = require('../veilleur');

const hunger = (msg) => v.detectHunger(v.normalize(msg));

test('grosse faim : au moins sept formulations de plus', () => {
  for (const msg of ['un tacos 4 viandes', 'quatre viandes dans mon tacos', 'je meurs de faim', 'un menu maxi', 'un gros menu',
    'un triple cheese', 'j\'ai le ventre vide', 'un burger bien garni', 'deux burgers', 'j\'ai trop faim']) {
    assert.equal(hunger(msg), 'grosse', msg);
  }
});

test('petite faim : au moins cinq formulations de plus', () => {
  for (const msg of ['je n\'ai pas trop faim', 'pas vraiment faim', 'j\'ai peu faim', 'un petit quelque chose', 'petit appétit ce soir', 'juste un snack']) {
    assert.equal(hunger(msg), 'petite', msg);
  }
});

test('la négation l\'emporte : « pas trop faim » n\'est pas une grosse faim', () => {
  assert.equal(hunger('j\'ai trop faim'), 'grosse');
  assert.equal(hunger('j\'ai pas trop faim'), 'petite');
});

test('sans indice, la faim reste normale', () => {
  assert.equal(hunger('je veux manger un kebab'), 'normale');
  assert.equal(hunger('2h, une pizza'), 'normale');
});

test('le cas du dossier : « tacos 4 viandes » est une grosse faim dans une vraie réponse', () => {
  const spots = [{ id: 1, nom: 'Tacos', type: 'Tacos', adresse: '1 rue X', ouverture: '18:00', fermeture: '05:00', roast: 'r', lat: null, lon: null }];
  assert.equal(v.decide('Il est 4h, un tacos 4 viandes', spots, { rng: () => 0 }).contexte.faim, 'grosse');
});
