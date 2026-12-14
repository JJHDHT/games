'use strict';

// ── 설정 / 저장소 ─────────────────────────────────────────
const LS = {
  get: k => localStorage.getItem('jusic.' + k),
  set: (k, v) => localStorage.setItem('jusic.' + k, v),
  del: k => localStorage.removeItem('jusic.' + k),
};
const DEFAULT_REPO = 'JJHDHT/jusic';
const DATA_BRANCH = 'data';
const KR_NAMES = { '005930': '삼성전자', '000660': 'SK하이닉스', '035420': 'NAVER', '035720': '카카오',
  '005380': '현대차', '000270': '기아', '051910': 'LG화학', '006400': '삼성SDI', '373220': 'LG에너지솔루션' };

const state = {
  market: LS.get('market') || 'us',
  range: 0,
  showDry: false,
  demo: false,
  data: { us: null, kr: null },
  tab: 'home',
  compare: LS.get('compare') === '1',
  symbol: null,
  orders: { us: null },  // 예약 매도 {symbols, all, reset} (+ sha)
  saving: false,
};

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ── 포맷 ──────────────────────────────────────────────
function money(n, m = state.market) {
  if (n == null || isNaN(n)) return '-';
  if (m === 'us') return (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return Math.round(n).toLocaleString('ko-KR') + '원';
}
function signedMoney(n, m) { return n == null ? '-' : (n > 0 ? '+' : n < 0 ? '-' : '') + money(Math.abs(n), m); }
function price(n, m = state.market) {
  if (n == null) return '-';
  return m === 'us' ? '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                    : Math.round(n).toLocaleString('ko-KR');
}
function pct(x, digits = 2) { return x == null || isNaN(x) ? '-' : (x > 0 ? '+' : '') + (x * 100).toFixed(digits) + '%'; }
function tone(x) { return x > 0 ? 'up' : x < 0 ? 'down' : ''; }
// 축 눈금: 눈금 간격(step)에 맞춰 소수 자릿수를 정해 같은 글자가 반복되지 않게
function axisMoney(n, m = state.market, step = 0) {
  const dec = (unit) => decimalsFor(step / unit);
  if (m === 'us') return n >= 1000 ? '$' + (n / 1000).toFixed(dec(1000)) + 'k' : '$' + n.toFixed(dec(1));
  return (n / 1e4).toLocaleString('ko-KR', { minimumFractionDigits: dec(1e4), maximumFractionDigits: dec(1e4) }) + '만';
}
// 눈금 간격을 정확히 쓰는 데 필요한 소수 자릿수 (0.25 → 2, 0.5 → 1, 2 → 0)
function decimalsFor(x) {
  if (!x) return 0;
  let d = 0;
  while (d < 3 && Math.abs(Math.round(x * 10 ** d) - x * 10 ** d) > 1e-6) d++;
  return d;
}
const pctTick = (v, step) => pct(v, decimalsFor(step * 100));
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
function when(ts) {
  const d = new Date(ts);
  if (isNaN(d)) return ts;
  const kst = new Date(d.getTime() + (d.getTimezoneOffset() + 540) * 60000); // 한국 시간으로 표시
  const p = v => String(v).padStart(2, '0');
  return `${kst.getMonth() + 1}월 ${kst.getDate()}일 (${WEEK[kst.getDay()]}) ${p(kst.getHours())}:${p(kst.getMinutes())}`;
}
function whenShort(ts) {
  const d = new Date(ts); if (isNaN(d)) return ts;
  const k = new Date(d.getTime() + (d.getTimezoneOffset() + 540) * 60000), p = v => String(v).padStart(2, '0');
  return `${p(k.getMonth() + 1)}.${p(k.getDate())} ${p(k.getHours())}:${p(k.getMinutes())}`;
}
function ago(ts) {
  const mins = Math.round((Date.now() - new Date(ts)) / 60000);
  if (isNaN(mins)) return '';
  if (mins < 1) return '방금';
  if (mins < 60) return mins + '분 전';
  if (mins < 60 * 24) return Math.floor(mins / 60) + '시간 전';
  return Math.floor(mins / 1440) + '일 전';
}
// workflow 예약: 국장 평일 05:00 UTC(14:00 KST), 미장 평일 19:00 UTC(다음날 04:00 KST)
function nextRun(m) {
  const hour = m === 'us' ? 19 : 5, now = Date.now();
  for (let k = 0; k < 9; k++) {
    const d = new Date(); d.setUTCDate(d.getUTCDate() + k); d.setUTCHours(hour, 0, 0, 0);
    const wd = d.getUTCDay();
    if (wd >= 1 && wd <= 5 && d.getTime() > now) {
      const kst = new Date(d.getTime() + 9 * 3600000);
      return `${WEEK[kst.getUTCDay()]} ${String(kst.getUTCHours()).padStart(2, '0')}:00`;
    }
  }
  return '';
}
const shortDate = d => `${+d.slice(5, 7)}/${+d.slice(8, 10)}`;
const name = (sym, m) => m === 'kr' && KR_NAMES[sym] ? KR_NAMES[sym] : '';

// ── 데이터 ─────────────────────────────────────────────
async function gh(path) {
  const token = LS.get('token');
  return fetch('https://api.github.com' + path, {
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github.raw+json', 'X-GitHub-Api-Version': '2022-11-28' },
    cache: 'no-store',
  });
}

// ── 예약 매도 ──────────────────────────────────────────
// data 브랜치의 data/{m}_sell_orders.json 에 남기면 새벽 2시(KST) 실행이 팔고 지움
const ORDER_FILE = m => `data/${m}_sell_orders.json`;
const emptyOrders = () => ({ symbols: [], all: false, reset: false, sha: null });

async function loadOrders(repo, m) {
  const r = await fetch(`https://api.github.com/repos/${repo}/contents/${ORDER_FILE(m)}?ref=${DATA_BRANCH}`, {
    headers: { Authorization: 'Bearer ' + LS.get('token'), Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
    cache: 'no-store',
  });
  if (r.status === 404) return emptyOrders();
  if (!r.ok) return null;
  const meta = await r.json();
  try {
    const d = JSON.parse(atob(meta.content.replace(/\s/g, '')));
    return { symbols: (d.symbols || []).map(String), all: !!d.all, reset: !!d.reset, sha: meta.sha };
  } catch { return { ...emptyOrders(), sha: meta.sha }; }
}

async function saveOrders(m, next) {
  const cur = state.orders[m] || emptyOrders();
  if (state.demo) { state.orders[m] = { ...next, sha: null }; render(); return; }
  const repo = LS.get('repo') || DEFAULT_REPO;
  const empty = !next.symbols.length && !next.all && !next.reset;
  if (empty && !cur.sha) { state.orders[m] = emptyOrders(); render(); return; }
  state.saving = true; render();
  try {
    const body = empty
      ? { message: '예약 매도 취소', branch: DATA_BRANCH, sha: cur.sha }
      : { message: next.all ? (next.reset ? '예약 매도: 전부 팔고 초기화' : '예약 매도: 전부') : `예약 매도: ${next.symbols.join(', ')}`,
          branch: DATA_BRANCH,
          content: btoa(JSON.stringify({ symbols: next.symbols, all: next.all, reset: next.reset, requested_at: new Date().toISOString() })),
          ...(cur.sha ? { sha: cur.sha } : {}) };
    const r = await fetch(`https://api.github.com/repos/${repo}/contents/${ORDER_FILE(m)}`, {
      method: empty ? 'DELETE' : 'PUT',
      headers: { Authorization: 'Bearer ' + LS.get('token'), Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
      body: JSON.stringify(body),
    });
    if (empty && r.status === 404) { state.orders[m] = emptyOrders(); setBanner('이미 처리됐거나 취소된 예약이에요.'); return; }
    if (r.status === 403 || r.status === 404) throw new Error('예약하려면 토큰 권한을 Contents: Read and write 로 바꿔 주세요. (GitHub 토큰 설정에서 수정)');
    if (r.status === 409 || r.status === 422) { state.orders[m] = await loadOrders(repo, m); throw new Error('그사이 예약이 바뀌었어요. 다시 눌러 주세요.'); }
    if (!r.ok) throw new Error(`예약을 저장하지 못했어요 (${r.status})`);
    state.orders[m] = empty ? emptyOrders() : { ...next, sha: (await r.json()).content.sha };
    setBanner(empty ? '예약 매도를 취소했어요.' : '예약했어요. 한국시간 새벽 2시쯤 팔아요.');
  } catch (e) {
    setBanner(e instanceof TypeError ? '네트워크에 연결할 수 없어 예약하지 못했어요.' : e.message, '설정 열기', () => goto('settings'));
  } finally {
    state.saving = false; render();
  }
}

function toggleReserve(sym) {
  const m = state.market, o = state.orders[m] || emptyOrders();
  if (o.all) return saveOrders(m, emptyOrders());  // 전부 예약 중이면 개별 버튼은 전체 취소
  const has = o.symbols.includes(sym);
  return saveOrders(m, { ...o, symbols: has ? o.symbols.filter(s => s !== sym) : [...o.symbols, sym] });
}

function reserveAll() {
  const m = state.market, o = state.orders[m] || emptyOrders();
  if (o.all) return saveOrders(m, emptyOrders());
  if (!confirm('보유 종목을 전부 팔고 기록을 새로 시작할까요?\n한국시간 새벽 2시쯤 시장가로 팔고, 지금까지 기록은 따로 보관돼요.')) return;
  return saveOrders(m, { symbols: [], all: true, reset: true });
}

async function load() {
  setBanner('');
  if (state.demo || !LS.get('token')) { state.loading = false; setLoading(false); }
  if (state.demo) { state.data = { us: demoData('us'), kr: demoData('kr') }; setBanner('샘플 데이터를 보고 있어요. 실제 기록과는 무관해요.', '실제 데이터 보기', () => { state.demo = false; load(); }); render(); return; }
  const token = LS.get('token');
  if (!token) { render(); setBanner('기록을 불러오려면 GitHub 토큰을 먼저 등록해 주세요.', '설정 열기', () => goto('settings')); return; }

  const repo = LS.get('repo') || DEFAULT_REPO;
  const btn = $('refreshBtn'); btn.classList.add('spin');
  state.loading = true; setLoading(!state.data.us && !state.data.kr);
  try {
    const r = await gh(`/repos/${repo}`);
    if (r.status === 401) throw new Error('토큰이 올바르지 않거나 만료됐어요. 설정에서 다시 등록해 주세요.');
    if (r.status === 404 || r.status === 403) throw new Error(`이 토큰으로 ${repo} 저장소를 볼 수 없어요. 토큰의 Repository access에 jusic이 있는지, Contents 권한이 Read-only인지 확인해 주세요.`);
    if (!r.ok) throw new Error(`GitHub 응답 오류 (${r.status})`);

    let missing = 0;
    await Promise.all(['us', 'kr'].map(async m => {
      const res = await gh(`/repos/${repo}/contents/data/${m}.json?ref=${DATA_BRANCH}`);
      if (res.status === 404) { missing++; state.data[m] = null; return; }
      if (!res.ok) throw new Error(`기록 파일을 읽지 못했어요 (${res.status})`);
      state.data[m] = await res.json();
      LS.set('cache.' + m, JSON.stringify(state.data[m]));
    }));
    const o = await loadOrders(repo, 'us');
    if (o) state.orders.us = o;
    if (missing === 2) setBanner('아직 기록이 없어요. Actions에서 autotrade를 한 번 실행하면 생겨요.');
  } catch (e) {
    // 오프라인이면 마지막으로 받은 기록을 보여줌
    for (const m of ['us', 'kr']) if (!state.data[m]) { try { state.data[m] = JSON.parse(LS.get('cache.' + m)); } catch {} }
    const offline = e instanceof TypeError;
    setBanner(offline ? '네트워크에 연결할 수 없어 마지막으로 받은 기록을 보여드려요.' : e.message,
      offline ? '' : '설정 열기', offline ? null : () => goto('settings'));
  } finally {
    btn.classList.remove('spin');
    state.loading = false; setLoading(false);
  }
  render();
}

function daily(d) {
  // 하루 여러 번 실행돼도 그날 마지막 값만 사용
  const map = new Map();
  for (const s of d.snapshots || []) map.set(s.ts.slice(0, 10), s);
  return [...map.entries()].map(([date, s]) => ({ date, equity: s.equity, cash: s.cash }));
}

// ── 렌더링 ─────────────────────────────────────────────
function render() {
  document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-selected', b.dataset.market === state.market));
  const d = state.data[state.market];
  const m = state.market;
  const pts = d ? daily(d) : [];
  const last = d?.snapshots?.at(-1);

  if (last) {
    $('equity').textContent = money(last.equity);
    const today = last.ts.slice(0, 10);
    const prev = pts.filter(p => p.date < today).at(-1);
    const first = d.snapshots[0];
    setDelta('today', prev ? last.equity - prev.equity : null, prev ? last.equity / prev.equity - 1 : null);
    setDelta('total', last.equity - first.equity, first.equity ? last.equity / first.equity - 1 : null);
    $('cash').textContent = money(last.cash);
    $('invested').textContent = last.equity ? Math.max(0, (1 - last.cash / last.equity) * 100).toFixed(0) + '%' : '-';
    $('posCount').textContent = (d.positions || []).length + '개';
    const ts = d.updated || last.ts;
    $('fresh').innerHTML = `<span title="${esc(when(ts))}">${state.demo ? '샘플 데이터' : esc(ago(ts)) + ' 기록'}</span>` +
      ` · 다음 자동 실행 ${esc(nextRun(m))}`;
  } else {
    for (const id of ['equity', 'cash', 'invested', 'posCount']) $(id).textContent = '-';
    for (const id of ['today', 'total']) { $(id).textContent = '-'; $(id).className = ''; }
    $('fresh').textContent = state.loading ? '불러오는 중…' : (LS.get('token') || state.demo ? `다음 자동 실행 ${nextRun(m)}` : '');
  }

  renderChart(pts, m, d);
  renderSymbols(d, m);
  renderTable(pts, m);
  renderPositions(d, m);
  renderTrades(d, m);
}

function setDelta(id, abs, rel) {
  const el = $(id);
  if (abs == null) { el.textContent = '-'; el.className = ''; return; }
  el.textContent = `${signedMoney(abs)} (${pct(rel)})`;
  el.className = tone(abs);
}

function niceStep(span, n) {
  const raw = span / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / mag;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag;
}

// 공용 꺾은선 차트. series: [{name, cls, vals(숫자|null)}], 첫 series 가 주 계열
function lineChart(box, { dates, series, yTick, tip, markers = [], area = false, label = '차트' }) {
  const W = box.clientWidth || 320, H = box.clientHeight || 220;
  const pad = { l: 54, r: 10, t: 12, b: 24 };
  const n = dates.length;
  const all = series.flatMap(s => s.vals).filter(v => v != null);
  if (!n || !all.length) return false;

  let lo = Math.min(...all), hi = Math.max(...all);
  const span0 = Math.max(Math.abs(hi), Math.abs(lo), 1e-9);
  if (hi - lo < span0 * 0.002) { const c = (hi + lo) / 2, h = Math.max(span0 * 0.005, 0.001); lo = c - h; hi = c + h; }
  const step = niceStep(hi - lo, 4);
  lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
  const x = i => pad.l + (n === 1 ? (W - pad.l - pad.r) / 2 : i * (W - pad.l - pad.r) / (n - 1));
  const y = v => pad.t + (hi - v) / (hi - lo) * (H - pad.t - pad.b);

  let g = '';
  for (let k = 0, v = lo; v <= hi + step / 2; k++, v = lo + k * step) {
    g += `<line class="${k === 0 ? 'baseline' : 'gridline'}" x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}"/>`;
    g += `<text class="tick" x="${pad.l - 8}" y="${y(v) + 4}" text-anchor="end">${esc(yTick(v, step))}</text>`;
  }
  const nLabels = Math.min(n, W < 500 ? 4 : 6), shown = new Set();
  for (let k = 0; k < nLabels; k++) {
    const i = nLabels === 1 ? 0 : Math.round(k * (n - 1) / (nLabels - 1));
    if (shown.has(i)) continue; shown.add(i);
    const anchor = n === 1 ? 'middle' : i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle';
    g += `<text class="tick" x="${x(i)}" y="${H - 6}" text-anchor="${anchor}">${shortDate(dates[i])}</text>`;
  }
  const pathOf = vals => {
    let d = '', pen = false;
    vals.forEach((v, i) => { if (v == null) { pen = false; return; } d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`; pen = true; });
    return d;
  };
  let body = '';
  const main = series[0];
  if (area && n > 1) {
    const first = main.vals.findIndex(v => v != null);
    body += `<path class="area" d="${pathOf(main.vals)}L${x(n - 1)},${y(lo)}L${x(first)},${y(lo)}Z"/>`;
  }
  for (const s of series.slice().reverse()) body += `<path class="series ${s.cls}" d="${pathOf(s.vals)}"/>`;
  let lastI = -1;
  main.vals.forEach((v, i) => { if (v != null) lastI = i; });
  if (lastI >= 0) body += `<circle class="dot ${main.cls}" cx="${x(lastI)}" cy="${y(main.vals[lastI])}" r="4"/>`;
  for (const mk of markers) {
    const v = main.vals[mk.i]; if (v == null) continue;
    const cx = x(mk.i), cy = y(v), s = 6;
    body += mk.side === 'buy'
      ? `<path class="mk buy" d="M${cx},${cy + 5}l${s},${s * 1.6}h${-2 * s}z"/>`
      : `<path class="mk sell" d="M${cx},${cy - 5}l${s},${-s * 1.6}h${-2 * s}z"/>`;
  }
  const hoverDots = series.map((s, k) => `<circle class="dot ${s.cls}" data-k="${k}" r="4.5"/>`).join('');

  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${g}${body}
    <g class="hover" visibility="hidden"><line class="cross" y1="${pad.t}" y2="${H - pad.b}"/>${hoverDots}</g></svg>`;

  const svg = box.querySelector('svg'), hov = svg.querySelector('.hover'), tipEl = $('tooltip');
  const show = e => {
    const r = svg.getBoundingClientRect();
    const px = (e.clientX - r.left) * (W / r.width);
    const i = n === 1 ? 0 : Math.max(0, Math.min(n - 1, Math.round((px - pad.l) / ((W - pad.l - pad.r) / (n - 1)))));
    const line = hov.querySelector('.cross'); line.setAttribute('x1', x(i)); line.setAttribute('x2', x(i));
    let topY = H;
    hov.querySelectorAll('circle').forEach(c => {
      const v = series[+c.dataset.k].vals[i];
      c.setAttribute('visibility', v == null ? 'hidden' : 'visible');
      if (v != null) { c.setAttribute('cx', x(i)); c.setAttribute('cy', y(v)); topY = Math.min(topY, y(v)); }
    });
    hov.setAttribute('visibility', 'visible');
    tipEl.innerHTML = tip(i); tipEl.hidden = false;
    const tw = tipEl.offsetWidth, sx = r.left + x(i) * (r.width / W);
    tipEl.style.left = Math.max(8, Math.min(window.innerWidth - tw - 8, sx - tw / 2)) + 'px';
    tipEl.style.top = Math.max(8, r.top + topY * (r.height / H) - tipEl.offsetHeight - 14) + 'px';
  };
  const hide = () => { hov.setAttribute('visibility', 'hidden'); tipEl.hidden = true; };
  svg.addEventListener('pointermove', show);
  svg.addEventListener('pointerdown', show);
  svg.addEventListener('pointerleave', hide);
  svg.addEventListener('pointercancel', hide);
  return true;
}

// 날짜 목록에 맞춰 종가 정렬 (그 날짜 또는 그 이전의 마지막 종가)
function alignCloses(dates, rows) {
  if (!rows?.length) return dates.map(() => null);
  let j = -1;
  return dates.map(d => { while (j + 1 < rows.length && rows[j + 1][0] <= d) j++; return j >= 0 ? rows[j][1] : null; });
}
function alignIndex(dates, d) { let k = null; dates.forEach((x, i) => { if (x <= d) k = i; }); return k; }
function spanOf(...arrs) { const v = arrs.flat().filter(x => x != null); return v.length ? Math.max(...v) - Math.min(...v) : 0; }
const BENCH_NAMES = { SPY: 'S&P500', '069500': 'KOSPI200' };
const benchName = (s, m) => BENCH_NAMES[s] || name(s, m) || s || '지수';

function renderChart(all, m, d) {
  const box = $('chart');
  let pts = all;
  if (state.range && all.length) {
    const cut = new Date(Date.parse(all.at(-1).date) - state.range * 86400000).toISOString().slice(0, 10);
    pts = all.filter(p => p.date >= cut);
  }
  const bm = d?.benchmark || (m === 'us' ? 'SPY' : '069500'), bmRows = d?.closes?.[bm];
  const cmpBtn = $('compareBtn');
  cmpBtn.textContent = benchName(bm, m) + ' 비교';
  cmpBtn.classList.toggle('on', state.compare);
  cmpBtn.setAttribute('aria-pressed', state.compare);
  $('legend').hidden = !state.compare;
  $('chartNote').textContent = '';

  if (!pts.length) { box.innerHTML = `<div class="empty">${emptyMsg(m)}</div>`; return; }
  const dates = pts.map(p => p.date);

  if (state.compare) {
    const base = pts[0].equity, bmv = alignCloses(dates, bmRows), b0 = bmv.find(v => v != null);
    const mine = pts.map(p => p.equity / base - 1);
    const theirs = b0 ? bmv.map(v => v == null ? null : v / b0 - 1) : dates.map(() => null);
    $('legend').innerHTML = `<span><i class="sw s-equity"></i>내 계좌</span><span><i class="sw s-bench"></i>${esc(benchName(bm, m))}</span>`;
    if (!b0) $('chartNote').textContent = '지수 시세가 아직 기록되지 않았어요. 다음 실행부터 비교선이 나와요.';
    lineChart(box, {
      dates, label: '내 계좌와 지수 수익률 비교',
      series: [{ name: '내 계좌', cls: 's-equity', vals: mine }, { name: benchName(bm, m), cls: 's-bench', vals: theirs }],
      yTick: (v, st) => pctTick(v, st),
      tip: i => `<div class="t">${dates[i].replace(/-/g, '.')}</div>` +
        `<div><i class="sw s-equity"></i>내 계좌 <b class="${tone(mine[i])}">${pct(mine[i])}</b></div>` +
        (theirs[i] != null ? `<div><i class="sw s-bench"></i>${esc(benchName(bm, m))} <b class="${tone(theirs[i])}">${pct(theirs[i])}</b></div>` : ''),
    });
  } else {
    lineChart(box, {
      dates, area: true, label: '자산 추이 차트',
      series: [{ name: '총자산', cls: 's-equity', vals: pts.map(p => p.equity) }],
      yTick: (v, st) => axisMoney(v, m, st),
      tip: i => {
        const prev = pts[i - 1], chg = prev ? pts[i].equity / prev.equity - 1 : null;
        return `<div class="t">${dates[i].replace(/-/g, '.')}</div><b>${esc(money(pts[i].equity, m))}</b>` + (chg != null ? ` <span class="${tone(chg)}">${pct(chg)}</span>` : '');
      },
    });
  }
  if (pts.length === 1) $('chartNote').textContent = '기록이 하루치뿐이에요. 며칠 지나면 선이 그려져요.';
}

// ── 종목: 오늘의 신호 + 이동평균 차트 ─────────────────────────────
function renderSymbols(d, m) {
  const items = d?.signals?.items || {};
  const held = new Set((d?.positions || []).map(p => p.symbol));
  const watch = d?.settings?.watchlist || [];
  const syms = [...new Set([...watch, ...Object.keys(items), ...held])];
  if (!syms.length) {
    $('signals').innerHTML = `<div class="empty-list">${d ? '아직 신호 기록이 없어요.<br><span>다음 자동 실행부터 종목별 추세가 표시돼요.</span>' : emptyMsg(m)}</div>`;
    $('symChart').innerHTML = ''; $('symTitle').textContent = '종목 차트'; $('symLegend').hidden = true; $('signalsTs').textContent = '';
    return;
  }
  if (!syms.includes(state.symbol)) state.symbol = syms.find(s => held.has(s)) || syms[0];
  $('signalsTs').textContent = d.signals?.ts ? whenShort(d.signals.ts) + ' 기준' : '';
  const sw = d.settings?.short_window || 20, lw = d.settings?.long_window || 60;
  $('signals').innerHTML = syms.map(s => {
    const it = items[s] || {}, nm = name(s, m);
    const gap = it.ma_short && it.ma_long ? it.ma_short / it.ma_long - 1 : null;
    const sig = it.signal === 'buy' ? ['buy', '상승 추세'] : it.signal === 'sell' ? ['sell', '하락 추세'] : ['none', '정보 없음'];
    return `<button type="button" class="sig${s === state.symbol ? ' on' : ''}" data-sym="${esc(s)}" aria-pressed="${s === state.symbol}">
      <div class="sig-name">${esc(nm || s)}${nm ? `<small>${esc(s)}</small>` : ''}${held.has(s) ? '<span class="held">보유</span>' : ''}</div>
      <span class="badge ${sig[0]}">${sig[1]}</span>
      <div class="sig-sub">${it.close != null ? price(it.close, m) : '-'}${gap != null ? ` · ${sw}일선이 ${lw}일선보다 <b class="${tone(gap)}">${pct(gap, 1)}</b>` : ''}</div>
    </button>`;
  }).join('');
  document.querySelectorAll('#signals .sig').forEach(b => b.onclick = () => { state.symbol = b.dataset.sym; renderSymbols(d, m); });

  const s = state.symbol, nm = name(s, m), rows = d.closes?.[s] || [];
  $('symTitle').textContent = `${nm || s} 가격과 이동평균`;
  if (rows.length < 2) {
    $('symChart').innerHTML = '<div class="empty">이 종목의 시세 기록이 아직 없어요.<br>다음 자동 실행부터 차트가 그려져요.</div>';
    $('symLegend').hidden = true; return;
  }
  const closes = rows.map(r => r[1]);
  const ma = w => closes.map((_, i) => i + 1 < w ? null : closes.slice(i + 1 - w, i + 1).reduce((a, b) => a + b, 0) / w);
  const ms = ma(sw), ml = ma(lw);
  const from = Math.max(0, Math.min(rows.length - 2, Math.max(lw - 1, rows.length - 180))); // 장기선이 있는 구간, 최대 180일
  const dates = rows.slice(from).map(r => r[0]);
  const P = closes.slice(from), S = ms.slice(from), L = ml.slice(from);
  const trades = (d.trades || []).filter(t => t.symbol === s && (state.showDry || !t.dry_run));
  const markers = trades.map(t => ({ i: alignIndex(dates, t.ts.slice(0, 10)), side: t.side })).filter(mk => mk.i != null && dates[mk.i] >= t0(dates));
  $('symLegend').hidden = false;
  $('symLegend').innerHTML = `<span><i class="sw s-price"></i>종가</span><span><i class="sw s-short"></i>${sw}일선</span><span><i class="sw s-long"></i>${lw}일선</span>` +
    (markers.length ? '<span><i class="tri buy"></i>매수</span><span><i class="tri sell"></i>매도</span>' : '');
  lineChart($('symChart'), {
    dates, markers, label: `${nm || s} 가격 차트`,
    series: [{ name: '종가', cls: 's-price', vals: P }, { name: `${sw}일선`, cls: 's-short', vals: S }, { name: `${lw}일선`, cls: 's-long', vals: L }],
    yTick: v => m === 'us' ? '$' + (v >= 1000 ? (v / 1000).toFixed(1) + 'k' : v.toFixed(v < 10 ? 2 : 0)) : Math.round(v).toLocaleString('ko-KR'),
    tip: i => `<div class="t">${dates[i].replace(/-/g, '.')}</div><div><i class="sw s-price"></i>종가 <b>${price(P[i], m)}</b></div>` +
      (S[i] != null ? `<div><i class="sw s-short"></i>${sw}일선 ${price(S[i], m)}</div>` : '') +
      (L[i] != null ? `<div><i class="sw s-long"></i>${lw}일선 ${price(L[i], m)}</div>` : ''),
  });
}
const t0 = dates => dates[0];

function renderTable(pts, m) {
  $('eqTable').innerHTML = pts.length ? pts.map((p, i) => {
    const prev = pts[i - 1], chg = prev ? p.equity / prev.equity - 1 : null;
    return `<tr><td>${p.date.replace(/-/g, '.')}</td><td class="num">${esc(money(p.equity, m))}</td><td class="num ${tone(chg)}">${chg == null ? '-' : pct(chg)}</td></tr>`;
  }).reverse().join('') : '<tr><td colspan="3" class="empty-list">기록 없음</td></tr>';
}

function renderReserveBar(d, m) {
  const bar = $('reserveBar');
  const o = state.orders[m];
  const can = m === 'us' && (state.demo || LS.get('token')) && (d?.positions || []).length;
  if (m !== 'us') { bar.innerHTML = ''; return; }
  const note = o?.all ? '한국시간 새벽 2시쯤 <b>전부 팔고</b> 기록을 새로 시작해요.'
    : o?.symbols?.length ? `한국시간 새벽 2시쯤 <b>${o.symbols.map(esc).join(', ')}</b>을(를) 팔아요.` : '';
  bar.innerHTML = (note ? `<div class="reserve-note">${note}</div>` : '') +
    (can || o?.all ? `<button type="button" class="reserve-all${o?.all ? ' on' : ''}" ${state.saving ? 'disabled' : ''}>${o?.all ? '초기화 예약 취소' : '전부 팔고 초기화'}</button>` : '');
  const b = bar.querySelector('.reserve-all');
  if (b) b.onclick = reserveAll;
}

function renderPositions(d, m) {
  renderReserveBar(d, m);
  const o = state.orders[m];
  const canSell = m === 'us' && (state.demo || LS.get('token'));
  const list = (d?.positions || []).slice().sort((a, b) => b.qty * b.current_price - a.qty * a.current_price);
  if (!list.length) {
    $('positions').innerHTML = d ? '<div class="empty-list">보유 종목이 없어요.<br><span>상승 추세 종목이 생기면 다음 자동 실행 때 매수해요.</span></div>'
                                 : `<div class="empty-list">${emptyMsg(m)}</div>`;
    return;
  }
  // 설정에 키가 있고 값이 null 이면 그 규칙을 끈 것 (예: 익절 없음). 키가 없을 때만 예전 기본값.
  const rule = (k, dflt) => d.settings && k in d.settings ? d.settings[k] : dflt;
  const sl = rule('stop_loss_pct', 0.05), tp = rule('take_profit_pct', 0.15);
  $('positions').innerHTML = list.map(p => {
    const level = (key, pct, sign) => key in p ? p[key] : pct == null ? null : p.avg_price * (1 + sign * pct);
    // 분할 매수·매도 규칙이면 양 끝이 다음 추가 매수가 / 다음 분할 매도가
    const lad = 'next_sell_price' in p || 'next_add_price' in p;
    const stop = lad ? p.next_add_price ?? null : level('stop_price', sl, -1);
    const take = lad ? p.next_sell_price ?? null : level('take_price', tp, 1);
    // 꺼진 쪽은 평단 기준 반대편과 같은 폭으로 그려서 평단이 가운데 오게 함 (현재가가 넘으면 늘림)
    const gap = (stop != null ? p.avg_price - stop : take != null ? take - p.avg_price : p.avg_price * 0.1) || 1;
    const lo = Math.min(stop ?? p.avg_price - gap, p.current_price), hi = Math.max(take ?? p.avg_price + gap, p.current_price);
    const span = hi - lo || 1;
    const at = v => Math.max(0, Math.min(100, (v - lo) / span * 100));
    const pnl = p.pnl_pct ?? (p.current_price / p.avg_price - 1);
    const a = at(p.avg_price), n = at(p.current_price);
    const stopTxt = lad ? (stop == null ? '추가 매수 끝' : `추가 매수 ${price(stop, m)}`)
                        : stop == null ? '손절 없음' : `손절 ${price(stop, m)}`;
    const takeTxt = lad ? (take == null ? '분할 매도 끝' : `분할 매도 ${price(take, m)}`)
                        : take == null ? '익절 없음 · 추세 꺾이면 매도' : `익절 ${price(take, m)}`;
    const nm = name(p.symbol, m);
    const queued = !!(o?.all || o?.symbols?.includes(p.symbol));
    const sellBtn = canSell ? `<button type="button" class="reserve${queued ? ' on' : ''}" data-sym="${esc(p.symbol)}" ${state.saving ? 'disabled' : ''}>${queued ? '예약 취소' : '매도 예약'}</button>` : '';
    return `<div class="pos${queued ? ' queued' : ''}">
      <div class="pos-top"><div class="pos-name">${esc(nm || p.symbol)}${nm ? `<small>${esc(p.symbol)}</small>` : ''}</div>
        <div class="pos-pnl ${tone(pnl)}">${pct(pnl)}</div></div>
      <div class="pos-sub"><span>${p.qty.toLocaleString()}주 · 평단 ${price(p.avg_price, m)} → 현재 ${price(p.current_price, m)}</span>
        <span class="${tone(pnl)}">${signedMoney((p.current_price - p.avg_price) * p.qty, m)}</span></div>
      <div class="meter" role="img" aria-label="${stopTxt}, ${takeTxt}, 현재가 ${price(p.current_price, m)}">
        <div class="fill ${tone(pnl)}" style="left:${Math.min(a, n)}%;width:${Math.abs(n - a)}%"></div>
        <div class="avg" style="left:${a}%"></div><div class="now" style="left:${n}%"></div></div>
      <div class="meter-labels"><span>${esc(stopTxt)}</span><span>평가 ${money(p.qty * p.current_price, m)}</span><span>${esc(takeTxt)}</span></div>
      ${sellBtn ? `<div class="pos-actions">${queued ? '<span>새벽 2시쯤 전량 매도</span>' : '<span></span>'}${sellBtn}</div>` : ''}
    </div>`;
  }).join('');
  $('positions').querySelectorAll('button.reserve').forEach(b => b.onclick = () => toggleReserve(b.dataset.sym));
}

function renderTrades(d, m) {
  const all = (d?.trades || []).slice().reverse();
  const list = state.showDry ? all : all.filter(t => !t.dry_run);
  const hidden = all.length - list.length;
  if (!list.length) {
    $('trades').innerHTML = d ? `<div class="empty-list">아직 체결 내역이 없어요.<br><span>${hidden ? `테스트 실행 ${hidden}건은 숨겨져 있어요. 위 체크박스로 볼 수 있어요.` : '매수·매도가 체결되면 여기에 쌓여요.'}</span></div>`
                              : `<div class="empty-list">${emptyMsg(m)}</div>`;
    return;
  }
  $('trades').innerHTML = list.map(t => {
    const nm = name(t.symbol, m);
    return `<div class="trade">
      <span class="side ${t.side}">${t.side === 'buy' ? '매수' : '매도'}</span>
      <div class="sym">${esc(nm || t.symbol)}${nm ? `<small>${esc(t.symbol)}</small>` : ''}${t.dry_run ? '<span class="dry">테스트</span>' : ''}</div>
      <div class="amt">${money(t.qty * t.price, m)}</div>
      <div class="meta">${esc(whenShort(t.ts))} · ${esc(t.reason || '')}</div>
      <div class="meta r">${t.qty.toLocaleString()}주 × ${price(t.price, m)}</div>
    </div>`;
  }).join('');
}

function emptyMsg(m) {
  if (state.loading) return '불러오는 중…';
  if (!LS.get('token') && !state.demo) return '설정에서 GitHub 토큰을 등록하면 기록이 보여요.';
  return m === 'kr'
    ? '국장 기록이 아직 없어요.<br><span>KIS 모의투자 키를 등록하면 다음 자동 실행부터 기록돼요.</span>'
    : '미장 기록이 아직 없어요.<br><span>자동 실행이 한 번 돌면 여기에 채워져요.</span>';
}

// ── 화면 전환 / 이벤트 ─────────────────────────────────────
function goto(tab) {
  state.tab = tab;
  document.querySelectorAll('.panel').forEach(p => p.classList.toggle('on', p.dataset.tab === tab));
  document.querySelectorAll('.tabbar button').forEach(b => b.classList.toggle('on', b.dataset.goto === tab));
  document.querySelector('.grid').classList.toggle('show-settings', tab === 'settings');
  if (tab === 'settings') { $('tokenInput').value = LS.get('token') || ''; $('repoInput').value = LS.get('repo') || DEFAULT_REPO; }
  if (tab === 'home' || tab === 'symbols') render();  // 숨겨져 있던 차트 크기 다시 계산
  window.scrollTo(0, 0);
}

function setLoading(on) {
  $('app').classList.toggle('loading', on);
  $('app').setAttribute('aria-busy', on);
}

function setBanner(text, action, fn) {
  const b = $('banner');
  if (!text) { b.hidden = true; return; }
  b.innerHTML = esc(text) + (action ? ` <button type="button">${esc(action)}</button>` : '');
  if (action) b.querySelector('button').onclick = fn;
  b.hidden = false;
}

document.querySelectorAll('.seg button').forEach(b => b.onclick = () => { state.market = b.dataset.market; LS.set('market', state.market); render(); });
document.querySelectorAll('[data-goto]').forEach(b => b.onclick = () => goto(state.tab === 'settings' && b.dataset.goto === 'settings' && b.classList.contains('icon-btn') ? 'home' : b.dataset.goto));
document.querySelectorAll('#ranges button').forEach(b => b.onclick = () => {
  state.range = +b.dataset.range;
  document.querySelectorAll('#ranges button').forEach(x => x.classList.toggle('on', x === b));
  render();
});
$('compareBtn').onclick = () => { state.compare = !state.compare; LS.set('compare', state.compare ? '1' : '0'); render(); };
$('showDry').onchange = e => { state.showDry = e.target.checked; render(); };
$('refreshBtn').onclick = () => load();
$('settingsForm').onsubmit = e => {
  e.preventDefault();
  const t = $('tokenInput').value.trim(), r = $('repoInput').value.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\/$/, '');
  if (t) LS.set('token', t);
  LS.set('repo', r || DEFAULT_REPO);
  state.demo = false;
  goto('home'); load();
};
$('demoBtn').onclick = () => { state.demo = true; goto('home'); load(); };
$('clearBtn').onclick = () => {
  for (const k of ['token', 'cache.us', 'cache.kr']) LS.del(k);
  state.data = { us: null, kr: null };
  $('tokenInput').value = '';
  setBanner('토큰과 저장된 기록을 이 기기에서 지웠어요.');
  render();
};
let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(render, 120); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && LS.get('token') && !state.demo) load(); });

// ── 샘플 데이터 ──────────────────────────────────────────
function demoData(m) {
  let seed = m === 'us' ? 7 : 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const start = m === 'us' ? 100000 : 10000000;
  const snaps = [], d = new Date(); d.setDate(d.getDate() - 130);
  let eq = start;
  for (let i = 0; i < 130; i++) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() === 0 || d.getDay() === 6) continue;
    eq *= 1 + (rnd() - 0.47) * 0.018;
    const day = d.toISOString().slice(0, 10);
    snaps.push({ ts: `${day}T${m === 'us' ? '04:00' : '14:00'}:00+09:00`, equity: +eq.toFixed(2), cash: +(eq * 0.45).toFixed(2), dry_run: false });
  }
  const syms = m === 'us' ? [['AAPL', 232.1], ['NVDA', 141.5], ['MSFT', 428.3]] : [['005930', 71200], ['000660', 182500]];
  const trades = [];
  const pick = k => snaps[Math.floor(snaps.length * k)].ts;
  trades.push({ ts: pick(0.1), symbol: syms[0][0], side: 'buy', qty: m === 'us' ? 80 : 120, price: syms[0][1] * 0.9, reason: '상승 추세', dry_run: false });
  trades.push({ ts: pick(0.35), symbol: syms[1][0], side: 'buy', qty: m === 'us' ? 130 : 40, price: syms[1][1] * 1.04, reason: '상승 추세', dry_run: false });
  trades.push({ ts: pick(0.5), symbol: syms[1][0], side: 'sell', qty: m === 'us' ? 130 : 40, price: syms[1][1] * 0.988, reason: '분할 매도 (평단 대비 +25%)', dry_run: false });
  trades.push({ ts: pick(0.7), symbol: syms[1][0], side: 'buy', qty: m === 'us' ? 140 : 45, price: syms[1][1] * 0.95, reason: '상승 추세', dry_run: false });
  trades.push({ ts: pick(0.97), symbol: syms.at(-1)[0], side: 'buy', qty: 10, price: syms.at(-1)[1], reason: '상승 추세', dry_run: true });
  const pos = (s, qty, avg, cur) => ({ symbol: s, qty, avg_price: avg, current_price: cur, pnl_pct: cur / avg - 1, stop_price: null, take_price: null, next_add_price: avg * 0.85, next_sell_price: avg * 1.25 });
  const positions = [pos(syms[0][0], trades[0].qty, trades[0].price, syms[0][1]), pos(syms[1][0], trades[3].qty, trades[3].price, syms[1][1])];
  const bench = m === 'us' ? ['SPY', 598.2] : ['069500', 41250];
  const watch = m === 'us' ? ['AAPL', 'MSFT', 'NVDA', 'SPY'] : ['005930', '000660', '035420'];
  const lastPx = Object.fromEntries([...syms, bench, ['035420', 214000]]);
  const closes = {}, items = {};
  const days = []; const dd = new Date(); dd.setDate(dd.getDate() - 380);
  while (days.length < 260) { dd.setDate(dd.getDate() + 1); if (dd.getDay() % 6) days.push(dd.toISOString().slice(0, 10)); }
  for (const s of [...new Set([...watch, bench[0]])]) {
    const vol = s === bench[0] ? 0.009 : 0.017, drift = s === bench[0] ? 0.0004 : (s === 'MSFT' || s === '035420') ? -0.0012 : 0.0007;
    const path = [1]; for (let i = 1; i < 260; i++) path.push(path[i - 1] * (1 + drift + (rnd() - 0.5) * 2 * vol));
    const k = (lastPx[s] || 100) / path.at(-1);
    closes[s] = days.map((dt, i) => [dt, +(path[i] * k).toFixed(m === 'us' ? 2 : 0)]);
    const c = closes[s].map(r => r[1]), avg = w => c.slice(-w).reduce((a, b) => a + b, 0) / w;
    items[s] = { signal: avg(20) > avg(60) ? 'buy' : 'sell', close: c.at(-1), ma_short: +avg(20).toFixed(2), ma_long: +avg(60).toFixed(2) };
  }
  return { market: m, currency: m === 'us' ? 'USD' : 'KRW', updated: snaps.at(-1).ts, benchmark: bench[0],
    settings: { stop_loss_pct: null, take_profit_pct: null, short_window: 20, long_window: 60, watchlist: watch },
    snapshots: snaps, positions, trades, signals: { ts: snaps.at(-1).ts, items }, closes };
}

// ── 시작 ──────────────────────────────────────────────
if (new URLSearchParams(location.search).has('demo')) state.demo = true;
goto(['positions', 'symbols', 'trades', 'settings'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home');
load();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
