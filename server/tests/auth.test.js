
import { test } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { authenticate } from '../src/middleware/auth.js';

const secret = 'test_secret_key_that_is_longer_than_32_chars';
process.env.JWT_SECRET = secret;

function createMocks(token) {
  const req = {
    headers: token
      ? { authorization: `Bearer ${token}` }
      : {}
  };

  const res = {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    }
  };

  let nextCalled = false;

  function next() {
    nextCalled = true;
  }

  return { req, res, next, getNextCalled: () => nextCalled };
}

test('rejects requests without an authorization header', () => {
  const { req, res, next, getNextCalled } = createMocks();

  authenticate(req, res, next);

  assert.equal(res.statusCode, 401);
  assert.equal(getNextCalled(), false);
});

test('rejects tokens with an invalid signature', () => {
  const token = jwt.sign(
    { sub: 'user-123' },
    'a_different_secret_key_longer_than_32_chars',
    { expiresIn: '1h' }
  );

  const { req, res, next, getNextCalled } = createMocks(token);

  authenticate(req, res, next);

  assert.equal(res.statusCode, 401);
  assert.equal(getNextCalled(), false);
});

test('rejects expired tokens', () => {
  const token = jwt.sign(
    { sub: 'user-123' },
    secret,
    { expiresIn: -1 }
  );

  const { req, res, next, getNextCalled } = createMocks(token);

  authenticate(req, res, next);

  assert.equal(res.statusCode, 401);
  assert.equal(getNextCalled(), false);
});

test('accepts a valid token and sets the authenticated user', () => {
  const token = jwt.sign(
    { sub: 'user-123' },
    secret,
    { expiresIn: '1h' }
  );

  const { req, res, next, getNextCalled } = createMocks(token);

  authenticate(req, res, next);

  assert.deepEqual(req.user, { id: 'user-123' });
  assert.equal(getNextCalled(), true);
});
