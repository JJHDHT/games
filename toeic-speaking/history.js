// Practice history: every finished attempt is kept on this phone (localStorage),
// without audio, so past results, feedback and grades can be reopened later.
"use strict";

const LS_HIST = "ts.history";
const HIST_MAX = 60;

function loadHistory() {
  try { return JSON.parse(localStorage.getItem(LS_HIST) || "[]"); } catch { return []; }
}

function storeHistory(list) {
  list.sort((a, b) => b.date - a.date);
  list = list.slice(0, HIST_MAX);
  // If the phone's storage is full, drop the oldest entries until it fits.
  while (list.length) {
    try { localStorage.setItem(LS_HIST, JSON.stringify(list)); return; }
    catch { list.pop(); }
  }
  localStorage.removeItem(LS_HIST);
}

function upsertHistory(entry) {
  const list = loadHistory().filter((x) => x.id !== entry.id);
  list.push(entry);
  storeHistory(list);
}

function fmtDate(ts) {
  const d = new Date(ts);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

// ---------- saving ----------
function saveReadHistory(passage, result) {
  if (!passage || !result) return;
  if (!result.histId) result.histId = "r" + Date.now();
  upsertHistory({
    id: result.histId, kind: "read", itemId: passage.id, title: passage.title, date: Number(result.histId.slice(1)),
    result: { tokens: result.tokens, inserted: result.inserted, scores: result.scores, durationSec: result.durationSec },
  });
}

function saveQaHistory(s) {
  if (!s || !s.results) return;
  if (!s.histId) { s.date = s.date || Date.now(); s.histId = "q" + s.date; }
  upsertHistory({
    id: s.histId, kind: "qa", itemId: s.item.id, title: s.item.title, date: s.date,
    results: s.results.map((r) => ({
      label: r.label, q: r.q, time: r.time, model: r.model, expressions: r.expressions,
      rec: r.rec ? { text: r.rec.text, seconds: r.rec.seconds, accuracy: r.rec.accuracy, fluency: r.rec.fluency, prosody: r.rec.prosody } : null,
      fb: r.fb || null,
      fbErr: r.fbErr ? { code: r.fbErr.code } : null,
    })),
  });
}

// ---------- list ----------
function entrySummary(e) {
  if (e.kind === "read") {
    const s = e.result.scores.overall;
    return { chip: "지문 읽기", right: `<span class="best" style="color:${scoreColor(s)}">${s}점</span>` };
  }
  const item = findQa(e.itemId);
  const chip = item && item.type === "Q11" ? "의견 말하기" : "질문 답하기";
  const lv = e.results.filter((r) => r.fb && r.fb.level).map((r) => gradeIdx(r.fb.level)).sort((a, b) => a - b);
  if (lv.length) {
    const g = GRADES[lv[Math.floor(lv.length / 2)]][0];
    return { chip, right: `<span class="lv sm ${gradeClass(g)}">${esc(g)}</span>` };
  }
  const sc = e.results.filter((r) => r.fb && r.fb.score != null);
  if (sc.length) {
    const a = sc.reduce((x, r) => x + r.fb.score, 0), m = sc.reduce((x, r) => x + r.fb.max, 0);
    return { chip, right: `<span class="best">${a}/${m}</span>` };
  }
  return { chip, right: '<span class="best none">피드백 없음</span>' };
}

function renderHistory() {
  const list = loadHistory();
  const chev = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>';
  if (!list.length) {
    $("hist-list").innerHTML = '<div class="card hist-empty">아직 기록이 없어요.<br>연습을 마치면 여기에 자동으로 저장돼요.</div>';
  } else {
    let html = "", day = "";
    for (const e of list) {
      const d = new Date(e.date);
      const dk = `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`;
      if (dk !== day) { if (day) html += "</div>"; html += `<div class="hist-day">${dk}</div><div class="list">`; day = dk; }
      const sm = entrySummary(e);
      html += `<button class="card item" data-hist="${esc(e.id)}">
        <div class="meta"><span class="chip">${esc(sm.chip)}</span><div class="t">${esc(e.title)}</div>
        <div class="when">${fmtDate(e.date).split(" ")[1]}</div></div>${sm.right}${chev}</button>`;
    }
    html += "</div>";
    $("hist-list").innerHTML = html;
    $("hist-list").querySelectorAll("[data-hist]").forEach((el) => el.addEventListener("click", () => openHistoryEntry(el.dataset.hist)));
  }
  $("hist-note").textContent = `이 폰에 최근 ${HIST_MAX}개까지 저장돼요. 녹음 파일은 저장하지 않아요.`;
  $("hist-clear").textContent = "기록 모두 지우기";
  $("hist-clear").dataset.armed = "";
  $("hist-clear").hidden = !list.length;
}

function openHistoryEntry(id) {
  const e = loadHistory().find((x) => x.id === id);
  if (!e) return;
  window.histReturn = true;
  if (e.kind === "read") {
    const passage = PASSAGES.find((p) => p.id === e.itemId);
    if (!passage) return;
    current = passage;
    const result = { ...e.result, histId: e.id };
    renderResult(result, null);
    renderCoaching(result);
    document.querySelector("#v-result h1").textContent = `${passage.title} · ${fmtDate(e.date).split(" ")[0]}`;
  } else {
    const item = findQa(e.itemId);
    if (!item) return;
    const results = e.results.map((r) => (r.fb || r.fbErr ? r : { ...r, fbErr: { code: r.rec && r.rec.text ? "no_feedback" : "empty_answer" } }));
    const s = { item, results, date: e.date, histId: e.id };
    qaResults = s;
    renderQaResults(s);
  }
}

$("open-history").addEventListener("click", () => { renderHistory(); show("history"); });
$("hist-clear").addEventListener("click", () => {
  const b = $("hist-clear");
  if (!b.dataset.armed) { b.dataset.armed = "1"; b.textContent = "한 번 더 누르면 모든 기록이 지워져요"; return; }
  localStorage.removeItem(LS_HIST);
  renderHistory();
});
