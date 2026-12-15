import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldExpireSession } from '../src/lib/apiUnauthorizedPolicy.js';

test('credential failures do not expire the session', () => {
  for (const url of [
    '/api/auth/login',
    '/api/auth/register',
    '/api/auth/forgot-password',
  ]) {
    assert.equal(shouldExpireSession(401, url), false, url);
  }
});

test('unauthorized protected requests expire the session', () => {
  assert.equal(shouldExpireSession(401, '/api/auth/me'), true);
  assert.equal(shouldExpireSession(401, '/api/auth/change-password', 'Invalid or expired token'), true);
  assert.equal(shouldExpireSession(401, '/api/auth/change-password', 'Current password is incorrect'), false);
  assert.equal(shouldExpireSession(401, '/api/surveys/123'), true);
});

test('public endpoints and non-unauthorized responses do not expire the session', () => {
  assert.equal(shouldExpireSession(401, '/api/public/survey/example'), false);
  assert.equal(shouldExpireSession(403, '/api/surveys/123'), false);
  assert.equal(shouldExpireSession(500, '/api/surveys/123'), false);
  assert.equal(shouldExpireSession(401, undefined), false);
});
