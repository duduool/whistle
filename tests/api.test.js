import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createApp } from '../server/app.js';

let server;
let baseUrl;

before(async () => {
  const app = createApp();
  server = app.server;
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test('健康检查返回当前数据源信息', async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  const payload = await response.json();

  assert.equal(response.status, 200);
  assert.equal(payload.ok, true);
  assert.equal(payload.provider.name, 'mock');
  assert.match(payload.today, /^\d{4}-\d{2}-\d{2}$/);
});

test('比赛接口按日期返回标准化比分列表', async () => {
  const metaResponse = await fetch(`${baseUrl}/api/meta`);
  const meta = await metaResponse.json();
  const response = await fetch(`${baseUrl}/api/matches?date=${meta.today}`);
  const payload = await response.json();

  assert.equal(response.status, 200);
  assert.equal(payload.date, meta.today);
  assert.equal(payload.source.mode, 'demo');
  assert.ok(payload.matches.length >= 5);

  const liveMatch = payload.matches.find((match) => ['1', '2', '3'].includes(String(match.status)));
  assert.ok(liveMatch, '当天应至少包含一场进行中的比赛');
  assert.equal(liveMatch.home.logo.startsWith('/assets/teams/'), true);
  assert.equal(typeof liveMatch.kickoff, 'string');
  assert.ok(['0', '1', '2', '3', '4', '6', '9'].includes(String(liveMatch.status)));
});

test('相邻日期同样有数据，非法日期返回 400', async () => {
  const meta = await (await fetch(`${baseUrl}/api/meta`)).json();
  const yesterday = new Date(`${meta.today}T12:00:00Z`);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const yesterdayKey = yesterday.toISOString().slice(0, 10);

  const response = await fetch(`${baseUrl}/api/matches?date=${yesterdayKey}`);
  const payload = await response.json();
  assert.equal(response.status, 200);
  assert.ok(payload.matches.length > 0);

  const invalid = await fetch(`${baseUrl}/api/matches?date=not-a-date`);
  assert.equal(invalid.status, 400);
});

test('比赛详情包含评论、历史交锋和统计', async () => {
  const meta = await (await fetch(`${baseUrl}/api/meta`)).json();
  const listPayload = await (await fetch(`${baseUrl}/api/matches?date=${meta.today}`)).json();
  const match = listPayload.matches[0];

  const response = await fetch(`${baseUrl}/api/matches/${meta.today}/${match.id}`);
  const payload = await response.json();

  assert.equal(response.status, 200);
  assert.equal(payload.id, match.id);
  assert.equal(payload.match.id, match.id);
  assert.ok(Array.isArray(payload.comments));
  assert.ok(payload.comments.length > 0);
  assert.ok(Array.isArray(payload.history));
  assert.ok(payload.history.length > 0);
  assert.ok(Array.isArray(payload.stats));
});

test('静态页面和接口不存在时返回正确状态', async () => {
  const page = await fetch(`${baseUrl}/`);
  const html = await page.text();
  assert.equal(page.status, 200);
  assert.match(html, /Whistle · 足球比分/);

  const missing = await fetch(`${baseUrl}/api/not-found`);
  assert.equal(missing.status, 404);
});

test('并发请求会合并为一次上游读取', async () => {
  let calls = 0;
  const provider = {
    name: 'counting',
    label: '测试数据源',
    mode: 'live',
    async getMatches() {
      calls += 1;
      await new Promise((resolve) => setTimeout(resolve, 30));
      return [];
    },
    async getDetail() {
      return {};
    }
  };
  const app = createApp({ provider });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const address = app.server.address();
  const url = `http://127.0.0.1:${address.port}/api/matches?date=2026-12-14`;

  const responses = await Promise.all(Array.from({ length: 5 }, () => fetch(url)));
  assert.ok(responses.every((response) => response.status === 200));
  assert.equal(calls, 1);

  await new Promise((resolve) => app.server.close(resolve));
});
