import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mockProvider } from '../server/data/providers/mock.js';

test('模拟数据源遵循统一比赛字段契约', async () => {
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
  const matches = await mockProvider.getMatches(today);

  assert.ok(matches.length > 0);
  for (const match of matches) {
    assert.match(match.id, /^mock-\d{4}-\d{2}-\d{2}-\d+$/);
    assert.equal(match.date, today);
    assert.ok(match.league.name);
    assert.ok(match.home.name);
    assert.ok(match.away.name);
    assert.ok(match.home.logo.startsWith('/assets/teams/'));
    assert.ok(match.away.logo.startsWith('/assets/teams/'));
  }
});
