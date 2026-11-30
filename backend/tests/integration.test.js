// Runs against a real MongoDB when TEST_MONGO_URL is set (CI provides one).
process.env.NODE_ENV = 'test';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { createApp } = require('../src/app');
const { connectDB } = require('../src/db');
const User = require('../src/models/User');
const Car = require('../src/models/Car');
const Reservation = require('../src/models/Reservation');

const TEST_URL = process.env.TEST_MONGO_URL;
const integration = TEST_URL ? test : test.skip;

const isoDay = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);

const state = {};
let server;
let base;

async function call(method, path, { token, body } = {}) {
  const res = await fetch(`${base}/api${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = res.status === 204 ? null : await res.json();
  return { status: res.status, data };
}

before(async () => {
  if (!TEST_URL) return;
  await connectDB(TEST_URL, { retries: 10, delayMs: 1000 });
  await mongoose.connection.db.dropDatabase();
  await Promise.all([User.syncIndexes(), Car.syncIndexes(), Reservation.syncIndexes()]);
  server = createApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  if (TEST_URL) await mongoose.disconnect();
});

integration('registers, rejects duplicates and logs in', async () => {
  const credentials = { name: 'Test User', email: 'user@test.io', password: 'password123' };

  const reg = await call('POST', '/auth/register', { body: credentials });
  assert.equal(reg.status, 201);
  assert.equal(reg.data.user.role, 'user');
  assert.equal(reg.data.user.passwordHash, undefined);
  state.userToken = reg.data.token;
  state.userId = reg.data.user.id;

  const dup = await call('POST', '/auth/register', { body: credentials });
  assert.equal(dup.status, 409);

  const bad = await call('POST', '/auth/login', { body: { email: credentials.email, password: 'wrong-password' } });
  assert.equal(bad.status, 401);

  const me = await call('GET', '/auth/me', { token: state.userToken });
  assert.equal(me.data.user.email, credentials.email);
});

integration('only admins can manage cars', async () => {
  await User.create({
    name: 'Admin',
    email: 'admin@test.io',
    role: 'admin',
    passwordHash: await bcrypt.hash('adminpass1', 10),
  });
  const login = await call('POST', '/auth/login', { body: { email: 'admin@test.io', password: 'adminpass1' } });
  state.adminToken = login.data.token;
  state.adminId = login.data.user.id;

  const car = { brand: 'Tesla', model: 'Model 3', year: 2025, category: 'Electric', pricePerDay: 79, image: '/cars/tesla-model-3.jpg' };
  const denied = await call('POST', '/cars', { token: state.userToken, body: car });
  assert.equal(denied.status, 403);

  const created = await call('POST', '/cars', { token: state.adminToken, body: car });
  assert.equal(created.status, 201);
  state.carId = created.data.car.id;
  assert.equal(created.data.car.image, '/cars/tesla-model-3.jpg');

  const invalid = await call('POST', '/cars', { token: state.adminToken, body: { ...car, category: 'Spaceship' } });
  assert.equal(invalid.status, 400);
});

integration('users book cars and overlapping dates are refused', async () => {
  const first = await call('POST', '/reservations', {
    token: state.userToken,
    body: { carId: state.carId, startDate: isoDay(10), endDate: isoDay(13) },
  });
  assert.equal(first.status, 201);
  assert.equal(first.data.reservation.days, 3);
  assert.equal(first.data.reservation.totalPrice, 237);
  state.reservationId = first.data.reservation.id;

  const clash = await call('POST', '/reservations', {
    token: state.userToken,
    body: { carId: state.carId, startDate: isoDay(12), endDate: isoDay(15) },
  });
  assert.equal(clash.status, 409);

  // Back-to-back bookings are allowed: the drop-off day is the next pick-up day.
  const adjacent = await call('POST', '/reservations', {
    token: state.userToken,
    body: { carId: state.carId, startDate: isoDay(13), endDate: isoDay(15) },
  });
  assert.equal(adjacent.status, 201);
  state.adjacentId = adjacent.data.reservation.id;
});

integration('car search hides cars booked for the requested dates', async () => {
  const booked = await call('GET', `/cars?startDate=${isoDay(11)}&endDate=${isoDay(12)}`);
  assert.equal(booked.data.cars.some((c) => c.id === state.carId), false);

  const free = await call('GET', `/cars?startDate=${isoDay(20)}&endDate=${isoDay(22)}`);
  assert.equal(free.data.cars.some((c) => c.id === state.carId), true);
});

integration('users list and cancel their own reservations', async () => {
  const mine = await call('GET', '/reservations/mine', { token: state.userToken });
  assert.ok(mine.data.reservations.length >= 2);

  const cancelled = await call('PATCH', `/reservations/${state.reservationId}/cancel`, { token: state.userToken });
  assert.equal(cancelled.data.reservation.status, 'cancelled');

  const again = await call('PATCH', `/reservations/${state.reservationId}/cancel`, { token: state.userToken });
  assert.equal(again.status, 400);
});

integration('admin stats, car updates and role management', async () => {
  const blocked = await call('DELETE', `/cars/${state.carId}`, { token: state.adminToken });
  assert.equal(blocked.status, 409);

  const updated = await call('PUT', `/cars/${state.carId}`, { token: state.adminToken, body: { pricePerDay: 85 } });
  assert.equal(updated.data.car.pricePerDay, 85);

  const stats = await call('GET', '/admin/stats', { token: state.adminToken });
  assert.equal(stats.data.cars, 1);
  assert.equal(stats.data.users, 2);

  const denied = await call('GET', '/admin/stats', { token: state.userToken });
  assert.equal(denied.status, 403);

  const promoted = await call('PATCH', `/admin/users/${state.userId}/role`, {
    token: state.adminToken,
    body: { role: 'admin' },
  });
  assert.equal(promoted.data.user.role, 'admin');

  const selfDemote = await call('PATCH', `/admin/users/${state.adminId}/role`, {
    token: state.adminToken,
    body: { role: 'user' },
  });
  assert.equal(selfDemote.status, 400);
});

integration('a car can be deleted once its bookings are over', async () => {
  const cancelled = await call('PATCH', `/reservations/${state.adjacentId}/status`, {
    token: state.adminToken,
    body: { status: 'cancelled' },
  });
  assert.equal(cancelled.data.reservation.status, 'cancelled');

  const removed = await call('DELETE', `/cars/${state.carId}`, { token: state.adminToken });
  assert.equal(removed.status, 204);
});
