const TEAMS = {
  arsenal: { name: '阿森纳', short: 'ARS', logo: '/assets/teams/arsenal.svg' },
  chelsea: { name: '切尔西', short: 'CHE', logo: '/assets/teams/chelsea.svg' },
  liverpool: { name: '利物浦', short: 'LIV', logo: '/assets/teams/liverpool.svg' },
  manCity: { name: '曼城', short: 'MCI', logo: '/assets/teams/man-city.svg' },
  tottenham: { name: '托特纳姆', short: 'TOT', logo: '/assets/teams/tottenham.svg' },
  newcastle: { name: '纽卡斯尔', short: 'NEW', logo: '/assets/teams/newcastle.svg' },
  madrid: { name: '皇家马德里', short: 'RMA', logo: '/assets/teams/real-madrid.svg' },
  barcelona: { name: '巴塞罗那', short: 'BAR', logo: '/assets/teams/barcelona.svg' },
  atletico: { name: '马德里竞技', short: 'ATM', logo: '/assets/teams/atletico.svg' },
  inter: { name: '国际米兰', short: 'INT', logo: '/assets/teams/inter.svg' },
  milan: { name: 'AC 米兰', short: 'MIL', logo: '/assets/teams/milan.svg' },
  bayern: { name: '拜仁慕尼黑', short: 'BAY', logo: '/assets/teams/bayern.svg' }
};

const TEMPLATES = {
  '-2': [
    { league: '英格兰超级联赛', leagueShort: '英超', leagueColor: '#8b5cf6', time: '19:30', home: 'chelsea', away: 'arsenal', status: '4', homeScore: 1, awayScore: 2, venue: '斯坦福桥球场', round: '联赛第 27 轮' },
    { league: '西班牙甲级联赛', leagueShort: '西甲', leagueColor: '#fb7185', time: '22:00', home: 'madrid', away: 'barcelona', status: '4', homeScore: 2, awayScore: 2, venue: '伯纳乌球场', round: '联赛第 25 轮' },
    { league: '意大利甲级联赛', leagueShort: '意甲', leagueColor: '#38bdf8', time: '23:45', home: 'inter', away: 'milan', status: '6', homeScore: null, awayScore: null, venue: '梅阿查球场', round: '联赛第 24 轮' }
  ],
  '-1': [
    { league: '英格兰超级联赛', leagueShort: '英超', leagueColor: '#8b5cf6', time: '20:00', home: 'liverpool', away: 'newcastle', status: '4', homeScore: 3, awayScore: 1, venue: '安菲尔德球场', round: '联赛第 27 轮' },
    { league: '英格兰超级联赛', leagueShort: '英超', leagueColor: '#8b5cf6', time: '22:30', home: 'manCity', away: 'tottenham', status: '4', homeScore: 2, awayScore: 0, venue: '伊蒂哈德球场', round: '联赛第 27 轮' },
    { league: '西班牙甲级联赛', leagueShort: '西甲', leagueColor: '#fb7185', time: '23:00', home: 'atletico', away: 'barcelona', status: '6', homeScore: null, awayScore: null, venue: '大都会球场', round: '联赛第 25 轮' }
  ],
  '0': [
    { league: '英格兰超级联赛', leagueShort: '英超', leagueColor: '#8b5cf6', time: '19:30', home: 'arsenal', away: 'chelsea', status: '3', homeScore: 2, awayScore: 1, minute: '68′', venue: '酋长球场', round: '联赛第 28 轮' },
    { league: '英格兰超级联赛', leagueShort: '英超', leagueColor: '#8b5cf6', time: '20:00', home: 'newcastle', away: 'liverpool', status: '1', homeScore: 0, awayScore: 0, minute: '18′', venue: '圣詹姆斯公园球场', round: '联赛第 28 轮' },
    { league: '西班牙甲级联赛', leagueShort: '西甲', leagueColor: '#fb7185', time: '21:00', home: 'barcelona', away: 'madrid', status: '2', homeScore: 1, awayScore: 1, minute: 'HT', venue: '诺坎普球场', round: '联赛第 26 轮' },
    { league: '意大利甲级联赛', leagueShort: '意甲', leagueColor: '#38bdf8', time: '23:45', home: 'milan', away: 'inter', status: '0', homeScore: null, awayScore: null, venue: '圣西罗球场', round: '联赛第 25 轮' },
    { league: '英格兰超级联赛', leagueShort: '英超', leagueColor: '#8b5cf6', time: '15:00', home: 'tottenham', away: 'manCity', status: '0', homeScore: null, awayScore: null, venue: '热刺球场', round: '联赛第 28 轮' },
    { league: '西班牙甲级联赛', leagueShort: '西甲', leagueColor: '#fb7185', time: '18:30', home: 'atletico', away: 'barcelona', status: '9', homeScore: null, awayScore: null, venue: '大都会球场', round: '联赛第 26 轮' },
    { league: '意大利甲级联赛', leagueShort: '意甲', leagueColor: '#38bdf8', time: '03:45', home: 'bayern', away: 'inter', status: '0', homeScore: null, awayScore: null, venue: '安联球场', round: '欧冠第 2 轮' }
  ],
  '1': [
    { league: '英格兰超级联赛', leagueShort: '英超', leagueColor: '#8b5cf6', time: '19:30', home: 'chelsea', away: 'newcastle', status: '0', homeScore: null, awayScore: null, venue: '斯坦福桥球场', round: '联赛第 29 轮' },
    { league: '西班牙甲级联赛', leagueShort: '西甲', leagueColor: '#fb7185', time: '22:00', home: 'madrid', away: 'atletico', status: '0', homeScore: null, awayScore: null, venue: '伯纳乌球场', round: '联赛第 27 轮' },
    { league: '意大利甲级联赛', leagueShort: '意甲', leagueColor: '#38bdf8', time: '23:45', home: 'inter', away: 'milan', status: '0', homeScore: null, awayScore: null, venue: '梅阿查球场', round: '联赛第 26 轮' },
    { league: '德国甲级联赛', leagueShort: '德甲', leagueColor: '#f59e0b', time: '00:30', home: 'bayern', away: 'arsenal', status: '0', homeScore: null, awayScore: null, venue: '安联球场', round: '欧冠第 2 轮' }
  ],
  '2': [
    { league: '英格兰超级联赛', leagueShort: '英超', leagueColor: '#8b5cf6', time: '20:00', home: 'manCity', away: 'liverpool', status: '0', homeScore: null, awayScore: null, venue: '伊蒂哈德球场', round: '联赛第 30 轮' },
    { league: '西班牙甲级联赛', leagueShort: '西甲', leagueColor: '#fb7185', time: '22:15', home: 'barcelona', away: 'atletico', status: '0', homeScore: null, awayScore: null, venue: '诺坎普球场', round: '联赛第 28 轮' }
  ]
};

const STATUS_TEXT = {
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

function shanghaiDate(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date);
}

function addDays(dateKey, amount) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + amount, 12));
  return date.toISOString().slice(0, 10);
}

function daysFromToday(dateKey) {
  const today = shanghaiDate();
  return Math.round((Date.parse(`${dateKey}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86400000);
}

function fallbackFixtures(dateKey) {
  return [
    { league: '英格兰超级联赛', leagueShort: '英超', leagueColor: '#8b5cf6', time: '20:00', home: 'arsenal', away: 'chelsea', status: '0', homeScore: null, awayScore: null, venue: '酋长球场', round: '联赛第 31 轮' },
    { league: '西班牙甲级联赛', leagueShort: '西甲', leagueColor: '#fb7185', time: '22:30', home: 'madrid', away: 'barcelona', status: '0', homeScore: null, awayScore: null, venue: '伯纳乌球场', round: '联赛第 29 轮' }
  ].map((item) => ({ ...item, date: dateKey }));
}

function scoreFor(status, value) {
  return ['1', '2', '3', '4', '10', '11', '12', '13'].includes(String(status)) ? value : null;
}

function toMatch(item, index, dateKey) {
  const home = TEAMS[item.home];
  const away = TEAMS[item.away];
  const status = String(item.status);

  return {
    id: `mock-${dateKey}-${index + 1}`,
    date: dateKey,
    league: {
      name: item.league,
      shortName: item.leagueShort,
      color: item.leagueColor
    },
    kickoff: `${dateKey}T${item.time}:00+08:00`,
    kickoffText: item.time,
    status,
    statusText: STATUS_TEXT[status] || '状态未知',
    minute: item.minute || '',
    home: {
      name: home.name,
      shortName: home.short,
      logo: home.logo,
      score: scoreFor(status, item.homeScore)
    },
    away: {
      name: away.name,
      shortName: away.short,
      logo: away.logo,
      score: scoreFor(status, item.awayScore)
    },
    venue: item.venue,
    round: item.round
  };
}

function matchesFor(dateKey) {
  const offset = String(daysFromToday(dateKey));
  const templates = TEMPLATES[offset] || fallbackFixtures(dateKey);
  return templates.map((item, index) => toMatch(item, index, dateKey));
}

const COMMENTS = [
  {
    id: 'comment-1',
    author: '球场追风者',
    avatarText: '追',
    time: '2 分钟前',
    content: '主队这场的边路推进很流畅，临场状态比上一场好不少。',
    likes: 18
  },
  {
    id: 'comment-2',
    author: '晚风足球',
    avatarText: '风',
    time: '8 分钟前',
    content: '节奏已经起来了，下半场看主队还能不能保持压迫。',
    likes: 11
  },
  {
    id: 'comment-3',
    author: '数据控',
    avatarText: '数',
    time: '15 分钟前',
    content: '目前控球率接近 55%，场面数据更占优，先观望几分钟。',
    likes: 7
  }
];

const HISTORY = [
  { date: '2026-05-17', competition: '英格兰超级联赛', home: '阿森纳', away: '切尔西', homeScore: 2, awayScore: 1 },
  { date: '2025-12-21', competition: '英格兰超级联赛', home: '切尔西', away: '阿森纳', homeScore: 1, awayScore: 1 },
  { date: '2025-04-06', competition: '英格兰足总杯', home: '阿森纳', away: '切尔西', homeScore: 3, awayScore: 2 }
];

const STATS = [
  { label: '控球率', home: 56, away: 44 },
  { label: '射门', home: 12, away: 7 },
  { label: '射正', home: 5, away: 3 },
  { label: '角球', home: 6, away: 4 },
  { label: '危险进攻', home: 48, away: 39 }
];

const LINEUPS = {
  home: ['门将 · 马丁内斯', '后卫 · 萨卡', '后卫 · 加布里埃尔', '中卫 · 萨利巴', '中卫 · 加布里埃尔', '中场 · 赖斯', '中场 · 厄德高', '边锋 · 萨卡'],
  away: ['门将 · 门迪', '后卫 · 詹姆斯', '后卫 · 阿奇', '中卫 · 库库雷利亚', '中卫 · 库利', '中场 · 科瓦契奇', '中场 · 麦金', '边锋 · 穆德里克']
};

function buildDetail(match) {
  const isLive = ['1', '2', '3', '10', '11', '12', '13'].includes(match.status);
  const timeline = [
    { minute: '12′', type: 'goal', text: `${match.home.name}取得领先` },
    { minute: '31′', type: 'goal', text: `${match.away.name}扳平比分` },
    { minute: '46′', type: 'period', text: '上半场结束' },
    ...(isLive ? [{ minute: match.minute || '68′', type: 'live', text: '比赛正在进行' }] : [])
  ];

  return {
    match,
    stats: STATS,
    timeline,
    comments: COMMENTS,
    history: HISTORY,
    lineup: LINEUPS,
    overview: {
      referee: '本·沃克',
      attendance: '60,214',
      weather: '14°C · 晴'
    }
  };
}

export const mockProvider = {
  name: 'mock',
  label: '本地演示',
  mode: 'demo',
  async getMatches(date) {
    if (process.env.MOCK_PROVIDER_ERROR === '1') {
      throw new Error('演示数据源被配置为失败');
    }
    await new Promise((resolve) => setTimeout(resolve, 120));
    return matchesFor(date);
  },
  async getDetail(date, id) {
    const match = matchesFor(date).find((item) => item.id === id);
    if (!match) {
      const error = new Error('未找到这场比赛');
      error.code = 'NOT_FOUND';
      throw error;
    }
    return buildDetail(match);
  }
};
