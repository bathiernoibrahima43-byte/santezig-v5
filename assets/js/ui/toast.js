/** Notifications empilées, avec action (« Annuler ») et pause au survol. */
import { html, icon, render } from "../core/dom.js";
import { t } from "../core/i18n.js";

const ICONS = { info: "i-bell", success: "i-check", warning: "i-alert", urgent: "i-alert" };
const MAX = 4;

export function toast(message, { type = "info", action, duration = 4800 } = {}) {
  const host = document.getElementById("toasts");
  if (!host) return;
  while (host.children.length >= MAX) host.firstElementChild.remove();

  const el = document.createElement("div");
  el.className = `toast toast--${type}`;
  el.setAttribute("role", type === "urgent" ? "alert" : "status");
  render(el, html`
    ${icon(ICONS[type] || ICONS.info)}
    <span>${message}</span>
    <span style="display:flex;gap:4px;align-items:center">
      ${action ? html`<button type="button" class="toast__action">${action.label}</button>` : ""}
      <button type="button" class="toast__close" aria-label="${t("dlgClose")}">${icon("i-x")}</button>
    </span>
    <span class="toast__bar" style="animation-duration:${duration}ms" aria-hidden="true"></span>
  `);

  let timer, remaining = duration, started = Date.now();
  const close = () => {
    clearTimeout(timer);
    el.classList.add("is-leaving");
    el.addEventListener("animationend", () => el.remove(), { once: true });
    setTimeout(() => el.remove(), 400);
  };
  const arm = () => { started = Date.now(); timer = setTimeout(close, remaining); };
  el.addEventListener("mouseenter", () => { clearTimeout(timer); remaining -= Date.now() - started; });
  el.addEventListener("mouseleave", arm);
  el.querySelector(".toast__close").addEventListener("click", close);
  el.querySelector(".toast__action")?.addEventListener("click", () => { action.onClick?.(); close(); });

  host.append(el);
  arm();
  return close;
}
