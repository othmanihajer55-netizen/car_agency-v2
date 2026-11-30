process.env.NODE_ENV = 'test';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const config = require('../src/config');
const { createApp } = require('../src/app');
const { signToken } = require('../src/middleware/auth');

let server;
let base;

before(() => {
  server = createApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => new Promise((resolve) => server.close(resolve)));

test('health reports 503 while the database is not connected', async () => {
  const res = await fetch(`${base}/api/health`);
  assert.equal(res.status, 503);
  assert.equal((await res.json()).status, 'degraded');
});

test('protected routes reject missing and malformed tokens', async () => {
  const none = await fetch(`${base}/api/auth/me`);
  assert.equal(none.status, 401);

  const malformed = await fetch(`${base}/api/auth/me`, {
    headers: { Authorization: 'Bearer not-a-jwt' },
  });
  assert.equal(malformed.status, 401);
});

test('unknown routes return a JSON 404', async () => {
  const res = await fetch(`${base}/api/does-not-exist`);
  assert.equal(res.status, 404);
  assert.match((await res.json()).message, /not found/);
});

test('signToken issues a token carrying the user id and role', () => {
  const token = signToken({ id: '64f0c0ffee0000000000abcd', role: 'admin' });
  const payload = jwt.verify(token, config.jwtSecret);
  assert.equal(payload.sub, '64f0c0ffee0000000000abcd');
  assert.equal(payload.role, 'admin');
});
