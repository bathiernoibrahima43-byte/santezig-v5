/**
 * Configuration de déploiement.
 * - apiBase : URL de l'API Flask (ex. "http://localhost:5000/api").
 *   Laisser null pour un fonctionnement 100 % local (démo, GitHub Pages).
 *   Si l'application est servie par le backend Flask, "/api" est détecté
 *   automatiquement.
 * - avgConsultMinutes : durée moyenne d'une consultation, pour estimer l'attente.
 */
export const CONFIG = {
  apiBase: window.SANTEZIG_API ?? null,
  autoDetectApi: true,
  avgConsultMinutes: 12,
  kioskResetSeconds: 45,
};
