'use strict';

const STATUS = {
  0: '未开始',
  1: '上半场',
  2: '中场休息',
  3: '下半场',
  4: '已结束',
  5: '取消',
  6: '延期',
  7: '腰斩',
  8: '中断',
  9: '待定',
  10: '加时赛开始',
  11: '加时结束',
  12: '点球开始',
  13: '点球结束'
};

const LIVE_STATUSES = new Set(['1', '2', '3', '10', '12']);
const ENDED_STATUSES = new Set(['4', '11', '13']);
const ABNORMAL_STATUSES = new Set(['5', '6', '7', '8']);

const state = {
  today: getShanghaiDateKey(),
  date: getShanghaiDateKey(),
  matches: [],
  source: { name: 'mock', label: '本地演示', mode: 'demo' },
  statusFilter: 'all',
  leagueFilter: 'all',
  loading: true,
  refreshing: false,
  error: null,
  lastUpdated: null,
  requestId: 0,
  requestInFlight: false,
  cards: new Map(),
  detailOpen: false,
  detailMatch: null,
  detail: null,
  detailError: null,
  detailRequestId: 0,
  detailPushed: false,
  lastFocused: null
};

const refs = {
  sourcePill: document.querySelector('#sourcePill'),
  sourceLabel: document.querySelector('#sourceLabel'),
  refreshButton: document.querySelector('#refreshButton'),
  heroDate: document.querySelector('#heroDate'),
  dateRangeLabel: document.querySelector('#dateRangeLabel'),
  dateTabs: document.querySelector('#dateTabs'),
  statusFilters: document.querySelector('#statusFilters'),
  leagueSelect: document.querySelector('#leagueSelect'),
  matchTotal: document.querySelector('#matchTotal'),
  matchList: document.querySelector('#matchList'),
  skeletonList: document.querySelector('#skeletonList'),
  emptyState: document.querySelector('#emptyState'),
  errorState: document.querySelector('#errorState'),
  errorMessage: document.querySelector('#errorMessage'),
  inlineAlert: document.querySelector('#inlineAlert'),
  inlineAlertText: document.querySelector('#inlineAlertText'),
  clearFilters: document.querySelector('#clearFilters'),
  retryButton: document.querySelector('#retryButton'),
  retryInline: document.querySelector('#retryInline'),
  liveCount: document.querySelector('#liveCount'),
  matchCount: document.querySelector('#matchCount'),
  syncIndicator: document.querySelector('#syncIndicator'),
  updatedLabel: document.querySelector('#updatedLabel'),
  sourceDescription: document.querySelector('#sourceDescription'),
  demoBadge: document.querySelector('#demoBadge'),
  detailOverlay: document.querySelector('#detailOverlay'),
  detailBackdrop: document.querySelector('#detailBackdrop'),
  detailSheet: document.querySelector('#detailSheet'),
  closeDetailButton: document.querySelector('#closeDetailButton'),
  detailLeague: document.querySelector('#detailLeague'),
  detailTitle: document.querySelector('#detailTitle'),
  detailSkeleton: document.querySelector('#detailSkeleton'),
  detailError: document.querySelector('#detailError'),
  retryDetail: document.querySelector('#retryDetail'),
  detailContent: document.querySelector('#detailContent'),
  detailHero: document.querySelector('#detailHero'),
  detailTabs: document.querySelector('#detailTabs'),
  overviewPane: document.querySelector('#overviewPane'),
  commentsPane: document.querySelector('#commentsPane'),
  historyPane: document.querySelector('#historyPane'),
  toast: document.querySelector('#toast')
};

let toastTimer = null;

function getShanghaiDateKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function shiftDate(dateKey, amount) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + amount, 12));
  return shifted.toISOString().slice(0, 10);
}

function daysBetween(left, right) {
  return Math.round((Date.parse(`${left}T12:00:00Z`) - Date.parse(`${right}T12:00:00Z`)) / 86400000);
}

function formatDateLabel(dateKey) {
  const [, month, day] = dateKey.split('-').map(Number);
  return `${month}月${day}日`;
}

function relativeDayLabel(offset) {
  return ({ '-2': '前天', '-1': '昨天', 0: '今天', 1: '明天', 2: '后天' })[String(offset)] || formatDateLabel(state.date);
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '\u0026amp;')
    .replaceAll('<', '\u003clt;')
    .replaceAll('>', '\u003egt;')
    .replaceAll('"', '\u0022quot;')
    .replaceAll("'", '\u0026#039;');
}

function safeUrl(value) {
  const url = String(value || '').trim();
  if (url.startsWith('/') && !url.startsWith('//')) return url;
  try {
    const parsed = new URL(url);
    return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : '';
  } catch {
    return '';
  }
}

function safeColor(value) {
  return /^#[0-9a-f]{3,8}$/i.test(String(value || '')) ? value : '#7c8cff';
}

function statusCategory(status) {
  if (LIVE_STATUSES.has(String(status))) return 'live';
  if (ENDED_STATUSES.has(String(status))) return 'ended';
  if (ABNORMAL_STATUSES.has(String(status))) return 'abnormal';
  return 'upcoming';
}

function statusText(match) {
  if (match.minute && LIVE_STATUSES.has(String(match.status))) return match.minute;
  return match.statusText || STATUS[String(match.status)] || '状态未知';
}

function formatUpdatedTime(value) {
  if (!value) return '尚未更新';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '刚刚更新';
  return `更新于 ${date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })}`;
}

function renderDateTabs() {
  refs.dateTabs.innerHTML = '';
  for (let offset = -2; offset <= 2; offset += 1) {
    const date = shiftDate(state.today, offset);
    const button = document.createElement('button');
    button.className = 'date-tab';
    button.type = 'button';
    button.dataset.date = date;
    button.setAttribute('role', 'tab');
    button.innerHTML = `<strong>${relativeDayLabel(offset)}</strong><small>${formatDateLabel(date)}</small>`;
    button.addEventListener('click', () => loadDate(date));
    refs.dateTabs.append(button);
  }

  const first = shiftDate(state.today, -2);
  const last = shiftDate(state.today, 2);
  refs.dateRangeLabel.textContent = `${formatDateLabel(first)} — ${formatDateLabel(last)}`;
  updateDateControls();
}

function updateDateControls() {
  const offset = daysBetween(state.today, state.date);
  refs.dateTabs.querySelectorAll('.date-tab').forEach((button) => {
    const active = button.dataset.date === state.date;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-selected', String(active));
  });
  refs.heroDate.textContent = `${relativeDayLabel(offset)} · ${formatDateLabel(state.date)}`;
}

function updateSource(source) {
  state.source = source || state.source;
  refs.sourceLabel.textContent = state.source.mode === 'live' ? '实时数据' : '演示数据';
  refs.sourcePill.dataset.mode = state.source.mode || 'demo';
  refs.demoBadge.hidden = state.source.mode !== 'demo';
  refs.sourceDescription.textContent = state.loading
    ? '正在获取比分数据'
    : `${state.source.label} · 每 30 秒自动刷新`;
}

function updateSyncState() {
  refs.refreshButton.classList.toggle('is-loading', state.refreshing);
  refs.refreshButton.disabled = state.refreshing;
  refs.syncIndicator.classList.toggle('is-loading', state.loading || state.refreshing);
  refs.syncIndicator.classList.toggle('is-error', Boolean(state.error));
  refs.updatedLabel.textContent = state.loading
    ? '正在加载'
    : state.error
      ? '连接中断'
      : formatUpdatedTime(state.lastUpdated);
  updateSource(state.source);
}

function renderStatePanels() {
  refs.skeletonList.hidden = !state.loading;
  refs.skeletonList.setAttribute('aria-busy', String(state.loading));

  const hasVisibleMatches = Boolean(document.querySelector('.match-card:not([hidden])'));
  refs.emptyState.hidden = state.loading || Boolean(state.error) || hasVisibleMatches;
  refs.errorState.hidden = state.loading || !state.error || state.matches.length > 0;
  refs.inlineAlert.hidden = !state.error || state.matches.length === 0;

  if (state.error && state.matches.length > 0) {
    refs.inlineAlertText.textContent = '刷新失败，正在显示上次的数据';
  }
}

function visibleMatches() {
  return state.matches.filter((match) => {
    const statusMatch = state.statusFilter === 'all' || statusCategory(match.status) === state.statusFilter;
    const leagueMatch = state.leagueFilter === 'all' || match.league?.name === state.leagueFilter;
    return statusMatch && leagueMatch;
  });
}

function updateLeagueOptions() {
  const leagues = [...new Set(state.matches.map((match) => match.league?.name).filter(Boolean))];
  if (state.leagueFilter !== 'all' && !leagues.includes(state.leagueFilter)) {
    state.leagueFilter = 'all';
  }
  const signature = leagues.join('|');
  if (refs.leagueSelect.dataset.signature === signature) return;
  refs.leagueSelect.dataset.signature = signature;
  refs.leagueSelect.innerHTML = '<option value="all">全部联赛</option>';
  leagues.forEach((league) => {
    const option = document.createElement('option');
    option.value = league;
    option.textContent = league;
    refs.leagueSelect.append(option);
  });
  refs.leagueSelect.value = state.leagueFilter;
}

function createMatchCard() {
  const card = document.createElement('article');
  card.className = 'match-card glass';
  card.tabIndex = 0;
  card.setAttribute('role', 'button');
  card.innerHTML = `
    <div class="match-card__top">
      <span class="league-name"><span class="league-dot"></span><span data-field="league"></span></span>
      <span class="match-meta">
        <time class="match-time" data-field="time"></time>
        <span class="status-badge" data-field="status"></span>
      </span>
    </div>
    <div class="match-card__body">
      <div class="team team--home">
        <span class="team-logo-wrap">
          <img class="team-logo" alt="" data-field="home-logo" />
          <span class="team-logo-fallback" data-field="home-fallback" hidden></span>
        </span>
        <span class="team-name" data-field="home-name"></span>
      </div>
      <div class="score-box">
        <span class="score-value" data-field="score">VS</span>
        <span class="score-state" data-field="score-state"></span>
      </div>
      <div class="team team--away">
        <span class="team-logo-wrap">
          <img class="team-logo" alt="" data-field="away-logo" />
          <span class="team-logo-fallback" data-field="away-fallback" hidden></span>
        </span>
        <span class="team-name" data-field="away-name"></span>
      </div>
    </div>
    <div class="match-card__bottom">
      <span class="round-text" data-field="round"></span>
      <span class="detail-link">查看详情
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"></path></svg>
      </span>
    </div>`;

  const open = () => {
    const match = state.matches.find((item) => item.id === card.dataset.id);
    if (match) openDetail(match);
  };
  card.addEventListener('click', open);
  card.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      open();
    }
  });
  return card;
}

function updateTeamVisual(card, prefix, team) {
  const image = card.querySelector(`[data-field="${prefix}-logo"]`);
  const fallback = card.querySelector(`[data-field="${prefix}-fallback"]`);
  const logo = safeUrl(team?.logo);
  fallback.textContent = team?.shortName || team?.name?.slice(0, 3) || '球';
  if (!logo) {
    image.hidden = true;
    fallback.hidden = false;
    return;
  }
  if (image.dataset.src !== logo) {
    image.dataset.src = logo;
    image.hidden = false;
    fallback.hidden = true;
    image.src = logo;
    image.alt = `${team?.name || ''} 队徽`;
  }
}

function updateMatchCard(card, match) {
  card.dataset.id = match.id;
  card.style.setProperty('--league-color', safeColor(match.league?.color));
  card.querySelector('[data-field="league"]').textContent = match.league?.name || '赛事';
  card.querySelector('[data-field="time"]').textContent = match.kickoffText || '--:--';

  const badge = card.querySelector('[data-field="status"]');
  badge.textContent = STATUS[String(match.status)] || match.statusText || '状态未知';
  badge.dataset.status = statusCategory(match.status);

  card.querySelector('[data-field="home-name"]').textContent = match.home?.name || '主队';
  card.querySelector('[data-field="away-name"]').textContent = match.away?.name || '客队';
  updateTeamVisual(card, 'home', match.home);
  updateTeamVisual(card, 'away', match.away);

  const homeScore = match.home?.score;
  const awayScore = match.away?.score;
  const hasScore = Number.isFinite(homeScore) && Number.isFinite(awayScore);
  const score = card.querySelector('[data-field="score"]');
  score.textContent = hasScore ? `${homeScore} : ${awayScore}` : 'VS';
  score.classList.toggle('is-pending', !hasScore);
  card.querySelector('[data-field="score-state"]').textContent = statusText(match);
  card.querySelector('[data-field="round"]').textContent = match.round || match.venue || '';
}

function renderMatches() {
  updateLeagueOptions();
  const matches = visibleMatches();
  const activeIds = new Set(matches.map((match) => match.id));

  for (const [id, card] of state.cards) {
    if (!activeIds.has(id)) {
      card.remove();
      state.cards.delete(id);
    }
  }

  matches.forEach((match) => {
    let card = state.cards.get(match.id);
    if (!card) {
      card = createMatchCard();
      state.cards.set(match.id, card);
    }
    updateMatchCard(card, match);
    refs.matchList.append(card);
  });

  refs.matchTotal.textContent = `${matches.length} 场`;
  const live = state.matches.filter((match) => LIVE_STATUSES.has(String(match.status))).length;
  refs.liveCount.textContent = String(live);
  refs.matchCount.textContent = String(state.matches.length);
  renderStatePanels();
}

function showToast(message) {
  refs.toast.textContent = message;
  refs.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    refs.toast.hidden = true;
  }, 3200);
}

async function fetchMatches({ silent = false } = {}) {
  if (state.requestInFlight) return;
  const requestId = ++state.requestId;
  state.requestInFlight = true;
  if (!silent && state.matches.length === 0) {
    state.loading = true;
    state.error = null;
  } else {
    state.refreshing = true;
  }
  updateSyncState();
  renderStatePanels();

  try {
    const response = await fetch(`/api/matches?date=${encodeURIComponent(state.date)}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store'
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(payload.error || `HTTP ${response.status}`);
    }
    if (requestId !== state.requestId) return;

    state.matches = Array.isArray(payload.matches) ? payload.matches : [];
    state.source = payload.source || state.source;
    state.lastUpdated = payload.updatedAt;
    state.error = null;
    state.loading = false;
    state.refreshing = false;
    renderMatches();
    updateSyncState();
  } catch (error) {
    if (requestId !== state.requestId) return;
    state.loading = false;
    state.refreshing = false;
    state.error = error.message || '网络连接失败';
    refs.errorMessage.textContent = state.matches.length
      ? '网络连接失败，当前仍显示上次成功获取的数据。'
      : '网络开小差了，请检查连接后重试。';
    renderStatePanels();
    updateSyncState();
    if (state.matches.length > 0) showToast('刷新失败，正在显示上次的数据');
  } finally {
    if (requestId === state.requestId) {
      state.requestInFlight = false;
    }
  }
}

async function loadDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
  if (state.date === date && state.matches.length > 0) {
    fetchMatches({ silent: true });
    return;
  }

  state.date = date;
  state.matches = [];
  state.error = null;
  state.loading = true;
  state.refreshing = false;
  state.lastUpdated = null;
  state.cards.forEach((card) => card.remove());
  state.cards.clear();
  updateDateControls();
  renderMatches();
  updateSyncState();
  await fetchMatches();
}

function renderDetailHeader(match) {
  refs.detailLeague.textContent = `${match.league?.name || '赛事'} · ${match.round || '比赛详情'}`;
  refs.detailTitle.textContent = `${match.home?.name || '主队'} vs ${match.away?.name || '客队'}`;
}

function renderDetailTeamLogo(team) {
  const logo = safeUrl(team?.logo);
  const fallback = escapeHtml(team?.shortName || team?.name?.slice(0, 3) || '球');
  if (!logo) {
    return `<span class="detail-team__logo detail-team__fallback">${fallback}</span>`;
  }
  return `
    <img class="detail-team__logo" data-detail-logo src="${escapeHtml(logo)}" alt="${escapeHtml(team?.name || '球队')} 队徽" />
    <span class="detail-team__logo detail-team__fallback" hidden>${fallback}</span>`;
}

function renderDetailHero(match) {
  const homeScore = match.home?.score;
  const awayScore = match.away?.score;
  const hasScore = Number.isFinite(homeScore) && Number.isFinite(awayScore);

  refs.detailHero.innerHTML = `
    <div class="detail-matchup">
      <div class="detail-team">
        ${renderDetailTeamLogo(match.home)}
        <span class="detail-team__name">${escapeHtml(match.home?.name || '主队')}</span>
      </div>
      <div class="detail-score">
        <span class="detail-score__value ${hasScore ? '' : 'is-pending'}">${hasScore ? `${homeScore} : ${awayScore}` : 'VS'}</span>
        <span class="detail-score__status">${escapeHtml(statusText(match))}</span>
      </div>
      <div class="detail-team">
        ${renderDetailTeamLogo(match.away)}
        <span class="detail-team__name">${escapeHtml(match.away?.name || '客队')}</span>
      </div>
    </div>`;

  refs.detailHero.querySelectorAll('img[data-detail-logo]').forEach((image) => {
    image.addEventListener('error', () => {
      image.hidden = true;
      const fallback = image.nextElementSibling;
      if (fallback) fallback.hidden = false;
    }, { once: true });
  });
}

function renderOverview(detail) {
  const overview = detail.overview || {};
  const stats = Array.isArray(detail.stats) ? detail.stats : [];
  const timeline = Array.isArray(detail.timeline) ? detail.timeline : [];
  const lineup = detail.lineup || {};

  const statsHtml = stats.length
    ? stats.map((stat) => {
        const home = Math.max(0, Number(stat.home) || 0);
        const away = Math.max(0, Number(stat.away) || 0);
        const total = home + away || 1;
        const homeWidth = Math.round((home / total) * 100);
        const awayWidth = Math.max(0, 100 - homeWidth);
        return `
          <div class="stat-row">
            <span class="stat-row__value">${escapeHtml(home)}</span>
            <div>
              <div class="stat-row__label">${escapeHtml(stat.label || '数据')}</div>
              <div class="stat-bar">
                <span class="stat-bar__home" style="width:${homeWidth}%"></span>
                <span class="stat-bar__away" style="width:${awayWidth}%"></span>
              </div>
            </div>
            <span class="stat-row__value">${escapeHtml(away)}</span>
          </div>`;
      }).join('')
    : '<p class="detail-section__title">暂无技术统计</p>';

  const timelineHtml = timeline.length
    ? `<div class="timeline">${timeline.map((item) => `
        <div class="timeline-item" data-type="${escapeHtml(item.type || 'period')}">
          <span class="timeline-item__minute">${escapeHtml(item.minute || '')}</span>
          <span class="timeline-item__dot"></span>
          <span class="timeline-item__text">${escapeHtml(item.text || '')}</span>
        </div>`).join('')}</div>`
    : '<p class="detail-section__title">暂无事件记录</p>';

  const lineupHtml = lineup.home || lineup.away
    ? `<div class="lineup-grid">
        ${renderLineupCard('主队阵容', lineup.home)}
        ${renderLineupCard('客队阵容', lineup.away)}
      </div>`
    : '<p class="detail-section__title">暂无阵容信息</p>';

  refs.overviewPane.innerHTML = `
    <section class="detail-section">
      <h3 class="detail-section__title">比赛信息 <small>${escapeHtml(detail.match?.venue || '')}</small></h3>
      <div class="info-grid">
        <div class="info-tile"><span>比赛场地</span><strong>${escapeHtml(detail.match?.venue || '待定')}</strong></div>
        <div class="info-tile"><span>比赛轮次</span><strong>${escapeHtml(detail.match?.round || '待定')}</strong></div>
        <div class="info-tile"><span>主裁判</span><strong>${escapeHtml(overview.referee || '待定')}</strong></div>
        <div class="info-tile"><span>现场天气</span><strong>${escapeHtml(overview.weather || '待定')}</strong></div>
      </div>
    </section>
    <section class="detail-section">
      <h3 class="detail-section__title">技术统计 <small>实时</small></h3>
      ${statsHtml}
    </section>
    <section class="detail-section">
      <h3 class="detail-section__title">比赛进程</h3>
      ${timelineHtml}
    </section>
    <section class="detail-section">
      <h3 class="detail-section__title">阵容</h3>
      ${lineupHtml}
    </section>`;
}

function renderLineupCard(title, players = []) {
  const items = Array.isArray(players) && players.length
    ? players.map((player) => `<li>${escapeHtml(player)}</li>`).join('')
    : '<li>暂无阵容信息</li>';
  return `<div class="lineup-card"><h4>${escapeHtml(title)}</h4><ul>${items}</ul></div>`;
}

function renderComments(detail) {
  const comments = Array.isArray(detail.comments) ? detail.comments : [];
  if (!comments.length) {
    refs.commentsPane.innerHTML = '<div class="state-panel"><h3>还没有评论</h3><p>成为第一个分享球况的人。</p></div>';
    return;
  }
  refs.commentsPane.innerHTML = `<div class="comment-list">${comments.map((comment) => `
    <article class="comment">
      <span class="comment__avatar">${escapeHtml(comment.avatarText || comment.author?.slice(0, 1) || '球')}</span>
      <div>
        <div class="comment__head">
          <span class="comment__author">${escapeHtml(comment.author || '匿名球迷')}</span>
          <span class="comment__time">${escapeHtml(comment.time || '')}</span>
        </div>
        <p class="comment__content">${escapeHtml(comment.content || '')}</p>
        <span class="comment__likes">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 5.7a5.4 5.4 0 0 0-7.6 0L12 6.9l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6L12 22l8.8-8.7a5.4 5.4 0 0 0 0-7.6Z"></path></svg>
          ${escapeHtml(Number(comment.likes) || 0)}
        </span>
      </div>
    </article>`).join('')}</div>`;
}

function renderHistory(detail) {
  const history = Array.isArray(detail.history) ? detail.history : [];
  if (!history.length) {
    refs.historyPane.innerHTML = '<div class="state-panel"><h3>暂无交锋记录</h3><p>接口暂未提供历史数据。</p></div>';
    return;
  }
  refs.historyPane.innerHTML = `<div class="history-table">${history.map((item) => `
    <div class="history-row">
      <span class="history-row__date">${escapeHtml(item.date || '')}</span>
      <div class="history-row__teams">
        <span>${escapeHtml(item.home || '')} <b>${escapeHtml(Number(item.homeScore) || 0)}</b> : <b>${escapeHtml(Number(item.awayScore) || 0)}</b> ${escapeHtml(item.away || '')}</span>
        <span class="history-row__competition">${escapeHtml(item.competition || '')}</span>
      </div>
      <span class="history-row__score">${escapeHtml(item.result || '')}</span>
    </div>`).join('')}</div>`;
}

function renderDetail(detail) {
  state.detail = detail;
  refs.detailSkeleton.hidden = true;
  refs.detailError.hidden = true;
  refs.detailContent.hidden = false;
  renderDetailHeader(detail.match || state.detailMatch);
  renderDetailHero(detail.match || state.detailMatch);
  renderOverview(detail);
  renderComments(detail);
  renderHistory(detail);
}

async function loadDetail(match, { silent = false } = {}) {
  const requestId = ++state.detailRequestId;
  if (!silent) {
    refs.detailSkeleton.hidden = false;
    refs.detailError.hidden = true;
    refs.detailContent.hidden = true;
  }
  try {
    const response = await fetch(
      `/api/matches/${encodeURIComponent(match.date)}/${encodeURIComponent(match.id)}`,
      { headers: { Accept: 'application/json' }, cache: 'no-store' }
    );
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(payload.error || `HTTP ${response.status}`);
    }
    if (requestId !== state.detailRequestId || !state.detailOpen) return;
    renderDetail(payload);
  } catch (error) {
    if (requestId !== state.detailRequestId || !state.detailOpen) return;
    state.detailError = error.message || '详情加载失败';
    refs.detailSkeleton.hidden = true;
    refs.detailContent.hidden = true;
    refs.detailError.hidden = false;
  }
}

function openDetail(match, { push = true } = {}) {
  if (!state.detailOpen) {
    state.lastFocused = document.activeElement;
  }
  state.detailOpen = true;
  state.detailMatch = match;
  state.detail = null;
  state.detailError = null;
  renderDetailHeader(match);
  refs.detailOverlay.classList.add('is-open');
  refs.detailOverlay.setAttribute('aria-hidden', 'false');
  document.body.classList.add('detail-open');
  loadDetail(match);

  if (push && !state.detailPushed) {
    const params = new URLSearchParams({ match: match.id, date: match.date });
    history.pushState({ whistleDetail: true }, '', `${location.pathname}${location.search}#${params.toString()}`);
    state.detailPushed = true;
  }
  setTimeout(() => refs.closeDetailButton.focus({ preventScroll: true }), 120);
}

function hideDetail() {
  state.detailOpen = false;
  state.detailPushed = false;
  state.detailRequestId += 1;
  refs.detailOverlay.classList.remove('is-open');
  refs.detailOverlay.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('detail-open');
  if (state.lastFocused && typeof state.lastFocused.focus === 'function') {
    state.lastFocused.focus({ preventScroll: true });
  }
}

function closeDetail() {
  if (state.detailPushed) {
    history.back();
  } else {
    hideDetail();
  }
}

function setDetailTab(tab) {
  refs.detailTabs.querySelectorAll('button').forEach((button) => {
    const active = button.dataset.tab === tab;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-selected', String(active));
  });
  document.querySelectorAll('.detail-pane').forEach((pane) => {
    pane.classList.toggle('is-active', pane.dataset.pane === tab);
  });
}

function clearFilters() {
  state.statusFilter = 'all';
  state.leagueFilter = 'all';
  refs.leagueSelect.value = 'all';
  refs.statusFilters.querySelectorAll('.filter-chip').forEach((button) => {
    const active = button.dataset.status === 'all';
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  renderMatches();
}

function bindEvents() {
  refs.refreshButton.addEventListener('click', async () => {
    await fetchMatches({ silent: true });
    if (state.detailOpen && state.detailMatch) {
      loadDetail(state.detailMatch, { silent: true });
    }
  });

  refs.statusFilters.addEventListener('click', (event) => {
    const button = event.target.closest('.filter-chip');
    if (!button) return;
    state.statusFilter = button.dataset.status;
    refs.statusFilters.querySelectorAll('.filter-chip').forEach((item) => {
      const active = item === button;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    renderMatches();
  });

  refs.leagueSelect.addEventListener('change', () => {
    state.leagueFilter = refs.leagueSelect.value;
    renderMatches();
  });

  refs.clearFilters.addEventListener('click', clearFilters);
  refs.retryButton.addEventListener('click', () => loadDate(state.date));
  refs.retryInline.addEventListener('click', () => fetchMatches({ silent: true }));
  refs.closeDetailButton.addEventListener('click', closeDetail);
  refs.detailBackdrop.addEventListener('click', closeDetail);
  refs.retryDetail.addEventListener('click', () => state.detailMatch && loadDetail(state.detailMatch));

  refs.detailTabs.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-tab]');
    if (button) setDetailTab(button.dataset.tab);
  });

  window.addEventListener('popstate', () => {
    if (state.detailOpen) hideDetail();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && state.detailOpen) closeDetail();
  });

  window.addEventListener('online', () => {
    showToast('网络已恢复，正在同步比分');
    fetchMatches({ silent: true });
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    const updatedAt = state.lastUpdated ? Date.parse(state.lastUpdated) : 0;
    if (!updatedAt || Date.now() - updatedAt > 20_000) {
      fetchMatches({ silent: true });
    }
  });
}

async function init() {
  const hashParams = new URLSearchParams(location.hash.replace(/^#/, ''));
  const hashDate = hashParams.get('date');
  const hashMatch = hashParams.get('match');
  if (hashDate && /^\d{4}-\d{2}-\d{2}$/.test(hashDate)) {
    state.date = hashDate;
  }

  renderDateTabs();
  bindEvents();
  updateSyncState();
  await loadDate(state.date);

  if (hashMatch) {
    const match = state.matches.find((item) => item.id === hashMatch);
    if (match) openDetail(match, { push: false });
  }

  setInterval(() => {
    if (document.visibilityState === 'visible') {
      fetchMatches({ silent: true });
      if (state.detailOpen && state.detailMatch) {
        loadDetail(state.detailMatch, { silent: true });
      }
    }
  }, 30_000);
}

init();
