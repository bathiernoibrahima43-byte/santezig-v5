/** Portail : situation en direct de chaque structure, porte d'entrée de chaque public. */
import { $, $$, html, render } from "../core/dom.js";
import { t, onLangChange } from "../core/i18n.js";
import { estimateWait } from "../core/triage.js";
import { CENTRES } from "../core/data.js";
import { getState, subscribe } from "../core/store.js";
import { CONFIG } from "../config.js";

function centreStats() {
  const ps = getState().patients;
  return CENTRES.map((c) => {
    const waiting = ps.filter((p) => p.centre === c.id && p.status === "waiting").length;
    const eta = estimateWait({ id: "__home", centre: c.id, level: 3, status: "waiting", createdAt: Date.now() }, ps, CONFIG.avgConsultMinutes);
    return { c, waiting, eta };
  });
}

export function renderHome() {
  const ps = getState().patients;
  const waiting = ps.filter((p) => p.status === "waiting");
  const urgent = waiting.filter((p) => p.level === 1).length;
  const list = centreStats();
  const best = [...list].sort((a, b) => a.eta - b.eta || a.waiting - b.waiting)[0];

  render($("#homeLive"), html`
    <b class="tnum">${waiting.length}</b>
    <span>${t("homeLiveWaiting")}</span>
    <small>${t("homeLiveBest", { centre: best.c.short, n: best.eta })}</small>`);

  render($("#centreLive"), list.map(({ c, waiting: n, eta }) => html`
    <li class="centre-live ${c.id === best.c.id ? "is-best" : ""}">
      <span class="centre-live__code" aria-hidden="true">${c.code}</span>
      <strong>${c.short}</strong>
      <span>${n ? t("centreLoad", { n }) : t("centreLoad0")}</span>
      <span class="centre-live__eta">${eta === 0 ? t("waitImmediate") : html`${eta} <small>${t("minShort")}</small>`}</span>
    </li>`));

  const careCount = $('[data-door-count="care"]');
  careCount.textContent = urgent ? t("doorUrgent", { n: urgent }) : "";
}

export function renderToday(text) {
  $$("[data-today]").forEach((el) => (el.textContent = text));
}

export function initHome() {
  renderHome();
  subscribe((s, reason) => { if (reason !== "settings" && reason !== "display-alive") renderHome(); });
  onLangChange(renderHome);
  setInterval(renderHome, 60000);
}
