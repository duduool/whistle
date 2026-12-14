import test from 'node:test';
import assert from 'node:assert/strict';
import { handler } from '../server/lambda.js';

const event = (rawPath, rawQueryString = '') => ({
  rawPath,
  rawQueryString,
  headers: {},
  requestContext: { http: { method: 'GET' } }
});

test('Lambda 入口返回健康检查和比赛列表', async () => {
  const health = await handler(event('/api/health'));
  assert.equal(health.statusCode, 200);
  assert.equal(JSON.parse(health.body).ok, true);

  const matches = await handler(event('/api/matches', 'date=2026-12-14'));
  assert.equal(matches.statusCode, 200);
  assert.ok(Array.isArray(JSON.parse(matches.body).matches));

  const missing = await handler(event('/api/nope'));
  assert.equal(missing.statusCode, 404);
});
