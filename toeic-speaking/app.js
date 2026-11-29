// TOEIC Speaking coach — shared helpers + Q1–2 Read a Text Aloud (Q5–7/Q11 live in qa.js)
"use strict";

const WORKER_URL = "https://toeic-coach.toeic-coach-worker.workers.dev";

const PREP_SEC = 45;
const SPEAK_SEC = 45;
const LS_PASS = "ts.pass";
const LS_BEST = "ts.best";

const $ = (id) => document.getElementById(id);
const views = ["gate", "home", "practice", "result", "qa", "qaresult", "history"];
let current = null;      // current passage
let run = null;          // state of an in-progress attempt
let lastResult = null;   // for the word sheet

// ---------- navigation ----------
function show(name) {
  for (const v of views) $("v-" + v).hidden = v !== name;
  window.scrollTo(0, 0);
}
document.querySelectorAll("[data-back]").forEach((b) =>
  b.addEventListener("click", () => {
    abortRun(); if (window.abortQa) abortQa();
    // A past result opened from History goes back to History.
    const fromHist = window.histReturn && b.closest("#v-result, #v-qaresult");
    window.histReturn = false;
    if (fromHist) { renderHistory(); show("history"); return; }
    renderHome(); show("home");
  }),
);

// ---------- passcode ----------
const pass = () => localStorage.getItem(LS_PASS) || "";
$("gate-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const code = $("gate-input").value.trim();
  if (!code) return;
  $("gate-err").textContent = "";
  localStorage.setItem(LS_PASS, code);
  try {
    await getToken(); // validates the code
    renderHome(); show("home");
  } catch (err) {
    localStorage.removeItem(LS_PASS);
    $("gate-err").textContent = err.code === "bad_passcode" ? "코드가 맞지 않아요." : friendly(err);
  }
});
$("logout").addEventListener("click", () => {
  localStorage.removeItem(LS_PASS);
  $("gate-input").value = "";
  show("gate");
});

// ---------- worker calls ----------
async function api(path, body) {
  let res;
  try {
    res = await fetch(WORKER_URL + path, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Passcode": pass() },
      body: JSON.stringify(body || {}),
    });
  } catch {
    const e = new Error("network"); e.code = "network"; throw e;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(data.error || "http_" + res.status); e.code = data.error || "http"; throw e; }
  return data;
}
const getToken = () => api("/token");

function friendly(err) {
  switch (err && err.code) {
    case "network": return "서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.";
    case "bad_passcode": return "입장 코드가 바뀌었어요. 아래에서 다시 입력해 주세요.";
    case "rate_limited": return "요청이 많아요. 잠시 후 다시 시도해 주세요.";
    case "mic": return "마이크를 쓸 수 없어요. 설정 → Safari(또는 브라우저) → 마이크 권한을 허용해 주세요.";
    case "nospeech": return "음성이 인식되지 않았어요. 조금 더 크게, 폰 가까이에서 읽어 주세요.";
    case "ai_quota": return "오늘 쓸 수 있는 무료 AI 피드백을 다 썼어요. 내일 다시 쓸 수 있어요. 모범 답안과 'Claude에게 물어보기'는 계속 쓸 수 있어요.";
    case "ai_error": case "ai_bad_output": return "AI 피드백을 만들지 못했어요. 잠시 후 다시 시도해 주세요.";
    case "empty_answer": return "인식된 답변이 없어서 피드백을 만들 수 없어요.";
    case "no_feedback": return "피드백을 받기 전에 화면을 나가서 저장된 피드백이 없어요.";
    default: return "문제가 생겼어요. 잠시 후 다시 시도해 주세요." + (err && err.code ? ` (${err.code})` : "");
  }
}

// ---------- home ----------
const bests = () => JSON.parse(localStorage.getItem(LS_BEST) || "{}");
function renderHome() {
  const b = bests();
  const chev = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>';
  $("list").innerHTML = PASSAGES.map((p) => {
    const s = b[p.id];
    const best = s == null
      ? '<span class="best none">미응시</span>'
      : `<span class="best" style="color:${scoreColor(s)}">${s}</span>`;
    return `<button class="card item" data-id="${p.id}">
      <div class="meta"><span class="chip">${esc(p.type)}</span><div class="t">${esc(p.title)}</div></div>
      ${best}${chev}</button>`;
  }).join("");
  $("list").querySelectorAll(".item").forEach((el) =>
    el.addEventListener("click", () => openPractice(el.dataset.id)),
  );
  const qb = JSON.parse(localStorage.getItem("ts.qbest") || "{}");
  const qaItem = (x, chip) => {
    const r = qb[x.id];
    const best = r == null
      ? '<span class="best none">미응시</span>'
      : `<span class="best" style="color:${scoreColor((100 * r.score) / r.max)}">${r.score}/${r.max}</span>`;
    return `<button class="card item" data-qa="${x.id}">
      <div class="meta"><span class="chip">${esc(chip)}</span><div class="t">${esc(x.title)}</div></div>
      ${best}${chev}</button>`;
  };
  $("list-q57").innerHTML = QA_SETS.map((x) => qaItem(x, "질문 3개")).join("");
  $("list-q11").innerHTML = Q11_PROMPTS.map((x) => qaItem(x, "의견")).join("");
  document.querySelectorAll("[data-qa]").forEach((el) =>
    el.addEventListener("click", () => openQa(el.dataset.qa)),
  );
  const done = (ids, store) => ids.filter((id) => store[id] != null).length;
  $("cnt-q12").textContent = `${done(PASSAGES.map((x) => x.id), b)}/${PASSAGES.length} 완료`;
  $("cnt-q57").textContent = `${done(QA_SETS.map((x) => x.id), qb)}/${QA_SETS.length} 완료`;
  $("cnt-q11").textContent = `${done(Q11_PROMPTS.map((x) => x.id), qb)}/${Q11_PROMPTS.length} 완료`;
  setTab(localStorage.getItem("ts.tab") || "q12");
}

// Random pick, preferring items never attempted.
function pickRandom(tab) {
  const b = bests();
  const qb = JSON.parse(localStorage.getItem("ts.qbest") || "{}");
  const pool = tab === "q12" ? PASSAGES : tab === "q57" ? QA_SETS : Q11_PROMPTS;
  const store = tab === "q12" ? b : qb;
  const fresh = pool.filter((x) => store[x.id] == null);
  const from = fresh.length ? fresh : pool;
  const x = from[Math.floor(Math.random() * from.length)];
  if (tab === "q12") openPractice(x.id); else openQa(x.id);
}
document.querySelectorAll("[data-rand]").forEach((el) => el.addEventListener("click", () => pickRandom(el.dataset.rand)));
function setTab(t) {
  localStorage.setItem("ts.tab", t);
  document.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === t)));
  document.querySelectorAll("[data-panel]").forEach((p) => { p.hidden = p.dataset.panel !== t; });
}
document.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => setTab(b.dataset.tab)));

// ---------- passage tokenization ----------
// Display tokens split on spaces; each has 1+ normalized sub-words (split on hyphens)
// so "twenty-eight" matches the recognizer's "twenty" "eight".
const ALIASES = { dr: "doctor", mr: "mister", mrs: "missus", ms: "miss" };
function norm(w) {
  const s = w.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[’‘]/g, "'").replace(/[^a-z0-9']/g, "").replace(/^'+|'+$/g, "");
  return ALIASES[s] || s;
}
function tokenize(text) {
  return text.split(/\s+/).filter(Boolean).map((raw) => ({
    raw,
    subs: raw.split(/[-–—]/).map(norm).filter(Boolean),
  }));
}

function openPractice(id) {
  window.histReturn = false;
  current = PASSAGES.find((p) => p.id === id);
  $("p-title").textContent = current.title;
  $("p-text").textContent = current.text;
  setStage("idle");
  $("p-err").textContent = "";
  show("practice");
}

function setStage(s) {
  $("stage-idle").hidden = s !== "idle";
  $("stage-run").hidden = s !== "run";
  $("stage-busy").hidden = s !== "busy";
}

// ---------- TTS: Azure neural voice (free F0 tier), browser voice as fallback ----------
const TTS_VOICE = "en-US-JennyNeural";
const SILENT_WAV = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
const ttsCache = new Map();
let ttsAudio = null;
let ttsDone = null;

let tokenCache = null;
async function freshToken() {
  if (tokenCache && Date.now() - tokenCache.at < 8 * 60 * 1000) return tokenCache.tok;
  const tok = await getToken();
  tokenCache = { tok, at: Date.now() };
  return tok;
}

// Call synchronously inside a tap so iOS lets this audio element play later.
function unlockAudio() {
  if (!ttsAudio) ttsAudio = new Audio();
  try { ttsAudio.src = SILENT_WAV; ttsAudio.play().catch(() => {}); } catch {}
}

function escXml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]);
}

async function synthUrl(text, rate) {
  const key = rate + "|" + text;
  if (ttsCache.has(key)) return ttsCache.get(key);
  const S = window.SpeechSDK;
  if (!S) throw new Error("sdk");
  const tok = await freshToken();
  const cfg = S.SpeechConfig.fromAuthorizationToken(tok.token, tok.region);
  cfg.speechSynthesisOutputFormat = S.SpeechSynthesisOutputFormat.Audio24Khz48KBitRateMonoMp3;
  const synth = new S.SpeechSynthesizer(cfg, null);
  const pct = Math.round((rate - 1) * 100);
  const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US"><voice name="${TTS_VOICE}"><prosody rate="${pct >= 0 ? "+" : ""}${pct}%">${escXml(text)}</prosody></voice></speak>`;
  const url = await new Promise((resolve, reject) => {
    const t = setTimeout(() => { try { synth.close(); } catch {} reject(new Error("tts_timeout")); }, 15000);
    synth.speakSsmlAsync(ssml, (r) => {
      clearTimeout(t); synth.close();
      if (r.reason === S.ResultReason.SynthesizingAudioCompleted) resolve(URL.createObjectURL(new Blob([r.audioData], { type: "audio/mpeg" })));
      else reject(new Error(r.errorDetails || "tts_failed"));
    }, (e) => { clearTimeout(t); try { synth.close(); } catch {} reject(e); });
  });
  ttsCache.set(key, url);
  return url;
}

function stopTts() {
  if (ttsAudio) ttsAudio.pause();
  if (window.speechSynthesis) speechSynthesis.cancel();
  if (ttsDone) { const d = ttsDone; ttsDone = null; d(); }
}

function playUrl(url) {
  return new Promise((resolve) => {
    if (!ttsAudio) ttsAudio = new Audio();
    const a = ttsAudio;
    const done = () => { if (ttsDone === done) ttsDone = null; a.onended = a.onerror = null; resolve(); };
    ttsDone = done;
    a.onended = done; a.onerror = done;
    a.src = url;
    a.play().catch(done);
  });
}

function browserSpeak(text, rate) {
  return new Promise((resolve) => {
    if (!("speechSynthesis" in window)) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US"; u.rate = rate;
    const vs = speechSynthesis.getVoices();
    const v = vs.find((x) => x.lang === "en-US" && /Samantha|Google US|Aria|Jenny|Natural/i.test(x.name)) || vs.find((x) => x.lang === "en-US");
    if (v) u.voice = v;
    let finished = false;
    const done = () => { if (!finished) { finished = true; clearTimeout(t); if (ttsDone === done) ttsDone = null; resolve(); } };
    const t = setTimeout(done, 3000 + text.split(/\s+/).length * 450);
    ttsDone = done;
    u.onend = done; u.onerror = done;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  });
}

// Speak text and resolve when playback ends.
async function tts(text, rate = 1) {
  stopTts();
  let url;
  try { url = await synthUrl(text, rate); }
  catch (e) { console.warn("Azure TTS failed, using browser voice", e); return browserSpeak(text, rate); }
  return playUrl(url);
}

// Fire-and-forget from a button tap.
function say(text, rate = 1) {
  unlockAudio();
  tts(text, rate);
}

$("p-listen").addEventListener("click", () => current && say(current.text));

// ---------- attempt flow ----------
$("btn-start").addEventListener("click", startAttempt);
$("btn-again").addEventListener("click", () => { openPractice(current.id); });
$("btn-skip").addEventListener("click", () => run && run.phase === "prep" && beginSpeaking());
$("btn-stop").addEventListener("click", () => run && run.phase === "speak" && finishSpeaking());

async function startAttempt() {
  $("p-err").textContent = "";
  stopTts();
  if (!window.SpeechSDK) { $("p-err").textContent = "음성 엔진을 불러오는 중이에요. 잠시 후 다시 눌러 주세요."; return; }
  // Ask for the microphone inside the tap so iOS Safari allows audio capture later.
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 },
    });
  } catch {
    $("p-err").textContent = friendly({ code: "mic" });
    return;
  }
  run = { phase: "prep", stream, segments: [], timer: null, tokenP: getToken() };
  run.tokenP.catch(() => {}); // surfaced later
  setStage("run");
  setPhase("prep", PREP_SEC);
}

function setPhase(phase, seconds) {
  run.phase = phase;
  const isRec = phase === "speak";
  $("phase").classList.toggle("rec", isRec);
  $("phase-label").textContent = isRec ? "녹음 중 — 지문을 읽어 주세요" : "준비 시간 — 속으로 읽어 보세요";
  $("btn-skip").hidden = isRec;
  $("btn-stop").hidden = !isRec;
  const start = Date.now();
  clearInterval(run.timer);
  const tick = () => {
    const left = Math.max(0, seconds - (Date.now() - start) / 1000);
    $("phase-time").textContent = Math.ceil(left);
    $("phase-bar").style.width = (100 * (1 - left / seconds)) + "%";
    if (left <= 0) {
      clearInterval(run.timer);
      if (phase === "prep") beginSpeaking(); else finishSpeaking();
    }
  };
  tick();
  run.timer = setInterval(tick, 200);
}

async function beginSpeaking() {
  if (!run || run.phase !== "prep") return;
  clearInterval(run.timer);
  run.phase = "starting";
  $("phase-label").textContent = "마이크 준비 중…";
  let tok;
  try { tok = await run.tokenP; }
  catch (err) { failRun(err); return; }
  if (!run) return;

  const S = window.SpeechSDK;
  const speechConfig = S.SpeechConfig.fromAuthorizationToken(tok.token, tok.region);
  speechConfig.speechRecognitionLanguage = "en-US";
  // Continuous recognition over a ~45 s read; allow natural pauses.
  speechConfig.setProperty(S.PropertyId.Speech_SegmentationSilenceTimeoutMs, "1200");
  const audioConfig = S.AudioConfig.fromStreamInput(run.stream);
  const pa = new S.PronunciationAssessmentConfig(
    current.text,
    S.PronunciationAssessmentGradingSystem.HundredMark,
    S.PronunciationAssessmentGranularity.Phoneme,
    false, // miscue: we align ourselves across segments
  );
  pa.enableProsodyAssessment = true;
  pa.phonemeAlphabet = "IPA";
  const rec = new S.SpeechRecognizer(speechConfig, audioConfig);
  pa.applyTo(rec);
  rec.recognized = (_s, e) => {
    if (e.result.reason === S.ResultReason.RecognizedSpeech) {
      try { run.segments.push(JSON.parse(e.result.properties.getProperty(S.PropertyId.SpeechServiceResponse_JsonResult))); }
      catch { /* ignore malformed segment */ }
    }
  };
  rec.canceled = (_s, e) => {
    if (e.reason === S.CancellationReason.Error && run) {
      console.error("speech canceled", e.errorCode, e.errorDetails);
      run.cancelError = e.errorDetails || "canceled";
    }
  };
  run.rec = rec;

  // Keep a copy of the audio so the learner can hear themselves.
  try {
    const mime = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"].find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m));
    if (mime) {
      run.chunks = [];
      run.mr = new MediaRecorder(run.stream, { mimeType: mime });
      run.mr.ondataavailable = (ev) => ev.data.size && run && run.chunks.push(ev.data);
      run.mr.start(1000);
    }
  } catch { run.mr = null; }

  rec.startContinuousRecognitionAsync(
    () => { if (run) setPhase("speak", SPEAK_SEC); },
    (err) => failRun({ code: "speech_start", detail: err }),
  );
}

function finishSpeaking() {
  if (!run || run.phase !== "speak") return;
  clearInterval(run.timer);
  run.phase = "stopping";
  setStage("busy");
  $("busy-label").textContent = "발음 채점 중…";
  const r = run;
  const done = () => setTimeout(() => finalize(r), 300);
  r.rec.stopContinuousRecognitionAsync(done, done);
}

function stopMedia(r) {
  try { if (r.mr && r.mr.state !== "inactive") r.mr.stop(); } catch {}
  try { r.stream.getTracks().forEach((t) => t.stop()); } catch {}
  try { r.rec && r.rec.close(); } catch {}
}

function abortRun() {
  if (!run) return;
  clearInterval(run.timer);
  stopMedia(run);
  run = null;
}

function failRun(err) {
  const r = run;
  abortRun();
  console.error(err);
  setStage("idle");
  $("p-err").textContent = friendly(err);
  if (r && err && err.code === "bad_passcode") { localStorage.removeItem(LS_PASS); show("gate"); }
}

async function finalize(r) {
  // Let MediaRecorder flush its last chunk before we build the blob.
  if (r.mr && r.mr.state !== "inactive") {
    await new Promise((res) => { r.mr.onstop = res; try { r.mr.stop(); } catch { res(); } });
  }
  stopMedia(r);
  if (run !== r) return; // user navigated away
  run = null;

  if (!r.segments.length) {
    setStage("idle");
    $("p-err").textContent = r.cancelError ? friendly({ code: "speech" }) : friendly({ code: "nospeech" });
    return;
  }
  const audioUrl = r.chunks && r.chunks.length ? URL.createObjectURL(new Blob(r.chunks, { type: r.mr.mimeType })) : null;
  const result = assess(current.text, r.segments);
  saveBest(current.id, result.scores.overall);
  renderResult(result, audioUrl);
  renderCoaching(result);
  saveReadHistory(current, result);
}

// ---------- scoring ----------
function assess(text, segments) {
  const tokens = tokenize(text);
  const ref = []; // flattened sub-words with back-pointer to token
  tokens.forEach((t, ti) => t.subs.forEach((s) => ref.push({ w: s, ti })));

  const rec = [];
  let segDurSum = 0, flu = 0, pro = 0, proDur = 0;
  for (const seg of segments) {
    const nb = seg.NBest && seg.NBest[0];
    if (!nb) continue;
    const dur = seg.Duration || 1;
    const pa = nb.PronunciationAssessment || {};
    if (typeof pa.FluencyScore === "number") { flu += pa.FluencyScore * dur; segDurSum += dur; }
    if (typeof pa.ProsodyScore === "number") { pro += pa.ProsodyScore * dur; proDur += dur; }
    for (const w of nb.Words || []) {
      const wpa = w.PronunciationAssessment || {};
      const pros = (wpa.Feedback && wpa.Feedback.Prosody) || {};
      rec.push({
        w: norm(w.Word || ""),
        acc: typeof wpa.AccuracyScore === "number" ? wpa.AccuracyScore : null,
        err: wpa.ErrorType || "None",
        dur: w.Duration || 1,
        phonemes: (w.Phonemes || []).map((p) => [p.Phoneme, Math.round((p.PronunciationAssessment || {}).AccuracyScore ?? 0)]),
        brk: ((pros.Break && pros.Break.ErrorTypes) || []).filter((x) => x !== "None"),
        into: ((pros.Intonation && pros.Intonation.ErrorTypes) || []).filter((x) => x !== "None"),
      });
    }
  }

  // LCS alignment ref ↔ recognized
  const n = ref.length, m = rec.length;
  const same = (a, b) => a === b || (a.length >= 5 && b.length >= 5 && lev(a, b) <= 1);
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      dp[i][j] = same(ref[i].w, rec[j].w) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const inserted = [];
  for (let i = 0, j = 0; i < n || j < m;) {
    if (i < n && j < m && same(ref[i].w, rec[j].w)) { ref[i].r = rec[j]; i++; j++; }
    else if (j < m && (i >= n || dp[i][j + 1] >= dp[i + 1][j])) { inserted.push(rec[j].w); j++; }
    else i++;
  }

  let accSum = 0, accDur = 0, matched = 0;
  for (const s of ref) if (s.r) {
    matched++;
    if (s.r.acc != null) { accSum += s.r.acc * s.r.dur; accDur += s.r.dur; }
  }
  const accuracy = accDur ? accSum / accDur : 0;
  const fluency = segDurSum ? flu / segDurSum : 0;
  const prosody = proDur ? pro / proDur : null;
  const completeness = n ? (100 * matched) / n : 0;
  const parts = [accuracy, fluency, completeness].concat(prosody == null ? [] : [prosody]).sort((a, b) => a - b);
  const overall = parts.length === 4
    ? parts[0] * 0.4 + parts[1] * 0.2 + parts[2] * 0.2 + parts[3] * 0.2
    : parts[0] * 0.6 + parts[1] * 0.2 + parts[2] * 0.2;

  // Per display token
  const tokenInfo = tokens.map((t) => ({ raw: t.raw, subs: [] }));
  for (const s of ref) tokenInfo[s.ti].subs.push(s);

  const R = Math.round;
  return {
    tokens: tokenInfo,
    inserted,
    scores: {
      overall: R(overall), accuracy: R(accuracy), fluency: R(fluency),
      completeness: R(completeness), prosody: prosody == null ? null : R(prosody),
    },
    durationSec: R(segments.reduce((a, s) => a + (s.Duration || 0), 0) / 1e7),
  };
}

function lev(a, b) {
  const d = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0]; d[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const t = d[j];
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = t;
    }
  }
  return d[b.length];
}

function tokenScore(t) {
  const acc = t.subs.filter((s) => s.r && s.r.acc != null).map((s) => s.r.acc);
  if (!t.subs.length) return { cls: "", acc: null };
  if (t.subs.every((s) => !s.r)) return { cls: "miss", acc: null };
  const a = acc.length ? Math.min(...acc) : null;
  return { cls: a == null ? "" : a >= 80 ? "good" : a >= 60 ? "mid" : "bad", acc: a };
}
const scoreColor = (s) => (s >= 80 ? "var(--good)" : s >= 60 ? "var(--mid)" : "var(--bad)");
// Rough mapping to the 0–3 Q1–2 scale — for orientation only.
const grade = (s) => (s >= 85 ? "3점" : s >= 70 ? "2점" : s >= 50 ? "1점" : "0점");

function saveBest(id, score) {
  const b = bests();
  if (b[id] == null || score > b[id]) { b[id] = score; localStorage.setItem(LS_BEST, JSON.stringify(b)); }
}

// ---------- result view ----------
let audioEl = null;
function renderResult(result, audioUrl) {
  lastResult = result;
  document.querySelector("#v-result h1").textContent = "채점 결과";
  const s = result.scores;
  $("r-overall").textContent = s.overall;
  $("r-overall").style.color = scoreColor(s.overall);
  $("r-grade").textContent = grade(s.overall);
  const tiles = [
    ["정확도", s.accuracy, "각 소리를 정확히 냈는지"],
    ["유창성", s.fluency, "끊김 없이 자연스러운지"],
    ["완성도", s.completeness, "지문을 빠짐없이 읽었는지"],
    ["억양·리듬", s.prosody, "강세와 억양"],
  ];
  $("r-tiles").innerHTML = tiles.map(([k, v, title]) => v == null ? "" :
    `<div class="tile" title="${title}"><div class="k">${k}</div><div class="v">${v}</div>
     <div class="meter"><i style="width:${v}%;background:${scoreColor(v)}"></i></div></div>`).join("");

  $("r-text").innerHTML = result.tokens.map((t, i) => {
    const { cls } = tokenScore(t);
    const brk = t.subs.some((x) => x.r && x.r.brk.includes("UnexpectedBreak"));
    const tap = t.subs.some((x) => x.r) ? " tap" : "";
    return `<span class="w ${cls}${tap}${brk ? " brk" : ""}" data-i="${i}">${esc(t.raw)}</span>`;
  }).join(" ");
  $("r-text").querySelectorAll(".w.tap").forEach((el) =>
    el.addEventListener("click", () => openSheet(result.tokens[+el.dataset.i])),
  );

  const extra = [];
  if (result.inserted.length) extra.push(`지문에 없는 말: <b>${esc(result.inserted.slice(0, 8).join(", "))}</b>`);
  extra.push(`읽은 시간 약 ${result.durationSec}초`);
  $("r-extra").innerHTML = extra.join(" · ");
  $("r-extra").hidden = false;

  if (audioEl) { audioEl.pause(); URL.revokeObjectURL(audioEl.src); audioEl = null; }
  $("r-play").hidden = !audioUrl;
  if (audioUrl) audioEl = new Audio(audioUrl);

  show("result");
}
$("r-play").addEventListener("click", () => {
  if (!audioEl) return;
  if (audioEl.paused) { audioEl.currentTime = 0; audioEl.play(); } else audioEl.pause();
});

// ---------- word sheet ----------
let sheetWord = "";
function openSheet(t) {
  const { acc } = tokenScore(t);
  sheetWord = t.subs.map((s) => s.w).join(" ");
  $("s-word").textContent = t.raw.replace(/[.,!?;:"]+$/g, "");
  const errs = t.subs.map((s) => s.r && s.r.err).filter((e) => e && e !== "None");
  const brk = t.subs.some((s) => s.r && s.r.brk.length);
  const mono = t.subs.some((s) => s.r && s.r.into.includes("Monotone"));
  const notes = [acc == null ? "" : `정확도 ${acc}점`];
  if (errs.includes("Mispronunciation")) notes.push("발음 오류");
  if (brk) notes.push("이 단어 주변에서 끊김이 어색해요");
  if (mono) notes.push("억양이 단조로워요");
  $("s-sub").textContent = notes.filter(Boolean).join(" · ");
  const ph = t.subs.flatMap((s) => (s.r ? s.r.phonemes : []));
  $("s-ph").innerHTML = ph.length
    ? ph.map(([p, sc]) => `<div class="ph ${sc >= 80 ? "good" : sc >= 60 ? "mid" : "bad"}">${esc(p)}<small>${sc}</small></div>`).join("")
    : '<span class="muted small">음소 정보가 없어요.</span>';
  $("scrim").hidden = false; $("sheet").hidden = false;
}
function closeSheet() { $("scrim").hidden = true; $("sheet").hidden = true; }
$("scrim").addEventListener("click", closeSheet);
$("s-say").addEventListener("click", () => say(sheetWord, 0.9));
$("s-slow").addEventListener("click", () => say(sheetWord, 0.55));

// ---------- coaching ----------
function coachingPayload(result) {
  const all = [], low = [], omitted = [], unexpectedBreak = [], missingBreak = [], monotone = [];
  for (const t of result.tokens) for (const s of t.subs) {
    if (!s.r) { omitted.push(s.w); continue; }
    const a = s.r.acc == null ? null : Math.round(s.r.acc);
    all.push(`${s.w}:${a ?? "?"}`);
    if (a != null && a < 80) low.push({ w: s.w, acc: a, phonemes: s.r.phonemes });
    if (s.r.brk.includes("UnexpectedBreak")) unexpectedBreak.push(s.w);
    if (s.r.brk.includes("MissingBreak")) missingBreak.push(s.w);
    if (s.r.into.includes("Monotone")) monotone.push(s.w);
  }
  low.sort((a, b) => a.acc - b.acc);
  return {
    scores: result.scores,
    seconds_spoken: result.durationSec,
    words: all.join(" "),
    low_words: low.slice(0, 15),
    omitted_words: omitted,
    inserted_words: result.inserted.slice(0, 15),
    prosody: {
      unexpected_break_after: unexpectedBreak.slice(0, 12),
      missing_break_after: missingBreak.slice(0, 12),
      monotone_words: monotone.slice(0, 12),
    },
  };
}

// Rule-based coaching from phoneme + prosody results (free, instant).
function buildCoaching(result) {
  const s = result.scores;
  const byPh = new Map(); // phoneme -> {low, total, words:Set}
  let finalLow = 0;
  const finalWords = new Set();
  const omitted = [], unexpected = [], missing = [], monotone = [];
  for (const t of result.tokens) for (const sub of t.subs) {
    if (!sub.r) { omitted.push(sub.w); continue; }
    const ph = sub.r.phonemes;
    ph.forEach(([p, sc], i) => {
      const key = p.replace(/ː/g, "");
      if (!byPh.has(key)) byPh.set(key, { low: 0, total: 0, sum: 0, words: new Set() });
      const e = byPh.get(key);
      e.total++; e.sum += sc;
      if (sc < 60) { e.low++; e.words.add(sub.w); }
      if (i === ph.length - 1 && ph.length > 1 && sc < 60 && /^[tdkgpbsz]$/.test(key)) { finalLow++; finalWords.add(sub.w); }
    });
    if (sub.r.brk.includes("UnexpectedBreak")) unexpected.push(sub.w);
    if (sub.r.brk.includes("MissingBreak")) missing.push(sub.w);
    if (sub.r.into.includes("Monotone")) monotone.push(sub.w);
  }

  const items = [];
  const ranked = [...byPh.entries()]
    .filter(([p, e]) => PHONEME_TIPS[p] && e.low >= 1)
    .sort((a, b) => b[1].low - a[1].low || a[1].sum / a[1].total - b[1].sum / b[1].total);
  for (const [p, e] of ranked.slice(0, 3)) {
    const tip = PHONEME_TIPS[p];
    items.push({
      title: `${tip.name} 소리`,
      text: `${[...e.words].slice(0, 4).join(", ")}에서 ${tip.heard} ${tip.how}`,
      practice: tip.practice,
    });
  }
  if (finalLow >= 3 && items.length < 3) {
    const x = EXTRA_TIPS.finalConsonant;
    items.push({ title: x.title, text: `${[...finalWords].slice(0, 4).join(", ")} 등에서 ${x.text}`, practice: x.practice });
  }

  const flow = [];
  if (s.completeness < 90 && omitted.length) flow.push({ ...EXTRA_TIPS.completeness, words: omitted.slice(0, 6) });
  if (unexpected.length >= 2) flow.push({ ...EXTRA_TIPS.breaks, words: unexpected.slice(0, 5) });
  if (missing.length >= 2) flow.push({ ...EXTRA_TIPS.missingBreaks, words: missing.slice(0, 5) });
  if ((s.prosody != null && s.prosody < 75) || monotone.length >= 3) flow.push(EXTRA_TIPS.intonation);
  if (s.fluency < 70) flow.push(EXTRA_TIPS.fluency);

  const summary =
    s.overall >= 85 ? "아주 좋아요! 발음이 또렷하고 안정적이에요. 이제 억양을 더 살려서 자연스럽게 읽는 데 집중해 보세요."
    : s.overall >= 70 ? "전반적으로 잘 전달돼요. 아래 몇 가지 소리만 다듬으면 점수가 한 단계 올라갈 수 있어요."
    : s.overall >= 50 ? "뜻은 대부분 전달되지만 몇몇 소리가 불분명해요. 아래 소리부터 하나씩 연습해 보세요."
    : "아직 알아듣기 어려운 부분이 많아요. 천천히, 단어 하나하나 또렷하게 읽는 것부터 시작해 보세요.";
  const top = items[0] || flow[0];
  const next = top ? `다음 시도에서는 '${top.title}' 하나만 신경 써서 읽어 보세요.` : "같은 지문을 한 번 더 읽고, 다른 지문에도 도전해 보세요.";
  return { summary, items, flow, next };
}

function renderCoaching(result) {
  const c = buildCoaching(result);
  const li = (x) => `<li><b>${esc(x.title)}</b> — ${esc(x.text)}` +
    (x.words ? ` <span class="muted">(${esc(x.words.join(", "))})</span>` : "") +
    (x.practice ? `<div class="practice">연습: ${x.practice.map((w) => `<button class="say" data-say="${esc(w)}">${esc(w)}</button>`).join("")}</div>` : "") +
    "</li>";
  let html = `<h3>한 줄 총평</h3><p>${esc(c.summary)}</p>`;
  if (c.items.length) html += `<h3>고칠 소리</h3><ul>${c.items.map(li).join("")}</ul>`;
  if (c.flow.length) html += `<h3>억양과 흐름</h3><ul>${c.flow.map(li).join("")}</ul>`;
  html += `<h3>다음 연습</h3><p>${esc(c.next)}</p>`;
  $("coach-body").innerHTML = html;
  $("coach-body").querySelectorAll("[data-say]").forEach((b) => b.addEventListener("click", () => say(b.dataset.say, 0.85)));
  $("ask-claude").hidden = false;
  $("ask-open").hidden = true;
  $("ask-claude").textContent = "Claude에게 더 자세히 물어보기";
}

// "Ask Claude": copy a ready-made prompt, then open claude.ai (free plan works).
function claudePrompt(result) {
  return [
    "당신은 토익 스피킹 발음 코치입니다. 저는 한국어 모국어 화자이고, Q1–2 '지문 읽기'를 연습했습니다.",
    "아래는 제가 읽어야 했던 지문과 Microsoft Azure 발음 평가 결과(단어별 정확도, 낮은 단어의 IPA 음소 점수, 빠뜨린 단어, 끊김·억양 오류)입니다.",
    "점수에 가장 영향이 큰 문제 2~3개를 골라, 어떻게 들렸을지 → 입·혀를 어떻게 움직이면 되는지 → 연습 단어를 한국어로 알려 주세요. 억양·끊어 읽기 팁도 1~2개 주세요. 자동 평가는 음소 단위에서 가끔 틀리니 단정하지 말아 주세요.",
    "",
    "[지문]", current.text, "",
    "[평가 결과]", JSON.stringify(coachingPayload(result)),
  ].join("\n");
}
$("ask-claude").addEventListener("click", async () => {
  if (!lastResult) return;
  try {
    await navigator.clipboard.writeText(claudePrompt(lastResult));
    $("ask-claude").textContent = "복사됐어요 ✓ 아래 버튼으로 claude.ai를 열고 붙여넣기 하세요";
    $("ask-open").hidden = false;
  } catch {
    $("ask-claude").textContent = "복사에 실패했어요. 다시 눌러 주세요.";
  }
});

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

// ---------- boot ----------
if ("speechSynthesis" in window) speechSynthesis.getVoices(); // warm fallback voice list
if (pass()) { renderHome(); show("home"); } else show("gate");
