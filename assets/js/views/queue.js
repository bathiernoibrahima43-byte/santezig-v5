/**
 * Vue « File d'attente » (console médicale et accueil) :
 * indicateurs, filtres, file triée par priorité, appel des patients,
 * dossier clinique avec décision humaine tracée.
 */
import { $, $$, html, icon, render, on, flip, countUp, debounce, normalize } from "../core/dom.js";
import { t, levelName, reasonText, formatTime, formatDuration, onLangChange } from "../core/i18n.js";
import { byPriority } from "../core/triage.js";
import { CENTRES, centreById } from "../core/data.js";
import { getState, subscribe, findPatient, callPatient, completePatient, reclassify, saveNote, restorePatient } from "../core/store.js";
import { getMemo } from "../core/audio-db.js";
import { say, chime } from "../core/voice.js";
import { ticketSpeech } from "../core/wolof.js";
import { toast } from "../ui/toast.js";

const filters = { q: "", level: "all", centre: "all" };
let knownIds = null;
let displayAliveAt = 0;
let dialogPatientId = null;
let dialogAudioUrl = null;

/* ======================= Sélections ======================= */
function matches(p) {
  const q = normalize(filters.q);
  if (filters.level !== "all" && String(p.level) !== filters.level) return false;
  if (filters.centre !== "all" && p.centre !== filters.centre) return false;
  return !q || normalize(`${p.nom} ${p.ticket} ${p.cni}`).includes(q) || p.cni.replace(/\s/g, "").includes(q.replace(/\s/g, ""));
}

const isToday = (ts) => ts && new Date(ts).toDateString() === new Date().toDateString();

function averageWait(patients) {
  const waits = patients.filter((p) => p.calledAt).map((p) => p.calledAt - p.createdAt);
  return waits.length ? Math.round(waits.reduce((a, b) => a + b, 0) / waits.length / 60000) : 0;
}

/* ======================= Chiffres du jour ======================= */
function renderKpis() {
  const ps = getState().patients;
  const waiting = ps.filter((p) => p.status === "waiting");
  const urgent = waiting.filter((p) => p.level === 1);
  const done = ps.filter((p) => p.status === "done" && isToday(p.doneAt));
  const host = $("#queueKpis");
  if (!host.children.length) {
    const fig = (key, label, note, unit = "") => html`<div class="figure" data-fig="${key}">
      <span class="figure__value"><span data-kpi="${key}">0</span>${unit ? html`<small>${unit}</small>` : ""}</span>
      <span class="figure__label">${label}</span><span class="figure__note">${note}</span></div>`;
    render(host, [
      fig("waiting", t("kpiWaiting"), t("kpiWaitingNote")),
      fig("urgent", t("kpiUrgent"), t("kpiUrgentNote")),
      fig("wait", t("kpiAvgWait"), t("kpiAvgWaitNote"), t("minShort")),
      fig("done", t("kpiDone"), t("kpiDoneNote")),
    ]);
  }
  countUp($('[data-kpi="waiting"]'), waiting.length);
  countUp($('[data-kpi="urgent"]'), urgent.length);
  countUp($('[data-kpi="wait"]'), averageWait(ps));
  countUp($('[data-kpi="done"]'), done.length);
  $('[data-fig="urgent"]').classList.toggle("is-alert", urgent.length > 0);

  const banner = $("#urgentBanner");
  banner.hidden = urgent.length === 0;
  if (urgent.length) {
    $("#urgentBannerText").textContent = t("urgentBanner", {
      n: urgent.length,
      names: urgent.sort(byPriority).slice(0, 3).map((p) => `${p.ticket} ${p.nom}`).join(", ") + (urgent.length > 3 ? "…" : ""),
    });
  }
}

/** Délais cibles de prise en charge par niveau (minutes), à ajuster par la région. */
export const SLA = { 1: 10, 2: 35, 3: 90 };

function waitLine(p) {
  const now = Date.now();
  if (p.status === "waiting") {
    const ms = now - p.createdAt;
    const target = SLA[p.level] * 60000;
    return html`<span class="wait ${ms > target ? "is-long" : ""}" data-since="${p.createdAt}" data-level-sla="${SLA[p.level]}" title="${ms > target ? t("slaOver") : t("slaTarget", { n: SLA[p.level] })}">${icon("i-clock")}<span>${formatDuration(ms)}</span></span>`;
  }
  if (p.status === "called") return html`<span class="wait" data-since="${p.calledAt}" data-kind="called">${icon("i-bell")}<span>${formatDuration(now - p.calledAt)}</span></span>`;
  return html`<span class="wait">${icon("i-check")}<span>${t("doneAt", { t: formatTime(p.doneAt) })}</span></span>`;
}

function card(p) {
  const centre = centreById(p.centre);
  const actions = [];
  if (p.status === "waiting") actions.push(html`<button type="button" class="btn btn--sm btn--call" data-act="call" data-id="${p.id}">${icon("i-bell")}<span>${t("actCall")}</span></button>`);
  if (p.status === "called") {
    actions.push(html`<button type="button" class="btn btn--sm btn--call" data-act="done" data-id="${p.id}">${icon("i-check")}<span>${t("actDone")}</span></button>`);
    actions.push(html`<button type="button" class="btn btn--sm" data-act="recall" data-id="${p.id}">${t("actRecall")}</button>`);
  }
  if (p.status !== "done" && p.level > 1) actions.push(html`<button type="button" class="btn btn--sm btn--up btn--icon" data-act="escalate" data-id="${p.id}" title="${t("actEscalate")}" aria-label="${t("actEscalate")}, ${p.nom}">${icon("i-up")}</button>`);
  actions.push(html`<button type="button" class="btn btn--sm btn--ghost" data-act="open" data-id="${p.id}" aria-label="${t("actFile")}, ${p.nom}">${t("actFile")}</button>`);
  const ms = Date.now() - p.createdAt;
  return html`<li class="card" data-flip="${p.id}" data-id="${p.id}" data-level="${p.level}" data-status="${p.status}">
    <div class="card__top">
      <span class="card__ticket">${p.ticket}</span>
      <span class="lvl-chip">${levelName(p.level)}</span>
    </div>
    <div class="card__who">
      <span class="card__name">${p.nom}</span>
      <span class="card__meta">${t("years", { n: p.age })}${p.sexe ? `, ${p.sexe === "F" ? t("sexF") : t("sexM")}` : ""}, ${centre.short}</span>
    </div>
    ${p.status !== "done" && (p.symptoms.length || p.hasAudio || p.level !== p.aiLevel || !p.synced) ? html`<div class="card__tags">
      ${p.symptoms.map((s) => html`<span class="tag">${t(`sym_${s}`)}</span>`)}
      ${p.hasAudio ? html`<span class="tag tag--blue">${icon("i-mic")}${t("audioMemo")}</span>` : ""}
      ${p.level !== p.aiLevel ? html`<span class="tag tag--warn">${t("aiChanged")}</span>` : ""}
      ${!p.synced ? html`<span class="tag">${icon("i-sync")}${t("offlineTag")}</span>` : ""}
    </div>` : ""}
    ${p.status === "waiting" ? html`<span class="sla ${ms > SLA[p.level] * 60000 ? "is-over" : ""}" aria-hidden="true"><span class="sla__fill" style="--sla:${Math.min(1, ms / (SLA[p.level] * 60000)).toFixed(3)}"></span></span>` : ""}
    <div class="card__foot">${waitLine(p)}<div class="card__actions">${actions}</div></div>
  </li>`;
}

const LANES = {
  waiting: { el: "#laneWaiting", sort: byPriority, limit: Infinity },
  called: { el: "#laneCalled", sort: (a, b) => b.calledAt - a.calledAt, limit: Infinity },
  done: { el: "#laneDone", sort: (a, b) => b.doneAt - a.doneAt, limit: 12 },
};

function renderLanes({ animate = true } = {}) {
  const ps = getState().patients.filter(matches);
  Object.entries(LANES).forEach(([status, lane]) => {
    const list = $(lane.el);
    let items = ps.filter((p) => p.status === status);
    if (status === "done") items = items.filter((p) => isToday(p.doneAt));
    items.sort(lane.sort);
    $(`[data-lane-count="${status}"]`).textContent = items.length;
    const shown = items.slice(0, lane.limit);
    const paint = () => {
      if (!shown.length) {
        render(list, html`<li class="empty">${icon(status === "done" ? "i-check" : status === "called" ? "i-bell" : "i-users")}<strong>${t(`laneEmpty_${status}`)}</strong>${status === "waiting" ? html`<span>${t("emptyQueueText")}</span>` : ""}</li>`);
        return;
      }
      render(list, shown.map(card));
      if (knownIds) shown.forEach((p) => { if (!knownIds.has(p.id)) list.querySelector(`[data-id="${p.id}"]`)?.classList.add("is-new"); });
    };
    if (animate) flip(list, paint); else paint();
  });
  knownIds = new Set([...(knownIds || []), ...getState().patients.map((p) => p.id)]);
}

function renderCalling() {
  const strip = $("#callingStrip");
  const last = getState().lastCall;
  const p = last && findPatient(last.id);
  if (!p || p.status !== "called") { strip.hidden = true; return; }
  strip.hidden = false;
  render(strip, html`
    ${icon("i-bell")}
    <span class="calling__ticket">${p.ticket}</span>
    <span class="calling__text">${t("callingNow")} : ${p.nom}<small>${centreById(p.centre).short}, ${formatTime(last.at)}</small></span>
    <button type="button" class="btn btn--primary" data-act="done" data-id="${p.id}">${icon("i-check")}<span>${t("actDone")}</span></button>`);
}

function renderAll(opts) {
  renderKpis();
  renderCalling();
  renderLanes(opts);
}

function renderFilters() {
  render($("#centreFilter"), [
    html`<option value="all">${t("allCentres")}</option>`,
    ...CENTRES.map((c) => html`<option value="${c.id}" ${filters.centre === c.id ? "selected" : ""}>${c.short}</option>`),
  ]);
}

/* ======================= Actions ======================= */
function announce(p) {
  chime();
  // Si un écran de salle d'attente est ouvert, c'est lui qui annonce à voix haute.
  if (Date.now() - displayAliveAt > 9000) {
    setTimeout(() => say("speakCall", (lang) => ({ ticket: ticketSpeech(p.ticket, lang), name: p.nom })), 900);
  }
}

function doCall(id) {
  const p = callPatient(id);
  announce(p);
  toast(t("toastCalled", { ticket: p.ticket }), { type: "info" });
}

export function callNext({ urgentOnly = false } = {}) {
  const next = getState().patients
    .filter((p) => p.status === "waiting")
    .filter((p) => filters.centre === "all" || p.centre === filters.centre)
    .filter((p) => !urgentOnly || p.level === 1)
    .sort(byPriority)[0];
  if (!next) { toast(t("queueEmptyToast")); return; }
  doCall(next.id);
}

function doDone(id, note) {
  const before = structuredClone(findPatient(id));
  completePatient(id, note);
  toast(t("toastDone", { name: before.nom }), {
    type: "success",
    action: { label: t("undo"), onClick: () => { restorePatient(before); toast(t("undone")); } },
  });
}

function doEscalate(id) {
  const before = structuredClone(findPatient(id));
  reclassify(id, 1, t("actEscalate"));
  toast(t("toastEscalated", { name: before.nom }), {
    type: "urgent",
    action: { label: t("undo"), onClick: () => restorePatient(before) },
  });
  requestAnimationFrame(() => $(`.lanes [data-id="${id}"]`)?.classList.add("is-escalated"));
}

/* ======================= Dossier clinique ======================= */
function vitalBox(label, value, unit, state) {
  return html`<div class="vital ${state ? `vital--${state}` : ""}"><span>${label}</span><strong>${value == null ? "—" : `${value}${unit}`}</strong></div>`;
}

function historyLine(h) {
  const label = {
    created: t("h_created", { level: levelName(h.level) }),
    called: t("h_called"),
    reclassified: t("h_reclassified", { from: h.from, to: h.to, note: h.note || "" }),
    done: t("h_done"),
    note: t("h_note"),
  }[h.type] || h.type;
  const cls = h.type === "reclassified" && h.to === 1 ? "is-alert" : h.type === "done" ? "is-done" : "";
  return html`<li class="${cls}"><time>${formatTime(h.at)}</time>${label}</li>`;
}

async function openDialog(id) {
  const p = findPatient(id);
  if (!p) return;
  dialogPatientId = id;
  const dlg = $("#patientDialog");
  dlg.dataset.level = p.level;
  const v = p.vitals || {};
  const statusName = { waiting: t("statusWaiting"), called: t("statusCalled"), done: t("statusDone") }[p.status];
  render($("#patientDialogForm"), html`
    <header class="drawer__head">
      <div>
        <span class="dossier__ticket">${p.ticket}</span>
        <h2 id="dlgTitle">${p.nom}</h2>
        <p class="dossier__meta">${t("years", { n: p.age })}${p.sexe ? `, ${p.sexe === "F" ? t("sexF") : t("sexM")}` : ""}. ${centreById(p.centre).name}. ${t("dlgArrived", { t: formatTime(p.createdAt) })}</p>
      </div>
      <button type="button" class="round-btn" data-dlg="close" aria-label="${t("dlgClose")}">${icon("i-x")}</button>
    </header>
    <div class="drawer__body">
      <dl class="facts">
        <div><dt>${t("lblCni")}</dt><dd class="tnum">${p.cni || t("noCni")}</dd></div>
        <div><dt>${t("lblPhone")}</dt><dd class="tnum">${p.telephone || "—"}</dd></div>
        <div><dt>${t("status")}</dt><dd>${statusName}</dd></div>
      </dl>
      <section>
        <h3>${t("dlgVitals")}</h3>
        <div class="vitals">
          ${vitalBox(t("vTemp"), v.temp, " °C", v.temp >= 39.8 || (v.temp != null && v.temp < 35) ? "alert" : v.temp >= 38.5 ? "warn" : "")}
          ${vitalBox(t("vPulse"), v.pulse, "/min", v.pulse >= 130 || (v.pulse != null && v.pulse <= 45) ? "alert" : v.pulse >= 110 ? "warn" : "")}
          ${vitalBox(t("vSpo2"), v.spo2, " %", v.spo2 != null && v.spo2 < 92 ? "alert" : v.spo2 != null && v.spo2 < 95 ? "warn" : "")}
          ${vitalBox(t("vDays"), t("daysN", { n: p.days }), "", "")}
        </div>
      </section>
      <section>
        <h3>${t("dlgSymptoms")}</h3>
        <div class="card__tags">${p.symptoms.length ? p.symptoms.map((s) => html`<span class="tag">${t(`sym_${s}`)}</span>`) : html`<span class="muted">${t("noSymptom")}</span>`}</div>
        ${p.details ? html`<p class="mt-2">${p.details}</p>` : ""}
        <div id="dlgAudio"></div>
      </section>
      <section data-level="${p.aiLevel}">
        <h3>${t("dlgAi")}</h3>
        <p><span class="lvl-chip">${levelName(p.aiLevel)}</span></p>
        <ul class="reasons mt-2">${(p.reasons || []).map((r) => html`<li data-level="${r.level}">${reasonText(r)}</li>`)}${!(p.reasons || []).length ? html`<li class="is-none">${t("reasonsNone")}</li>` : ""}</ul>
      </section>
      <section>
        <h3>${t("dlgDecision")}</h3>
        <p class="muted" style="margin-bottom:var(--s-3);font-size:var(--fs-sm)">${t("dlgDecisionHint")}</p>
        <div class="level-picker" role="radiogroup" aria-label="${t("dlgDecision")}">
          ${[1, 2, 3].map((l) => html`<label data-level="${l}"><input type="radio" name="dlgLevel" value="${l}" ${p.level === l ? "checked" : ""} ${p.status === "done" ? "disabled" : ""}><span>${levelName(l)}<small>${t("levelN", { n: l })}</small></span></label>`)}
        </div>
        <div class="field mt-2" id="dlgReasonField" hidden>
          <label for="dlgReason">${t("dlgReason")}</label>
          <input id="dlgReason" class="input" type="text" maxlength="160" placeholder="${t("dlgReasonPh")}">
          <p class="field-error" data-error-for="dlgReason"></p>
        </div>
      </section>
      <section class="field">
        <label for="dlgNote">${t("dlgNote")}</label>
        <textarea id="dlgNote" class="input" rows="3" maxlength="1000" placeholder="${t("dlgNotePh")}">${p.doctorNote || ""}</textarea>
      </section>
      <section>
        <h3>${t("dlgHistory")}</h3>
        <ol class="timeline">${p.history.map(historyLine)}</ol>
      </section>
    </div>
    <footer class="drawer__foot">
      <button type="button" class="btn btn--ghost" data-dlg="close">${t("dlgClose")}</button>
      <button type="button" class="btn btn--soft" data-dlg="save">${t("dlgSave")}</button>
      ${p.status !== "done" ? html`<button type="button" class="btn btn--primary" data-dlg="finish">${icon("i-check")}<span>${t("dlgFinish")}</span></button>` : ""}
    </footer>`);

  dlg.showModal();

  if (dialogAudioUrl) { URL.revokeObjectURL(dialogAudioUrl); dialogAudioUrl = null; }
  if (p.hasAudio) {
    const blob = await getMemo(p.id);
    if (blob && dialogPatientId === id) {
      dialogAudioUrl = URL.createObjectURL(blob);
      render($("#dlgAudio"), html`<div class="memo__player mt-2"><span class="tag tag--blue">${icon("i-mic")}${t("audioMemo")}</span><audio controls src="${dialogAudioUrl}"></audio></div>`);
    }
  }
}

function applyDialog(finish) {
  const p = findPatient(dialogPatientId);
  if (!p) return;
  const level = Number($('input[name="dlgLevel"]:checked')?.value || p.level);
  const reason = $("#dlgReason").value.trim();
  const note = $("#dlgNote").value.trim();
  if (level !== p.level && !reason) {
    const err = $('[data-error-for="dlgReason"]');
    err.textContent = t("dlgReasonRequired");
    $("#dlgReason").setAttribute("aria-invalid", "true");
    $("#dlgReason").focus();
    return;
  }
  if (level !== p.level) reclassify(p.id, level, reason);
  if (finish) doDone(p.id, note);
  else { saveNote(p.id, note); toast(t("dlgSaved", { ticket: p.ticket }), { type: "success" }); }
  $("#patientDialog").close();
}

/* ======================= Initialisation ======================= */
export function initQueue() {
  renderFilters();

  $("#queueSearch").addEventListener("input", debounce((e) => { filters.q = e.target.value.trim(); renderLanes({ animate: false }); }, 120));
  $("#levelFilter").addEventListener("change", (e) => { filters.level = e.target.value; renderLanes(); });
  $("#centreFilter").addEventListener("change", (e) => { filters.centre = e.target.value; renderLanes(); });

  const view = $('[data-view="file"]');
  on(view, "click", "[data-act]", (e, el) => {
    const { act, id } = el.dataset;
    if (act === "open") openDialog(id);
    if (act === "call" || act === "recall") doCall(id);
    if (act === "done") doDone(id);
    if (act === "escalate") doEscalate(id);
  });
  on(view, "click", '[data-action="call-next"]', () => callNext());
  on(view, "click", '[data-action="call-next-urgent"]', () => callNext({ urgentOnly: true }));

  const dlg = $("#patientDialog");
  on(dlg, "click", "[data-dlg]", (e, el) => {
    if (el.dataset.dlg === "close") dlg.close();
    if (el.dataset.dlg === "save") applyDialog(false);
    if (el.dataset.dlg === "finish") applyDialog(true);
  });
  on(dlg, "change", 'input[name="dlgLevel"]', () => {
    const p = findPatient(dialogPatientId);
    const level = Number($('input[name="dlgLevel"]:checked').value);
    $("#dlgReasonField").hidden = level === p.level;
  });
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", () => {
    dialogPatientId = null;
    $$("audio", dlg).forEach((a) => a.pause());
  });

  // Durées d'attente vivantes.
  setInterval(() => {
    $$(".lanes [data-since]").forEach((el) => {
      const ms = Date.now() - Number(el.dataset.since);
      el.querySelector("span").textContent = formatDuration(ms);
      if (el.dataset.kind) return;
      const target = Number(el.dataset.levelSla) * 60000;
      el.classList.toggle("is-long", ms > target);
      const bar = el.closest(".card")?.querySelector(".sla");
      if (bar) {
        bar.classList.toggle("is-over", ms > target);
        bar.firstElementChild.style.setProperty("--sla", Math.min(1, ms / target).toFixed(3));
      }
    });
  }, 20000);

  subscribe((state, reason) => {
    if (reason === "display-alive") { displayAliveAt = Date.now(); return; }
    if (reason === "settings") return;
    renderAll();
  });
  onLangChange(() => { $("#queueKpis").innerHTML = ""; renderFilters(); renderAll({ animate: false }); });
  renderAll({ animate: false });
}

export { openDialog };
