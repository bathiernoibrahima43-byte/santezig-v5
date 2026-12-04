/**
 * Palette de commandes (Ctrl/⌘ K) : recherche floue, navigation clavier,
 * accessible (combobox + listbox).
 */
import { $, html, icon, render, normalize, escapeHtml, raw } from "../core/dom.js";
import { t } from "../core/i18n.js";

let getCommands = () => [];
let items = [];
let active = 0;

/** Score flou simple : correspondance des caractères dans l'ordre, bonus si contigus/début de mot. */
function fuzzy(query, text) {
  if (!query) return { score: 1, marks: [] };
  const q = normalize(query), s = normalize(text);
  const direct = s.indexOf(q);
  if (direct >= 0) return { score: 100 - direct, marks: Array.from({ length: q.length }, (_, i) => direct + i) };
  let qi = 0, score = 0, prev = -2;
  const marks = [];
  for (let i = 0; i < s.length && qi < q.length; i++) {
    if (s[i] === q[qi]) {
      score += prev === i - 1 ? 5 : (i === 0 || s[i - 1] === " ") ? 4 : 1;
      marks.push(i); prev = i; qi++;
    }
  }
  // Correspondance éparpillée trop faible : ignorée.
  return qi === q.length && score >= q.length * 2.5 ? { score, marks } : null;
}

function highlight(text, marks) {
  if (!marks.length) return escapeHtml(text);
  const set = new Set(marks);
  return [...text].map((ch, i) => (set.has(i) ? `<mark>${escapeHtml(ch)}</mark>` : escapeHtml(ch))).join("");
}

function draw(query) {
  const list = $("#paletteList");
  const results = getCommands()
    .map((c) => ({ c, m: fuzzy(query, c.label) }))
    .filter((r) => r.m)
    .sort((a, b) => (query ? b.m.score - a.m.score : 0));
  items = results.slice(0, 40);
  active = Math.min(active, Math.max(0, items.length - 1));
  if (!items.length) {
    render(list, html`<li class="palette__empty">${t("paletteEmpty", { q: query })}</li>`);
    return;
  }
  let lastGroup = null;
  render(list, items.map((r, i) => {
    const head = !query && r.c.group !== lastGroup ? html`<li class="palette__group" role="presentation">${r.c.group}</li>` : "";
    lastGroup = r.c.group;
    return html`${head}<li class="palette__item" role="option" id="pal-${i}" data-index="${i}" aria-selected="${i === active}">
      ${icon(r.c.icon || "i-bolt")}<span>${raw(highlight(r.c.label, r.m.marks))}</span>${r.c.kbd ? html`<kbd>${r.c.kbd}</kbd>` : ""}
    </li>`;
  }));
  $("#paletteInput").setAttribute("aria-activedescendant", `pal-${active}`);
}

function move(delta) {
  if (!items.length) return;
  active = (active + delta + items.length) % items.length;
  document.querySelectorAll(".palette__item").forEach((el) => el.setAttribute("aria-selected", String(Number(el.dataset.index) === active)));
  const el = document.getElementById(`pal-${active}`);
  el?.scrollIntoView({ block: "nearest" });
  $("#paletteInput").setAttribute("aria-activedescendant", `pal-${active}`);
}

function run(index) {
  const cmd = items[index]?.c;
  $("#paletteDialog").close();
  if (cmd) setTimeout(() => cmd.run(), 30);
}

export function initPalette(commandsProvider) {
  getCommands = commandsProvider;
  const dlg = $("#paletteDialog");
  const input = $("#paletteInput");
  input.addEventListener("input", () => { active = 0; draw(input.value.trim()); });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "Enter") { e.preventDefault(); run(active); }
  });
  $("#paletteList").addEventListener("click", (e) => {
    const li = e.target.closest(".palette__item");
    if (li) run(Number(li.dataset.index));
  });
  $("#paletteList").addEventListener("mousemove", (e) => {
    const li = e.target.closest(".palette__item");
    if (li && Number(li.dataset.index) !== active) { active = Number(li.dataset.index); move(0); }
  });
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
}

export function openPalette() {
  const dlg = $("#paletteDialog");
  if (dlg.open) return;
  const input = $("#paletteInput");
  input.value = "";
  active = 0;
  draw("");
  dlg.showModal();
  input.focus();
}
