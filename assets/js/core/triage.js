/**
 * Moteur de triage SantéZig — module PUR (aucune dépendance au DOM),
 * testé avec `node --test` et dupliqué à l'identique côté Python
 * (backend/triage.py). Les deux implémentations partagent les mêmes
 * cas de test : tests/triage-cases.json.
 *
 * Principe : règles cliniques explicables, inspirées des échelles de tri
 * d'accueil (drapeaux rouges → niveau 1). Chaque règle déclenchée produit
 * une « raison » affichée au patient et au soignant.
 *
 * ⚠️ Outil d'aide à l'orientation, PAS un dispositif médical :
 *    tout niveau est confirmé ou corrigé par un soignant.
 */

export const LEVELS = Object.freeze({
  1: { id: 1, key: "urgent", code: "URGENT" },
  2: { id: 2, key: "priority", code: "PRIORITAIRE" },
  3: { id: 3, key: "routine", code: "ROUTINE" },
});

export const RED_FLAG_SYMPTOMS = ["chest", "breath", "bleed", "faint"];
export const PRIORITY_SYMPTOMS = ["fever", "pregnant", "vomit", "chronic"];

/** Valeurs physiologiquement plausibles ; hors bornes → ignorées (erreur de saisie). */
const PLAUSIBLE = { temp: [30, 45], pulse: [20, 250], spo2: [50, 100] };

export function toVital(value, kind) {
  if (value === "" || value == null) return null;
  const n = typeof value === "number" ? value : Number(String(value).replace(",", "."));
  if (!Number.isFinite(n)) return null;
  const [min, max] = PLAUSIBLE[kind];
  return n >= min && n <= max ? n : null;
}

/**
 * @param {{age:number, symptoms:string[], days?:number, temp?:any, pulse?:any, spo2?:any}} input
 * @returns {{level:1|2|3, score:number, reasons:{level:number,key:string,params?:object}[]}}
 */
export function computeTriage(input = {}) {
  const age = Number.isFinite(Number(input.age)) ? Number(input.age) : 30;
  const symptoms = new Set(input.symptoms || []);
  const days = Number(input.days) || 0;
  const temp = toVital(input.temp, "temp");
  const pulse = toVital(input.pulse, "pulse");
  const spo2 = toVital(input.spo2, "spo2");

  const reasons = [];
  const add = (level, key, params) => reasons.push(params ? { level, key, params } : { level, key });

  // ---- Niveau 1 : drapeaux rouges ----
  for (const s of RED_FLAG_SYMPTOMS) if (symptoms.has(s)) add(1, s);
  if (temp !== null && temp >= 39.8) add(1, "tempVeryHigh", { v: temp });
  if (temp !== null && temp < 35) add(1, "tempLow", { v: temp });
  if (pulse !== null && (pulse >= 130 || pulse <= 45)) add(1, "pulseCritical", { v: pulse });
  if (spo2 !== null && spo2 < 92) add(1, "spo2Low", { v: spo2 });
  if (age < 1 && (symptoms.has("fever") || (temp !== null && temp >= 38))) add(1, "infantFever");

  // ---- Niveau 2 : prioritaire ----
  for (const s of PRIORITY_SYMPTOMS) if (symptoms.has(s)) add(2, s);
  if (temp !== null && temp >= 38.5 && temp < 39.8) add(2, "tempHigh", { v: temp });
  if (age <= 6) add(2, "youngChild", { v: age });
  if (age >= 65) add(2, "elderly", { v: age });
  if (days >= 4) add(2, "longDuration", { v: days });
  if (pulse !== null && pulse >= 110 && pulse < 130) add(2, "pulseHigh", { v: pulse });
  if (spo2 !== null && spo2 >= 92 && spo2 < 95) add(2, "spo2Borderline", { v: spo2 });

  const level = reasons.length ? Math.min(...reasons.map((r) => r.level)) : 3;
  const sameLevel = reasons.filter((r) => r.level === level).length;
  const others = reasons.length - sameLevel;

  // Score 0–100 pour la jauge : chaque niveau occupe sa propre plage.
  const BASE = { 1: 82, 2: 48, 3: 14 };
  const CAP = { 1: 100, 2: 78, 3: 38 };
  const score = Math.min(BASE[level] + Math.max(0, sameLevel - 1) * 6 + others * 2, CAP[level]);

  // Tri : raisons du niveau retenu d'abord.
  reasons.sort((a, b) => a.level - b.level);
  return { level, score, reasons };
}

/**
 * Estime l'attente (minutes) d'un patient d'après sa place dans la file
 * de sa structure : urgences d'abord, puis ordre d'arrivée.
 */
export function estimateWait(patient, patients, avgConsultMinutes = 12) {
  if (!patient) return 0;
  if (patient.level === 1) return 0;
  const ahead = patients.filter((p) =>
    p.id !== patient.id &&
    p.centre === patient.centre &&
    p.status === "waiting" &&
    (p.level < patient.level || (p.level === patient.level && p.createdAt < patient.createdAt))
  ).length;
  return ahead * avgConsultMinutes + (patient.level === 2 ? 5 : 15);
}

export function queuePosition(patient, patients) {
  const waiting = patients
    .filter((p) => p.centre === patient.centre && p.status === "waiting")
    .sort(byPriority);
  return waiting.findIndex((p) => p.id === patient.id) + 1;
}

/** Ordre de passage : niveau, puis heure d'arrivée. */
export const byPriority = (a, b) => a.level - b.level || a.createdAt - b.createdAt;
