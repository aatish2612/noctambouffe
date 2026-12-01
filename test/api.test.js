'use strict';
// Issue 6 : tests de l'API HTTP (cas T1 à T6 de TESTS.md). Base en mémoire, serveur sur un port libre.
process.env.DB_PATH = ':memory:'; // avant de charger server.js, donc database.js
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');

let server;
let base;
let spotId;

test.before(async () => {
  await new Promise((resolve) => { server = app.listen(0, '127.0.0.1', resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => { server.close(); });

async function call(path, method = 'GET', body, raw) {
  const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, body: raw ?? (body ? JSON.stringify(body) : undefined) });
  return { status: res.status, body: await res.json() };
}
const spot = (over = {}) => ({ nom: 'Chez Momo', type: 'Kebab', adresse: '12 rue de la Soif, 75011 Paris', ouverture: '18:00', fermeture: '02:00', badge: 'Roi', roast: 'Il juge ton ordre.', ...over });

test('T1 : un spot valide de 18:00 à 02:00 est créé (201) et visible dans la liste', async () => {
  const created = await call('/api/spots', 'POST', spot());
  assert.equal(created.status, 201);
  spotId = created.body.id;
  const list = await call('/api/spots?q=momo');
  assert.equal(list.body.total, 1);
});

test('T2 : un spot qui ferme à 22:59 est refusé (422) avec le message du Veilleur, rien n\'est créé', async () => {
  const r = await call('/api/spots', 'POST', spot({ nom: 'Chez Tôt', adresse: '1 rue du Matin, 75001 Paris', ouverture: '11:00', fermeture: '22:59' }));
  assert.equal(r.status, 422);
  assert.ok(r.body.veilleur);
  assert.ok(r.body.champs.fermeture);
  assert.equal((await call('/api/spots')).body.total, 1);
});

test('T3 : le même nom et la même adresse, casse différente, donnent 409', async () => {
  const r = await call('/api/spots', 'POST', spot({ nom: 'CHEZ MOMO', adresse: '12 RUE DE LA SOIF, 75011 PARIS' }));
  assert.equal(r.status, 409);
});

test('T4 : une adresse vide est refusée (422) avec le champ en cause', async () => {
  const r = await call('/api/spots', 'POST', spot({ nom: 'Sans Adresse', adresse: '' }));
  assert.equal(r.status, 422);
  assert.ok(r.body.champs.adresse);
});

test('T5 : modifier la fermeture donne 200 et persiste ; un id inexistant donne 404', async () => {
  const ok = await call(`/api/spots/${spotId}`, 'PUT', spot({ fermeture: '04:00' }));
  assert.equal(ok.status, 200);
  assert.equal(ok.body.fermeture, '04:00');
  assert.equal((await call(`/api/spots/${spotId}`)).body.fermeture, '04:00');
  assert.equal((await call('/api/spots/99999', 'PUT', spot())).status, 404);
});

test('T6 : supprimer un spot donne 200, puis 404 la deuxième fois', async () => {
  assert.equal((await call(`/api/spots/${spotId}`, 'DELETE')).status, 200);
  assert.equal((await call(`/api/spots/${spotId}`, 'DELETE')).status, 404);
  assert.equal((await call('/api/spots')).body.total, 0);
});

test('erreurs de requête : JSON invalide (400), identifiant invalide (400), route inconnue (404), type de filtre inconnu (422)', async () => {
  assert.equal((await call('/api/spots', 'POST', undefined, '{oops')).status, 400);
  assert.equal((await call('/api/spots/abc')).status, 400);
  assert.equal((await call('/api/nope')).status, 404);
  assert.equal((await call('/api/spots?type=Nope')).status, 422);
});

test('chat : avant 23h le Veilleur rejette (200, statut REJETÉ) ; un message vide est refusé (422)', async () => {
  const r = await call('/api/chat', 'POST', { message: 'Il est 20h, une pizza' });
  assert.equal(r.status, 200);
  assert.equal(r.body.recommandation.statut, 'REJETÉ');
  assert.equal((await call('/api/chat', 'POST', { message: '   ' })).status, 422);
});
