/**
 * Parcours patient : une question par écran, comme une conversation avec
 * l'agent d'accueil. L'estimation du triage se met à jour à chaque réponse.
 */
import { $, $$, html, icon, render, on, rafThrottle } from "../core/dom.js";
import { t, tIn, reasonText, levelName, formatTime, onLangChange, getLang } from "../core/i18n.js";
import { ticketSpeech, speakableWolof } from "../core/wolof.js";
import { voiceServer, onVoiceServerChange, warmWolof } from "../core/voice-server.js";
import { computeTriage, estimateWait, queuePosition, toVital } from "../core/triage.js";
import { CENTRES, SYMPTOMS, centreById } from "../core/data.js";
import { getState, subscribe, addPatient } from "../core/store.js";
import { isOnline } from "../core/sync.js";
import { dictate, detectSymptoms, say, canDictate, canRecord, startRecording } from "../core/voice.js";
import { saveMemo } from "../core/audio-db.js";
import { toast } from "../ui/toast.js";
import { CONFIG } from "../config.js";

/** Titre de chaque question (clé de traduction), dans l'ordre du parcours. */
const QUESTIONS = ["q1Title", "q2Title", "q3Title", "q4Title", "formSec2", "q6Title", "q7Title", "q8Title"];
const TOTAL = QUESTIONS.length;
const SKIPPABLE = new Set([6, 7]);

let step = 1;
let memoBlob = null;
let memoUrl = null;
let recorder = null;
let stopDictation = null;
let kioskTimer = null;
let lastLevel = null;

const form = () => $("#intakeForm");
const isKiosk = () => document.documentElement.classList.contains("is-kiosk");
const digits = (s) => String(s || "").replace(/\D/g, "");

/* ======================= Rendu des choix ======================= */
function renderCentres() {
  const selected = form().elements.centre?.value || CENTRES[0].id;
  const waiting = (id) => getState().patients.filter((p) => p.centre === id && p.status === "waiting").length;
  render($("#centreGrid"), CENTRES.map((c) => {
    const n = waiting(c.id);
    return html`<label class="place">
      <input type="radio" name="centre" value="${c.id}" ${c.id === selected ? "checked" : ""}>
      <span class="place__body">
        <span class="place__code" aria-hidden="true">${c.code}</span>
        <span class="place__name">${c.name}</span>
        <span class="place__load">${n ? t("centreLoad", { n }) : t("centreLoad0")}</span>
      </span>
    </label>`;
  }));
}

function renderSymptoms() {
  const checked = new Set($$('input[name="sym"]:checked').map((i) => i.value));
  const female = form().elements.sexe?.value === "F";
  render($("#symptomGrid"), SYMPTOMS.map((s) => html`
    <div class="sym" data-sym="${s.id}" ${s.sex === "F" && !female ? "hidden" : ""}>
      <input type="checkbox" name="sym" value="${s.id}" id="sym-${s.id}" ${checked.has(s.id) ? "checked" : ""}>
      <label class="sym__body" for="sym-${s.id}">
        <span class="sym__icon">${icon(s.icon)}</span>
        <span class="sym__label">${t(`sym_${s.id}`)}</span>
        ${s.redFlag ? html`<span class="sym__flag">${t("symFlag")}</span>` : ""}
        <span class="sym__check" aria-hidden="true">${icon("i-check")}</span>
      </label>
      <button type="button" class="sym__say" data-say="${s.id}" aria-label="${t("listen")} : ${t(`sym_${s.id}`)}">${icon("i-speaker")}</button>
    </div>`));
}

function syncPregnancyTile() {
  const female = form().elements.sexe.value === "F";
  const tile = $('.sym[data-sym="pregnant"]');
  if (!tile) return;
  tile.hidden = !female;
  if (!female) tile.querySelector("input").checked = false;
}

/* ======================= Lecture du formulaire ======================= */
function readForm() {
  const f = form().elements;
  const sexe = f.sexe.value;
  const symptoms = $$('input[name="sym"]:checked').map((i) => i.value).filter((s) => s !== "pregnant" || sexe === "F");
  return {
    nom: f.nom.value.trim().replace(/\s+/g, " "),
    age: f.age.value === "" ? NaN : Number(f.age.value),
    sexe,
    cni: f.cni.value.trim(),
    telephone: f.telephone.value.trim(),
    centre: f.centre?.value || CENTRES[0].id,
    symptoms,
    days: Number(f.days.value) || 0,
    vitals: { temp: toVital(f.temp.value, "temp"), pulse: toVital(f.pulse.value, "pulse"), spo2: toVital(f.spo2.value, "spo2") },
    details: f.details.value.trim(),
  };
}

function formatGroups(value, groups) {
  const d = digits(value).slice(0, groups.reduce((a, b) => a + b, 0));
  const out = [];
  let i = 0;
  for (const g of groups) { if (i >= d.length) break; out.push(d.slice(i, i + g)); i += g; }
  return out.join(" ");
}
function bindFormatter(input, groups) {
  input.addEventListener("input", () => {
    const pos = input.selectionStart;
    const before = input.value.length;
    input.value = formatGroups(input.value, groups);
    const delta = input.value.length - before;
    try { input.setSelectionRange(pos + delta, pos + delta); } catch {}
  });
}

/* ======================= Validation ======================= */
function renderErrorSummary(errs) {
  const box = $("#errorSummary");
  if (!errs.length) { box.hidden = true; box.innerHTML = ""; return; }
  render(box, html`
    <h2>${t("errSummaryTitle")}</h2>
    <ul>${errs.map(([name, msg]) => html`<li><a href="#${name}" data-error-link="${name}">${msg}</a></li>`)}</ul>`);
  box.hidden = false;
  box.focus({ preventScroll: true });
}

function setFieldError(name, message) {
  const holder = $(`[data-error-for="${name}"]`);
  const els = name === "sexe" ? $$('input[name="sexe"]') : [document.getElementById(name)];
  els.forEach((el) => {
    if (!el) return;
    el.setAttribute("aria-invalid", message ? "true" : "false");
    if (holder) {
      holder.id ||= `err-${name}`;
      const others = (el.getAttribute("aria-describedby") || "").split(" ").filter((x) => x && x !== holder.id);
      el.setAttribute("aria-describedby", [...others, message ? holder.id : ""].filter(Boolean).join(" "));
    }
  });
  if (holder) holder.textContent = message || "";
  return !message;
}

function validate(n) {
  const d = readForm();
  const errs = [];
  let ok = true;
  const check = (name, msg) => { if (msg) errs.push([name, msg]); ok = setFieldError(name, msg) && ok; };
  if (n === 1) check("fNom", d.nom.replace(/[^\p{L}]/gu, "").length >= 2 ? "" : t("errName"));
  if (n === 2) {
    check("fAge", Number.isInteger(d.age) && d.age >= 0 && d.age <= 120 ? "" : t("errAge"));
    check("sexe", d.sexe ? "" : t("errSex"));
  }
  if (n === 3) {
    const cni = digits(d.cni);
    check("fCni", cni && cni.length !== 13 ? t("errCni") : !cni && d.age >= 15 ? t("errCniRequired") : "");
    const tel = digits(d.telephone);
    check("fTel", !tel || /^(7[05678]|33)\d{7}$/.test(tel) ? "" : t("errPhone"));
  }
  if (n === 7) {
    const f = form().elements;
    const vital = (id, input, kind, key) => check(id, input.value === "" || toVital(input.value, kind) !== null ? "" : t(key));
    vital("fTemp", f.temp, "temp", "errTemp");
    vital("fPulse", f.pulse, "pulse", "errPulse");
    vital("fSpo2", f.spo2, "spo2", "errSpo2");
  }
  if (n === 8) check("fConsent", $("#fConsent").checked ? "" : t("errConsent"));
  renderErrorSummary(errs);
  return ok;
}

/* ======================= Navigation entre questions ======================= */
function goTo(n, { focus = true } = {}) {
  const prev = step;
  step = Math.max(1, Math.min(TOTAL, n));
  $$(".q", form()).forEach((q) => {
    const s = Number(q.dataset.q);
    const show = s === step;
    q.hidden = !show;
    q.classList.remove("is-entering", "is-back");
    if (show && prev !== step) {
      if (step < prev) q.classList.add("is-back");
      void q.offsetWidth;
      q.classList.add("is-entering");
    }
  });
  $("#prevBtn").hidden = step === 1;
  $("#nextBtn").hidden = step === TOTAL;
  $("#submitBtn").hidden = step !== TOTAL;
  $("#skipBtn").hidden = !SKIPPABLE.has(step);
  $("#flowCount").textContent = t("flowCount", { n: step, total: TOTAL });
  const bar = $("#flowProgress");
  bar.style.setProperty("--p", step / TOTAL);
  bar.setAttribute("aria-valuenow", String(step));
  bar.setAttribute("aria-valuetext", t("flowCount", { n: step, total: TOTAL }));
  if (step === TOTAL) renderReview();
  if (focus && prev !== step) {
    window.scrollTo({ top: 0, behavior: "smooth" });
    const first = $(`.q[data-q="${step}"] :is(input:not([type=radio]):not([type=checkbox]), textarea)`);
    if (first && !matchMedia("(pointer: coarse)").matches) first.focus({ preventScroll: true });
    else { const title = $(`.q[data-q="${step}"] .q__title`); title.tabIndex = -1; title.focus({ preventScroll: true }); }
  }
}

function next() { if (validate(step)) goTo(step + 1); }

function renderReview() {
  const d = readForm();
  const row = (label, value, target) => html`<div class="review__row">
    <dt>${label}</dt>
    <dd class="${value ? "" : "is-empty"}">${value || t("none")}</dd>
    <button type="button" class="link-btn" data-goto="${target}">${t("edit")}</button>
  </div>`;
  const vit = [
    d.vitals.temp != null ? `${d.vitals.temp} °C` : "",
    d.vitals.pulse != null ? `${d.vitals.pulse}/min` : "",
    d.vitals.spo2 != null ? `SpO₂ ${d.vitals.spo2} %` : "",
  ].filter(Boolean).join(", ");
  const sex = d.sexe === "F" ? t("sexF") : d.sexe === "M" ? t("sexM") : "";
  render($("#reviewList"), [
    row(t("lblName"), d.nom, 1),
    row(t("lblAge"), Number.isFinite(d.age) ? [t("years", { n: d.age }), sex].filter(Boolean).join(", ") : "", 2),
    row(t("lblCni"), d.cni, 3),
    row(t("lblPhone"), d.telephone, 3),
    row(t("lblCenter"), centreById(d.centre).name, 4),
    row(t("step2"), d.symptoms.map((s) => t(`sym_${s}`)).join(", ") || t("noSymptom"), 5),
    row(t("vDays"), t("daysN", { n: d.days }), 6),
    row(t("lblDetails"), d.details, 6),
    memoBlob ? row(t("audioMemo"), t("memoAttached"), 6) : "",
    row(t("dlgVitals"), vit, 7),
  ]);
}

/* ======================= Estimation du triage ======================= */
const updatePreview = rafThrottle(() => {
  const d = readForm();
  const age = Number.isFinite(d.age) ? d.age : 30;
  const tri = computeTriage({ age, symptoms: d.symptoms, days: d.days, ...d.vitals });
  const box = $("#triagePreview");
  box.dataset.level = tri.level;
  const scale = $("#gauge");
  scale.style.setProperty("--gauge", tri.score);
  scale.setAttribute("aria-label", `${t("levelN", { n: tri.level })}, ${levelName(tri.level)}`);
  if (lastLevel !== null && lastLevel !== tri.level) {
    scale.classList.remove("is-bump"); void scale.offsetWidth; scale.classList.add("is-bump");
  }
  lastLevel = tri.level;
  $("#gaugeName").textContent = levelName(tri.level);
  $("#previewAdvice").textContent = t(`advice${tri.level}`);
  const wait = estimateWait({ id: "__preview", centre: d.centre, level: tri.level, status: "waiting", createdAt: Date.now() }, getState().patients, CONFIG.avgConsultMinutes);
  $("#previewWait").textContent = wait === 0 ? t("waitImmediate") : t("waitAbout", { n: wait });
  render($("#previewReasons"), tri.reasons.length
    ? tri.reasons.slice(0, 6).map((r) => html`<li data-level="${r.level}">${reasonText(r)}</li>`)
    : html`<li class="is-none">${t("reasonsNone")}</li>`);
});

/* ======================= Voix ======================= */
const wolofAi = () => getLang() === "wo" && voiceServer().asr && canRecord;

function setMicState(listening) {
  const btn = $("#micBtn");
  btn.setAttribute("aria-pressed", String(listening));
  btn.querySelector(".sr-only").textContent = listening ? t("voiceStopBtn") : t("voiceStartBtn");
  $$('[data-action="dictate-details"]').forEach((b) => b.classList.toggle("is-listening", listening));
}

function markDetected(ids) {
  ids.forEach((id) => {
    const input = document.getElementById(`sym-${id}`);
    const tile = input?.closest(".sym");
    if (!input || input.checked || tile.hidden) return;
    input.checked = true;
    tile.classList.remove("is-detected"); void tile.offsetWidth; tile.classList.add("is-detected");
  });
}

function toggleDictation() {
  if (stopDictation) { stopDictation(); return; }
  if (!canDictate && !wolofAi()) { toast(t("voiceUnsupported"), { type: "warning" }); return; }
  const live = $("#voiceLive");
  const details = $("#fDetails");
  live.hidden = false;
  live.textContent = t("voiceListening");
  setMicState(true);
  const found = new Set();
  stopDictation = dictate({
    continuous: true,
    onStatus: (msg) => { live.textContent = msg; },
    onInterim: (txt) => { live.textContent = `« ${txt} »`; },
    onFinal: (txt) => {
      details.value = [details.value, txt].filter(Boolean).join(details.value.endsWith(".") || !details.value ? " " : ". ").slice(0, 600);
      details.dispatchEvent(new Event("input", { bubbles: true }));
      const ids = detectSymptoms(txt);
      ids.forEach((i) => found.add(i));
      markDetected(ids);
      live.textContent = found.size ? t("voiceDetected", { list: [...found].map((i) => t(`sym_${i}`)).join(", ") }) : `« ${txt} »`;
      updatePreview();
    },
    onError: (err) => {
      if (err === "denied") toast(t("voiceDenied"), { type: "warning" });
      else if (err === "unsupported") toast(t("voiceUnsupported"), { type: "warning" });
      else if (err === "asr") toast(t("voiceAsrError"), { type: "warning" });
    },
    onEnd: () => { stopDictation = null; setMicState(false); if (live.textContent === t("voiceListening")) live.hidden = true; },
  });
}

function dictateInto(fieldId, btn) {
  if (!canDictate && !wolofAi()) { toast(t("voiceUnsupported"), { type: "warning" }); return; }
  const input = document.getElementById(fieldId);
  btn.classList.add("is-listening");
  dictate({
    onFinal: (txt) => { input.value = txt.replace(/[.,]$/, ""); input.dispatchEvent(new Event("input", { bubbles: true })); },
    onInterim: (txt) => { input.value = txt; },
    onError: (err) => toast(t(err === "denied" ? "voiceDenied" : err === "asr" ? "voiceAsrError" : "voiceUnsupported"), { type: "warning" }),
    onEnd: () => btn.classList.remove("is-listening"),
  });
}

async function toggleMemo() {
  const btn = $("#memoBtn");
  const label = $("#memoBtnText");
  if (recorder) { recorder.stop(); return; }
  if (!canRecord) { toast(t("memoUnsupported"), { type: "warning" }); return; }
  try {
    $("#memoWave").hidden = false;
    $("#memoPlayer").hidden = true;
    recorder = await startRecording({
      canvas: $("#memoCanvas"),
      onTick: (ms) => {
        const s = Math.floor(ms / 1000);
        $("#memoTimer").textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
      },
      onStop: (blob) => {
        recorder = null;
        memoBlob = blob;
        if (memoUrl) URL.revokeObjectURL(memoUrl);
        memoUrl = URL.createObjectURL(blob);
        $("#memoAudio").src = memoUrl;
        $("#memoWave").hidden = true;
        $("#memoPlayer").hidden = false;
        btn.classList.remove("btn--recording");
        label.textContent = t("memoRedo");
        toast(t("memoSaved"), { type: "success" });
      },
    });
    btn.classList.add("btn--recording");
    label.textContent = t("memoStop");
  } catch {
    $("#memoWave").hidden = true;
    toast(t("voiceDenied"), { type: "warning" });
  }
}

function clearMemo() {
  memoBlob = null;
  if (memoUrl) URL.revokeObjectURL(memoUrl);
  memoUrl = null;
  $("#memoAudio").removeAttribute("src");
  $("#memoPlayer").hidden = true;
  $("#memoBtnText").textContent = t("memoStart");
}

function renderVoiceEngine() {
  const el = $("#voiceEngine");
  const wo = getLang() === "wo";
  el.hidden = !wo || !voiceServer().checked;
  const ready = voiceServer().tts && voiceServer().asr;
  el.dataset.state = ready ? "on" : "off";
  el.textContent = ready ? t("voiceEngineOn") : t("voiceEngineOff");
  if (wo && voiceServer().tts) warmWolof(SYMPTOMS.map((s) => speakableWolof(t(`sym_${s.id}`))));
}

/* ======================= Envoi et ticket ======================= */
async function submit(event) {
  event.preventDefault();
  for (let n = 1; n <= TOTAL; n++) {
    if (!validate(n)) { if (n !== step) goTo(n); toast(t("errFixStep"), { type: "warning" }); return; }
  }
  stopDictation?.();
  const d = readForm();
  const record = addPatient({ ...d, hasAudio: Boolean(memoBlob) }, { online: isOnline() });
  if (memoBlob) await saveMemo(record.id, memoBlob);
  showIssued(record);
  if (record.level === 1) toast(t("toastUrgent", { name: record.nom }), { type: "urgent", duration: 7000 });
  else toast(t("toastRegistered", { ticket: record.ticket, level: levelName(record.level) }), { type: "success" });
  resetForm();
}

function showIssued(record) {
  const state = getState();
  const p = state.patients.find((x) => x.id === record.id) || record;
  const wait = estimateWait(p, state.patients, CONFIG.avgConsultMinutes);
  const pos = queuePosition(p, state.patients);
  const panel = $("#issuedPanel");
  render(panel, html`
    <h2 class="issued__title">${t("issuedTitle")}</h2>
    <article class="ticket" data-level="${p.level}" aria-label="${t("issuedLabel")} ${p.ticket}">
      <div class="ticket__top">
        <span class="ticket__label">${t("issuedLabel")}</span>
        <span class="ticket__number">${p.ticket}</span>
        <span class="lvl-chip">${levelName(p.level)}</span>
        <p class="ticket__name">${p.nom}</p>
      </div>
      <p class="ticket__advice">${t(`advice${p.level}`)}</p>
      <dl class="ticket__facts">
        <div><dt>${t("issuedPosition")}</dt><dd>${pos === 1 ? t("positionFirst") : t("positionNth", { n: pos })}</dd></div>
        <div><dt>${t("issuedWait")}</dt><dd>${wait === 0 ? t("waitImmediate") : t("waitAbout", { n: wait })}</dd></div>
        <div><dt>${t("issuedCentre")}</dt><dd>${centreById(p.centre).short}</dd></div>
        <div><dt>${t("issuedTime")}</dt><dd>${formatTime(p.createdAt)}</dd></div>
      </dl>
    </article>
    <p class="issued__note">${t("issuedNote")}</p>
    <div class="issued__actions">
      <button type="button" class="btn btn--primary btn--lg" data-issued="new">${icon("i-plus")}<span>${t("issuedNew")}</span></button>
      <button type="button" class="btn btn--soft btn--lg" data-issued="speak" data-id="${p.id}">${icon("i-speaker")}<span>${t("issuedListen")}</span></button>
      <button type="button" class="btn btn--ghost btn--lg" data-issued="print">${icon("i-print")}<span>${t("issuedPrint")}</span></button>
    </div>
    <p class="issued__countdown" id="kioskCountdown" ${isKiosk() ? "" : "hidden"}></p>`);
  $(".flow__head").hidden = true;
  $(".flow__stage").hidden = true;
  panel.hidden = false;
  window.scrollTo({ top: 0 });
  panel.focus({ preventScroll: true });
  speakTicket(p);

  clearInterval(kioskTimer);
  if (isKiosk()) {
    let left = CONFIG.kioskResetSeconds;
    const el = $("#kioskCountdown");
    const tick = () => {
      el.textContent = t("issuedCountdown", { n: left });
      if (left-- <= 0) { clearInterval(kioskTimer); newRegistration(); }
    };
    tick();
    kioskTimer = setInterval(tick, 1000);
  }
}

function speakTicket(p) {
  say("speakTicket", (lang) => ({
    ticket: ticketSpeech(p.ticket, lang), name: p.nom,
    level: tIn(lang, `lvl${p.level}`), advice: tIn(lang, `advice${p.level}`),
  }));
}

function resetForm() {
  const f = form();
  f.reset();
  $$("[aria-invalid]", f).forEach((el) => el.setAttribute("aria-invalid", "false"));
  $$("[data-error-for]", f).forEach((el) => (el.textContent = ""));
  renderErrorSummary([]);
  clearMemo();
  $("#voiceLive").hidden = true;
  $("#detailsCount").textContent = "0";
  if (isKiosk()) $("#fConsent").checked = true;
  renderCentres();
  syncPregnancyTile();
  goTo(1, { focus: false });
  updatePreview();
}

export function newRegistration() {
  clearInterval(kioskTimer);
  window.speechSynthesis?.cancel();
  $("#issuedPanel").hidden = true;
  $(".flow__head").hidden = false;
  $(".flow__stage").hidden = false;
  resetForm();
  $("#fNom").focus();
}

function printTicket() {
  document.body.dataset.print = "ticket";
  const done = () => { delete document.body.dataset.print; window.removeEventListener("afterprint", done); };
  window.addEventListener("afterprint", done);
  window.print();
  setTimeout(done, 1500);
}

/* ======================= Initialisation ======================= */
export function initIntake() {
  const f = form();
  renderCentres();
  renderSymptoms();
  goTo(1, { focus: false });
  updatePreview();

  bindFormatter($("#fCni"), [1, 3, 4, 5]);
  bindFormatter($("#fTel"), [2, 3, 2, 2]);

  f.addEventListener("input", (e) => {
    if (e.target.getAttribute("aria-invalid") === "true") setFieldError(e.target.name === "sexe" ? "sexe" : e.target.id, "");
    if (e.target.id === "fDetails") $("#detailsCount").textContent = e.target.value.length;
    updatePreview();
  });
  f.addEventListener("change", (e) => {
    if (e.target.name === "sexe") { setFieldError("sexe", ""); syncPregnancyTile(); updatePreview(); }
    if (e.target.name === "centre") updatePreview();
  });
  f.addEventListener("submit", submit);
  f.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.tagName === "INPUT" && e.target.type !== "checkbox" && step < TOTAL) {
      e.preventDefault();
      next();
    }
  });

  $("#nextBtn").addEventListener("click", next);
  $("#prevBtn").addEventListener("click", () => { renderErrorSummary([]); goTo(step - 1); });
  $("#skipBtn").addEventListener("click", () => {
    if (step === 7) {
      ["fTemp", "fPulse", "fSpo2"].forEach((id) => { $(`#${id}`).value = ""; setFieldError(id, ""); });
      updatePreview();
    }
    renderErrorSummary([]);
    goTo(step + 1);
  });
  on(f, "click", "[data-goto]", (e, el) => goTo(Number(el.dataset.goto)));
  on(f, "click", "[data-error-link]", (e, el) => {
    e.preventDefault();
    const name = el.dataset.errorLink;
    (document.getElementById(name) || $(`input[name="${name}"]`))?.focus();
  });
  on(f, "click", "[data-step-btn]", (e, el) => {
    const input = document.getElementById(el.dataset.stepBtn);
    const base = input.value === "" ? (el.dataset.stepBtn === "fAge" ? 29 : 0) : Number(input.value);
    input.value = Math.max(Number(input.min), Math.min(Number(input.max), base + Number(el.dataset.delta)));
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  on(f, "click", "[data-say]", (e, el) => say(`sym_${el.dataset.say}`));
  on(f, "click", "[data-dictate]", (e, el) => dictateInto(el.dataset.dictate, el));
  on(f, "click", '[data-action="dictate-details"]', toggleDictation);
  on(f, "click", '[data-action="memo-clear"]', clearMemo);
  on(f.closest(".view"), "click", '[data-action="speak-question"]', () => say(QUESTIONS[step - 1]));
  $("#micBtn").addEventListener("click", toggleDictation);
  $("#memoBtn").addEventListener("click", toggleMemo);

  on($("#issuedPanel"), "click", "[data-issued]", (e, el) => {
    const act = el.dataset.issued;
    if (act === "new") newRegistration();
    if (act === "print") printTicket();
    if (act === "speak") { const p = getState().patients.find((x) => x.id === el.dataset.id); if (p) speakTicket(p); }
  });

  subscribe((state, reason) => {
    if (["added", "called", "done", "simulated", "reset", "remote", "restored", "reclassified"].includes(reason)) {
      renderCentres();
      updatePreview();
    }
  });
  onVoiceServerChange(renderVoiceEngine);
  onLangChange(() => {
    renderVoiceEngine(); renderCentres(); renderSymptoms();
    setMicState(Boolean(stopDictation));
    goTo(step, { focus: false });
    updatePreview();
  });
  setMicState(false);
}

export function onKioskChange(enabled) {
  if (enabled) $("#fConsent").checked = true;
}
