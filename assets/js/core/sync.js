/**
 * Réseau et synchronisation.
 * - Détection réelle (navigator.onLine + événements online/offline)
 *   et coupure simulée pour la démonstration.
 * - Les dossiers créés hors ligne restent marqués « non synchronisés »
 *   et sont envoyés au retour du réseau.
 * - Si une API est configurée (ou détectée), envoi réel vers le backend
 *   Flask ; sinon, la synchronisation est locale (mode démo).
 */
import { CONFIG } from "../config.js";
import { getState, markSynced } from "./store.js";

let simulatedOffline = false;
let apiBase = CONFIG.apiBase;
const listeners = new Set();

export const isOnline = () => navigator.onLine && !simulatedOffline;
export const isSimulatedOffline = () => simulatedOffline;
export const hasApi = () => Boolean(apiBase);
export const getApiBase = () => apiBase || "";
export const onNetworkChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = () => listeners.forEach((fn) => fn(isOnline()));

export function setSimulatedOffline(value) {
  simulatedOffline = value;
  emit();
  if (isOnline()) flush();
}

window.addEventListener("online", () => { emit(); flush(); });
window.addEventListener("offline", emit);

/** Détecte l'API quand l'application est servie par le backend Flask. */
export async function detectApi() {
  if (apiBase || !CONFIG.autoDetectApi || location.protocol === "file:") return;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 1500);
    const res = await fetch("api/health", { signal: ctrl.signal, cache: "no-store" });
    clearTimeout(timer);
    if (res.ok && (await res.json()).service === "santezig") apiBase = "api";
  } catch {}
}

let flushing = false;
/** Envoie les dossiers non synchronisés. Renvoie le nombre envoyé, ou -1 en cas d'échec. */
export async function flush() {
  if (flushing || !isOnline()) return 0;
  const pending = getState().patients.filter((p) => !p.synced);
  if (!pending.length) return 0;
  flushing = true;
  try {
    if (apiBase) {
      const res = await fetch(`${apiBase.replace(/\/$/, "")}/patients/bulk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patients: pending }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
    }
    markSynced(pending.map((p) => p.id));
    return pending.length;
  } catch {
    return -1;
  } finally {
    flushing = false;
  }
}
