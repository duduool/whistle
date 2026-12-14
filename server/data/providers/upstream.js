function requireBaseUrl() {
  const baseUrl = process.env.SCORE_API_BASE_URL;
  if (!baseUrl) {
    throw new Error('未配置 SCORE_API_BASE_URL');
  }
  return baseUrl.replace(/\/$/, '');
}

function normalizeMatches(payload) {
  const matches = payload?.matches || payload?.data?.matches || payload?.data || [];
  if (!Array.isArray(matches)) {
    throw new Error('上游接口未返回 matches 数组');
  }
  return matches;
}

export function createUpstreamProvider({ fetchImpl = fetch } = {}) {
  return {
    name: 'upstream',
    label: '上游实时接口',
    mode: 'live',
    async getMatches(date) {
      const response = await fetchImpl(`${requireBaseUrl()}/matches?date=${encodeURIComponent(date)}`, {
        headers: buildHeaders(),
        signal: AbortSignal.timeout(8000)
      });
      if (!response.ok) {
        throw new Error(`上游接口返回 HTTP ${response.status}`);
      }
      return normalizeMatches(await response.json());
    },
    async getDetail(date, id) {
      const response = await fetchImpl(
        `${requireBaseUrl()}/matches/${encodeURIComponent(date)}/${encodeURIComponent(id)}`,
        {
          headers: buildHeaders(),
          signal: AbortSignal.timeout(8000)
        }
      );
      if (!response.ok) {
        throw new Error(`上游接口返回 HTTP ${response.status}`);
      }
      const payload = await response.json();
      return payload?.data && typeof payload.data === 'object' ? payload.data : payload;
    }
  };
}

function buildHeaders() {
  const headers = { Accept: 'application/json' };
  if (process.env.SCORE_API_TOKEN) {
    headers.Authorization = `Bearer ${process.env.SCORE_API_TOKEN}`;
  }
  return headers;
}
