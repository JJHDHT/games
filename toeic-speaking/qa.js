// TOEIC Speaking Q5–7 (respond to questions) and Q11 (express an opinion).
// Flow per question: question read aloud (TTS) → prep countdown → recorded answer →
// Azure transcription + unscripted pronunciation scores → Workers AI feedback.
"use strict";

let qa = null;          // in-progress session
let qaResults = null;   // results of the last finished session
const LS_QBEST = "ts.qbest";

function findQa(id) {
  return QA_SETS.find((x) => x.id === id) || Q11_PROMPTS.find((x) => x.id === id);
}

function openQa(id) {
  abortQa();
  window.histReturn = false;
  const item = findQa(id);
  if (!item) return;
  qa = { item, cancelled: false };
  $("qa-title").textContent = item.title;
  $("qa-context").innerHTML = item.type === "Q11"
    ? `<b>Question 11 · Express an opinion</b>준비 45초, 답변 60초. 의견 → 이유 2개 → 예시 → 마무리 순서로 말해 보세요.`
    : `<b>Questions 5–7 · Respond to questions</b>${esc(item.context)}`;
  $("qa-q").hidden = true;
  $("qa-idle").hidden = false;
  $("qa-run").hidden = true;
  $("qa-err").textContent = "";
  $("qa-hint").textContent = item.type === "Q11"
    ? "문제를 듣고 45초 준비한 뒤 60초 동안 답해요."
    : "질문 3개가 차례로 나와요. 각각 3초 준비 후 15초 · 15초 · 30초 동안 답해요.";
  show("qa");
}

function abortQa() {
  if (!qa) return;
  qa.cancelled = true;
  clearInterval(qa.timer);
  stopTts();
  if (qa.recorder) qa.recorder.abort();
  qa = null;
}

$("qa-start").addEventListener("click", startQa);
$("qr-again").addEventListener("click", () => qaResults && openQa(qaResults.item.id));

async function startQa() {
  const s = qa;
  if (!s) return;
  $("qa-err").textContent = "";
  // Unlock audio playback on iOS inside the tap.
  unlockAudio();
  if (window.speechSynthesis) speechSynthesis.speak(new SpeechSynthesisUtterance(" "));
  if (!window.SpeechSDK) { $("qa-err").textContent = "음성 엔진을 불러오는 중이에요. 잠시 후 다시 눌러 주세요."; return; }
  // Ask for the microphone once now, then release it so the question audio plays through the speaker.
  try {
    const probe = await navigator.mediaDevices.getUserMedia({ audio: true });
    probe.getTracks().forEach((t) => t.stop());
  } catch {
    $("qa-err").textContent = friendly({ code: "mic" });
    return;
  }
  $("qa-idle").hidden = true;
  $("qa-run").hidden = false;

  const item = s.item;
  const steps = item.type === "Q11"
    ? [{ label: "Question 11", q: item.prompt, prep: item.prep, time: item.time, model: item.model, expressions: item.expressions }]
    : item.questions.map((x, i) => ({ label: `Question ${5 + i}`, ...x }));
  s.results = steps.map((st) => ({ ...st, rec: null, fb: null, fbErr: null, fbPromise: null }));

  try {
    if (item.type !== "Q11") {
      setQaPhase("listen", "상황 안내를 듣는 중…");
      await speakAsync(item.context, s);
    }
    for (let i = 0; i < steps.length; i++) {
      if (s.cancelled) return;
      const st = steps[i];
      $("qa-q").hidden = false;
      $("qa-qlabel").textContent = st.label;
      $("qa-qtext").textContent = st.q;
      setQaPhase("listen", "질문을 듣는 중…");
      await speakAsync(st.q, s);
      if (s.cancelled) return;
      await countdown(s, "prep", st.prep, item.type === "Q11");
      if (s.cancelled) return;
      const rec = await recordAnswer(s, st.time);
      if (s.cancelled) return;
      s.results[i].rec = rec;
      s.results[i].fbPromise = requestFeedback(s, i); // runs while the next question plays
    }
  } catch (err) {
    if (s.cancelled) return;
    console.error(err);
    $("qa-run").hidden = true;
    $("qa-idle").hidden = false;
    $("qa-err").textContent = friendly(err);
    if (err && err.code === "bad_passcode") { localStorage.removeItem(LS_PASS); show("gate"); }
    return;
  }
  if (s.cancelled) return;
  qa = null;
  qaResults = s;
  renderQaResults(s);
  saveQaHistory(s);
  Promise.all(s.results.map((r) => r.fbPromise)).then(() => { saveQaBest(s); saveQaHistory(s); });
}

// ---------- phases & timers ----------
function setQaPhase(kind, label, seconds) {
  $("qa-phase").classList.toggle("rec", kind === "rec");
  $("qa-phase-label").textContent = label;
  $("qa-phase-time").textContent = seconds == null ? "" : seconds;
  $("qa-phase-bar").style.width = kind === "listen" ? "0%" : $("qa-phase-bar").style.width;
  $("qa-skip").hidden = true;
  $("qa-stop").hidden = true;
}

function countdown(s, kind, seconds, skippable, onEarly) {
  return new Promise((resolve) => {
    setQaPhase(kind, kind === "prep" ? "준비 시간" : "답변하세요", seconds);
    const start = Date.now();
    const finish = () => { clearInterval(s.timer); s.finishNow = null; resolve(); };
    s.finishNow = finish;
    if (kind === "prep" && skippable) { $("qa-skip").hidden = false; $("qa-skip").onclick = finish; }
    if (kind === "rec") { $("qa-stop").hidden = false; $("qa-stop").onclick = () => { if (onEarly) onEarly(); finish(); }; }
    const tick = () => {
      if (s.cancelled) { clearInterval(s.timer); return; }
      const left = Math.max(0, seconds - (Date.now() - start) / 1000);
      $("qa-phase-time").textContent = Math.ceil(left);
      $("qa-phase-bar").style.width = (100 * (1 - left / seconds)) + "%";
      if (left <= 0) finish();
    };
    tick();
    clearInterval(s.timer);
    s.timer = setInterval(tick, 200);
  });
}

function speakAsync(text, s, rate = 1) {
  return s && s.cancelled ? Promise.resolve() : tts(text, rate);
}

// ---------- recording one answer ----------
async function recordAnswer(s, seconds) {
  setQaPhase("listen", "마이크 준비 중…");
  const tok = await freshToken();
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } });
  } catch {
    const e = new Error("mic"); e.code = "mic"; throw e;
  }
  const S = window.SpeechSDK;
  const speechConfig = S.SpeechConfig.fromAuthorizationToken(tok.token, tok.region);
  speechConfig.speechRecognitionLanguage = "en-US";
  speechConfig.setProperty(S.PropertyId.Speech_SegmentationSilenceTimeoutMs, "1500");
  const audioConfig = S.AudioConfig.fromStreamInput(stream);
  const rec = new S.SpeechRecognizer(speechConfig, audioConfig);
  try {
    // Unscripted assessment: empty reference text → accuracy / fluency / prosody without a script.
    const pa = new S.PronunciationAssessmentConfig("", S.PronunciationAssessmentGradingSystem.HundredMark, S.PronunciationAssessmentGranularity.Word, false);
    pa.enableProsodyAssessment = true;
    pa.applyTo(rec);
  } catch (e) { console.warn("pronunciation assessment unavailable", e); }

  const segments = [];
  rec.recognized = (_s, e) => {
    if (e.result.reason === S.ResultReason.RecognizedSpeech) {
      try { segments.push(JSON.parse(e.result.properties.getProperty(S.PropertyId.SpeechServiceResponse_JsonResult))); }
      catch { segments.push({ DisplayText: e.result.text }); }
    }
  };
  rec.canceled = (_s, e) => { if (e.reason === S.CancellationReason.Error) console.error("speech canceled", e.errorCode, e.errorDetails); };

  let mr = null; const chunks = [];
  try {
    const mime = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"].find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m));
    if (mime) { mr = new MediaRecorder(stream, { mimeType: mime }); mr.ondataavailable = (ev) => ev.data.size && chunks.push(ev.data); mr.start(1000); }
  } catch { mr = null; }

  const stopAll = () => {
    try { if (mr && mr.state !== "inactive") mr.stop(); } catch {}
    try { stream.getTracks().forEach((t) => t.stop()); } catch {}
    try { rec.close(); } catch {}
  };
  s.recorder = { abort: stopAll };

  await new Promise((res, rej) => rec.startContinuousRecognitionAsync(res, (err) => { stopAll(); const e = new Error("speech_start"); e.code = "speech_start"; e.detail = err; rej(e); }));
  const t0 = Date.now();
  await countdown(s, "rec", seconds, false);
  const spoken = Math.round((Date.now() - t0) / 1000);
  if (s.cancelled) { stopAll(); return null; }
  setQaPhase("listen", "답변 정리 중…");
  await new Promise((res) => rec.stopContinuousRecognitionAsync(res, res));
  await new Promise((r) => setTimeout(r, 300));
  if (mr && mr.state !== "inactive") await new Promise((res) => { mr.onstop = res; try { mr.stop(); } catch { res(); } });
  stopAll();
  s.recorder = null;

  const audioUrl = chunks.length ? URL.createObjectURL(new Blob(chunks, { type: mr.mimeType })) : null;
  return { ...summarizeSegments(segments), seconds: spoken, audioUrl };
}

function summarizeSegments(segments) {
  const texts = [];
  let accSum = 0, accDur = 0, flu = 0, fluDur = 0, pro = 0, proDur = 0;
  for (const seg of segments) {
    const nb = seg.NBest && seg.NBest[0];
    texts.push(seg.DisplayText || (nb && nb.Display) || "");
    if (!nb) continue;
    const dur = seg.Duration || 1;
    const pa = nb.PronunciationAssessment || {};
    if (typeof pa.FluencyScore === "number") { flu += pa.FluencyScore * dur; fluDur += dur; }
    if (typeof pa.ProsodyScore === "number") { pro += pa.ProsodyScore * dur; proDur += dur; }
    for (const w of nb.Words || []) {
      const a = w.PronunciationAssessment && w.PronunciationAssessment.AccuracyScore;
      if (typeof a === "number") { accSum += a * (w.Duration || 1); accDur += w.Duration || 1; }
    }
  }
  const R = (x) => Math.round(x);
  return {
    text: texts.filter(Boolean).join(" ").trim(),
    accuracy: accDur ? R(accSum / accDur) : null,
    fluency: fluDur ? R(flu / fluDur) : null,
    prosody: proDur ? R(pro / proDur) : null,
  };
}

// ---------- feedback ----------
async function requestFeedback(s, i) {
  const r = s.results[i];
  if (!r.rec || !r.rec.text) { r.fbErr = { code: "empty_answer" }; updateQaCard(s, i); return; }
  try {
    const { feedback } = await api("/feedback", {
      qtype: s.item.type === "Q11" ? "Q11" : "Q5-7",
      question: r.q,
      context: s.item.context || "",
      transcript: r.rec.text,
      limit: r.time,
      seconds: r.rec.seconds,
    });
    r.fb = feedback;
  } catch (err) {
    r.fbErr = err;
  }
  updateQaCard(s, i);
}

function saveQaBest(s) {
  const scored = s.results.filter((r) => r.fb && r.fb.score != null);
  if (scored.length !== s.results.length) return;
  const score = scored.reduce((a, r) => a + r.fb.score, 0);
  const max = scored.reduce((a, r) => a + r.fb.max, 0);
  const qb = JSON.parse(localStorage.getItem(LS_QBEST) || "{}");
  const prev = qb[s.item.id];
  if (!prev || score / max > prev.score / prev.max) {
    qb[s.item.id] = { score, max };
    localStorage.setItem(LS_QBEST, JSON.stringify(qb));
  }
}

// ---------- results ----------
const audioEls = {};
function renderQaResults(s) {
  $("qr-title").textContent = s.item.title + (s.date ? " · " + fmtDate(s.date).split(" ")[0] : " 결과");
  $("qr-list").innerHTML = `<div class="card qr lv-sum" id="qr-sum"></div>` +
    s.results.map((_, i) => `<div class="card qr" id="qr-${i}"></div>`).join("");
  s.results.forEach((_, i) => updateQaCard(s, i));
  updateLevelSummary(s);
  show("qaresult");
}

// TOEIC Speaking grades (since June 2022), best → worst, with score ranges.
const GRADES = [
  ["AH", "200"], ["AM", "180–190"], ["AL", "160–170"], ["IH", "140–150"], ["IM3", "130"],
  ["IM2", "120"], ["IM1", "110"], ["IL", "90–100"], ["NH", "60–80"], ["NM", "0–50"],
];
const gradeIdx = (g) => GRADES.findIndex((x) => x[0] === g);
const gradeLabel = (g) => { const i = gradeIdx(g); return i < 0 ? g : `${g} (${GRADES[i][1]}점)`; };
const gradeClass = (g) => { const i = gradeIdx(g); return i <= 3 ? "good" : i <= 6 ? "mid" : "bad"; };

function updateLevelSummary(s) {
  if (qaResults !== s) return;
  const el = $("qr-sum");
  if (!el) return;
  const done = s.results.every((r) => r.fb || r.fbErr);
  const lv = s.results.filter((r) => r.fb && r.fb.level);
  if (!lv.length) {
    el.innerHTML = done
      ? `<div class="qa-label">예상 등급</div><p class="muted">등급을 계산할 수 있는 답변이 없어요.</p>`
      : `<div class="qa-label">예상 등급</div><div class="loading"><span class="spinner"></span>답변을 모두 채점하면 등급이 나와요…</div>`;
    return;
  }
  // Overall grade = median of per-answer grades (rounded toward the lower grade).
  const idx = lv.map((r) => gradeIdx(r.fb.level)).sort((a, b) => a - b);
  const mid = idx[Math.floor(idx.length / 2)];
  const g = GRADES[mid][0];
  const next = mid > 0 ? GRADES[mid - 1][0] : null;
  // Tips from the weakest answer first, de-duplicated.
  const tips = [];
  for (const r of [...lv].sort((a, b) => gradeIdx(b.fb.level) - gradeIdx(a.fb.level)))
    for (const t of r.fb.next_level_tips || []) if (tips.length < 3 && !tips.includes(t)) tips.push(t);
  el.innerHTML = `<div class="qa-label">예상 등급 <span class="muted small">(참고용${done ? "" : " · 채점 중"})</span></div>
    <div class="lv-row"><span class="lv ${gradeClass(g)}">${esc(g)}</span><span class="lv-range">${esc(GRADES[mid][1])}점대</span></div>
    ${next ? `<h4>${esc(gradeLabel(next))}로 올라가려면</h4><ul class="tips">${tips.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : `<p>최고 등급이에요! 지금처럼 유지하세요.</p>`}
    <p class="muted small" style="margin-top:10px">AI가 답변 내용만 보고 추정한 등급이라 실제 시험 결과와 다를 수 있어요.</p>`;
}

function badgeClass(score, max) {
  const p = score / max;
  return p >= 0.8 ? "good" : p >= 0.5 ? "mid" : "bad";
}

function updateQaCard(s, i) {
  if (qaResults !== s) return;
  updateLevelSummary(s);
  const el = $("qr-" + i);
  if (!el) return;
  const r = s.results[i];
  const rec = r.rec || {};
  const fb = r.fb;
  const badge = fb && fb.score != null
    ? `<span class="badge ${badgeClass(fb.score, fb.max)}">예상 ${fb.score}/${fb.max}</span>` : "";
  const pron = [
    rec.accuracy != null ? `정확도 ${rec.accuracy}` : "",
    rec.fluency != null ? `유창성 ${rec.fluency}` : "",
    rec.prosody != null ? `억양 ${rec.prosody}` : "",
  ].filter(Boolean).join(" · ");

  let html = `<div class="qa-label">${esc(r.label)} · ${r.time}초 ${badge}</div>
    <div class="qq">${esc(r.q)}</div>
    <h4>내 답변 (자동 인식)</h4>
    <div class="mine${rec.text ? "" : " empty"}">${rec.text ? esc(rec.text) : "인식된 답변이 없어요."}</div>
    <div class="meta-row">${rec.audioUrl ? `<button class="say" data-play="${i}">내 녹음</button>` : ""}
      <span>${rec.seconds != null ? `말한 시간 ${rec.seconds}초` : ""}${pron ? " · " + pron : ""}</span></div>`;

  if (fb) {
    html += `<h4>AI 피드백</h4><p>${esc(fb.summary)}</p>`;
    if (fb.level) html += `<p class="lv-line"><span class="lv sm ${gradeClass(fb.level)}">${esc(fb.level)}</span> ${esc(fb.level_reason || "")}</p>`;
    if (fb.relevance) html += `<p class="muted">${esc(fb.relevance)}</p>`;
    if (fb.corrections.length) {
      html += `<h4>고쳐 말하기</h4><ul class="fix">${fb.corrections.map((c) =>
        `<li><span class="from">${esc(c.said)}</span> → <span class="to">${esc(c.better)}</span>${c.why ? `<span class="why">${esc(c.why)}</span>` : ""}</li>`).join("")}</ul>`;
    }
    if (fb.content_tip) html += `<h4>내용 보강</h4><p>${esc(fb.content_tip)}</p>`;
    if (fb.upgraded_answer) {
      html += `<h4>내 답변을 다듬으면</h4><div class="en">${esc(fb.upgraded_answer)}</div>
        <div class="meta-row"><button class="say" data-say="up">듣기</button></div>`;
    }
  } else if (r.fbErr) {
    html += `<h4>AI 피드백</h4><p class="err">${esc(friendly(r.fbErr))}</p>`;
  } else {
    html += `<h4>AI 피드백</h4><div class="loading"><span class="spinner"></span>AI가 답변을 보고 있어요… (20~30초)</div>`;
  }

  html += `<details><summary>모범 답안 보기</summary>
      <div class="en" style="margin-top:8px">${esc(r.model)}</div>
      <div class="meta-row"><button class="say" data-say="model">듣기</button></div>
      ${r.expressions && r.expressions.length ? `<div class="exprs">${r.expressions.map((x) => `<span class="expr">${esc(x)}</span>`).join("")}</div>` : ""}
    </details>`;
  if (rec.text) {
    html += `<button class="btn btn-ghost ask" data-ask="${i}">Claude에게 더 자세히 물어보기</button>
      <a class="btn btn-primary ask" data-open="${i}" href="https://claude.ai/new" target="_blank" rel="noopener" hidden>claude.ai 열기 →</a>`;
  }
  el.innerHTML = html;

  el.querySelectorAll("[data-say]").forEach((b) => b.addEventListener("click", () => {
    const text = b.dataset.say === "up" ? fb.upgraded_answer : r.model;
    say(text, 0.95);
  }));
  const pb = el.querySelector("[data-play]");
  if (pb) pb.addEventListener("click", () => {
    stopTts();
    const a = audioEls[i] && audioEls[i].src === rec.audioUrl ? audioEls[i] : (audioEls[i] = new Audio(rec.audioUrl));
    if (a.paused) { a.currentTime = 0; a.play(); } else a.pause();
  });
  const ab = el.querySelector("[data-ask]");
  if (ab) ab.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(qaClaudePrompt(s, r));
      ab.textContent = "복사됐어요 ✓ 아래 버튼으로 claude.ai를 열고 붙여넣기 하세요";
      el.querySelector("[data-open]").hidden = false;
    } catch { ab.textContent = "복사에 실패했어요. 다시 눌러 주세요."; }
  });
}

function qaClaudePrompt(s, r) {
  const kind = s.item.type === "Q11" ? "Q11 의견 말하기(0–5점)" : "Q5–7 질문에 답하기(0–3점)";
  return [
    `당신은 토익 스피킹 코치입니다. 저는 한국어 모국어 화자이고 ${kind} 문제를 연습했습니다.`,
    "아래 질문과 제 답변(음성 인식으로 받아 적은 것이라 문장부호가 없고 일부 오인식이 있을 수 있음)을 보고,",
    "1) 예상 점수와 이유 2) 문법·표현 실수와 고친 문장 3) 내용을 더 좋게 만드는 방법 4) 제 아이디어를 살린 고득점 답변 예시를 한국어로 알려 주세요.",
    "",
    s.item.context ? `[상황] ${s.item.context}` : "",
    `[질문] ${r.q}`,
    `[답변 시간] ${r.time}초 중 약 ${r.rec.seconds}초 말함`,
    `[내 답변] ${r.rec.text}`,
  ].filter((x) => x !== "").join("\n");
}
