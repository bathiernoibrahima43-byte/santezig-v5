/**
 * Store central : état patients + réglages, persistance locale,
 * synchronisation temps réel entre onglets (BroadcastChannel) — par exemple
 * la borne d'accueil dans un onglet et la console médicale dans un autre.
 */
import { computeTriage } from "./triage.js";
import { CENTRES, SYMPTOMS, seedPatients, SIMULATED_ARRIVALS } from "./data.js";

const KEY = "santezig:v3";
const SETTINGS_KEY = "santezig:settings";
const LEGACY_KEY = "santezig_patients_v2";

const listeners = new Set();
const channel = "BroadcastChannel" in window ? new BroadcastChannel("santezig") : null;

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`);

/* ------------------------- Persistance ------------------------- */
function safeParse(raw, fallback) {
  try { return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
}
function read(key, fallback) {
  try { return safeParse(localStorage.getItem(key), fallback); } catch { return fallback; }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}

/** Construit un dossier complet (triage, ticket, historique) depuis une saisie. */
function buildPatient(input, counters, { now = Date.now(), synced = true } = {}) {
  const triage = computeTriage({ age: input.age, symptoms: input.symptoms, days: input.days, ...input.vitals });
  const centre = CENTRES.find((c) => c.id === input.centre) || CENTRES[0];
  counters[centre.id] = (counters[centre.id] || 0) + 1;
  const createdAt = input.createdAt ?? now;
  return {
    id: uid(),
    ticket: `${centre.code}-${String(counters[centre.id]).padStart(3, "0")}`,
    nom: String(input.nom || "").trim(),
    age: Number(input.age) || 0,
    sexe: input.sexe || "",
    cni: input.cni || "",
    telephone: input.telephone || "",
    centre: centre.id,
    symptoms: [...(input.symptoms || [])],
    days: Number(input.days) || 0,
    vitals: { temp: null, pulse: null, spo2: null, ...(input.vitals || {}) },
    details: String(input.details || "").trim(),
    hasAudio: Boolean(input.hasAudio),
    aiLevel: triage.level,
    level: triage.level,
    score: triage.score,
    reasons: triage.reasons,
    status: "waiting",
    createdAt,
    calledAt: null,
    doneAt: null,
    doctorNote: "",
    synced,
    history: [{ at: createdAt, type: "created", level: triage.level }],
  };
}

/** Migration des données de la version précédente (santezig_patients_v2). */
function migrateLegacy() {
  const legacy = read(LEGACY_KEY, null);
  if (!Array.isArray(legacy) || !legacy.length) return null;
  const labelToSym = {
    "Fièvre élevée (> 38.5°C)": "fever", "Douleur thoracique": "chest",
    "Difficulté respiratoire": "breath", "Saignement important": "bleed",
  };
  const centreByName = Object.fromEntries(CENTRES.map((c) => [c.name, c.id]));
  const counters = {};
  const today = new Date();
  const patients = legacy.map((p) => {
    const [h, m] = String(p.arrivalTime || "08:00").split(":").map(Number);
    const created = new Date(today); created.setHours(h || 8, m || 0, 0, 0);
    const symptoms = (p.symptoms || []).map((s) => labelToSym[s]).filter(Boolean);
    if (p.chronic) symptoms.push("chronic");
    const rec = buildPatient({
      nom: p.nom, age: p.age, cni: p.cni, telephone: p.telephone, centre: centreByName[p.centre] || "hrz",
      symptoms, days: p.days, details: p.details, createdAt: created.getTime(),
    }, counters);
    if (p.level && p.level !== rec.level) rec.level = p.level;
    if (p.status === "Pris en charge") { rec.status = "done"; rec.doneAt = rec.createdAt + 20 * 60000; }
    if (p.doctorNote) rec.doctorNote = p.doctorNote;
    return rec;
  });
  try { localStorage.removeItem(LEGACY_KEY); } catch {}
  return { patients, counters };
}

function seed() {
  const counters = {};
  const patients = seedPatients().map((p) => buildPatient(p, counters, { now: p.createdAt }));
  // Une consultation déjà terminée pour avoir des statistiques non vides.
  const done = patients[2];
  done.status = "done"; done.calledAt = done.createdAt + 14 * 60000; done.doneAt = done.calledAt + 9 * 60000;
  done.history.push({ at: done.calledAt, type: "called" }, { at: done.doneAt, type: "done" });
  done.doctorNote = "Renouvellement d'ordonnance effectué. Contrôle dans 3 mois.";
  return { patients, counters };
}

function load() {
  const data = read(KEY, null);
  if (data && Array.isArray(data.patients)) return { patients: data.patients, counters: data.counters || {} };
  return migrateLegacy() || seed();
}

/* ------------------------- État ------------------------- */
let state = {
  ...load(),
  settings: { theme: "auto", lang: "fr", kiosk: false, ...read(SETTINGS_KEY, {}) },
  lastCall: read("santezig:lastCall", null),
};
persist();

function persist() {
  write(KEY, { patients: state.patients, counters: state.counters });
}

function emit(reason, detail) {
  listeners.forEach((fn) => fn(state, reason, detail));
}

function commit(patch, reason, detail, { broadcast = true } = {}) {
  state = { ...state, ...patch };
  persist();
  emit(reason, detail);
  if (broadcast) channel?.postMessage({ type: "sync", reason, detail });
}

channel?.addEventListener("message", (e) => {
  const msg = e.data || {};
  if (msg.type === "sync") {
    state = { ...state, ...load(), lastCall: read("santezig:lastCall", null) };
    emit(msg.reason || "remote", msg.detail);
  }
  if (msg.type === "display-alive") emit("display-alive");
});
// Repli pour les navigateurs sans BroadcastChannel.
if (!channel) {
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) { state = { ...state, ...load() }; emit("remote"); }
  });
}

export const getState = () => state;
export const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const broadcast = (msg) => channel?.postMessage(msg);

/* ------------------------- Actions ------------------------- */
const updateById = (id, fn) => state.patients.map((p) => (p.id === id ? fn({ ...p, history: [...p.history] }) : p));
export const findPatient = (id) => state.patients.find((p) => p.id === id);

export function addPatient(input, { online = true } = {}) {
  const counters = { ...state.counters };
  const record = buildPatient(input, counters, { synced: false });
  record.synced = false;
  commit({ patients: [...state.patients, record], counters }, "added", { id: record.id, online });
  return record;
}

export function callPatient(id) {
  const now = Date.now();
  const patients = updateById(id, (p) => {
    p.status = "called";
    p.calledAt = p.calledAt || now;
    p.history.push({ at: now, type: "called" });
    p.synced = false;
    return p;
  });
  const p = patients.find((x) => x.id === id);
  const lastCall = { id, ticket: p.ticket, nom: p.nom, centre: p.centre, level: p.level, at: now };
  write("santezig:lastCall", lastCall);
  commit({ patients, lastCall }, "called", lastCall);
  return p;
}

export function completePatient(id, note) {
  const now = Date.now();
  commit({
    patients: updateById(id, (p) => {
      p.status = "done";
      p.calledAt = p.calledAt || now;
      p.doneAt = now;
      if (note != null && note !== p.doctorNote) p.doctorNote = note;
      p.history.push({ at: now, type: "done" });
      p.synced = false;
      return p;
    }),
  }, "done", { id });
}

export function reclassify(id, level, note) {
  const now = Date.now();
  commit({
    patients: updateById(id, (p) => {
      if (p.level === level) return p;
      p.history.push({ at: now, type: "reclassified", from: p.level, to: level, note });
      p.level = level;
      p.synced = false;
      return p;
    }),
  }, "reclassified", { id, level });
}

export function saveNote(id, note) {
  const now = Date.now();
  commit({
    patients: updateById(id, (p) => {
      if (note === p.doctorNote) return p;
      p.doctorNote = note;
      p.history.push({ at: now, type: "note" });
      p.synced = false;
      return p;
    }),
  }, "note", { id });
}

/** Restaure un instantané d'un patient (pour « Annuler »). */
export function restorePatient(snapshot) {
  commit({ patients: state.patients.map((p) => (p.id === snapshot.id ? snapshot : p)) }, "restored", { id: snapshot.id });
}

export function markSynced(ids) {
  const set = new Set(ids);
  commit({ patients: state.patients.map((p) => (set.has(p.id) ? { ...p, synced: true } : p)) }, "synced", { count: set.size });
}

export function simulateArrivals(n = 5) {
  const counters = { ...state.counters };
  const now = Date.now();
  const pool = [...SIMULATED_ARRIVALS].sort(() => Math.random() - 0.5).slice(0, n);
  const added = pool.map((s, i) => buildPatient({ ...s, createdAt: now - (n - i) * 45000 }, counters, { synced: false }));
  commit({ patients: [...state.patients, ...added], counters }, "simulated", { ids: added.map((p) => p.id) });
  return added;
}

export function resetDemo() {
  commit({ ...seed() }, "reset");
}

export function setSetting(key, value) {
  const settings = { ...state.settings, [key]: value };
  write(SETTINGS_KEY, settings);
  state = { ...state, settings };
  emit("settings", { key, value });
}

export const SYMPTOM_IDS = SYMPTOMS.map((s) => s.id);
