/**
 * Vue « Écran salle d'attente » : à afficher sur une télévision.
 * Affiche le ticket appelé (prénom + initiale seulement, par confidentialité),
 * les prochains tickets, et annonce les appels à voix haute.
 * Se met à jour en direct quand un soignant appelle depuis un autre onglet.
 */
import { $, html, icon, render, on } from "../core/dom.js";
import { t, intlLocale, onLangChange } from "../core/i18n.js";
import { byPriority } from "../core/triage.js";
import { centreById } from "../core/data.js";
import { getState, subscribe, broadcast } from "../core/store.js";
import { say, chime } from "../core/voice.js";
import { ticketSpeech } from "../core/wolof.js";

let visible = false;
let clockTimer, aliveTimer;
let lastAnnounced = null;

/** « Mamadou Lamine Diémé » → « Mamadou D. » */
export const privateName = (nom) => {
  const parts = String(nom || "").trim().split(/\s+/);
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0] || "";
};

function render_(flash = false) {
  const state = getState();
  const call = state.lastCall;
  const current = call && state.patients.find((p) => p.id === call.id && p.status === "called");
  const next = state.patients.filter((p) => p.status === "waiting").sort(byPriority).slice(0, 8);
  render($("#board"), html`
    <div class="callboard__top">
      <span class="callboard__brand"><svg aria-hidden="true"><use href="#brand-mark"/></svg>SantéZig</span>
      <span class="callboard__clock" id="boardClock"></span>
    </div>
    <section class="callboard__main" aria-live="assertive">
      ${current ? html`
        <span class="callboard__label">${icon("i-bell")}${t("boardNow")}</span>
        <div class="callboard__ticket ${flash ? "is-flash" : ""}">${current.ticket}</div>
        <div class="callboard__who">${privateName(current.nom)}</div>
        <p class="callboard__go">${t("boardGo")}, ${centreById(current.centre).short}.</p>`
      : html`<p class="callboard__idle">${t("boardIdle")}</p>`}
    </section>
    <section class="callboard__next">
      <h2>${t("boardNext")}</h2>
      <ol class="callboard__strip">
        ${next.length ? next.map((p) => html`<li><span>${p.ticket}</span><small>${centreById(p.centre).short}</small></li>`) : html`<li class="is-empty">${t("boardNoNext")}</li>`}
      </ol>
      <button type="button" class="btn btn--soft callboard__fs" data-action="fullscreen">${icon("i-expand")}<span>${t("boardFullscreen")}</span></button>
    </section>`);
  tick();
}

function tick() {
  const el = $("#boardClock");
  if (el) el.textContent = new Intl.DateTimeFormat(intlLocale(), { hour: "2-digit", minute: "2-digit" }).format(new Date());
}

export function initDisplay() {
  on($('[data-view="ecran"]'), "click", '[data-action="fullscreen"]', () => {
    const board = $("#board");
    if (document.fullscreenElement) document.exitFullscreen();
    else board.requestFullscreen?.().catch(() => {});
  });
  subscribe((state, reason, detail) => {
    if (!visible || reason === "settings" || reason === "display-alive") return;
    const isNewCall = reason === "called" && detail && detail.at !== lastAnnounced;
    render_(isNewCall);
    if (isNewCall) {
      lastAnnounced = detail.at;
      chime();
      setTimeout(() => say("speakCall", (lang) => ({ ticket: ticketSpeech(detail.ticket, lang), name: privateName(detail.nom) })), 900);
    }
  });
  onLangChange(() => visible && render_());
}

export function setDisplayVisible(v) {
  visible = v;
  clearInterval(clockTimer);
  clearInterval(aliveTimer);
  if (!v) return;
  lastAnnounced = getState().lastCall?.at ?? null;
  render_();
  clockTimer = setInterval(tick, 15000);
  // Signale aux autres onglets qu'un écran est ouvert (il se charge des annonces vocales).
  const ping = () => broadcast({ type: "display-alive" });
  ping();
  aliveTimer = setInterval(ping, 4000);
}
