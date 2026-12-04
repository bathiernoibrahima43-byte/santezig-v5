/**
 * Utilitaires DOM et rendu sécurisé.
 * `html` est un gabarit étiqueté qui échappe TOUTES les valeurs interpolées
 * (protection XSS : un nom de patient comme "<img onerror=…>" reste du texte).
 * Pour insérer un fragment de confiance, l'envelopper avec `raw()` ou un autre `html`.
 */

const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;", "`": "&#96;" };
export const escapeHtml = (value) => String(value ?? "").replace(/[&<>"'`]/g, (c) => ESC[c]);

class SafeHTML {
  constructor(value) { this.value = value; }
  toString() { return this.value; }
}

export const raw = (value) => new SafeHTML(String(value ?? ""));

function serialize(value) {
  if (value == null || value === false) return "";
  if (value instanceof SafeHTML) return value.value;
  if (Array.isArray(value)) return value.map(serialize).join("");
  return escapeHtml(value);
}

export function html(strings, ...values) {
  let out = strings[0];
  for (let i = 0; i < values.length; i++) out += serialize(values[i]) + strings[i + 1];
  return new SafeHTML(out);
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/** Écouteur délégué : on(container, "click", "[data-action]", (e, el) => …) */
export function on(root, type, selector, handler, options) {
  root.addEventListener(type, (event) => {
    const target = event.target instanceof Element ? event.target.closest(selector) : null;
    if (target && root.contains(target)) handler(event, target);
  }, options);
}

export function render(el, content) {
  if (el) el.innerHTML = serialize(content);
}

export const icon = (name, cls = "ico") => raw(`<svg class="${cls}" aria-hidden="true"><use href="#${name}"/></svg>`);

export function debounce(fn, wait = 150) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), wait); };
}

/** Regroupe les rendus dans la frame suivante. */
export function rafThrottle(fn) {
  let queued = false;
  return (...args) => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; fn(...args); });
  };
}

export const prefersReducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Anime un nombre de sa valeur affichée actuelle vers `to`. */
export function countUp(el, to, { duration = 650, suffix = "" } = {}) {
  if (!el) return;
  const from = Number(el.dataset.value ?? 0);
  el.dataset.value = to;
  if (prefersReducedMotion() || from === to) { el.textContent = `${to}${suffix}`; return; }
  const start = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = `${Math.round(from + (to - from) * eased)}${suffix}`;
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/**
 * Animation FLIP : les éléments [data-flip] glissent vers leur nouvelle place
 * après un re-rendu (ex. un patient reclassé « urgent » remonte la file).
 */
export function flip(container, mutate) {
  if (!container || prefersReducedMotion()) { mutate(); return; }
  const before = new Map($$("[data-flip]", container).map((el) => [el.dataset.flip, el.getBoundingClientRect()]));
  mutate();
  $$("[data-flip]", container).forEach((el) => {
    const prev = before.get(el.dataset.flip);
    if (!prev) return;
    const next = el.getBoundingClientRect();
    const dy = prev.top - next.top;
    if (Math.abs(dy) < 2) return;
    el.animate(
      [{ transform: `translateY(${dy}px)` }, { transform: "translateY(0)" }],
      { duration: 480, easing: "cubic-bezier(.2,.8,.2,1)" }
    );
  });
}

/** Exécute une mise à jour du DOM dans une View Transition si disponible. */
export function withViewTransition(update) {
  if (document.startViewTransition && !prefersReducedMotion()) {
    return document.startViewTransition(update);
  }
  update();
  return null;
}

export function downloadBlob(content, filename, type) {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Normalise un texte pour la recherche (minuscules, sans accents). */
export const normalize = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
