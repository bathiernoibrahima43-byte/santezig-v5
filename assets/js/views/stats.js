/** Vue « Statistiques et rapport » : indicateurs, graphiques, rapport imprimable, export CSV. */
import { $, html, render, countUp, downloadBlob, icon } from "../core/dom.js";
import { t, levelName, intlLocale, onLangChange } from "../core/i18n.js";
import { CENTRES, HOURLY_PROFILE } from "../core/data.js";
import { getState, subscribe } from "../core/store.js";
import { donut, columns } from "../ui/charts.js";
import { toast } from "../ui/toast.js";

let visible = false;

function compute() {
  const ps = getState().patients;
  const total = ps.length;
  const byLevel = [1, 2, 3].map((l) => ps.filter((p) => p.level === l).length);
  const done = ps.filter((p) => p.status === "done").length;
  const chronic = ps.filter((p) => p.symptoms.includes("chronic")).length;
  const waits = ps.filter((p) => p.calledAt).map((p) => (p.calledAt - p.createdAt) / 60000);
  const avgWait = waits.length ? Math.round(waits.reduce((a, b) => a + b, 0) / waits.length) : 0;
  const centres = CENTRES.map((c) => {
    const list = ps.filter((p) => p.centre === c.id);
    return {
      ...c, total: list.length,
      l: [1, 2, 3].map((l) => list.filter((p) => p.level === l).length),
      chronic: list.filter((p) => p.symptoms.includes("chronic")).length,
      done: list.filter((p) => p.status === "done").length,
    };
  });
  // Axe horaire : heures d'ouverture habituelles + toute heure ayant des arrivées réelles.
  const seen = ps.map((p) => new Date(p.createdAt).getHours());
  const hours = [...new Set([...Object.keys(HOURLY_PROFILE).map(Number), ...seen])].sort((a, b) => a - b);
  const arrivals = hours.map((h) => ps.filter((p) => new Date(p.createdAt).getHours() === h).length);
  // Prévision : profil habituel mis à l'échelle du volume du jour (au moins 20 patients attendus).
  const expectedDay = Math.max(20, total);
  const forecast = hours.map((h) => Math.round(((HOURLY_PROFILE[h] || 0) / 100) * expectedDay * 10) / 10);
  return { ps, total, byLevel, done, chronic, avgWait, centres, hours, arrivals, forecast };
}

function renderKpis(d) {
  if (!$("#tileTotal").children.length) {
    const tile = (id, ico, label, key, note, unit = "") => render($(id), html`
      ${icon(ico)}
      <span class="tile__value"><span data-st="${key}">0</span>${unit ? html`<small>${unit}</small>` : ""}</span>
      <span class="tile__label">${label}</span>
      <span class="tile__note" data-st-note="${key}">${note}</span>`);
    tile("#tileTotal", "i-users", t("stTotal"), "total", t("stTotalNote"));
    tile("#tileRate", "i-check", t("stRate"), "rate", "", "%");
    tile("#tileWait", "i-clock", t("stWait"), "wait", t("stWaitNote"), t("minShort"));
    tile("#tileChronic", "s-chronic", t("stChronic"), "chronic", t("stChronicNote"));
  }
  countUp($('[data-st="total"]'), d.total);
  countUp($('[data-st="rate"]'), d.total ? Math.round((d.done / d.total) * 100) : 0);
  countUp($('[data-st="wait"]'), d.avgWait);
  countUp($('[data-st="chronic"]'), d.chronic);
  $('[data-st-note="rate"]').textContent = t("stRateNote", { n: d.done, total: d.total });
}

function renderCharts(d) {
  const segs = [1, 2, 3].map((l, i) => ({ level: l, value: d.byLevel[i], label: levelName(l) }));
  render($("#chartLevels"), html`
    <figcaption><strong>${t("chLevels")}</strong><span>${t("chLevelsSub")}</span></figcaption>
    <div class="donut-wrap">
      ${donut(segs, { centerLabel: t("records") })}
      <ul class="legend">${segs.map((s) => html`<li data-level="${s.level}"><span>${s.label}</span><b>${s.value} <span class="muted">(${d.total ? Math.round((s.value / d.total) * 100) : 0} %)</span></b></li>`)}</ul>
    </div>`);

  const maxC = Math.max(1, ...d.centres.map((c) => c.total));
  render($("#chartCentres"), html`
    <figcaption><strong>${t("chCentres")}</strong><span>${t("chCentresSub")}</span></figcaption>
    <div class="hbars">${d.centres.map((c) => html`
      <div class="hbar">
        <div class="hbar__top"><span>${c.short}</span><span>${c.total}${c.l[0] ? html` <span class="hbar__urgent">(${c.l[0]} ${t("lvl1").toLowerCase()})</span>` : ""}</span></div>
        <div class="hbar__track" role="img" aria-label="${c.name} : ${c.l.map((n, i) => `${levelName(i + 1)} ${n}`).join(", ")}">
          ${c.total ? html`<span class="hbar__seg" style="width:${(c.total / maxC) * 100}%"></span>` : ""}
        </div>
      </div>`)}</div>`);

  let peak = 0;
  d.forecast.forEach((v, i) => { if (v > d.forecast[peak]) peak = i; });
  const labels = d.hours.map((h) => `${h}h`);
  const peakTo = d.hours[peak] + 2;
  render($("#chartHours"), html`
    <figcaption><strong>${t("chHours")}</strong><span>${t("chHoursSub")}</span></figcaption>
    ${columns(d.hours.map((h, i) => ({ label: labels[i], value: d.arrivals[i], forecast: d.forecast[i] })), {
      peakIndex: d.arrivals.indexOf(Math.max(...d.arrivals)),
      ariaLabel: d.hours.map((h, i) => `${labels[i]} : ${d.arrivals[i]}`).join(", "),
    })}
    <div class="chart-legend">
      <span><i></i>${t("chArrivals")}</span>
      <span><i class="peak"></i>${t("chPeak")}</span>
      <span><i class="dash"></i>${t("chForecast")}</span>
    </div>
    <p class="insight">${t("insightPeak", { from: `${d.hours[peak]}h00`, to: `${peakTo}h00` })}</p>`);
}

function renderReport(d) {
  const date = new Intl.DateTimeFormat(intlLocale(), { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date());
  const sum = (k, i) => d.centres.reduce((s, c) => s + (i == null ? c[k] : c[k][i]), 0);
  render($("#report"), html`
    <div class="report__brand"><svg aria-hidden="true"><use href="#brand-mark"/></svg>SantéZig</div>
    <header class="report__head">
      <div><h2>${t("reportTitle")}</h2><p>${t("reportSub", { date, n: d.total })}</p></div>
    </header>
    <div class="table-wrap">
      <table class="table">
        <thead><tr><th scope="col">${t("thCentre")}</th><th scope="col">${t("thTotal")}</th><th scope="col">${t("thL1")}</th><th scope="col">${t("thL2")}</th><th scope="col">${t("thL3")}</th><th scope="col">${t("thChronic")}</th><th scope="col">${t("thDone")}</th></tr></thead>
        <tbody>${d.centres.map((c) => html`<tr><th scope="row">${c.name}</th><td class="${c.total ? "" : "zero"}">${c.total}</td><td class="${c.l[0] ? "c1" : "zero"}">${c.l[0]}</td><td class="${c.l[1] ? "c2" : "zero"}">${c.l[1]}</td><td class="${c.l[2] ? "c3" : "zero"}">${c.l[2]}</td><td class="${c.chronic ? "" : "zero"}">${c.chronic}</td><td class="${c.done ? "" : "zero"}">${c.done}</td></tr>`)}</tbody>
        <tfoot><tr><td>${t("thTotalRow")}</td><td>${sum("total")}</td><td>${sum("l", 0)}</td><td>${sum("l", 1)}</td><td>${sum("l", 2)}</td><td>${sum("chronic")}</td><td>${sum("done")}</td></tr></tfoot>
      </table>
    </div>
    <p class="report__team">${t("reportTeam")}</p>`);
}

export function renderStats() {
  const d = compute();
  renderKpis(d);
  renderCharts(d);
  renderReport(d);
}

/** Échappement CSV + neutralisation de l'injection de formules (=, +, -, @). */
function csvCell(v) {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function exportCsv() {
  const ps = getState().patients;
  const head = ["Ticket", "Nom", "Age", "Sexe", "CNI", "Telephone", "Structure", "Niveau_IA", "Niveau_final", "Statut", "Symptomes", "Temperature", "Pouls", "SpO2", "Arrivee", "Appel", "Fin", "Attente_min", "Observation"];
  const iso = (ts) => (ts ? new Date(ts).toISOString() : "");
  const lines = ps.map((p) => [
    p.ticket, p.nom, p.age, p.sexe, p.cni, p.telephone, CENTRES.find((c) => c.id === p.centre)?.name,
    p.aiLevel, p.level, p.status, p.symptoms.join("|"), p.vitals?.temp ?? "", p.vitals?.pulse ?? "", p.vitals?.spo2 ?? "",
    iso(p.createdAt), iso(p.calledAt), iso(p.doneAt), p.calledAt ? Math.round((p.calledAt - p.createdAt) / 60000) : "", p.doctorNote,
  ].map(csvCell).join(";"));
  // BOM UTF-8 + point-virgule : ouverture directe et correcte dans Excel en français.
  const csv = "﻿" + [head.join(";"), ...lines].join("\r\n");
  const stamp = new Date().toISOString().slice(0, 10);
  downloadBlob(csv, `santezig-flux-ziguinchor-${stamp}.csv`, "text/csv;charset=utf-8");
  toast(t("csvDone"), { type: "success" });
}

export function printReport() {
  renderStats();
  document.body.dataset.print = "report";
  const done = () => { delete document.body.dataset.print; window.removeEventListener("afterprint", done); };
  window.addEventListener("afterprint", done);
  window.print();
  setTimeout(done, 1500);
}

export function initStats() {
  subscribe((s, reason) => { if (visible && reason !== "settings" && reason !== "display-alive") renderStats(); });
  onLangChange(() => { ["#tileTotal", "#tileRate", "#tileWait", "#tileChronic"].forEach((id) => ($(id).innerHTML = "")); if (visible) renderStats(); });
}

export function setStatsVisible(v) {
  visible = v;
  if (v) renderStats();
}
