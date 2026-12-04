/**
 * SantéZig — point d'entrée.
 * Routeur par hash, thème, langue, réseau, mode borne, palette de commandes,
 * raccourcis clavier, service worker.
 */
import { $, $$, on, withViewTransition, downloadBlob, debounce } from "./core/dom.js";
import { t, setLang, getLang, LANG_NAMES, applyTranslations, levelName, formatLongDate } from "./core/i18n.js";
import { getState, subscribe, setSetting, simulateArrivals, resetDemo } from "./core/store.js";
import { isOnline, isSimulatedOffline, setSimulatedOffline, onNetworkChange, flush, detectApi } from "./core/sync.js";
import { clearMemos } from "./core/audio-db.js";
import { toast } from "./ui/toast.js";
import { onVoiceFallback, say } from "./core/voice.js";
import { checkVoiceServer, voiceServer } from "./core/voice-server.js";
import { initPalette, openPalette } from "./ui/palette.js";
import { initIntake, newRegistration, onKioskChange } from "./views/intake.js";
import { initQueue, callNext, openDialog } from "./views/queue.js";
import { initStats, setStatsVisible, exportCsv, printReport } from "./views/stats.js";
import { initDisplay, setDisplayVisible } from "./views/display.js";
import { initHome, renderToday as paintToday } from "./views/home.js";

const ROUTES = {
  portail: { title: "titleHome" },
  accueil: { title: "titleIntake" },
  file: { title: "careTitle" },
  stats: { title: "steerTitle" },
  ecran: { title: "titleDisplay" },
};
let currentRoute = null;

/* ======================= Routeur ======================= */
function routeFromHash() {
  const r = location.hash.replace(/^#\/?/, "").split("?")[0];
  return ROUTES[r] ? r : "portail";
}

function showRoute(route, { focus = true } = {}) {
  if (document.documentElement.classList.contains("is-kiosk")) route = "accueil";
  const changed = route !== currentRoute;
  const apply = () => {
    $$("[data-view]").forEach((v) => (v.hidden = v.dataset.view !== route));
    $$("[data-route]").forEach((a) => {
      if (a.dataset.route === route) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    $("#pageTitle").textContent = t(ROUTES[route].title);
    document.body.dataset.route = route;
    renderToday();
    document.title = route === "portail" ? `SantéZig | ${t("logoRegion")}` : `${t(ROUTES[route].title)} | SantéZig`;
    setStatsVisible(route === "stats");
    setDisplayVisible(route === "ecran");
  };
  if (changed && currentRoute) withViewTransition(apply); else apply();
  currentRoute = route;
  if (changed && focus) {
    window.scrollTo({ top: 0 });
    $("#pageTitle").focus({ preventScroll: true });
  }
}

const navigate = (route) => { if (location.hash !== `#/${route}`) location.hash = `#/${route}`; else showRoute(route); };

function renderToday() {
  paintToday(`${formatLongDate()}, ${t("regionName")}`);
}

/* ======================= Thème ======================= */
/** Interface volontairement claire uniquement. */
function applyTheme() {
  document.documentElement.dataset.theme = "light";
}

/* ======================= Réseau ======================= */
function renderNetwork() {
  const online = isOnline();
  const btn = $(".net-btn");
  btn.dataset.net = online ? "online" : "offline";
  btn.setAttribute("aria-pressed", String(isSimulatedOffline()));
  $("[data-net-label]").textContent = online ? t("online") : t("offline");
  const pending = getState().patients.filter((p) => !p.synced).length;
  const card = $("[data-sync-card]");
  card.dataset.state = !online ? "offline" : pending ? "pending" : "ok";
  $("[data-sync-text]").textContent = !online ? t("syncOffline") : pending ? t("syncPending", { n: pending }) : t("syncOk");
}

async function syncNow({ quiet = false } = {}) {
  const n = await flush();
  if (n > 0 && !quiet) toast(t("syncedToast", { n }), { type: "success" });
  if (n < 0) toast(t("syncFailed"), { type: "warning" });
}

const autoSync = debounce(() => syncNow({ quiet: true }), 400);

function toggleNetwork() {
  const goingOffline = !isSimulatedOffline();
  setSimulatedOffline(goingOffline);
  if (goingOffline) toast(t("offlineOn"), { type: "warning" });
  else syncNow();
}

/* ======================= Mode borne ======================= */
function setKiosk(enabled) {
  document.documentElement.classList.toggle("is-kiosk", enabled);
  $(".kiosk-exit").hidden = !enabled;
  setSetting("kiosk", enabled);
  onKioskChange(enabled);
  if (enabled) { navigate("accueil"); toast(t("kioskEntered")); }
  else toast(t("kioskLeft"));
}

/** Bouton « maintenir 1,6 s » : évite qu'un patient quitte la borne par erreur. */
function bindHoldToExit() {
  const btn = $(".kiosk-exit");
  let timer;
  const start = (e) => {
    e.preventDefault();
    btn.classList.add("is-holding");
    timer = setTimeout(() => { btn.classList.remove("is-holding"); setKiosk(false); }, 1600);
  };
  const cancel = () => { clearTimeout(timer); btn.classList.remove("is-holding"); };
  btn.addEventListener("pointerdown", start);
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => btn.addEventListener(ev, cancel));
  btn.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) start(e); });
  btn.addEventListener("keyup", cancel);
}

/* ======================= Divers ======================= */
function downloadBrief() {
  const content = `# CAHIER DES CHARGES — SANTÉZIG
Université Assane Seck de Ziguinchor (UASZ) — L3 Ingénierie informatique (2025–2026)
Cours : Innovations technologiques en IA — Groupe 8
Membres : Thierno Ibrahima Ba, Mouhamed Ngom, Sokhna Diarra Bousso Fall, Arona Ndaw, Mame Faty Diop

## 1. Problématique
Désengorger les structures de santé de la région de Ziguinchor et réduire l'attente grâce au
pré-enregistrement et au triage assisté, sans jamais retirer la décision au soignant.

## 2. Fonctionnalités
- Parcours patient en 8 questions, une par écran (identité, structure, symptômes, récit, constantes, vérification), avec CNI/NIN.
- Aperçu du triage en direct, explicable : chaque niveau affiche les règles qui l'ont déclenché.
- Triage à 3 niveaux : 1 Urgent, 2 Prioritaire, 3 Routine (drapeaux rouges, constantes, terrain).
- Accessibilité : pictogrammes, lecture à voix haute de chaque symptôme, dictée vocale,
  message vocal pour le médecin, grands caractères, mode borne d'accueil.
- Interface en français, wolof (complète), joola, pulaar et anglais.
- Voix wolof par IA : lecture à voix haute (SpeechT5 wolof) et reconnaissance de la parole
  (Whisper wolof) exécutées par le serveur, avec repli en français sans serveur.
- Console médicale : file triée, appel des patients, dossier clinique, correction de niveau
  obligatoirement justifiée et tracée (human-in-the-loop), annulation des actions.
- Écran de salle d'attente (télévision) avec annonce vocale et noms masqués.
- Hors ligne : application installable (PWA), dossiers gardés localement puis synchronisés.
- Statistiques, prévision horaire, rapport imprimable, export CSV compatible Excel.
- API REST Flask + SQLite avec moteur de triage identique côté serveur.
`;
  downloadBlob(content, "Cahier_des_charges_SanteZig_UASZ_Groupe8.md", "text/markdown;charset=utf-8");
  toast(t("briefDone"), { type: "success" });
}

function updateUrgentBadges() {
  const n = getState().patients.filter((p) => p.status === "waiting" && p.level === 1).length;
  $$("[data-urgent-badge]").forEach((b) => { b.hidden = n === 0; b.textContent = n; b.setAttribute("aria-label", `${n} ${levelName(1)}`); });
}

function commands() {
  const go = (route, icon, key) => ({ group: t("pgNav"), label: t(ROUTES[route].title), icon, run: () => navigate(route), kbd: key });
  const list = [
    go("portail", "i-home", "Alt 1"), go("accueil", "i-clipboard", "Alt 2"), go("file", "i-stetho", "Alt 3"), go("stats", "i-chart", "Alt 4"), go("ecran", "i-tv", "Alt 5"),
    { group: t("pgActions"), label: t("cmdNewPatient"), icon: "i-plus", run: () => { navigate("accueil"); newRegistration(); } },
    { group: t("pgActions"), label: t("callNext"), icon: "i-bell", kbd: "N", run: () => { navigate("file"); callNext(); } },
    { group: t("pgActions"), label: t("simulate"), icon: "i-bolt", run: () => { simulateArrivals(5); toast(t("simulated"), { type: "success" }); } },
    { group: t("pgActions"), label: t("exportCsv"), icon: "i-download", run: exportCsv },
    { group: t("pgActions"), label: t("printReport"), icon: "i-print", run: () => { navigate("stats"); setTimeout(printReport, 300); } },
    { group: t("pgActions"), label: t("downloadBrief"), icon: "i-file", run: downloadBrief },
    { group: t("pgSettings"), label: t("cmdNetwork"), icon: "i-wifi-off", run: toggleNetwork },
    { group: t("pgSettings"), label: t("cmdKiosk"), icon: "i-kiosk", run: () => setKiosk(true) },
    ...Object.entries(LANG_NAMES).filter(([code]) => code !== getLang()).map(([code, name]) => ({
      group: t("pgSettings"), label: t("cmdLang", { lang: name }), icon: "i-globe", run: () => changeLang(code),
    })),
    ...getState().patients.filter((p) => p.status !== "done").sort((a, b) => a.level - b.level).map((p) => ({
      group: t("pgPatients"), label: t("cmdOpenPatient", { ticket: p.ticket, name: p.nom }), icon: "i-file",
      run: () => { navigate("file"); setTimeout(() => openDialog(p.id), 80); },
    })),
  ];
  return list;
}

function changeLang(code) {
  setLang(code);
  if (code === "wo" && !voiceServer().tts) checkVoiceServer();
  setSetting("lang", code);
  $("#langSelect").value = code;
  showRoute(currentRoute, { focus: false });
  renderNetwork();
}

const isTyping = (el) => el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

function bindShortcuts() {
  document.addEventListener("keydown", (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (!document.documentElement.classList.contains("is-kiosk")) openPalette();
      return;
    }
    if (document.querySelector("dialog[open]") || isTyping(document.activeElement)) return;
    if (document.documentElement.classList.contains("is-kiosk")) return;
    if (e.altKey && /^[1-5]$/.test(e.key)) { e.preventDefault(); navigate(Object.keys(ROUTES)[Number(e.key) - 1]); return; }
    if (currentRoute === "file" && !mod && !e.altKey) {
      if (e.key === "/") { e.preventDefault(); $("#queueSearch").focus(); }
      if (e.key.toLowerCase() === "n") { e.preventDefault(); callNext(); }
    }
  });
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator) || location.protocol === "file:" || location.hostname === "") return;
  navigator.serviceWorker.register("sw.js").then((reg) => {
    reg.addEventListener("updatefound", () => {
      const worker = reg.installing;
      worker?.addEventListener("statechange", () => {
        if (worker.state === "installed" && navigator.serviceWorker.controller) {
          toast(t("updateReady"), { duration: 15000, action: { label: t("updateReload"), onClick: () => location.reload() } });
        }
      });
    });
  }).catch(() => {});
}

/* ======================= Démarrage ======================= */
function init() {
  const { settings } = getState();
  setLang(settings.lang || "fr");
  $("#langSelect").value = getLang();
  applyTheme();

  initHome();
  initIntake();
  initQueue();
  initStats();
  initDisplay();
  initPalette(commands);

  if (settings.kiosk) { document.documentElement.classList.add("is-kiosk"); $(".kiosk-exit").hidden = false; onKioskChange(true); }

  on(document, "click", "[data-action]", (e, el) => {
    const a = el.dataset.action;
    const actions = {
      palette: openPalette,
      network: toggleNetwork,
      "kiosk-on": () => setKiosk(true),
      simulate: () => { simulateArrivals(5); toast(t("simulated"), { type: "success" }); },
      brief: downloadBrief,
      reset: () => { if (confirm(t("resetConfirm"))) { resetDemo(); clearMemos(); toast(t("resetDone")); } },
      "export-csv": exportCsv,
      about: () => $("#aboutDialog").showModal(),
      "speak-intro": () => say("homeLead"),
      "print-report": printReport,
    };
    if (el.closest("#moreMenu")) { try { $("#moreMenu").hidePopover(); } catch {} }
    actions[a]?.();
  });
  $("#langSelect").addEventListener("change", (e) => changeLang(e.target.value));

  bindHoldToExit();
  bindShortcuts();

  subscribe((state, reason) => {
    if (reason === "display-alive") return;
    updateUrgentBadges();
    renderNetwork();
    if (!["synced", "settings", "remote"].includes(reason) && isOnline()) autoSync();
  });
  onNetworkChange(renderNetwork);

  window.addEventListener("hashchange", () => showRoute(routeFromHash()));
  showRoute(routeFromHash(), { focus: false });
  applyTranslations();
  updateUrgentBadges();
  renderNetwork();
  document.documentElement.classList.add("is-ready");

  detectApi().then(() => { syncNow({ quiet: true }); checkVoiceServer(); });
  // Une seule fois par session : prévenir que la voix bascule en français.
  let warned = false;
  onVoiceFallback(() => { if (!warned) { warned = true; toast(t("voiceFallbackFr")); } });
  registerServiceWorker();
}

init();
