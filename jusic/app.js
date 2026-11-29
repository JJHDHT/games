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
function axisMoney(n, m = state.market) {
  if (m === 'us') return n >= 1000 ? '$' + (n / 1000).toFixed(n >= 100000 ? 0 : 1) + 'k' : '$' + n.toFixed(0);
  if (n >= 1e8) return (n / 1e8).toFixed(2).replace(/\.?0+$/, '') + '억';
  return Math.round(n / 1e4).toLocaleString('ko-KR') + '만';
}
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

async function load() {
  setBanner('');
  if (state.demo) { state.data = { us: demoData('us'), kr: demoData('kr') }; setBanner('샘플 데이터를 보고 있어요. 실제 기록과는 무관해요.', '실제 데이터 보기', () => { state.demo = false; load(); }); render(); return; }
  const token = LS.get('token');
  if (!token) { render(); setBanner('기록을 불러오려면 GitHub 토큰을 먼저 등록해 주세요.', '설정 열기', () => goto('settings')); return; }

  const repo = LS.get('repo') || DEFAULT_REPO;
  const btn = $('refreshBtn'); btn.classList.add('spin');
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
    if (missing === 2) setBanner('아직 기록이 없어요. Actions에서 autotrade를 한 번 실행하면 생겨요.');
  } catch (e) {
    // 오프라인이면 마지막으로 받은 기록을 보여줌
    for (const m of ['us', 'kr']) if (!state.data[m]) { try { state.data[m] = JSON.parse(LS.get('cache.' + m)); } catch {} }
    const offline = e instanceof TypeError;
    setBanner(offline ? '네트워크에 연결할 수 없어 마지막으로 받은 기록을 보여드려요.' : e.message,
      offline ? '' : '설정 열기', offline ? null : () => goto('settings'));
  } finally {
    btn.classList.remove('spin');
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
    $('updated').textContent = '마지막 기록: ' + when(d.updated || last.ts) + (state.demo ? ' · 샘플' : '');
  } else {
    for (const id of ['equity', 'cash', 'invested', 'posCount']) $(id).textContent = '-';
    for (const id of ['today', 'total']) { $(id).textContent = '-'; $(id).className = ''; }
    $('updated').textContent = '';
  }

  renderChart(pts, m);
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

function renderChart(all, m) {
  const box = $('chart');
  let pts = all;
  if (state.range && all.length) {
    const cut = new Date(Date.parse(all.at(-1).date) - state.range * 86400000).toISOString().slice(0, 10);
    pts = all.filter(p => p.date >= cut);
  }
  const W = box.clientWidth || 320, H = box.clientHeight || 220;
  const pad = { l: 52, r: 10, t: 10, b: 24 };
  if (!pts.length) { box.innerHTML = '<div class="empty">아직 기록이 없어요.<br>자동 실행이 쌓이면 여기에 자산 추이가 그려져요.</div>'; box.onpointermove = null; return; }

  let lo = Math.min(...pts.map(p => p.equity)), hi = Math.max(...pts.map(p => p.equity));
  if (hi - lo < hi * 0.002) { const c = (hi + lo) / 2, h = Math.max(c * 0.005, 1); lo = c - h; hi = c + h; }
  const step = niceStep(hi - lo, 4);
  lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
  const x = i => pad.l + (pts.length === 1 ? (W - pad.l - pad.r) / 2 : i * (W - pad.l - pad.r) / (pts.length - 1));
  const y = v => pad.t + (hi - v) / (hi - lo) * (H - pad.t - pad.b);

  let g = '';
  for (let v = lo; v <= hi + step / 2; v += step) {
    g += `<line class="${v === lo ? 'baseline' : 'gridline'}" x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}"/>`;
    g += `<text class="tick" x="${pad.l - 8}" y="${y(v) + 4}" text-anchor="end">${esc(axisMoney(v, m))}</text>`;
  }
  const nLabels = Math.min(pts.length, W < 500 ? 4 : 6);
  const shown = new Set();
  for (let k = 0; k < nLabels; k++) {
    const i = nLabels === 1 ? 0 : Math.round(k * (pts.length - 1) / (nLabels - 1));
    if (shown.has(i)) continue; shown.add(i);
    const anchor = pts.length === 1 ? 'middle' : i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle';
    g += `<text class="tick" x="${x(i)}" y="${H - 6}" text-anchor="${anchor}">${shortDate(pts[i].date)}</text>`;
  }
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.equity).toFixed(1)}`).join('');
  const area = pts.length > 1 ? `<path class="area" d="${line}L${x(pts.length - 1)},${y(lo)}L${x(0)},${y(lo)}Z"/>` : '';
  const lastDot = `<circle class="dot" cx="${x(pts.length - 1)}" cy="${y(pts.at(-1).equity)}" r="4.5"/>`;

  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="자산 추이 차트">${g}${area}
    <path class="series" d="${line}"/>${lastDot}
    <g id="hover" visibility="hidden"><line class="cross" id="hx" y1="${pad.t}" y2="${H - pad.b}"/><circle class="dot" id="hd" r="5"/></g></svg>`
    + (pts.length === 1 ? '<div class="empty" style="inset:auto 0 32px 0">기록이 하루치뿐이에요. 며칠 지나면 선이 그려져요.</div>' : '');

  const svg = box.querySelector('svg'), hov = svg.querySelector('#hover'), tip = $('tooltip');
  const show = e => {
    const r = svg.getBoundingClientRect();
    const px = (e.clientX - r.left) * (W / r.width);
    const i = pts.length === 1 ? 0 : Math.max(0, Math.min(pts.length - 1, Math.round((px - pad.l) / ((W - pad.l - pad.r) / (pts.length - 1)))));
    const p = pts[i], prev = pts[i - 1];
    svg.querySelector('#hx').setAttribute('x1', x(i)); svg.querySelector('#hx').setAttribute('x2', x(i));
    svg.querySelector('#hd').setAttribute('cx', x(i)); svg.querySelector('#hd').setAttribute('cy', y(p.equity));
    hov.setAttribute('visibility', 'visible');
    const chg = prev ? p.equity / prev.equity - 1 : null;
    tip.innerHTML = `<div class="t">${p.date.replace(/-/g, '.')}</div><b>${esc(money(p.equity, m))}</b>` +
      (chg != null ? ` <span class="${tone(chg)}">${pct(chg)}</span>` : '');
    tip.hidden = false;
    const tw = tip.offsetWidth, sx = r.left + x(i) * (r.width / W);
    tip.style.left = Math.max(8, Math.min(window.innerWidth - tw - 8, sx - tw / 2)) + 'px';
    tip.style.top = (r.top + y(p.equity) * (r.height / H) - tip.offsetHeight - 14) + 'px';
  };
  const hide = () => { hov.setAttribute('visibility', 'hidden'); tip.hidden = true; };
  svg.addEventListener('pointermove', show);
  svg.addEventListener('pointerdown', show);
  svg.addEventListener('pointerleave', hide);
  svg.addEventListener('pointercancel', hide);
}

function renderTable(pts, m) {
  $('eqTable').innerHTML = pts.length ? pts.map((p, i) => {
    const prev = pts[i - 1], chg = prev ? p.equity / prev.equity - 1 : null;
    return `<tr><td>${p.date.replace(/-/g, '.')}</td><td class="num">${esc(money(p.equity, m))}</td><td class="num ${tone(chg)}">${chg == null ? '-' : pct(chg)}</td></tr>`;
  }).reverse().join('') : '<tr><td colspan="3" class="empty-list">기록 없음</td></tr>';
}

function renderPositions(d, m) {
  const list = (d?.positions || []).slice().sort((a, b) => b.qty * b.current_price - a.qty * a.current_price);
  if (!list.length) { $('positions').innerHTML = '<div class="empty-list">보유 종목이 없어요.</div>'; return; }
  const sl = d.settings?.stop_loss_pct ?? 0.05, tp = d.settings?.take_profit_pct ?? 0.15;
  $('positions').innerHTML = list.map(p => {
    const stop = p.stop_price ?? p.avg_price * (1 - sl), take = p.take_price ?? p.avg_price * (1 + tp);
    const span = take - stop || 1;
    const at = v => Math.max(0, Math.min(100, (v - stop) / span * 100));
    const pnl = p.pnl_pct ?? (p.current_price / p.avg_price - 1);
    const a = at(p.avg_price), n = at(p.current_price);
    const nm = name(p.symbol, m);
    return `<div class="pos">
      <div class="pos-top"><div class="pos-name">${esc(nm || p.symbol)}${nm ? `<small>${esc(p.symbol)}</small>` : ''}</div>
        <div class="pos-pnl ${tone(pnl)}">${pct(pnl)}</div></div>
      <div class="pos-sub"><span>${p.qty.toLocaleString()}주 · 평단 ${price(p.avg_price, m)} → 현재 ${price(p.current_price, m)}</span>
        <span class="${tone(pnl)}">${signedMoney((p.current_price - p.avg_price) * p.qty, m)}</span></div>
      <div class="meter" role="img" aria-label="손절가 ${price(stop, m)}, 익절가 ${price(take, m)}, 현재가 ${price(p.current_price, m)}">
        <div class="fill ${tone(pnl)}" style="left:${Math.min(a, n)}%;width:${Math.abs(n - a)}%"></div>
        <div class="avg" style="left:${a}%"></div><div class="now" style="left:${n}%"></div></div>
      <div class="meter-labels"><span>손절 ${price(stop, m)}</span><span>평가 ${money(p.qty * p.current_price, m)}</span><span>익절 ${price(take, m)}</span></div>
    </div>`;
  }).join('');
}

function renderTrades(d, m) {
  const all = (d?.trades || []).slice().reverse();
  const list = state.showDry ? all : all.filter(t => !t.dry_run);
  const hidden = all.length - list.length;
  if (!list.length) {
    $('trades').innerHTML = `<div class="empty-list">아직 체결 내역이 없어요.${hidden ? `<br>테스트 실행 ${hidden}건은 숨겨져 있어요.` : ''}</div>`;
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

// ── 화면 전환 / 이벤트 ─────────────────────────────────────
function goto(tab) {
  state.tab = tab;
  document.querySelectorAll('.panel').forEach(p => p.classList.toggle('on', p.dataset.tab === tab));
  document.querySelectorAll('.tabbar button').forEach(b => b.classList.toggle('on', b.dataset.goto === tab));
  document.querySelector('.grid').classList.toggle('show-settings', tab === 'settings');
  if (tab === 'settings') { $('tokenInput').value = LS.get('token') || ''; $('repoInput').value = LS.get('repo') || DEFAULT_REPO; }
  if (tab === 'home') render();  // 숨겨져 있던 차트 크기 다시 계산
  window.scrollTo(0, 0);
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
  trades.push({ ts: pick(0.5), symbol: syms[1][0], side: 'sell', qty: m === 'us' ? 130 : 40, price: syms[1][1] * 0.988, reason: '손절 -5.0%', dry_run: false });
  trades.push({ ts: pick(0.7), symbol: syms[1][0], side: 'buy', qty: m === 'us' ? 140 : 45, price: syms[1][1] * 0.95, reason: '상승 추세', dry_run: false });
  trades.push({ ts: pick(0.97), symbol: syms.at(-1)[0], side: 'buy', qty: 10, price: syms.at(-1)[1], reason: '상승 추세', dry_run: true });
  const pos = (s, qty, avg, cur) => ({ symbol: s, qty, avg_price: avg, current_price: cur, pnl_pct: cur / avg - 1, stop_price: avg * 0.95, take_price: avg * 1.15 });
  const positions = [pos(syms[0][0], trades[0].qty, trades[0].price, syms[0][1]), pos(syms[1][0], trades[3].qty, trades[3].price, syms[1][1])];
  return { market: m, currency: m === 'us' ? 'USD' : 'KRW', updated: snaps.at(-1).ts, settings: { stop_loss_pct: 0.05, take_profit_pct: 0.15 },
    snapshots: snaps, positions, trades, signals: { ts: snaps.at(-1).ts, items: {} } };
}

// ── 시작 ──────────────────────────────────────────────
if (new URLSearchParams(location.search).has('demo')) state.demo = true;
goto(['positions', 'trades', 'settings'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home');
load();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
